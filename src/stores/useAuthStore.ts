import { create } from "zustand";
import type { Result } from "@/types/result";
import { ok, err } from "@/types/result";
import type { LoginResponse } from "@/types/global";
import { UserInfoSchema, type UserInfo } from "@/schemas/auth";
import * as authApi from "@/api/modules/auth";
import {
  getToken,
  setToken,
  getRefreshToken,
  setRefreshToken,
  clearAuth,
} from "@/utils/auth";
import { SecureStorage } from "@/utils/storage";
import { normalizeRoleCode, getPrimaryRole } from "@/lib/role-adapter";

type PermissionLoadState = "idle" | "loading" | "loaded" | "failed";
const PERMISSION_FETCH_ATTEMPTS = 2;
let permissionFetchPromise: Promise<Result<string[], string>> | null = null;
let permissionFetchToken: string | null = null;

interface AuthState {
  userInfo: UserInfo | null;
  token: string;
  refreshToken: string;
  permissions: string[];
  permissionLoadState: PermissionLoadState;
  permissionLoadError: string | null;

  // Getters/Selectors
  isLoggedIn: () => boolean;
  userName: () => string;
  userRole: () => string;
  userRoles: () => unknown[];

  // Actions
  hasPermission: (permission: string) => boolean;
  login: (
    email: string,
    password: string,
    rememberMe?: boolean,
  ) => Promise<Result<LoginResponse, string>>;
  logout: () => Promise<Result<void, string>>;
  fetchUserInfo: () => Promise<Result<UserInfo, string>>;
  fetchUserPermissions: () => Promise<Result<string[], string>>;
  ensurePermissionsLoaded: () => Promise<Result<string[], string>>;
  restoreFromLocalStorage: () => void;
}

const hasMessage = (value: unknown): value is { message: string } => {
  return (
    typeof value === "object" &&
    value !== null &&
    "message" in value &&
    typeof value.message === "string"
  );
};

const getErrorMessage = (error: unknown, fallback: string) => {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === "string" && error) return error;
  if (hasMessage(error) && error.message) return error.message;
  return fallback;
};

export const useAuthStore = create<AuthState>((set, get) => {
  const clearLocalState = () => {
    permissionFetchPromise = null;
    permissionFetchToken = null;
    set({
      token: "",
      refreshToken: "",
      userInfo: null,
      permissions: [],
      permissionLoadState: "idle",
      permissionLoadError: null,
    });
  };

  const fetchUserPermissions = async (): Promise<Result<string[], string>> => {
    if (permissionFetchPromise && permissionFetchToken === get().token) {
      return permissionFetchPromise;
    }

    const initialToken = get().token;
    permissionFetchToken = initialToken;
    set({ permissionLoadState: "loading", permissionLoadError: null });
    let lastError = "获取用户权限失败";

    // 先声明后赋值：IIFE 的 finally 需引用 p 自身，const 自引用会触发 TS2454
    let p: Promise<Result<string[], string>> | null = null;
    p = (async () => {
      try {
        for (let attempt = 1; attempt <= PERMISSION_FETCH_ATTEMPTS; attempt++) {
          try {
            const perms = await authApi.getUserPermissions();
            if (get().token !== initialToken) {
              return err("Session changed during permissions fetch");
            }
            set({
              permissions: perms,
              permissionLoadState: "loaded",
              permissionLoadError: null,
            });
            return ok(perms);
          } catch (error: unknown) {
            lastError = getErrorMessage(error, "获取用户权限失败");
            console.error(
              `Fetch user permissions failed (${attempt}/${PERMISSION_FETCH_ATTEMPTS}):`,
              error,
            );
          }
        }

        if (get().token !== initialToken) {
          return err("Session changed during permissions fetch");
        }
        set({
          permissions: [],
          permissionLoadState: "failed",
          permissionLoadError: lastError,
        });
        return err(lastError);
      } finally {
        if (permissionFetchPromise === p) {
          permissionFetchPromise = null;
          permissionFetchToken = null;
        }
      }
    })();

    permissionFetchPromise = p;
    return p;
  };

  return {
    userInfo: null,
    token: "",
    refreshToken: "",
    permissions: [],
    permissionLoadState: "idle",
    permissionLoadError: null,

    isLoggedIn: () => !!get().token,
    userName: () => {
      const user = get().userInfo;
      return user?.realName || user?.username || "";
    },
    userRole: () => {
      const user = get().userInfo;
      return getPrimaryRole(user) || "";
    },
    userRoles: () => {
      const user = get().userInfo;
      return user?.roles || [];
    },

    hasPermission: (permission) => {
      const user = get().userInfo;
      const hasAdmin = user?.roles?.some(
        (r) => normalizeRoleCode(r.roleCode) === "SUPER_ADMIN",
      );
      if (hasAdmin) {
        return true;
      }
      return get().permissions.includes(permission);
    },

    login: async (email, password, rememberMe = false) => {
      try {
        const response = await authApi.login({
          email,
          password,
          rememberMe,
        });

        set({
          token: response.token,
          refreshToken: response.refreshToken,
          userInfo: response.userInfo,
        });

        setToken(response.token);
        setRefreshToken(response.refreshToken);
        SecureStorage.setItem("userInfo", JSON.stringify(response.userInfo));

        const permissionResult = await fetchUserPermissions();
        if (!permissionResult.success) {
          clearLocalState();
          clearAuth();
          return err(permissionResult.error);
        }

        return ok(response);
      } catch (error: unknown) {
        console.error("Login failed:", error);
        return err(getErrorMessage(error, "登录失败"));
      }
    },

    logout: async () => {
      try {
        await authApi.logout();
      } catch (error) {
        console.error("Logout error:", error);
      } finally {
        clearLocalState();
        clearAuth();
      }
      return ok(undefined);
    },

    fetchUserInfo: async () => {
      try {
        const user = await authApi.getCurrentUser();
        set({ userInfo: user });
        SecureStorage.setItem("userInfo", JSON.stringify(user));
        const permissionResult = await fetchUserPermissions();
        if (!permissionResult.success) {
          return err(permissionResult.error);
        }
        return ok(user);
      } catch (error: unknown) {
        console.error("Fetch user info failed:", error);
        return err(getErrorMessage(error, "获取用户信息失败"));
      }
    },

    fetchUserPermissions,

    ensurePermissionsLoaded: async () => {
      const state = get().permissionLoadState;
      if (state === "loaded") {
        return ok(get().permissions);
      }
      return fetchUserPermissions();
    },

    restoreFromLocalStorage: () => {
      const storedToken = getToken();
      const storedRefreshToken = getRefreshToken();
      const storedUserInfo = SecureStorage.getItem("userInfo");

      if (storedToken) {
        set({ token: storedToken });
      }
      if (storedRefreshToken) {
        set({ refreshToken: storedRefreshToken });
      }
      if (storedUserInfo) {
        try {
          const parsed = UserInfoSchema.safeParse(JSON.parse(storedUserInfo));
          if (parsed.success) {
            set({ userInfo: parsed.data });
          } else {
            // localStorage 可被篡改，校验失败时丢弃该存储项，避免伪造 roles 注入 state
            console.error(
              "Restore user info failed: invalid shape",
              parsed.error,
            );
            SecureStorage.removeItem("userInfo");
          }
        } catch (error) {
          console.error("Parse user info failed:", error);
          SecureStorage.removeItem("userInfo");
        }
      }
    },
  };
});

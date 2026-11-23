import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { useAuthStore } from "../useAuthStore";
import { SecureStorage } from "@/utils/storage";
import * as authApi from "@/api/modules/auth";

vi.mock("@/api/modules/auth", () => ({
  login: vi.fn(),
  logout: vi.fn(),
  getCurrentUser: vi.fn(),
  getUserPermissions: vi.fn(),
}));

describe("useAuthStore", () => {
  beforeEach(async () => {
    localStorage.clear();
    vi.clearAllMocks();
    // Reset state（await 确保异步 clearAuth/clearLocalState 在用例前完成）
    await useAuthStore.getState().logout();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it("should initialize with default states", () => {
    const state = useAuthStore.getState();
    expect(state.token).toBe("");
    expect(state.refreshToken).toBe("");
    expect(state.userInfo).toBeNull();
    expect(state.isLoggedIn()).toBe(false);
    expect(state.permissions).toEqual([]);
  });

  it("should handle successful login", async () => {
    const mockUser = {
      id: 1,
      username: "testuser",
      email: "test@example.com",
      realName: "Test User",
      status: "ACTIVE" as const,
      createTime: "2026-11-23 00:00:00",
      updateTime: "2026-11-23 00:00:00",
      roles: [{ id: 1, roleName: "Developer", roleCode: "ROLE_DEVELOPER" }],
    };
    vi.mocked(authApi.login).mockResolvedValueOnce({
      token: "mock-token",
      refreshToken: "mock-refresh-token",
      userInfo: mockUser,
      tokenType: "Bearer",
      expiresIn: 3600,
    });

    vi.mocked(authApi.getUserPermissions).mockResolvedValueOnce([
      "sys:user:view",
    ]);

    const result = await useAuthStore
      .getState()
      .login("test@example.com", "password123");

    expect(result.success).toBe(true);

    const state = useAuthStore.getState();
    expect(state.token).toBe("mock-token");
    expect(state.refreshToken).toBe("mock-refresh-token");
    expect(state.userInfo).toEqual(mockUser);
    expect(state.isLoggedIn()).toBe(true);
    expect(state.permissions).toEqual(["sys:user:view"]);
    expect(state.userName()).toBe("Test User");
    expect(state.userRole()).toBe("DEVELOPER");
  });

  it("should persist token and refreshToken to localStorage on login (H3 回归)", async () => {
    const mockUser = {
      id: 1,
      username: "testuser",
      email: "test@example.com",
      realName: "Test User",
      status: "ACTIVE" as const,
      createTime: "2026-11-23 00:00:00",
      updateTime: "2026-11-23 00:00:00",
      roles: [{ id: 1, roleName: "Developer", roleCode: "ROLE_DEVELOPER" }],
    };
    vi.mocked(authApi.login).mockResolvedValueOnce({
      token: "persist-token",
      refreshToken: "persist-refresh-token",
      userInfo: mockUser,
      tokenType: "Bearer",
      expiresIn: 3600,
    });
    vi.mocked(authApi.getUserPermissions).mockResolvedValueOnce([
      "sys:user:view",
    ]);

    const result = await useAuthStore
      .getState()
      .login("test@example.com", "password123");

    expect(result.success).toBe(true);
    // 登录成功后 refreshToken 必须落盘，否则刷新页面后无法续期（H3 根因）
    expect(localStorage.getItem("token")).toBe("persist-token");
    expect(localStorage.getItem("refreshToken")).toBe("persist-refresh-token");
  });

  it("should restore refreshToken from localStorage after page reload (H3 回归)", async () => {
    const mockUser = {
      id: 1,
      username: "testuser",
      email: "test@example.com",
      realName: "Test User",
      status: "ACTIVE" as const,
      createTime: "2026-10-15 00:00:00",
      updateTime: "2026-10-15 00:00:00",
      roles: [{ id: 1, roleName: "Developer", roleCode: "ROLE_DEVELOPER" }],
    };
    vi.mocked(authApi.login).mockResolvedValueOnce({
      token: "reload-token",
      refreshToken: "reload-refresh-token",
      userInfo: mockUser,
      tokenType: "Bearer",
      expiresIn: 3600,
    });
    vi.mocked(authApi.getUserPermissions).mockResolvedValueOnce([
      "sys:user:view",
    ]);

    await useAuthStore.getState().login("test@example.com", "password123");

    // 模拟页面刷新：内存 state 清空，仅剩 localStorage 持久化数据
    useAuthStore.setState({ token: "", refreshToken: "", userInfo: null });
    useAuthStore.getState().restoreFromLocalStorage();

    const state = useAuthStore.getState();
    expect(state.token).toBe("reload-token");
    expect(state.refreshToken).toBe("reload-refresh-token");
    expect(state.isLoggedIn()).toBe(true);
    // userInfo 必须通过 UserInfoSchema 校验后恢复（M5 边界校验）
    expect(state.userInfo).toEqual(mockUser);
  });

  it("should reject tampered localStorage userInfo instead of restoring it (M5 回归)", () => {
    localStorage.setItem("token", "tampered-token");
    // 形状不满足 UserInfoSchema（缺 status/createTime/updateTime，roles 缺 id/roleName）
    SecureStorage.setItem(
      "userInfo",
      JSON.stringify({
        id: 1,
        username: "attacker",
        email: "attacker@example.com",
        roles: [{ roleCode: "SUPER_ADMIN" }],
      }),
    );

    useAuthStore.getState().restoreFromLocalStorage();

    const state = useAuthStore.getState();
    expect(state.token).toBe("tampered-token");
    expect(state.userInfo).toBeNull();
    expect(state.hasPermission("project:write")).toBe(false);
    // 被篡改的存储项应被清除
    expect(localStorage.getItem("userInfo")).toBeNull();
  });

  it("should handle logout", async () => {
    vi.mocked(authApi.logout).mockResolvedValueOnce(undefined);

    await useAuthStore.getState().logout();

    const state = useAuthStore.getState();
    expect(state.token).toBe("");
    expect(state.userInfo).toBeNull();
    expect(state.isLoggedIn()).toBe(false);
  });
});

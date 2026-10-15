import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Login } from "../Login";
import { Register } from "../Register";
import { ForgotPassword } from "../ForgotPassword";
import * as authApi from "@/api/modules/auth";
import zhCN from "../../../locales/zh-CN";

const getTranslation = (key: string): string => {
  const parts = key.split(".");
  let current: unknown = zhCN;
  for (const part of parts) {
    if (current && typeof current === "object" && part in current) {
      // 已守卫为对象;按记录取键。
      // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
      current = (current as Record<string, unknown>)[part];
    } else {
      return key;
    }
  }
  return typeof current === "string" ? current : key;
};

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (str: string) => getTranslation(str),
  }),
}));

vi.mock("@/api/modules/auth", () => ({
  login: vi.fn(),
  register: vi.fn(),
  sendResetCode: vi.fn(),
  resetPassword: vi.fn(),
  requestPasswordReset: vi.fn(),
  getUserPermissions: vi.fn(),
  logout: vi.fn(),
  getCurrentUser: vi.fn(),
}));

const testQueryClient = new QueryClient({
  defaultOptions: { queries: { retry: false } },
});

const withQueryClient = (ui: React.ReactElement) => (
  <QueryClientProvider client={testQueryClient}>{ui}</QueryClientProvider>
);

describe("Auth Module Views", () => {
  describe("Login Component", () => {
    it("Login component should validate form input and show error", async () => {
      render(
        withQueryClient(
          <MemoryRouter>
            <Login />
          </MemoryRouter>,
        ),
      );

      const submitBtn = screen.getByRole("button", { name: /接入工作区/i });
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(screen.getByText(/请输入邮箱地址/i)).toBeInTheDocument();
        expect(screen.getByText(/请输入密码/i)).toBeInTheDocument();
      });
    });

    it("Login component should call authApi.login on successful input", async () => {
      const mockLoginResponse = {
        token: "t123",
        refreshToken: "mock-refresh-token",
        tokenType: "Bearer",
        expiresIn: 3600,
        userInfo: {
          id: 1,
          username: "T",
          email: "t@p.com",
          status: 1,
          createTime: "",
          updateTime: "",
          roles: [{ id: 1, roleName: "Developer", roleCode: "DEVELOPER" }],
        },
      };
      vi.mocked(authApi.login).mockResolvedValue(mockLoginResponse);
      vi.mocked(authApi.getUserPermissions).mockResolvedValue([
        "sys:user:view",
      ]);
      localStorage.clear();

      render(
        withQueryClient(
          <MemoryRouter>
            <Login />
          </MemoryRouter>,
        ),
      );

      fireEvent.change(screen.getByPlaceholderText(/工作邮箱/i), {
        target: { value: "admin@promanage.com" },
      });
      fireEvent.change(screen.getByPlaceholderText(/密钥凭证/i), {
        target: { value: "12345678" },
      });

      fireEvent.click(screen.getByRole("button", { name: /接入工作区/i }));

      await waitFor(() => {
        expect(authApi.login).toHaveBeenCalledWith({
          email: "admin@promanage.com",
          password: "12345678",
          rememberMe: false,
        });
      });

      // H3 回归：登录成功后 refreshToken 必须持久化到 localStorage
      await waitFor(() => {
        expect(localStorage.getItem("token")).toBe("t123");
        expect(localStorage.getItem("refreshToken")).toBe("mock-refresh-token");
      });
    });
  });

  describe("Register Component", () => {
    it("should validate form input and show errors for empty fields", async () => {
      render(
        <MemoryRouter>
          <Register />
        </MemoryRouter>,
      );

      const submitBtn = screen.getByRole("button", { name: /开通工作台/i });
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(screen.getByText(/请输入邮箱地址/i)).toBeInTheDocument();
        expect(screen.getByText(/请输入密码/i)).toBeInTheDocument();
      });
    });

    it("should validate email format", async () => {
      render(
        <MemoryRouter>
          <Register />
        </MemoryRouter>,
      );

      fireEvent.change(screen.getByPlaceholderText(/电子邮箱/i), {
        target: { value: "invalid-email" },
      });
      fireEvent.change(screen.getByPlaceholderText(/输入密码/i), {
        target: { value: "12345678" },
      });

      const submitBtn = screen.getByRole("button", { name: /开通工作台/i });
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(screen.getByText(/请输入有效的邮箱地址/i)).toBeInTheDocument();
      });
    });

    it("should validate password length", async () => {
      render(
        <MemoryRouter>
          <Register />
        </MemoryRouter>,
      );

      fireEvent.change(screen.getByPlaceholderText(/电子邮箱/i), {
        target: { value: "test@example.com" },
      });
      fireEvent.change(screen.getByPlaceholderText(/输入密码/i), {
        target: { value: "12345" },
      });

      const submitBtn = screen.getByRole("button", { name: /开通工作台/i });
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(screen.getByText(/密码至少6个字符/i)).toBeInTheDocument();
      });
    });

    it("should call authApi.register on successful input", async () => {
      vi.mocked(authApi.register).mockResolvedValue({
        id: 1,
        username: "testuser",
        email: "test@example.com",
        realName: "test",
        roles: [],
        status: 1,
        createTime: "",
        updateTime: "",
      });

      render(
        <MemoryRouter>
          <Register />
        </MemoryRouter>,
      );

      fireEvent.change(screen.getByPlaceholderText(/电子邮箱/i), {
        target: { value: "test@example.com" },
      });
      fireEvent.change(screen.getByPlaceholderText(/输入密码/i), {
        target: { value: "12345678" },
      });
      fireEvent.click(screen.getByRole("checkbox"));

      const submitBtn = screen.getByRole("button", { name: /开通工作台/i });
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(authApi.register).toHaveBeenCalledWith({
          realName: "test",
          email: "test@example.com",
          password: "12345678",
          confirmPassword: "12345678",
        });
      });
    });
  });

  describe("ForgotPassword Component", () => {
    it("should validate email field is required", async () => {
      render(
        <MemoryRouter>
          <ForgotPassword />
        </MemoryRouter>,
      );

      const submitBtn = screen.getByRole("button", { name: /发送重置令牌/i });
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(screen.getByText(/请输入电子邮箱/i)).toBeInTheDocument();
      });
    });

    it("should validate email format", async () => {
      render(
        <MemoryRouter>
          <ForgotPassword />
        </MemoryRouter>,
      );

      fireEvent.change(screen.getByPlaceholderText(/绑定的安全邮箱/i), {
        target: { value: "invalid-email" },
      });

      const submitBtn = screen.getByRole("button", { name: /发送重置令牌/i });
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(
          screen.getByText(/请输入有效的电子邮箱地址/i),
        ).toBeInTheDocument();
      });
    });

    it("should call authApi.requestPasswordReset and show success message", async () => {
      vi.mocked(authApi.requestPasswordReset).mockResolvedValue(undefined);

      render(
        <MemoryRouter>
          <ForgotPassword />
        </MemoryRouter>,
      );

      fireEvent.change(screen.getByPlaceholderText(/绑定的安全邮箱/i), {
        target: { value: "test@example.com" },
      });

      const submitBtn = screen.getByRole("button", { name: /发送重置令牌/i });
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(authApi.requestPasswordReset).toHaveBeenCalledWith({
          email: "test@example.com",
        });
        expect(
          screen.getByText(/验证码已发送到您的邮箱，请查收/i),
        ).toBeInTheDocument();
      });
    });
  });
});

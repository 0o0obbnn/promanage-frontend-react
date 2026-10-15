import React, { useState, useCallback } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useMutation } from "@tanstack/react-query";
import { Mail, Lock, Eye, EyeOff, ArrowRight, Loader2 } from "lucide-react";
import { useAuthStore } from "@/stores/useAuthStore";
import { useSafeInput } from "@/hooks/useSafeInput";
import { SsoChipRow } from "./components/SsoChipRow";
import type { LoginRequest } from "@/types/global";

export const Login = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const login = useAuthStore((s) => s.login);
  const { sanitize } = useSafeInput();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [emailErr, setEmailErr] = useState("");
  const [passwordErr, setPasswordErr] = useState("");

  const loginMutation = useMutation({
    mutationKey: ["auth", "login"],
    mutationFn: async (data: LoginRequest) => {
      const result = await login(data.email, data.password);
      if (!result.success) {
        throw new Error(result.error);
      }
      return result.data;
    },
    onSuccess: () => {
      navigate("/dashboard");
    },
    meta: { silent: false },
  });

  const handleSso = (provider: string) => {
    window.location.href = `/api/auth/oauth/${provider}`;
  };

  const validate = () => {
    let valid = true;
    if (!email) {
      setEmailErr(t("views.auth.login.emailRequired"));
      valid = false;
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      setEmailErr(t("views.auth.login.emailInvalid"));
      valid = false;
    } else {
      setEmailErr("");
    }

    if (!password) {
      setPasswordErr(t("views.auth.register.passwordRequired"));
      valid = false;
    } else {
      setPasswordErr("");
    }

    return valid;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    loginMutation.mutate({
      email: sanitize(email),
      password,
    });
  };

  const clearEmailErr = useCallback(() => {
    if (emailErr) setEmailErr("");
  }, [emailErr]);
  const clearPasswordErr = useCallback(() => {
    if (passwordErr) setPasswordErr("");
  }, [passwordErr]);

  const apiErr = loginMutation.isError
    ? loginMutation.error?.message || "auth.loginFailed"
    : "";

  return (
    <main className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-8 sm:p-10 shadow-[0_30px_70px_-30px_rgba(0,0,0,0.8)]">
      {/* Header */}
      <div className="text-center mb-8">
        <h2
          className="font-['Space_Grotesk',system-ui,sans-serif] text-xl font-medium tracking-tight text-zinc-100"
          style={{ textWrap: "balance" }}
        >
          {t("views.auth.login.title")}
        </h2>
        <p className="text-sm text-zinc-400 mt-2">
          {t("views.auth.login.subtitle")}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
        {/* API Error */}
        {apiErr && (
          <div
            className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg bg-rose-500/8 border border-rose-500/15 text-rose-400 text-sm"
            role="alert"
          >
            {t(apiErr)}
          </div>
        )}

        {/* Email */}
        <div>
          <label
            htmlFor="login-email"
            className="block text-xs font-medium text-zinc-400 mb-2"
          >
            {t("views.auth.login.email")}
          </label>
          <div className="relative">
            <Mail
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none"
            />
            <input
              id="login-email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                clearEmailErr();
              }}
              className={`w-full h-11 pl-10 pr-4 bg-[#09090b] text-zinc-100 text-sm rounded-lg border outline-none transition-[border-color,box-shadow] duration-200 placeholder:text-zinc-400 ${emailErr ? "border-rose-500 focus:border-rose-500 focus:shadow-[0_0_0_2px_rgba(244,63,94,0.2)]" : "border-zinc-700 focus:border-indigo-500 focus:shadow-[0_0_0_2px_rgba(99,102,241,0.2)]"}`}
              autoComplete="email"
              placeholder={t("views.auth.login.email")}
              aria-invalid={!!emailErr}
              aria-describedby={emailErr ? "login-email-error" : undefined}
            />
          </div>
          {emailErr && (
            <p
              id="login-email-error"
              className="text-xs text-rose-400 mt-1.5"
              role="alert"
            >
              {emailErr}
            </p>
          )}
        </div>

        {/* Password */}
        <div>
          <label
            htmlFor="login-password"
            className="block text-xs font-medium text-zinc-400 mb-2"
          >
            {t("views.auth.login.password")}
          </label>
          <div className="relative">
            <Lock
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none"
            />
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                clearPasswordErr();
              }}
              className={`w-full h-11 pl-10 pr-11 bg-[#09090b] text-zinc-100 text-sm rounded-lg border outline-none transition-[border-color,box-shadow] duration-200 placeholder:text-zinc-400 ${passwordErr ? "border-rose-500 focus:border-rose-500 focus:shadow-[0_0_0_2px_rgba(244,63,94,0.2)]" : "border-zinc-700 focus:border-indigo-500 focus:shadow-[0_0_0_2px_rgba(99,102,241,0.2)]"}`}
              autoComplete="current-password"
              placeholder={t("views.auth.login.password")}
              aria-invalid={!!passwordErr}
              aria-describedby={
                passwordErr ? "login-password-error" : undefined
              }
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-300 transition-colors cursor-pointer bg-transparent border-none p-0"
              aria-label={
                showPassword
                  ? t("views.auth.login.hidePassword")
                  : t("views.auth.login.showPassword")
              }
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {passwordErr && (
            <p
              id="login-password-error"
              className="text-xs text-rose-400 mt-1.5"
              role="alert"
            >
              {passwordErr}
            </p>
          )}
        </div>

        {/* Remember + Forgot */}
        <div className="flex items-center justify-between text-xs -mt-1">
          <label className="flex items-center gap-2 text-zinc-400 cursor-pointer select-none">
            <input
              type="checkbox"
              defaultChecked
              className="w-3.5 h-3.5 rounded border-zinc-600 bg-transparent accent-indigo-500 cursor-pointer"
            />
            {t("views.auth.login.rememberMe")}
          </label>
          <Link
            to="/auth/forgot-password"
            className="text-zinc-400 hover:text-zinc-100 transition-colors no-underline"
          >
            {t("views.auth.login.forgotPassword")}
          </Link>
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={loginMutation.isPending}
          className="w-full h-12 flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-600/50 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-lg border-none cursor-pointer transition-[background,box-shadow] duration-200 shadow-[0_0_0_0_rgba(99,102,241,0)] hover:shadow-[0_0_24px_rgba(99,102,241,0.2)]"
        >
          {loginMutation.isPending ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <>
              <span>{t("views.auth.login.submit")}</span>
              <ArrowRight size={16} />
            </>
          )}
        </button>

        <SsoChipRow onSsoClick={handleSso} />
      </form>

      {/* Footer */}
      <p className="text-center mt-7 text-xs text-zinc-400">
        {t("views.auth.login.noAccount")}{" "}
        <Link
          to="/auth/register"
          className="text-zinc-100 font-medium hover:text-indigo-400 transition-colors no-underline"
        >
          {t("views.auth.login.registerNow")}
        </Link>
      </p>
    </main>
  );
};

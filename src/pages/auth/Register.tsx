import React, { useState, useCallback } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Mail, Lock, Eye, EyeOff, ArrowRight, Loader2 } from 'lucide-react'
import * as authApi from '@/api/modules/auth'
import { useSafeInput } from '@/hooks/useSafeInput'

export const Register = () => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { sanitize } = useSafeInput()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [agreed, setAgreed] = useState(false)
  const [emailErr, setEmailErr] = useState('')
  const [passwordErr, setPasswordErr] = useState('')
  const [apiErr, setApiErr] = useState('')
  const [loading, setLoading] = useState(false)

  const validate = () => {
    let valid = true

    if (!email) {
      setEmailErr(t('views.auth.register.emailRequired'))
      valid = false
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      setEmailErr(t('views.auth.register.emailInvalid'))
      valid = false
    } else {
      setEmailErr('')
    }

    if (!password) {
      setPasswordErr(t('views.auth.register.passwordRequired'))
      valid = false
    } else if (password.length < 6) {
      setPasswordErr(t('views.auth.register.passwordMin'))
      valid = false
    } else {
      setPasswordErr('')
    }

    return valid
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return

    setLoading(true)
    setApiErr('')

    try {
      const defaultName = email.split('@')[0] || 'User'
      await authApi.register({
        realName: sanitize(defaultName),
        email: sanitize(email),
        password,
        confirmPassword: password,
      })
      navigate('/auth/login', { state: { registered: true } })
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'auth.registrationFailed'
      setApiErr(errorMsg || 'auth.registrationFailed')
    } finally {
      setLoading(false)
    }
  }

  const clearEmailErr = useCallback(() => { if (emailErr) setEmailErr('') }, [emailErr])
  const clearPasswordErr = useCallback(() => { if (passwordErr) setPasswordErr('') }, [passwordErr])

  return (
    <main className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-8 sm:p-10 shadow-[0_30px_70px_-30px_rgba(0,0,0,0.8)]">
      {/* Header */}
      <div className="text-center mb-8">
        <h2 className="font-['Space_Grotesk',system-ui,sans-serif] text-xl font-medium tracking-tight text-zinc-100" style={{ textWrap: 'balance' }}>
          {t('views.auth.register.title')}
        </h2>
        <p className="text-sm text-zinc-400 mt-2">
          {t('views.auth.register.subtitle')}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
        {/* API Error */}
        {apiErr && (
          <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg bg-rose-500/8 border border-rose-500/15 text-rose-400 text-sm" role="alert">
            {t(apiErr)}
          </div>
        )}

        {/* Email */}
        <div>
          <label htmlFor="register-email" className="block text-xs font-medium text-zinc-400 mb-2">
            {t('views.auth.register.email')}
          </label>
          <div className="relative">
            <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none" />
            <input
              id="register-email"
              type="email"
              value={email}
              onChange={(e) => { setEmail(e.target.value); clearEmailErr() }}
              className={`w-full h-11 pl-10 pr-4 bg-[#09090b] text-zinc-100 text-sm rounded-lg border outline-none transition-[border-color,box-shadow] duration-200 placeholder:text-zinc-500 ${emailErr ? 'border-rose-500 focus:border-rose-500 focus:shadow-[0_0_0_2px_rgba(244,63,94,0.2)]' : 'border-zinc-700 focus:border-indigo-500 focus:shadow-[0_0_0_2px_rgba(99,102,241,0.2)]'}`}
              autoComplete="email"
              placeholder={t('views.auth.register.email')}
              aria-invalid={!!emailErr}
              aria-describedby={emailErr ? 'register-email-error' : undefined}
            />
          </div>
          {emailErr && <p id="register-email-error" className="text-xs text-rose-400 mt-1.5" role="alert">{emailErr}</p>}
        </div>

        {/* Password */}
        <div>
          <label htmlFor="register-password" className="block text-xs font-medium text-zinc-400 mb-2">
            {t('views.auth.register.password')}
          </label>
          <div className="relative">
            <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none" />
            <input
              id="register-password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => { setPassword(e.target.value); clearPasswordErr() }}
              className={`w-full h-11 pl-10 pr-11 bg-[#09090b] text-zinc-100 text-sm rounded-lg border outline-none transition-[border-color,box-shadow] duration-200 placeholder:text-zinc-500 ${passwordErr ? 'border-rose-500 focus:border-rose-500 focus:shadow-[0_0_0_2px_rgba(244,63,94,0.2)]' : 'border-zinc-700 focus:border-indigo-500 focus:shadow-[0_0_0_2px_rgba(99,102,241,0.2)]'}`}
              autoComplete="new-password"
              placeholder={t('views.auth.register.password')}
              aria-invalid={!!passwordErr}
              aria-describedby={passwordErr ? 'register-password-error' : undefined}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 transition-colors cursor-pointer bg-transparent border-none p-0"
              aria-label={showPassword ? '隐藏密码' : '显示密码'}
              tabIndex={-1}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {passwordErr && <p id="register-password-error" className="text-xs text-rose-400 mt-1.5" role="alert">{passwordErr}</p>}
        </div>

        {/* Terms */}
        <label className="flex items-start gap-2.5 text-xs text-zinc-400 cursor-pointer select-none -mt-1">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="mt-0.5 w-3.5 h-3.5 rounded border-zinc-600 bg-transparent accent-indigo-500 cursor-pointer shrink-0"
          />
          <span>
            {t('common.agreement')}{' '}
            <span className="text-zinc-300 hover:text-indigo-400 transition-colors cursor-pointer">{t('common.terms')}</span>
            {' '}{t('common.and')}{' '}
            <span className="text-zinc-300 hover:text-indigo-400 transition-colors cursor-pointer">{t('common.privacy')}</span>
          </span>
        </label>

        {/* Submit */}
        <button
          type="submit"
          disabled={loading}
          className="w-full h-12 flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-600/50 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-lg border-none cursor-pointer transition-[background,box-shadow] duration-200 shadow-[0_0_0_0_rgba(99,102,241,0)] hover:shadow-[0_0_24px_rgba(99,102,241,0.2)]"
        >
          {loading ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <>
              <span>{t('views.auth.register.submit')}</span>
              <ArrowRight size={16} />
            </>
          )}
        </button>
      </form>

      {/* Footer */}
      <p className="text-center mt-7 text-xs text-zinc-500">
        {t('views.auth.register.hasAccount')}{' '}
        <Link to="/auth/login" className="text-zinc-100 font-medium hover:text-indigo-400 transition-colors no-underline">
          {t('views.auth.register.loginNow')}
        </Link>
      </p>
    </main>
  )
}

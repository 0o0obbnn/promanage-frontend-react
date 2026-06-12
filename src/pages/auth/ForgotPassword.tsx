import React, { useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Mail, ArrowRight, Loader2, CheckCircle, ArrowLeft } from 'lucide-react'
import * as authApi from '@/api/modules/auth'
import { useSafeInput } from '@/hooks/useSafeInput'

export const ForgotPassword = () => {
  const { t } = useTranslation()
  const { sanitize } = useSafeInput()

  const [email, setEmail] = useState('')
  const [emailErr, setEmailErr] = useState('')
  const [apiErr, setApiErr] = useState('')
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)

  const validate = () => {
    if (!email) {
      setEmailErr(t('views.auth.forgotPassword.emailRequired'))
      return false
    }
    if (!/\S+@\S+\.\S+/.test(email)) {
      setEmailErr(t('views.auth.forgotPassword.emailInvalid'))
      return false
    }
    setEmailErr('')
    return true
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return

    setLoading(true)
    setApiErr('')

    try {
      await authApi.requestPasswordReset({ email: sanitize(email) })
      setSuccess(true)
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'auth.resetRequestFailed'
      setApiErr(errorMsg || 'auth.resetRequestFailed')
    } finally {
      setLoading(false)
    }
  }

  const clearEmailErr = useCallback(() => { if (emailErr) setEmailErr('') }, [emailErr])

  return (
    <main className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-8 sm:p-10 shadow-[0_30px_70px_-30px_rgba(0,0,0,0.8)]">
      {/* Header */}
      <div className="text-center mb-8">
        <h2 className="font-['Space_Grotesk',system-ui,sans-serif] text-xl font-medium tracking-tight text-zinc-100" style={{ textWrap: 'balance' }}>
          {t('views.auth.forgotPassword.title')}
        </h2>
        <p className="text-sm text-zinc-400 mt-2">
          {t('views.auth.forgotPassword.subtitle')}
        </p>
      </div>

      {success ? (
        /* Success state */
        <div className="flex flex-col items-center text-center gap-4 py-4">
          <div className="w-12 h-12 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
            <CheckCircle size={24} className="text-emerald-400" />
          </div>
          <p className="text-sm text-zinc-300 leading-relaxed">
            {t('views.auth.forgotPassword.sendSuccess')}
          </p>
          <Link
            to="/auth/login"
            className="mt-2 w-full h-12 flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold rounded-lg border-none cursor-pointer transition-[background,box-shadow] duration-200 shadow-[0_0_0_0_rgba(99,102,241,0)] hover:shadow-[0_0_24px_rgba(99,102,241,0.2)] no-underline"
          >
            <ArrowLeft size={16} />
            <span>{t('views.auth.forgotPassword.backToLogin')}</span>
          </Link>
        </div>
      ) : (
        /* Form state */
        <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
          {/* API Error */}
          {apiErr && (
            <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg bg-rose-500/8 border border-rose-500/15 text-rose-400 text-sm" role="alert">
              {t(apiErr)}
            </div>
          )}

          {/* Email */}
          <div>
            <label htmlFor="forgot-email" className="block text-xs font-medium text-zinc-400 mb-2">
              {t('views.auth.forgotPassword.email')}
            </label>
            <div className="relative">
              <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none" />
              <input
                id="forgot-email"
                type="email"
                value={email}
                onChange={(e) => { setEmail(e.target.value); clearEmailErr() }}
                className={`w-full h-11 pl-10 pr-4 bg-[#09090b] text-zinc-100 text-sm rounded-lg border outline-none transition-[border-color,box-shadow] duration-200 placeholder:text-zinc-500 ${emailErr ? 'border-rose-500 focus:border-rose-500 focus:shadow-[0_0_0_2px_rgba(244,63,94,0.2)]' : 'border-zinc-700 focus:border-indigo-500 focus:shadow-[0_0_0_2px_rgba(99,102,241,0.2)]'}`}
                autoComplete="email"
                placeholder={t('views.auth.forgotPassword.email')}
                aria-invalid={!!emailErr}
                aria-describedby={emailErr ? 'forgot-email-error' : undefined}
              />
            </div>
            {emailErr && <p id="forgot-email-error" className="text-xs text-rose-400 mt-1.5" role="alert">{emailErr}</p>}
          </div>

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
                <span>{t('views.auth.forgotPassword.submit')}</span>
                <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>
      )}

      {/* Footer */}
      <p className="text-center mt-7 text-xs text-zinc-500">
        <Link to="/auth/login" className="text-zinc-100 font-medium hover:text-indigo-400 transition-colors no-underline">
          {t('views.auth.forgotPassword.backToLogin')}
        </Link>
      </p>
    </main>
  )
}

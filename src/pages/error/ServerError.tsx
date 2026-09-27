import { Link } from 'react-router-dom'
import { ServerCrash } from 'lucide-react'
import { useTranslation } from 'react-i18next'

export function ServerErrorPage() {
  const { t } = useTranslation()
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-zinc-950 text-zinc-100">
      <ServerCrash size={48} className="text-amber-400" />
      <h1 className="text-3xl font-bold font-mono text-amber-400">500</h1>
      <p className="text-zinc-400 text-sm">{t('views.errorPages.serverError')}</p>
      <div className="flex items-center gap-2 mt-2">
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium transition-colors"
        >
          {t('views.errorPages.retry')}
        </button>
        <Link
          to="/dashboard"
          className="px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 text-xs font-medium transition-colors"
        >
          {t('views.errorPages.backToDashboard')}
        </Link>
      </div>
    </div>
  )
}

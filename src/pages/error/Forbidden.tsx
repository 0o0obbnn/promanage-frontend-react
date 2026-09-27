import { Link } from 'react-router-dom'
import { ShieldX } from 'lucide-react'
import { useTranslation } from 'react-i18next'

export function ForbiddenPage() {
  const { t } = useTranslation()
  return (
    <div className="flex flex-col items-center justify-center min-h-[50vh] gap-4 text-zinc-100">
      <ShieldX size={48} className="text-rose-400" />
      <h1 className="text-2xl font-bold text-indigo-400">{t('views.errorPages.forbidden')}</h1>
      <p className="text-zinc-400 text-xs">{t('views.errorPages.forbiddenDesc')}</p>
      <Link
        to="/dashboard"
        className="mt-2 px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 text-xs font-medium transition-colors"
      >
        {t('views.errorPages.backToDashboard')}
      </Link>
    </div>
  )
}

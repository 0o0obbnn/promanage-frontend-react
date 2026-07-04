import { Link } from 'react-router-dom'
import { ServerCrash } from 'lucide-react'

export function ServerErrorPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-zinc-950 text-zinc-100">
      <ServerCrash size={48} className="text-amber-400" />
      <h1 className="text-3xl font-bold font-mono text-amber-400">500</h1>
      <p className="text-zinc-400 text-sm">服务器开小差了，请稍后重试</p>
      <Link
        to="/dashboard"
        className="mt-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium transition-colors"
      >
        返回工作台
      </Link>
    </div>
  )
}

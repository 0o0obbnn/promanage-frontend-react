import { Link } from 'react-router-dom'
import { Compass } from 'lucide-react'

export function NotFoundPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-zinc-950 text-zinc-100">
      <Compass size={48} className="text-indigo-400" />
      <h1 className="text-3xl font-bold font-mono text-indigo-400">404</h1>
      <p className="text-zinc-400 text-sm">页面不存在或已被移除</p>
      <Link
        to="/dashboard"
        className="mt-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium transition-colors"
      >
        返回工作台
      </Link>
    </div>
  )
}

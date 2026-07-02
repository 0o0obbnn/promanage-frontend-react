import { Link } from 'react-router-dom'
import { ShieldX } from 'lucide-react'

export function ForbiddenPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[50vh] gap-4 text-zinc-100">
      <ShieldX size={48} className="text-rose-400" />
      <h1 className="text-2xl font-bold font-mono text-indigo-400">403 // FORBIDDEN</h1>
      <p className="text-zinc-500 text-xs font-mono">ACCESS_DENIED: INSUFFICIENT_PERMISSIONS</p>
      <p className="text-zinc-600 text-xs">您没有访问该页面的权限，请联系管理员</p>
      <Link
        to="/dashboard"
        className="mt-2 px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 text-xs font-medium transition-colors"
      >
        返回工作台
      </Link>
    </div>
  )
}

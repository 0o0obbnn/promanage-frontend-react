/**
 * 审计日志（M3-05f 增强版）。
 * 只读查询/筛选，接真实 /api/v1/admin/audit-logs，按 audit: 权限码守卫。
 * 新增：时间范围筛选、详情抽屉、异常高亮。
 */
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Search, X, Clock, User, Activity, Database, Eye } from 'lucide-react'
import { systemApi } from '@/api/modules/system'
import type { AuditLogItem } from '@/api/modules/system'
import { usePagination } from '@/lib/pagination'
import { Pagination } from '@/components/common/Pagination'
import { Input } from '@/components/ui/input'


// 操作类型英文码 → 中文映射（未知码原样回退）
const ACTION_LABELS: Record<string, string> = {
  CREATE: '创建',
  UPDATE: '更新',
  DELETE: '删除',
  LOGIN: '登录',
  LOGOUT: '登出',
  READ: '查看',
  EXPORT: '导出',
  IMPORT: '导入',
  APPROVE: '审批',
  REJECT: '驳回',
  SUBMIT: '提交',
  ASSIGN: '分配',
  TRANSFER: '转派',
  CLOSE: '关闭',
  REOPEN: '重新打开',
}

const actionLabel = (action?: string) =>
  action && ACTION_LABELS[action] ? ACTION_LABELS[action] : (action ?? '-')


// 审计详情抽屉
function AuditDetailDrawer({ log, onClose }: { log: AuditLogItem | null; onClose: () => void }) {
  if (!log) return null

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative w-full max-w-md bg-zinc-950 border-l border-zinc-800 overflow-y-auto">
        <div className="sticky top-0 bg-zinc-950 border-b border-zinc-800 px-4 py-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-zinc-100">审计详情</h3>
          <button onClick={onClose} className="w-7 h-7 rounded hover:bg-zinc-800 text-zinc-400 inline-flex items-center justify-center">
            <X size={16} />
          </button>
        </div>
        <div className="p-4 space-y-4">
          {/* 操作摘要 */}
          <div className="space-y-2">
            <h4 className="text-xs font-medium text-zinc-400 flex items-center gap-2">
              <Activity size={12} />
              操作摘要
            </h4>
            <div className="bg-zinc-900/40 border border-zinc-800 rounded-lg p-3 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-zinc-400">时间</span>
                <span className="text-zinc-200 font-mono">{log.createdAt ?? '-'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">操作人</span>
                <span className="text-zinc-200">{log.actorName ?? '-'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">操作</span>
                <span className="text-zinc-200 font-mono">{actionLabel(log.action)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">资源</span>
                <span className="text-zinc-200 font-mono">{log.resourceType}:{log.resourceId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">结果</span>
                <span className={log.result === 'FAILED' ? 'text-rose-400' : 'text-emerald-400'}>
                  {log.result === 'FAILED' ? '失败' : '成功'}
                </span>
              </div>
            </div>
          </div>

          {/* 变更对比 */}
          {log.beforeJson && log.afterJson && (
            <div className="space-y-2">
              <h4 className="text-xs font-medium text-zinc-400 flex items-center gap-2">
                <Database size={12} />
                变更对比
              </h4>
              <div className="bg-zinc-900/40 border border-zinc-800 rounded-lg overflow-hidden">
                <table className="w-full text-xs">
                  <thead className="bg-zinc-900/60 text-zinc-400">
                    <tr>
                      <th className="text-left py-2 px-3 font-medium">字段</th>
                      <th className="text-left py-2 px-3 font-medium">旧值</th>
                      <th className="text-left py-2 px-3 font-medium">新值</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.keys(log.beforeJson).map(key => (
                      <tr key={key} className="border-t border-zinc-800/60">
                        <td className="py-2 px-3 text-zinc-400 font-mono">{key}</td>
                        <td className="py-2 px-3 text-zinc-400">{JSON.stringify(log.beforeJson[key])}</td>
                        <td className="py-2 px-3 text-zinc-200">{JSON.stringify(log.afterJson[key])}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 请求信息 */}
          <div className="space-y-2">
            <h4 className="text-xs font-medium text-zinc-400 flex items-center gap-2">
              <Clock size={12} />
              请求信息
            </h4>
            <div className="bg-zinc-900/40 border border-zinc-800 rounded-lg p-3 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-zinc-400">IP</span>
                <span className="text-zinc-200 font-mono">{log.ipAddress ?? '-'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">UA</span>
                <span className="text-zinc-200 font-mono truncate max-w-48">{log.userAgent ?? '-'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">TraceId</span>
                <span className="text-zinc-200 font-mono">{log.traceId ?? '-'}</span>
              </div>
            </div>
          </div>

          {/* 关联对象 */}
          <div className="space-y-2">
            <h4 className="text-xs font-medium text-zinc-400 flex items-center gap-2">
              <User size={12} />
              关联对象
            </h4>
            <div className="flex gap-2 flex-wrap">
              {log.resourceType && log.resourceId && (
                <button className="px-2 py-1 rounded text-xs bg-zinc-800 text-zinc-300 hover:bg-zinc-700 transition-colors">
                  查看{log.resourceType} {log.resourceId}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export function AdminAuditLogs() {
  const { page, pageSize, setPage } = usePagination(20)
  const [actorName, setActorName] = useState('')
  const [action, setAction] = useState('')
  const [resourceType, setResourceType] = useState('')
  const [timeRange, setTimeRange] = useState<string>('')
  const [selectedLog, setSelectedLog] = useState<AuditLogItem | null>(null)

  // 计算时间范围
  const getTimeRange = () => {
    const now = new Date()
    let startAt: string | undefined
    let endAt: string | undefined

    switch (timeRange) {
      case 'today':
        startAt = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString()
        break
      case '7d':
        startAt = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString()
        break
      case '30d':
        startAt = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString()
        break
    }

    return { startAt, endAt }
  }

  const { startAt, endAt } = getTimeRange()

  const { data, isLoading } = useQuery({
    queryKey: ['admin-audit-logs', { page, pageSize, actorName, action, resourceType, startAt, endAt }],
    queryFn: () => systemApi.getAuditLogs({
      page,
      pageSize,
      actorName: actorName || undefined,
      action: action || undefined,
      resourceType: resourceType || undefined,
      startAt,
      endAt,
    }),
  })

  const list = data?.list ?? []

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-semibold text-zinc-100">审计日志</h1>
        <p className="text-xs text-zinc-400 mt-0.5">查询系统操作审计记录（只读）</p>
      </div>

      {/* 筛选面板 */}
      <div className="bg-zinc-900/40 border border-zinc-800 rounded-xl p-4 space-y-3">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400" />
            <Input
              value={actorName}
              onChange={(e) => { setActorName(e.target.value); setPage(1) }}
              placeholder="操作人"
              className="pl-8 h-8 w-40 bg-zinc-900 border-zinc-800 text-xs"
            />
          </div>
          <Input
            value={action}
            onChange={(e) => { setAction(e.target.value); setPage(1) }}
            placeholder="操作类型"
            className="h-8 w-40 bg-zinc-900 border-zinc-800 text-xs"
          />
          <select
            value={resourceType}
            onChange={(e) => { setResourceType(e.target.value); setPage(1) }}
            className="h-8 px-2 bg-zinc-900 border border-zinc-800 rounded text-xs text-zinc-300"
          >
            <option value="">全部资源</option>
            <option value="USER">用户</option>
            <option value="ROLE">角色</option>
            <option value="PROJECT">项目</option>
            <option value="DOCUMENT">文档</option>
            <option value="CHANGE">变更</option>
            <option value="TASK">任务</option>
          </select>
          <div className="flex gap-1">
            {[
              { value: '', label: '全部' },
              { value: 'today', label: '今日' },
              { value: '7d', label: '7日' },
              { value: '30d', label: '30日' },
            ].map(option => (
              <button
                key={option.value}
                onClick={() => { setTimeRange(option.value); setPage(1) }}
                className={`px-2 py-1 rounded text-xs ${
                  timeRange === option.value
                    ? 'bg-indigo-600 text-white'
                    : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
        {(actorName || action || resourceType || timeRange) && (
          <button
            onClick={() => { setActorName(''); setAction(''); setResourceType(''); setTimeRange(''); setPage(1) }}
            className="text-xs text-zinc-400 hover:text-zinc-300 transition-colors"
          >
            清空筛选
          </button>
        )}
      </div>

      <div className="bg-zinc-900/40 border border-zinc-800 rounded-xl overflow-hidden">
        <table className="w-full text-xs">
          <thead className="bg-zinc-900/60 text-zinc-400 font-mono">
            <tr>
              <th className="text-left py-3 px-4 font-medium">时间</th>
              <th className="text-left py-3 px-4 font-medium">操作人</th>
              <th className="text-left py-3 px-4 font-medium">操作</th>
              <th className="text-left py-3 px-4 font-medium">资源</th>
              <th className="text-left py-3 px-4 font-medium">结果</th>
              <th className="text-left py-3 px-4 font-medium">IP</th>
              <th className="text-right py-3 px-4 font-medium">详情</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={7} className="text-center py-10 text-zinc-400">加载中...</td></tr>
            ) : list.length === 0 ? (
              <tr><td colSpan={7} className="text-center py-10 text-zinc-400">暂无审计记录</td></tr>
            ) : (
              list.map((log: AuditLogItem) => (
                <tr
                  key={log.id}
                  className={`border-t border-zinc-800/60 hover:bg-zinc-900/40 cursor-pointer ${
                    log.result === 'FAILED' ? 'bg-rose-500/5' : ''
                  }`}
                  onClick={() => setSelectedLog(log)}
                >
                  <td className="py-2.5 px-4 text-zinc-400 font-mono whitespace-nowrap">{log.createdAt ?? '-'}</td>
                  <td className="py-2.5 px-4 text-zinc-200">{log.actorName ?? '-'}</td>
                  <td className="py-2.5 px-4 text-zinc-300 font-mono">{actionLabel(log.action)}</td>
                  <td className="py-2.5 px-4 text-zinc-400 font-mono">{log.resourceType}:{log.resourceId}</td>
                  <td className="py-2.5 px-4">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-medium ${log.result === 'FAILED' ? 'bg-rose-500/10 text-rose-400' : 'bg-emerald-500/10 text-emerald-400'}`}>
                      {log.result === 'FAILED' ? '失败' : '成功'}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-zinc-400 font-mono">{log.ipAddress ?? '-'}</td>
                  <td className="py-2.5 px-4 text-right">
                    <button
                      onClick={(e) => { e.stopPropagation(); setSelectedLog(log) }}
                      className="w-7 h-7 rounded border border-zinc-800 hover:border-indigo-500/40 hover:text-indigo-400 text-zinc-400 inline-flex items-center justify-center transition-colors"
                    >
                      <Eye size={12} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Pagination
        total={data?.total ?? 0}
        page={page}
        pageSize={pageSize}
        totalPages={data?.totalPages}
        onPrev={() => setPage(p => p - 1)}
        onNext={() => setPage(p => p + 1)}
      />

      {/* 审计详情抽屉 */}
      <AuditDetailDrawer log={selectedLog} onClose={() => setSelectedLog(null)} />
    </div>
  )
}

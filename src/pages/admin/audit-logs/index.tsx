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
import { useTranslation } from 'react-i18next'


// 操作类型英文码 → i18n key 后缀映射（未知码原样回退）
const ACTION_KEYS: Record<string, string> = {
  CREATE: 'actionCreate',
  UPDATE: 'actionUpdate',
  DELETE: 'actionDelete',
  LOGIN: 'actionLogin',
  LOGOUT: 'actionLogout',
  READ: 'actionRead',
  EXPORT: 'actionExport',
  IMPORT: 'actionImport',
  APPROVE: 'actionApprove',
  REJECT: 'actionReject',
  SUBMIT: 'actionSubmit',
  ASSIGN: 'actionAssign',
  TRANSFER: 'actionTransfer',
  CLOSE: 'actionClose',
  REOPEN: 'actionReopen',
}


// 审计详情抽屉
function AuditDetailDrawer({ log, onClose }: { log: AuditLogItem | null; onClose: () => void }) {
  const { t } = useTranslation()
  const logId = log?.id
  // 列表接口不返回 beforeJson/afterJson，差异对比需按详情接口取
  const { data: detail } = useQuery({
    queryKey: ['admin-audit-log-detail', logId],
    queryFn: async () => {
      if (logId == null) throw new Error('audit log not selected')
      return systemApi.getAuditLogDetail(logId)
    },
    enabled: logId != null,
  })
  if (!log) return null

  const beforeJson = detail?.beforeJson ?? null
  const afterJson = detail?.afterJson ?? null

  const actionLabel = (action?: string) => {
    if (!action) return '-'
    const key = ACTION_KEYS[action]
    return key ? t(`views.admin.auditLogs.${key}`) : action
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative w-full max-w-md bg-zinc-950 border-l border-zinc-800 overflow-y-auto">
        <div className="sticky top-0 bg-zinc-950 border-b border-zinc-800 px-4 py-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-zinc-100">{t('views.admin.auditLogs.drawerTitle')}</h3>
          <button onClick={onClose} className="w-7 h-7 rounded hover:bg-zinc-800 text-zinc-400 inline-flex items-center justify-center">
            <X size={16} />
          </button>
        </div>
        <div className="p-4 space-y-4">
          {/* 操作摘要 */}
          <div className="space-y-2">
            <h4 className="text-xs font-medium text-zinc-400 flex items-center gap-2">
              <Activity size={12} />
              {t('views.admin.auditLogs.summaryTitle')}
            </h4>
            <div className="bg-zinc-900/40 border border-zinc-800 rounded-lg p-3 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-zinc-400">{t('views.admin.auditLogs.summaryTime')}</span>
                <span className="text-zinc-200 font-mono">{log.createdAt ?? '-'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">{t('views.admin.auditLogs.summaryActor')}</span>
                <span className="text-zinc-200">{log.actorName ?? '-'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">{t('views.admin.auditLogs.summaryAction')}</span>
                <span className="text-zinc-200 font-mono">{actionLabel(log.action)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">{t('views.admin.auditLogs.summaryResource')}</span>
                <span className="text-zinc-200 font-mono">{log.resourceType}:{log.resourceId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">{t('views.admin.auditLogs.summaryResult')}</span>
                <span className={log.result === 'FAILED' ? 'text-rose-400' : 'text-emerald-400'}>
                  {log.result === 'FAILED' ? t('views.admin.auditLogs.resultFailed') : t('views.admin.auditLogs.resultSuccess')}
                </span>
              </div>
            </div>
          </div>

          {/* 变更对比 */}
          {beforeJson && afterJson && (
            <div className="space-y-2">
              <h4 className="text-xs font-medium text-zinc-400 flex items-center gap-2">
                <Database size={12} />
                {t('views.admin.auditLogs.diffTitle')}
              </h4>
              <div className="bg-zinc-900/40 border border-zinc-800 rounded-lg overflow-hidden">
                <table className="w-full text-xs">
                  <thead className="bg-zinc-900/60 text-zinc-400">
                    <tr>
                      <th className="text-left py-2 px-3 font-medium">{t('views.admin.auditLogs.diffField')}</th>
                      <th className="text-left py-2 px-3 font-medium">{t('views.admin.auditLogs.diffOld')}</th>
                      <th className="text-left py-2 px-3 font-medium">{t('views.admin.auditLogs.diffNew')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.keys(beforeJson).map(key => (
                      <tr key={key} className="border-t border-zinc-800/60">
                        <td className="py-2 px-3 text-zinc-400 font-mono">{key}</td>
                        <td className="py-2 px-3 text-zinc-400">{JSON.stringify(beforeJson[key])}</td>
                        <td className="py-2 px-3 text-zinc-200">{JSON.stringify(afterJson[key])}</td>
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
              {t('views.admin.auditLogs.requestInfoTitle')}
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
              {t('views.admin.auditLogs.relatedObjectTitle')}
            </h4>
            <div className="flex gap-2 flex-wrap">
              {log.resourceType && log.resourceId && (
                <button className="px-2 py-1 rounded text-xs bg-zinc-800 text-zinc-300 hover:bg-zinc-700 transition-colors">
                  {t('views.admin.auditLogs.viewResource', { type: log.resourceType, id: log.resourceId })}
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
  const { t } = useTranslation()
  const { page, pageSize, setPage } = usePagination(20)
  const [actorName, setActorName] = useState('')
  const [action, setAction] = useState('')
  const [resourceType, setResourceType] = useState('')
  const [timeRange, setTimeRange] = useState<string>('')
  const [selectedLog, setSelectedLog] = useState<AuditLogItem | null>(null)

  const actionLabel = (action?: string) => {
    if (!action) return '-'
    const key = ACTION_KEYS[action]
    return key ? t(`views.admin.auditLogs.${key}`) : action
  }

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
        <h1 className="text-lg font-semibold text-zinc-100">{t('views.admin.auditLogs.title')}</h1>
        <p className="text-xs text-zinc-400 mt-0.5">{t('views.admin.auditLogs.subtitle')}</p>
      </div>

      {/* 筛选面板 */}
      <div className="bg-zinc-900/40 border border-zinc-800 rounded-xl p-4 space-y-3">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400" />
            <Input
              value={actorName}
              onChange={(e) => { setActorName(e.target.value); setPage(1) }}
              placeholder={t('views.admin.auditLogs.placeholderActor')}
              className="pl-8 h-8 w-40 bg-zinc-900 border-zinc-800 text-xs"
            />
          </div>
          <Input
            value={action}
            onChange={(e) => { setAction(e.target.value); setPage(1) }}
            placeholder={t('views.admin.auditLogs.placeholderAction')}
            className="h-8 w-40 bg-zinc-900 border-zinc-800 text-xs"
          />
          <select
            value={resourceType}
            onChange={(e) => { setResourceType(e.target.value); setPage(1) }}
            className="h-8 px-2 bg-zinc-900 border border-zinc-800 rounded text-xs text-zinc-300"
          >
            <option value="">{t('views.admin.auditLogs.allResources')}</option>
            <option value="USER">{t('views.admin.auditLogs.resourceUser')}</option>
            <option value="ROLE">{t('views.admin.auditLogs.resourceRole')}</option>
            <option value="PROJECT">{t('views.admin.auditLogs.resourceProject')}</option>
            <option value="DOCUMENT">{t('views.admin.auditLogs.resourceDocument')}</option>
            <option value="CHANGE">{t('views.admin.auditLogs.resourceChange')}</option>
            <option value="TASK">{t('views.admin.auditLogs.resourceTask')}</option>
          </select>
          <div className="flex gap-1">
            {[
              { value: '', label: t('views.admin.auditLogs.timeAll') },
              { value: 'today', label: t('views.admin.auditLogs.timeToday') },
              { value: '7d', label: t('views.admin.auditLogs.time7d') },
              { value: '30d', label: t('views.admin.auditLogs.time30d') },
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
            {t('views.admin.auditLogs.clearFilters')}
          </button>
        )}
      </div>

      <div className="bg-zinc-900/40 border border-zinc-800 rounded-xl overflow-hidden">
        <table className="w-full text-xs">
          <thead className="bg-zinc-900/60 text-zinc-400 font-mono">
            <tr>
              <th className="text-left py-3 px-4 font-medium">{t('views.admin.auditLogs.colTime')}</th>
              <th className="text-left py-3 px-4 font-medium">{t('views.admin.auditLogs.colActor')}</th>
              <th className="text-left py-3 px-4 font-medium">{t('views.admin.auditLogs.colAction')}</th>
              <th className="text-left py-3 px-4 font-medium">{t('views.admin.auditLogs.colResource')}</th>
              <th className="text-left py-3 px-4 font-medium">{t('views.admin.auditLogs.colResult')}</th>
              <th className="text-left py-3 px-4 font-medium">{t('views.admin.auditLogs.colIp')}</th>
              <th className="text-right py-3 px-4 font-medium">{t('views.admin.auditLogs.colDetail')}</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={7} className="text-center py-10 text-zinc-400">{t('views.admin.auditLogs.loading')}</td></tr>
            ) : list.length === 0 ? (
              <tr><td colSpan={7} className="text-center py-10 text-zinc-400">{t('views.admin.auditLogs.empty')}</td></tr>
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
                      {log.result === 'FAILED' ? t('views.admin.auditLogs.resultFailed') : t('views.admin.auditLogs.resultSuccess')}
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

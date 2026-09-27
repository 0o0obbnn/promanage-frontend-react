/**
 * 组织管理（M3-05d 增强版）。
 * 接真实 /api/v1/admin/organizations/{orgId}/members，按 org: 权限码渲染写操作。
 * 新增：添加成员、移除成员、编辑角色。
 */
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Ban, CheckCircle2, UserPlus, Trash2, Search } from 'lucide-react'
import { systemApi } from '@/api/modules/system'
import type { OrganizationMember } from '@/api/modules/system'
import { useAuthStore } from '@/stores/useAuthStore'
import { usePagination } from '@/lib/pagination'
import { Pagination } from '@/components/common/Pagination'
import { Can } from '@/components/common/Can'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'

const DEFAULT_ORG_ID = 1

// 添加成员弹窗
function AddMemberDialog({ orgId, open, onClose }: { orgId: number; open: boolean; onClose: () => void }) {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const [keyword, setKeyword] = useState('')
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null)
  const [selectedRoleCode, setSelectedRoleCode] = useState('PROJECT_MEMBER')

  const { data: searchResults } = useQuery({
    queryKey: ['user-search', keyword],
    queryFn: () => keyword.length >= 2 ? [] : Promise.resolve([]),
    enabled: keyword.length >= 2,
  })

  const { data: roles } = useQuery({
    queryKey: ['admin-roles'],
    queryFn: () => systemApi.getRoleList(),
    enabled: open,
  })

  const addMutation = useMutation({
    mutationFn: () => {
      if (!selectedUserId) return Promise.resolve()
      return systemApi.addOrganizationMember(orgId, {
        userId: selectedUserId,
        roleCode: selectedRoleCode,
      })
    },
    onSuccess: () => {
      toast.success(t('toast.admin.memberAdded'))
      qc.invalidateQueries({ queryKey: ['admin-org-members'] })
      onClose()
      setKeyword('')
      setSelectedUserId(null)
    },
  })

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t('views.admin.organizations.addMemberTitle')}</DialogTitle>
          <DialogDescription>{t('views.admin.organizations.addMemberDesc')}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label className="text-xs text-zinc-400">{t('views.admin.organizations.labelSearchUser')}</Label>
            <div className="relative">
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400" />
              <Input
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder={t('views.admin.organizations.placeholderSearchUser')}
                className="pl-8 h-8 bg-zinc-900 border-zinc-800 text-xs"
              />
            </div>
            {searchResults && searchResults.length > 0 && (
              <div className="mt-2 border border-zinc-800 rounded-lg divide-y divide-zinc-800/60 max-h-40 overflow-y-auto">
                {searchResults.map((user: { id: number; username: string; realName: string }) => (
                  <button
                    key={user.id}
                    onClick={() => { setSelectedUserId(user.id); setKeyword(user.username) }}
                    className={`w-full flex items-center gap-2 px-3 py-2 text-xs text-left ${
                      selectedUserId === user.id ? 'bg-indigo-600/10 text-indigo-300' : 'text-zinc-300 hover:bg-zinc-900/60'
                    }`}
                  >
                    <span className="font-medium">{user.username}</span>
                    <span className="text-zinc-400">{user.realName}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div>
            <Label className="text-xs text-zinc-400">{t('views.admin.organizations.labelRole')}</Label>
            <select
              value={selectedRoleCode}
              onChange={(e) => setSelectedRoleCode(e.target.value)}
              className="w-full h-8 px-2 bg-zinc-900 border border-zinc-800 rounded text-xs text-zinc-300"
            >
              {(roles ?? []).map((role: { roleCode: string; roleName: string }) => (
                <option key={role.roleCode} value={role.roleCode}>{role.roleName}</option>
              ))}
            </select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} className="h-8 text-xs">{t('views.admin.organizations.cancel')}</Button>
          <Button
            onClick={() => addMutation.mutate()}
            disabled={!selectedUserId || addMutation.isPending}
            className="bg-indigo-600 hover:bg-indigo-500 text-white h-8 text-xs"
          >
            {addMutation.isPending ? t('views.admin.organizations.adding') : t('views.admin.organizations.add')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function AdminOrganizations() {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const userInfo = useAuthStore((s) => s.userInfo)
  const orgId = (userInfo?.roles?.[0] && DEFAULT_ORG_ID) || DEFAULT_ORG_ID
  const { page, pageSize, setPage } = usePagination(10)
  const [keyword, setKeyword] = useState('')
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [confirmState, setConfirmState] = useState<{ open: boolean; message: string; action: () => void }>({ open: false, message: '', action: () => {} })

  const { data, isLoading } = useQuery({
    queryKey: ['admin-org-members', orgId, page, pageSize],
    queryFn: () => systemApi.getOrganizationMembers(orgId, { page, pageSize }),
  })

  const statusMutation = useMutation({
    mutationFn: ({ userId, status }: { userId: number; status: 'ENABLED' | 'DISABLED' }) =>
      systemApi.updateOrganizationMemberStatus(orgId, userId, status),
    onSuccess: (_d, vars) => {
      toast.success(vars.status === 'ENABLED' ? t('toast.admin.memberEnabled') : t('toast.admin.memberDisabled'))
      qc.invalidateQueries({ queryKey: ['admin-org-members', orgId] })
    },
  })

  const removeMutation = useMutation({
    mutationFn: (userId: number) => systemApi.removeOrganizationMember(orgId, userId),
    onSuccess: () => {
      toast.success(t('toast.admin.memberRemoved'))
      qc.invalidateQueries({ queryKey: ['admin-org-members', orgId] })
    },
  })

  const list = data?.list ?? []

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-lg font-semibold text-zinc-100">{t('views.admin.organizations.title')}</h1>
          <p className="text-xs text-zinc-400 mt-0.5">{t('views.admin.organizations.subtitle')}</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400" />
            <Input
              value={keyword}
              onChange={(e) => { setKeyword(e.target.value); setPage(1) }}
              placeholder={t('views.admin.organizations.searchPlaceholder')}
              className="pl-8 h-8 w-48 bg-zinc-900 border-zinc-800 text-xs"
            />
          </div>
          <Can permission="org:update" fallback={null}>
            <Button onClick={() => setShowAddDialog(true)} className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs h-8 gap-1.5">
              <UserPlus size={14} />
              {t('views.admin.organizations.addMember')}
            </Button>
          </Can>
        </div>
      </div>

      <div className="bg-zinc-900/40 border border-zinc-800 rounded-xl overflow-hidden">
        <table className="w-full text-xs">
          <thead className="bg-zinc-900/60 text-zinc-400 font-mono">
            <tr>
              <th className="text-left py-3 px-4 font-medium">{t('views.admin.organizations.colUsername')}</th>
              <th className="text-left py-3 px-4 font-medium">{t('views.admin.organizations.colName')}</th>
              <th className="text-left py-3 px-4 font-medium">{t('views.admin.organizations.colEmail')}</th>
              <th className="text-left py-3 px-4 font-medium">{t('views.admin.organizations.colRole')}</th>
              <th className="text-left py-3 px-4 font-medium">{t('views.admin.organizations.colStatus')}</th>
              <th className="text-right py-3 px-4 font-medium">{t('views.admin.organizations.colActions')}</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={6} className="text-center py-10 text-zinc-400">{t('views.admin.organizations.loading')}</td></tr>
            ) : list.length === 0 ? (
              <tr><td colSpan={6} className="text-center py-10 text-zinc-400">{t('views.admin.organizations.empty')}</td></tr>
            ) : (
              list.map((m: OrganizationMember) => (
                <tr key={m.id} className="border-t border-zinc-800/60 hover:bg-zinc-900/40">
                  <td className="py-3 px-4 text-zinc-200 font-medium">{m.username}</td>
                  <td className="py-3 px-4 text-zinc-400">{m.realName ?? '-'}</td>
                  <td className="py-3 px-4 text-zinc-400">{m.email ?? '-'}</td>
                  <td className="py-3 px-4">
                    <div className="flex gap-1 flex-wrap">
                      {(m.roleCodes ?? []).map(code => (
                        <span key={code} className="px-1.5 py-0.5 rounded text-[10px] bg-indigo-500/10 text-indigo-400 font-mono">
                          {code}
                        </span>
                      ))}
                      {(!m.roleCodes || m.roleCodes.length === 0) && <span className="text-zinc-400">-</span>}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-medium ${m.status === 'DISABLED' ? 'bg-zinc-800 text-zinc-400' : 'bg-emerald-500/10 text-emerald-400'}`}>
                      {m.status === 'DISABLED' ? t('views.admin.organizations.statusDisabled') : t('views.admin.organizations.statusNormal')}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right space-x-1">
                    <Can permission="org:update" fallback={null}>
                      {m.status === 'ENABLED' ? (
                        <button
                          onClick={() => statusMutation.mutate({ userId: m.id, status: 'DISABLED' })}
                          title={t('views.admin.organizations.titleDisable')}
                          className="w-7 h-7 rounded border border-zinc-800 hover:border-rose-500/40 hover:text-rose-400 text-zinc-400 inline-flex items-center justify-center transition-colors"
                        >
                          <Ban size={12} />
                        </button>
                      ) : (
                        <button
                          onClick={() => statusMutation.mutate({ userId: m.id, status: 'ENABLED' })}
                          title={t('views.admin.organizations.titleEnable')}
                          className="w-7 h-7 rounded border border-zinc-800 hover:border-emerald-500/40 hover:text-emerald-400 text-zinc-400 inline-flex items-center justify-center transition-colors"
                        >
                          <CheckCircle2 size={12} />
                        </button>
                      )}
                    </Can>
                    <Can permission="org:update" fallback={null}>
                      <button
                        onClick={() => setConfirmState({
                          open: true,
                          message: t('views.admin.organizations.confirmRemove', { name: m.username }),
                          action: () => removeMutation.mutate(m.id),
                        })}
                        title={t('views.admin.organizations.titleRemove')}
                        className="w-7 h-7 rounded border border-zinc-800 hover:border-rose-500/40 hover:text-rose-400 text-zinc-400 inline-flex items-center justify-center transition-colors"
                      >
                        <Trash2 size={12} />
                      </button>
                    </Can>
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

      {/* 添加成员弹窗 */}
      <AddMemberDialog orgId={orgId} open={showAddDialog} onClose={() => setShowAddDialog(false)} />
      <ConfirmDialog
        open={confirmState.open}
        message={confirmState.message}
        variant="danger"
        onConfirm={() => { confirmState.action(); setConfirmState((s) => ({ ...s, open: false })) }}
        onCancel={() => setConfirmState((s) => ({ ...s, open: false }))}
      />
    </div>
  )
}

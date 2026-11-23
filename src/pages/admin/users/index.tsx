/**
 * 用户管理（M3-05b 增强版）。
 * 接真实 /api/v1/users CRUD + 角色分配 + 详情页，按 user: 权限码渲染写操作。
 */
import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { UserPlus, Trash2, KeyRound, Search, Edit, ShieldCheck } from 'lucide-react'
import * as userApi from '@/api/modules/user'
import { systemApi } from '@/api/modules/system'
import type { User, UserStatusApi } from '@/api/modules/user'
import { usePagination } from '@/lib/pagination'
import { Pagination } from '@/components/common/Pagination'
import { Can } from '@/components/common/Can'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'
import { CreateUserDialog } from './CreateUserDialog'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'

// 编辑用户弹窗
function EditUserDialog({ user, open, onClose }: { user: User | null; open: boolean; onClose: () => void }) {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const [form, setForm] = useState<{
    realName: string
    phone: string
    department: string
    position: string
    status: UserStatusApi
  }>({
    realName: '',
    phone: '',
    department: '',
    position: '',
    status: 'ACTIVE',
  })
  // 当 user 变化时更新表单
  useEffect(() => {
    if (user) {
      setForm({
        realName: user.realName ?? '',
        phone: user.phone ?? '',
        department: user.department ?? '',
        position: user.position ?? '',
        status: user.status ?? 'ACTIVE',
      })
    }
  }, [user])

  const updateMutation = useMutation({
    mutationFn: (data: Partial<User>) => {
      if (!user) throw new Error('未选择用户')
      return userApi.updateUser(user.id, data)
    },
    onSuccess: () => {
      toast.success(t('toast.admin.userUpdated'))
      qc.invalidateQueries({ queryKey: ['admin-users'] })
      onClose()
    },
  })

  const handleSubmit = () => {
    if (!user) return
    updateMutation.mutate({
      realName: form.realName,
      phone: form.phone || undefined,
      department: form.department || undefined,
      position: form.position || undefined,
      status: form.status,
    })
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t('views.admin.users.editTitle', { name: user?.username })}</DialogTitle>
          <DialogDescription>{t('views.admin.users.editDesc')}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label className="text-xs text-zinc-400">{t('views.admin.users.labelUsername')}</Label>
            <Input value={user?.username ?? ''} disabled className="h-8 bg-zinc-800 border-zinc-700 text-xs opacity-50" />
          </div>
          <div>
            <Label className="text-xs text-zinc-400">{t('views.admin.users.labelEmail')}</Label>
            <Input value={user?.email ?? ''} disabled className="h-8 bg-zinc-800 border-zinc-700 text-xs opacity-50" />
          </div>
          <div>
            <Label className="text-xs text-zinc-400">{t('views.admin.users.labelName')} *</Label>
            <Input
              value={form.realName}
              onChange={(e) => setForm(prev => ({ ...prev, realName: e.target.value }))}
              className="h-8 bg-zinc-900 border-zinc-800 text-xs"
            />
          </div>
          <div>
            <Label className="text-xs text-zinc-400">{t('views.admin.users.labelPhone')}</Label>
            <Input
              value={form.phone}
              onChange={(e) => setForm(prev => ({ ...prev, phone: e.target.value }))}
              className="h-8 bg-zinc-900 border-zinc-800 text-xs"
            />
          </div>
          <div>
            <Label className="text-xs text-zinc-400">{t('views.admin.users.labelDepartment')}</Label>
            <Input
              value={form.department}
              onChange={(e) => setForm(prev => ({ ...prev, department: e.target.value }))}
              className="h-8 bg-zinc-900 border-zinc-800 text-xs"
            />
          </div>
          <div>
            <Label className="text-xs text-zinc-400">{t('views.admin.users.labelPosition')}</Label>
            <Input
              value={form.position}
              onChange={(e) => setForm(prev => ({ ...prev, position: e.target.value }))}
              className="h-8 bg-zinc-900 border-zinc-800 text-xs"
            />
          </div>
          <div>
            <Label className="text-xs text-zinc-400">{t('views.admin.users.labelStatus')}</Label>
            <div className="flex gap-2 mt-1">
              {(['ACTIVE', 'DISABLED'] as const).map((status) => (
                <button
                  key={status}
                  onClick={() => setForm(prev => ({ ...prev, status }))}
                  className={`px-3 py-1 rounded text-xs ${
                    form.status === status
                      ? 'bg-indigo-600 text-white'
                      : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
                  }`}
                >
                  {status === 'DISABLED' ? t('views.admin.users.statusDisabled') : t('views.admin.users.statusNormal')}
                </button>
              ))}
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} className="h-8 text-xs">{t('views.admin.users.cancel')}</Button>
          <Button onClick={handleSubmit} disabled={updateMutation.isPending} className="bg-indigo-600 hover:bg-indigo-500 text-white h-8 text-xs">
            {updateMutation.isPending ? t('views.admin.users.saving') : t('views.admin.users.save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// 角色分配弹窗
function AssignRolesDialog({ user, open, onClose }: { user: User | null; open: boolean; onClose: () => void }) {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const [selectedRoleIds, setSelectedRoleIds] = useState<number[]>([])

  useEffect(() => {
    if (user) {
      setSelectedRoleIds(user.roles?.map((r: { id: number }) => r.id) ?? [])
    }
  }, [user])

  const { data: roles } = useQuery({
    queryKey: ['admin-roles'],
    queryFn: () => systemApi.getRoleList(),
    enabled: open,
  })

  const assignMutation = useMutation({
    mutationFn: () => {
      if (!user) throw new Error('未选择用户')
      return userApi.assignRoles(user.id, selectedRoleIds)
    },
    onSuccess: () => {
      toast.success(t('toast.admin.roleAssigned'))
      qc.invalidateQueries({ queryKey: ['admin-users'] })
      onClose()
    },
    onError: () => {
      toast.error(t('toast.admin.roleAssignFailed'))
    },
  })

  const handleToggleRole = (roleId: number) => {
    setSelectedRoleIds(prev =>
      prev.includes(roleId) ? prev.filter(id => id !== roleId) : [...prev, roleId]
    )
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t('views.admin.users.assignRolesTitle', { name: user?.username })}</DialogTitle>
          <DialogDescription>{t('views.admin.users.assignRolesDesc')}</DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          {(roles ?? []).map((role: { id: number; roleName: string; roleCode: string }) => (
            <button
              key={role.id}
              onClick={() => handleToggleRole(role.id)}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded text-xs transition-colors ${
                selectedRoleIds.includes(role.id)
                  ? 'bg-indigo-600/10 text-indigo-300 border border-indigo-500/30'
                  : 'text-zinc-400 hover:bg-zinc-900/60 border border-transparent'
              }`}
            >
              <span className={`w-4 h-4 rounded border flex items-center justify-center ${
                selectedRoleIds.includes(role.id) ? 'bg-indigo-600 border-indigo-500' : 'border-zinc-700'
              }`}>
                {selectedRoleIds.includes(role.id) && <span className="text-white text-[10px]">✓</span>}
              </span>
              <span className="font-medium">{role.roleName}</span>
              <span className="text-zinc-400 font-mono">{role.roleCode}</span>
            </button>
          ))}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} className="h-8 text-xs">{t('views.admin.users.cancel')}</Button>
          <Button onClick={() => assignMutation.mutate()} disabled={assignMutation.isPending} className="bg-indigo-600 hover:bg-indigo-500 text-white h-8 text-xs">
            {assignMutation.isPending ? t('views.admin.users.saving') : t('views.admin.users.save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function AdminUsers() {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const { page, pageSize, setPage } = usePagination(10)
  const [keyword, setKeyword] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('')
  const [editingUser, setEditingUser] = useState<User | null>(null)
  const [assigningUser, setAssigningUser] = useState<User | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [confirmState, setConfirmState] = useState<{ open: boolean; message: string; action: () => void }>({ open: false, message: '', action: () => {} })

  const { data, isLoading } = useQuery({
    queryKey: ['admin-users', { page, pageSize, keyword, status: statusFilter }],
    queryFn: () => userApi.getUserList({
      page,
      pageSize,
      keyword: keyword || undefined,
      status: statusFilter || undefined,
    }),
  })

  const invalidate = () => qc.invalidateQueries({ queryKey: ['admin-users'] })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => userApi.deleteUser(id),
    onSuccess: () => { toast.success(t('toast.admin.userDeleted')); invalidate() },
  })

  const resetPwdMutation = useMutation({
    mutationFn: (id: number) => userApi.resetPassword(id),
    onSuccess: () => toast.success(t('toast.admin.passwordReset')),
  })

  const list = data?.list ?? []

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-lg font-semibold text-zinc-100">{t('views.admin.users.title')}</h1>
          <p className="text-xs text-zinc-400 mt-0.5">{t('views.admin.users.subtitle')}</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400" />
            <Input
              value={keyword}
              onChange={(e) => { setKeyword(e.target.value); setPage(1) }}
              placeholder={t('views.admin.users.searchPlaceholder')}
              className="pl-8 h-8 w-56 bg-zinc-900 border-zinc-800 text-xs"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}
            className="h-8 px-2 bg-zinc-900 border border-zinc-800 rounded text-xs text-zinc-300"
          >
            <option value="">{t('views.admin.users.allStatuses')}</option>
            <option value="NORMAL">{t('views.admin.users.statusNormal')}</option>
            <option value="DISABLED">{t('views.admin.users.statusDisabled')}</option>
          </select>
          <Can permission="user:create" fallback={null}>
            <Button
              onClick={() => setCreateOpen(true)}
              className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs h-8 gap-1.5"
            >
              <UserPlus size={14} />
              {t('views.admin.users.newUser')}
            </Button>
          </Can>
        </div>
      </div>

      <div className="bg-zinc-900/40 border border-zinc-800 rounded-xl overflow-hidden">
        <table className="w-full text-xs">
          <thead className="bg-zinc-900/60 text-zinc-400 font-mono">
            <tr>
              <th className="text-left py-3 px-4 font-medium">{t('views.admin.users.colUsername')}</th>
              <th className="text-left py-3 px-4 font-medium">{t('views.admin.users.colName')}</th>
              <th className="text-left py-3 px-4 font-medium">{t('views.admin.users.colEmail')}</th>
              <th className="text-left py-3 px-4 font-medium">{t('views.admin.users.colRole')}</th>
              <th className="text-left py-3 px-4 font-medium">{t('views.admin.users.colDepartment')}</th>
              <th className="text-left py-3 px-4 font-medium">{t('views.admin.users.colStatus')}</th>
              <th className="text-left py-3 px-4 font-medium">{t('views.admin.users.colLastLogin')}</th>
              <th className="text-right py-3 px-4 font-medium">{t('views.admin.users.colActions')}</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={8} className="text-center py-10 text-zinc-400">{t('views.admin.users.loading')}</td></tr>
            ) : list.length === 0 ? (
              <tr><td colSpan={8} className="text-center py-10 text-zinc-400">{t('views.admin.users.empty')}</td></tr>
            ) : (
              list.map((u: User) => (
                <tr key={u.id} className="border-t border-zinc-800/60 hover:bg-zinc-900/40">
                  <td className="py-3 px-4">
                    <Link
                      to={`/admin/users/${u.id}`}
                      className="text-zinc-200 font-medium hover:text-indigo-400 transition-colors"
                    >
                      {u.username}
                    </Link>
                  </td>
                  <td className="py-3 px-4 text-zinc-400">{u.realName ?? '-'}</td>
                  <td className="py-3 px-4 text-zinc-400">{u.email ?? '-'}</td>
                  <td className="py-3 px-4">
                    <div className="flex gap-1 flex-wrap">
                      {(u.roles ?? []).map(role => (
                        <span key={role.id} className="px-1.5 py-0.5 rounded text-[10px] bg-indigo-500/10 text-indigo-400">
                          {role.roleName}
                        </span>
                      ))}
                      {(!u.roles || u.roles.length === 0) && <span className="text-zinc-400">-</span>}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-zinc-400">{u.department ?? '-'}</td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-medium ${u.status === 'DISABLED' ? 'bg-zinc-800 text-zinc-400' : 'bg-emerald-500/10 text-emerald-400'}`}>
                      {u.status === 'DISABLED' ? t('views.admin.users.statusDisabled') : t('views.admin.users.statusNormal')}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-zinc-400 font-mono">{u.lastLoginTime ?? '-'}</td>
                  <td className="py-3 px-4 text-right space-x-1">
                    <Can permission="user:update" fallback={null}>
                      <button
                        onClick={() => setEditingUser(u)}
                        title={t('views.admin.users.titleEdit')}
                        className="w-7 h-7 rounded border border-zinc-800 hover:border-indigo-500/40 hover:text-indigo-400 text-zinc-400 inline-flex items-center justify-center transition-colors"
                      >
                        <Edit size={12} />
                      </button>
                    </Can>
                    <Can permission="user:assign-role" fallback={null}>
                      <button
                        onClick={() => setAssigningUser(u)}
                        title={t('views.admin.users.titleAssignRoles')}
                        className="w-7 h-7 rounded border border-zinc-800 hover:border-amber-500/40 hover:text-amber-400 text-zinc-400 inline-flex items-center justify-center transition-colors"
                      >
                        <ShieldCheck size={12} />
                      </button>
                    </Can>
                    <Can permission="user:update" fallback={null}>
                      <button
                        onClick={() => resetPwdMutation.mutate(u.id)}
                        disabled={resetPwdMutation.isPending}
                        title={t('views.admin.users.titleResetPassword')}
                        className="w-7 h-7 rounded border border-zinc-800 hover:border-amber-500/40 hover:text-amber-400 text-zinc-400 inline-flex items-center justify-center transition-colors"
                      >
                        <KeyRound size={12} />
                      </button>
                    </Can>
                    <Can permission="user:delete" fallback={null}>
                      <button
                        onClick={() => setConfirmState({
                          open: true,
                          message: t('views.admin.users.confirmDelete', { name: u.username }),
                          action: () => deleteMutation.mutate(u.id),
                        })}
                        disabled={deleteMutation.isPending}
                        title={t('views.admin.users.titleDelete')}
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

      {/* 编辑用户弹窗 */}
      <EditUserDialog user={editingUser} open={!!editingUser} onClose={() => setEditingUser(null)} />

      {/* 角色分配弹窗 */}
      <AssignRolesDialog user={assigningUser} open={!!assigningUser} onClose={() => setAssigningUser(null)} />

      {/* 创建用户弹窗 */}
      <CreateUserDialog open={createOpen} onClose={() => setCreateOpen(false)} />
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

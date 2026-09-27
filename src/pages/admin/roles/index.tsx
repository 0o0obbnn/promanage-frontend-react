/**
 * 角色管理（M3-05c 增强版）。
 * 接真实 /api/v1/admin/roles + 权限分配 + 新建/删除，按 role: 权限码渲染写操作。
 */
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ChevronRight, Check, Plus, Trash2, Search } from 'lucide-react'
import { systemApi } from '@/api/modules/system'
import type { RoleSummary, RolePermissionNode } from '@/api/modules/system'
import { Can } from '@/components/common/Can'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'

/** 权限码 → i18n key 后缀映射（hover tooltip）。 */
const PERMISSION_KEYS: Record<string, string> = {
  'profile:view': 'permProfileView',
  'profile:permissions': 'permProfilePermissions',
  'project:view': 'permProjectView',
  'project:create': 'permProjectCreate',
  'project:update': 'permProjectUpdate',
  'project:delete': 'permProjectDelete',
  'task:view': 'permTaskView',
  'task:create': 'permTaskCreate',
  'task:update': 'permTaskUpdate',
  'task:delete': 'permTaskDelete',
  'document:view': 'permDocumentView',
  'document:edit': 'permDocumentEdit',
  'document:create': 'permDocumentCreate',
  'document:update': 'permDocumentUpdate',
  'document:delete': 'permDocumentDelete',
  'change:view': 'permChangeView',
  'change:create': 'permChangeCreate',
  'change:update': 'permChangeUpdate',
  'change:approve': 'permChangeApprove',
  'test:view': 'permTestView',
  'testcase:list': 'permTestcaseList',
  'testcase:view': 'permTestcaseView',
  'testcase:create': 'permTestcaseCreate',
  'testcase:update': 'permTestcaseUpdate',
  'testcase:delete': 'permTestcaseDelete',
  'testcase:execute': 'permTestcaseExecute',
  'user:view': 'permUserView',
  'user:list': 'permUserList',
  'user:create': 'permUserCreate',
  'user:update': 'permUserUpdate',
  'user:delete': 'permUserDelete',
  'user:reset-password': 'permUserResetPassword',
  'user:assign-role': 'permUserAssignRole',
  'system:view': 'permSystemView',
  'org:view': 'permOrgView',
  'role:view': 'permRoleView',
  'role:update': 'permRoleUpdate',
  'role:create': 'permRoleCreate',
  'role:delete': 'permRoleDelete',
  'permission:create': 'permPermissionCreate',
  'permission:delete': 'permPermissionDelete',
  'policy:view': 'permPolicyView',
  'audit:view': 'permAuditView',
  'inbox:view': 'permInboxView',
  'approval:view': 'permApprovalView',
  'notification:view': 'permNotificationView',
  'notification:update': 'permNotificationUpdate',
  'notification:delete': 'permNotificationDelete',
}

function toggleNode(node: RolePermissionNode, checkedSet: Set<string>): RolePermissionNode[] {
  const next = { ...node, checked: !node.checked }
  if (!node.checked) checkedSet.add(node.code)
  else checkedSet.delete(node.code)
  if (node.children) {
    next.children = node.children.map((c) => {
      const child = toggleNode(c, checkedSet)
      return Array.isArray(child) ? child[0] : child
    })
  }
  return [next]
}

function collectChecked(nodes: RolePermissionNode[], acc: string[] = []): string[] {
  for (const n of nodes) {
    if (n.checked) acc.push(n.code)
    if (n.children) collectChecked(n.children, acc)
  }
  return acc
}

// 新建角色弹窗（后端 POST /roles 接口尚未实现 → 创建按钮诚实禁用）
function CreateRoleDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation()
  const [form, setForm] = useState({
    roleCode: '',
    roleName: '',
    description: '',
  })

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t('views.admin.roles.createRoleTitle')}</DialogTitle>
          <DialogDescription>{t('views.admin.roles.createRoleDesc')}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label className="text-xs text-zinc-400">{t('views.admin.roles.labelRoleName')}</Label>
            <Input
              value={form.roleName}
              onChange={(e) => setForm(prev => ({ ...prev, roleName: e.target.value }))}
              placeholder={t('views.admin.roles.placeholderRoleName')}
              className="h-8 bg-zinc-900 border-zinc-800 text-xs"
            />
          </div>
          <div>
            <Label className="text-xs text-zinc-400">{t('views.admin.roles.labelRoleCode')}</Label>
            <Input
              value={form.roleCode}
              onChange={(e) => setForm(prev => ({ ...prev, roleCode: e.target.value.toUpperCase() }))}
              placeholder={t('views.admin.roles.placeholderRoleCode')}
              className="h-8 bg-zinc-900 border-zinc-800 text-xs font-mono"
            />
          </div>
          <div>
            <Label className="text-xs text-zinc-400">{t('views.admin.roles.labelDescription')}</Label>
            <Input
              value={form.description}
              onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
              placeholder={t('views.admin.roles.placeholderDescription')}
              className="h-8 bg-zinc-900 border-zinc-800 text-xs"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} className="h-8 text-xs">{t('views.admin.roles.cancel')}</Button>
          <Button
            disabled
            title={t('views.admin.roles.devTooltip')}
            className="bg-indigo-600 hover:bg-indigo-500 text-white h-8 text-xs"
          >
            {t('views.admin.roles.create')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function AdminRoles() {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const [selectedRoleId, setSelectedRoleId] = useState<number | null>(null)
  const [searchCode, setSearchCode] = useState('')
  const [showCreateDialog, setShowCreateDialog] = useState(false)

  /** 取权限说明，未命中回退到原始 code。 */
  const descriptionFor = (code: string): string => {
    const key = PERMISSION_KEYS[code]
    return key ? t(`views.admin.roles.${key}`) : code
  }

  const { data: roles } = useQuery({
    queryKey: ['admin-roles'],
    queryFn: () => systemApi.getRoleList(),
  })

  const { data: permissionTree } = useQuery({
    queryKey: ['admin-role-permissions', selectedRoleId],
    queryFn: () => selectedRoleId != null ? systemApi.getRolePermissions(selectedRoleId) : Promise.resolve([]),
    enabled: selectedRoleId != null,
  })

  const [workingTree, setWorkingTree] = useState<RolePermissionNode[] | null>(null)
  const effectiveTree = workingTree ?? permissionTree ?? []

  const updateMutation = useMutation({
    mutationFn: ({ roleId, codes }: { roleId: number; codes: string[] }) =>
      systemApi.updateRolePermissions(roleId, codes),
    onSuccess: () => {
      toast.success(t('toast.admin.permissionsUpdated'))
      setWorkingTree(null)
      if (selectedRoleId != null) qc.invalidateQueries({ queryKey: ['admin-role-permissions', selectedRoleId] })
    },
  })

  const handleToggle = (targetCode: string) => {
    const checkedSet = new Set(collectChecked(effectiveTree))
    const next = effectiveTree.map((node) => {
      if (node.code === targetCode) return toggleNode(node, checkedSet)[0]
      if (node.children) {
        return { ...node, children: node.children.map((c) => c.code === targetCode ? toggleNode(c, checkedSet)[0] : c) }
      }
      return node
    })
    setWorkingTree(next)
  }

  const handleSave = () => {
    if (selectedRoleId == null) return
    updateMutation.mutate({ roleId: selectedRoleId, codes: collectChecked(effectiveTree) })
  }

  // 过滤权限树
  const filteredTree = searchCode
    ? effectiveTree.filter(node =>
        node.code.toLowerCase().includes(searchCode.toLowerCase()) ||
        node.name.toLowerCase().includes(searchCode.toLowerCase()) ||
        (node.children?.some(c =>
          c.code.toLowerCase().includes(searchCode.toLowerCase()) ||
          c.name.toLowerCase().includes(searchCode.toLowerCase())
        ))
      )
    : effectiveTree

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-zinc-100">{t('views.admin.roles.title')}</h1>
          <p className="text-xs text-zinc-400 mt-0.5">{t('views.admin.roles.subtitle')}</p>
        </div>
        <Can permission="permission:create" fallback={null}>
          <Button
            disabled
            title={t('views.admin.roles.devTooltip')}
            className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs h-8 gap-1.5"
          >
            <Plus size={14} />
            {t('views.admin.roles.createRole')}
          </Button>
        </Can>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* 角色列表 */}
        <div className="bg-zinc-900/40 border border-zinc-800 rounded-xl overflow-hidden">
          <div className="px-4 py-2.5 border-b border-zinc-800 text-xs font-medium text-zinc-400">{t('views.admin.roles.roleList')}</div>
          <div className="divide-y divide-zinc-800/60">
            {(roles ?? []).map((r: RoleSummary & { type?: string; permissionCount?: number; userCount?: number }) => (
              <button
                key={r.id}
                onClick={() => { setSelectedRoleId(r.id); setWorkingTree(null) }}
                className={`w-full flex items-center justify-between px-4 py-2.5 text-left text-xs transition-colors ${
                  selectedRoleId === r.id ? 'bg-indigo-600/10 text-indigo-300' : 'text-zinc-300 hover:bg-zinc-900/60'
                }`}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium truncate">{r.roleName}</span>
                    <span className={`px-1.5 py-0.5 rounded text-[10px] ${
                      r.type === 'SYSTEM' ? 'bg-indigo-500/10 text-indigo-400' : 'bg-zinc-800 text-zinc-400'
                    }`}>
                      {r.type === 'SYSTEM' ? t('views.admin.roles.roleTypeSystem') : t('views.admin.roles.roleTypeCustom')}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="text-zinc-400 font-mono">{r.roleCode}</span>
                    <span className="text-zinc-400">{t('views.admin.roles.permissionsUnit', { count: r.permissionCount ?? '-' })}</span>
                    <span className="text-zinc-400">{t('views.admin.roles.usersUnit', { count: r.userCount ?? '-' })}</span>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  {r.type !== 'SYSTEM' && (
                    <Can permission="permission:delete" fallback={null}>
                      <button
                        disabled
                        title={t('views.admin.roles.devTooltip')}
                        onClick={(e) => e.stopPropagation()}
                        className="w-6 h-6 rounded text-zinc-700 inline-flex items-center justify-center cursor-not-allowed"
                      >
                        <Trash2 size={12} />
                      </button>
                    </Can>
                  )}
                  <ChevronRight size={12} className="text-zinc-400" />
                </div>
              </button>
            ))}
            {(!roles || roles.length === 0) && (
              <div className="px-4 py-8 text-center text-zinc-400 text-xs">{t('views.admin.roles.empty')}</div>
            )}
          </div>
        </div>

        {/* 权限树 */}
        <div className="lg:col-span-2 bg-zinc-900/40 border border-zinc-800 rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-zinc-800">
            <span className="text-xs font-medium text-zinc-400">
              {t('views.admin.roles.permissionAssignment')} {selectedRoleId == null && <span className="text-zinc-400">{t('views.admin.roles.selectRoleHint')}</span>}
            </span>
            <div className="flex items-center gap-2">
              {selectedRoleId != null && (
                <div className="relative">
                  <Search size={12} className="absolute left-2 top-1/2 -translate-y-1/2 text-zinc-400" />
                  <Input
                    value={searchCode}
                    onChange={(e) => setSearchCode(e.target.value)}
                    placeholder={t('views.admin.roles.searchPermissionCode')}
                    className="pl-7 h-7 w-40 bg-zinc-900 border-zinc-800 text-xs"
                  />
                </div>
              )}
              <Can permission="role:update" fallback={null}>
                {selectedRoleId != null && workingTree && (
                  <Button
                    onClick={handleSave}
                    disabled={updateMutation.isPending}
                    size="sm"
                    className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs h-7"
                  >
                    {updateMutation.isPending ? t('views.admin.roles.saving') : t('views.admin.roles.savePermissions')}
                  </Button>
                )}
              </Can>
            </div>
          </div>
          <div className="p-4 max-h-[60vh] overflow-y-auto">
            {selectedRoleId == null ? (
              <div className="text-center py-10 text-zinc-400 text-xs">{t('views.admin.roles.selectRoleToEdit')}</div>
            ) : filteredTree.length === 0 ? (
              <div className="text-center py-10 text-zinc-400 text-xs">
                {searchCode ? t('views.admin.roles.noMatch') : t('views.admin.roles.loading')}
              </div>
            ) : (
              <div className="space-y-1">
                {filteredTree.map((node) => (
                  <div key={node.code}>
                    <button
                      onClick={() => handleToggle(node.code)}
                      title={descriptionFor(node.code)}
                      className="flex items-center gap-2 px-2 py-1.5 rounded text-xs text-zinc-200 hover:bg-zinc-800/60 w-full"
                    >
                      <span className={`w-4 h-4 rounded border flex items-center justify-center ${node.checked ? 'bg-indigo-600 border-indigo-500' : 'border-zinc-700'}`}>
                        {node.checked && <Check size={10} className="text-white" />}
                      </span>
                      <span className="font-medium">{node.name}</span>
                      <span className="text-zinc-400 font-mono">{node.code}</span>
                    </button>
                    {node.children && (
                      <div className="ml-6 border-l border-zinc-800 pl-2">
                        {node.children
                          .filter(child =>
                            !searchCode ||
                            child.code.toLowerCase().includes(searchCode.toLowerCase()) ||
                            child.name.toLowerCase().includes(searchCode.toLowerCase())
                          )
                          .map((child) => (
                            <button
                              key={child.code}
                              onClick={() => handleToggle(child.code)}
                              title={descriptionFor(child.code)}
                              className="flex items-center gap-2 px-2 py-1 rounded text-xs text-zinc-400 hover:bg-zinc-800/60 w-full"
                            >
                              <span className={`w-4 h-4 rounded border flex items-center justify-center ${child.checked ? 'bg-indigo-600 border-indigo-500' : 'border-zinc-700'}`}>
                                {child.checked && <Check size={10} className="text-white" />}
                              </span>
                              {child.name}
                              <span className="text-zinc-400 font-mono ml-1">{child.code}</span>
                            </button>
                          ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 新建角色弹窗 */}
      <CreateRoleDialog open={showCreateDialog} onClose={() => setShowCreateDialog(false)} />
    </div>
  )
}

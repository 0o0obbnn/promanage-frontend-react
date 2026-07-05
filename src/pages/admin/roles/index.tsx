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

/**
 * 权限码 → 中文说明（hover tooltip）。
 * 来源：后端 dev-auth-bootstrap.sql 权限种子（41 个权限码）。
 * 未命中的权限码回退展示原始 code（见 descriptionFor）。
 */
const PERMISSION_DESCRIPTIONS: Record<string, string> = {
  // 个人空间
  'profile:view': '查看个人资料',
  'profile:permissions': '查看当前账号拥有的权限列表',
  // 项目
  'project:view': '查看项目列表与详情',
  'project:create': '创建新项目',
  'project:update': '编辑项目信息',
  'project:delete': '删除项目',
  // 任务
  'task:view': '查看任务列表与详情',
  'task:create': '创建新任务',
  'task:update': '编辑/更新任务（状态、指派、优先级等）',
  'task:delete': '删除任务',
  // 文档
  'document:view': '查看文档列表与内容',
  'document:edit': '在线编辑文档内容',
  'document:create': '创建/上传新文档',
  'document:update': '更新文档（元信息/内容/版本）',
  'document:delete': '删除文档',
  // 变更
  'change:view': '查看变更申请',
  'change:create': '发起变更申请',
  'change:update': '编辑/提交变更',
  'change:approve': '审批变更申请',
  // 测试
  'test:view': '查看测试模块',
  'testcase:list': '查看测试用例列表',
  'testcase:view': '查看测试用例详情',
  'testcase:create': '创建测试用例',
  'testcase:update': '更新测试用例',
  'testcase:delete': '删除测试用例',
  'testcase:execute': '执行测试用例',
  // 用户管理
  'user:view': '查看用户资料',
  'user:list': '查看用户列表',
  'user:create': '创建新用户账号',
  'user:update': '编辑用户信息',
  'user:delete': '删除用户',
  'user:reset-password': '重置用户密码',
  'user:assign-role': '给用户分配角色',
  // 系统/组织/角色/策略/审计
  'system:view': '查看系统设置',
  'org:view': '查看组织信息',
  'role:view': '查看角色列表',
  'role:update': '编辑角色（含权限分配）',
  'role:create': '创建新角色',
  'role:delete': '删除角色',
  'permission:create': '创建新权限项',
  'permission:delete': '删除权限项',
  'policy:view': '查看安全策略',
  'audit:view': '查看审计日志',
  // 收件箱/审批/通知
  'inbox:view': '查看收件箱',
  'approval:view': '查看待审批事项',
  'notification:view': '查看通知',
  'notification:update': '更新通知（标记已读等）',
  'notification:delete': '删除通知',
}

/** 取权限说明，未命中回退到原始 code。 */
function descriptionFor(code: string): string {
  return PERMISSION_DESCRIPTIONS[code] || code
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
  const [form, setForm] = useState({
    roleCode: '',
    roleName: '',
    description: '',
  })

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>新建角色</DialogTitle>
          <DialogDescription>创建一个新的自定义角色</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label className="text-xs text-zinc-400">角色名 *</Label>
            <Input
              value={form.roleName}
              onChange={(e) => setForm(prev => ({ ...prev, roleName: e.target.value }))}
              placeholder="2-50 字符"
              className="h-8 bg-zinc-900 border-zinc-800 text-xs"
            />
          </div>
          <div>
            <Label className="text-xs text-zinc-400">角色码 *</Label>
            <Input
              value={form.roleCode}
              onChange={(e) => setForm(prev => ({ ...prev, roleCode: e.target.value.toUpperCase() }))}
              placeholder="大写字母+下划线，如 CUSTOM_VIEW"
              className="h-8 bg-zinc-900 border-zinc-800 text-xs font-mono"
            />
          </div>
          <div>
            <Label className="text-xs text-zinc-400">描述</Label>
            <Input
              value={form.description}
              onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
              placeholder="≤200 字符"
              className="h-8 bg-zinc-900 border-zinc-800 text-xs"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} className="h-8 text-xs">取消</Button>
          <Button
            disabled
            title="功能开发中（后端接口待实现）"
            className="bg-indigo-600 hover:bg-indigo-500 text-white h-8 text-xs"
          >
            创建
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
          <h1 className="text-lg font-semibold text-zinc-100">角色管理</h1>
          <p className="text-xs text-zinc-400 mt-0.5">管理系统角色及其权限分配</p>
        </div>
        <Can permission="permission:create" fallback={null}>
          <Button
            disabled
            title="功能开发中（后端接口待实现）"
            className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs h-8 gap-1.5"
          >
            <Plus size={14} />
            新建角色
          </Button>
        </Can>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* 角色列表 */}
        <div className="bg-zinc-900/40 border border-zinc-800 rounded-xl overflow-hidden">
          <div className="px-4 py-2.5 border-b border-zinc-800 text-xs font-medium text-zinc-400">角色列表</div>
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
                      {r.type === 'SYSTEM' ? '系统' : '自定义'}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="text-zinc-400 font-mono">{r.roleCode}</span>
                    <span className="text-zinc-400">{r.permissionCount ?? '-'} 权限</span>
                    <span className="text-zinc-400">{r.userCount ?? '-'} 用户</span>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  {r.type !== 'SYSTEM' && (
                    <Can permission="permission:delete" fallback={null}>
                      <button
                        disabled
                        title="功能开发中（后端接口待实现）"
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
              <div className="px-4 py-8 text-center text-zinc-400 text-xs">暂无角色</div>
            )}
          </div>
        </div>

        {/* 权限树 */}
        <div className="lg:col-span-2 bg-zinc-900/40 border border-zinc-800 rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-zinc-800">
            <span className="text-xs font-medium text-zinc-400">
              权限分配 {selectedRoleId == null && <span className="text-zinc-400">（请选择角色）</span>}
            </span>
            <div className="flex items-center gap-2">
              {selectedRoleId != null && (
                <div className="relative">
                  <Search size={12} className="absolute left-2 top-1/2 -translate-y-1/2 text-zinc-400" />
                  <Input
                    value={searchCode}
                    onChange={(e) => setSearchCode(e.target.value)}
                    placeholder="搜索权限码..."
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
                    {updateMutation.isPending ? '保存中...' : '保存权限'}
                  </Button>
                )}
              </Can>
            </div>
          </div>
          <div className="p-4 max-h-[60vh] overflow-y-auto">
            {selectedRoleId == null ? (
              <div className="text-center py-10 text-zinc-400 text-xs">选择左侧角色以查看/编辑权限</div>
            ) : filteredTree.length === 0 ? (
              <div className="text-center py-10 text-zinc-400 text-xs">
                {searchCode ? '无匹配权限' : '加载中...'}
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

/**
 * 创建用户弹窗。
 * 调用 userApi.createUser（POST /api/v1/users），成功后失效 admin-users 列表并关闭。
 */
import { useState, useEffect } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import * as userApi from '@/api/modules/user'
import type { UserCreate } from '@/api/modules/user'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'

const EMPTY_FORM = {
  username: '',
  password: '',
  realName: '',
  email: '',
  phone: '',
  department: '',
  position: '',
}

export function CreateUserDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const [form, setForm] = useState({ ...EMPTY_FORM })

  // 关闭时重置表单（open 从 true 变 false）
  useEffect(() => {
    if (!open) {
      setForm({ ...EMPTY_FORM })
    }
  }, [open])

  const createMutation = useMutation({
    mutationFn: (data: UserCreate) => userApi.createUser(data),
    onSuccess: () => {
      toast.success(t('toast.admin.userCreated'))
      qc.invalidateQueries({ queryKey: ['admin-users'] })
      onClose()
    },
    onError: () => {
      toast.error(t('toast.admin.userCreateFailed'))
    },
  })

  const handleSubmit = () => {
    if (!form.username || !form.password) {
      toast.error(t('toast.admin.fillUsernamePassword'))
      return
    }
    createMutation.mutate({
      username: form.username,
      password: form.password,
      realName: form.realName || undefined,
      email: form.email || undefined,
      phone: form.phone || undefined,
      department: form.department || undefined,
      position: form.position || undefined,
    })
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>新建用户</DialogTitle>
          <DialogDescription>创建一个新的系统用户账号</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label className="text-xs text-zinc-400">用户名 *</Label>
            <Input
              value={form.username}
              onChange={(e) => setForm(prev => ({ ...prev, username: e.target.value }))}
              placeholder="登录用户名"
              className="h-8 bg-zinc-900 border-zinc-800 text-xs"
            />
          </div>
          <div>
            <Label className="text-xs text-zinc-400">密码 *</Label>
            <Input
              type="password"
              value={form.password}
              onChange={(e) => setForm(prev => ({ ...prev, password: e.target.value }))}
              placeholder="初始密码"
              className="h-8 bg-zinc-900 border-zinc-800 text-xs"
            />
          </div>
          <div>
            <Label className="text-xs text-zinc-400">姓名</Label>
            <Input
              value={form.realName}
              onChange={(e) => setForm(prev => ({ ...prev, realName: e.target.value }))}
              placeholder="真实姓名"
              className="h-8 bg-zinc-900 border-zinc-800 text-xs"
            />
          </div>
          <div>
            <Label className="text-xs text-zinc-400">邮箱</Label>
            <Input
              value={form.email}
              onChange={(e) => setForm(prev => ({ ...prev, email: e.target.value }))}
              placeholder="电子邮箱"
              className="h-8 bg-zinc-900 border-zinc-800 text-xs"
            />
          </div>
          <div>
            <Label className="text-xs text-zinc-400">手机</Label>
            <Input
              value={form.phone}
              onChange={(e) => setForm(prev => ({ ...prev, phone: e.target.value }))}
              placeholder="手机号码"
              className="h-8 bg-zinc-900 border-zinc-800 text-xs"
            />
          </div>
          <div>
            <Label className="text-xs text-zinc-400">部门</Label>
            <Input
              value={form.department}
              onChange={(e) => setForm(prev => ({ ...prev, department: e.target.value }))}
              placeholder="所属部门"
              className="h-8 bg-zinc-900 border-zinc-800 text-xs"
            />
          </div>
          <div>
            <Label className="text-xs text-zinc-400">职位</Label>
            <Input
              value={form.position}
              onChange={(e) => setForm(prev => ({ ...prev, position: e.target.value }))}
              placeholder="职位名称"
              className="h-8 bg-zinc-900 border-zinc-800 text-xs"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} className="h-8 text-xs">取消</Button>
          <Button onClick={handleSubmit} disabled={createMutation.isPending} className="bg-indigo-600 hover:bg-indigo-500 text-white h-8 text-xs">
            {createMutation.isPending ? '创建中...' : '创建'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

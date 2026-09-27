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
          <DialogTitle>{t('views.admin.createUser.title')}</DialogTitle>
          <DialogDescription>{t('views.admin.createUser.desc')}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label className="text-xs text-zinc-400">{t('views.admin.createUser.labelUsername')}</Label>
            <Input
              value={form.username}
              onChange={(e) => setForm(prev => ({ ...prev, username: e.target.value }))}
              placeholder={t('views.admin.createUser.placeholderUsername')}
              className="h-8 bg-zinc-900 border-zinc-800 text-xs"
            />
          </div>
          <div>
            <Label className="text-xs text-zinc-400">{t('views.admin.createUser.labelPassword')}</Label>
            <Input
              type="password"
              value={form.password}
              onChange={(e) => setForm(prev => ({ ...prev, password: e.target.value }))}
              placeholder={t('views.admin.createUser.placeholderPassword')}
              className="h-8 bg-zinc-900 border-zinc-800 text-xs"
            />
          </div>
          <div>
            <Label className="text-xs text-zinc-400">{t('views.admin.createUser.labelName')}</Label>
            <Input
              value={form.realName}
              onChange={(e) => setForm(prev => ({ ...prev, realName: e.target.value }))}
              placeholder={t('views.admin.createUser.placeholderName')}
              className="h-8 bg-zinc-900 border-zinc-800 text-xs"
            />
          </div>
          <div>
            <Label className="text-xs text-zinc-400">{t('views.admin.createUser.labelEmail')}</Label>
            <Input
              value={form.email}
              onChange={(e) => setForm(prev => ({ ...prev, email: e.target.value }))}
              placeholder={t('views.admin.createUser.placeholderEmail')}
              className="h-8 bg-zinc-900 border-zinc-800 text-xs"
            />
          </div>
          <div>
            <Label className="text-xs text-zinc-400">{t('views.admin.createUser.labelPhone')}</Label>
            <Input
              value={form.phone}
              onChange={(e) => setForm(prev => ({ ...prev, phone: e.target.value }))}
              placeholder={t('views.admin.createUser.placeholderPhone')}
              className="h-8 bg-zinc-900 border-zinc-800 text-xs"
            />
          </div>
          <div>
            <Label className="text-xs text-zinc-400">{t('views.admin.createUser.labelDepartment')}</Label>
            <Input
              value={form.department}
              onChange={(e) => setForm(prev => ({ ...prev, department: e.target.value }))}
              placeholder={t('views.admin.createUser.placeholderDepartment')}
              className="h-8 bg-zinc-900 border-zinc-800 text-xs"
            />
          </div>
          <div>
            <Label className="text-xs text-zinc-400">{t('views.admin.createUser.labelPosition')}</Label>
            <Input
              value={form.position}
              onChange={(e) => setForm(prev => ({ ...prev, position: e.target.value }))}
              placeholder={t('views.admin.createUser.placeholderPosition')}
              className="h-8 bg-zinc-900 border-zinc-800 text-xs"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} className="h-8 text-xs">{t('views.admin.createUser.cancel')}</Button>
          <Button onClick={handleSubmit} disabled={createMutation.isPending} className="bg-indigo-600 hover:bg-indigo-500 text-white h-8 text-xs">
            {createMutation.isPending ? t('views.admin.createUser.creating') : t('views.admin.createUser.create')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

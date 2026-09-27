import React, { useState, useEffect } from 'react'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import type { ProjectMember } from '@/types/project'
import { getRoleList, type RoleSummary } from '@/api/modules/system'

interface EditMemberRoleModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  projectId: number
  member: ProjectMember | null
  onUpdateRole: (userId: number, roleId: number) => Promise<unknown>
}

export const EditMemberRoleModal: React.FC<EditMemberRoleModalProps> = ({
  open,
  onOpenChange,
  projectId: _projectId,
  member,
  onUpdateRole
}) => {
  const { t } = useTranslation()
  const [loading, setLoading] = useState(false)
  const [rolesLoading, setRolesLoading] = useState(false)
  const [roles, setRoles] = useState<RoleSummary[]>([])
  const [selectedRoleId, setSelectedRoleId] = useState<number | null>(null)

  useEffect(() => {
    const fetchRoles = async () => {
      setRolesLoading(true)
      try {
        const roleRes = await getRoleList()
        setRoles(roleRes || [])
      } catch {
        toast.error(t('toast.project.loadRolesFailed'))
      } finally {
        setRolesLoading(false)
      }
    }

    if (open) {
      fetchRoles()
      setSelectedRoleId(member?.roleId || null)
    }
  }, [open, member, t])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!member) return
    if (!selectedRoleId) {
      toast.error(t('toast.project.selectRole'))
      return
    }

    setLoading(true)
    try {
      await onUpdateRole(member.userId, selectedRoleId)
      toast.success(t('toast.project.memberRoleUpdated'))
      onOpenChange(false)
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t('toast.project.memberRoleUpdateFailed'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md bg-zinc-950 border border-zinc-800 text-zinc-100">
        <DialogHeader>
          <DialogTitle className="text-zinc-100">{t('views.project.members.editRoleTitle')}</DialogTitle>
        </DialogHeader>

        {member && (
          <form onSubmit={handleSubmit} className="space-y-4 py-2">
            <div className="flex flex-col gap-1.5 p-3.5 bg-zinc-900 border border-zinc-850 rounded-lg">
              <span className="text-[10px] font-mono text-zinc-400 uppercase select-none">{t('views.project.members.currentMember')}</span>
              <span className="text-sm font-semibold text-zinc-200">
                {member.realName || member.username}
              </span>
              <span className="text-xs font-mono text-zinc-400">
                {member.email || t('views.project.members.noEmail')}
              </span>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="edit-role-select" className="text-zinc-300">{t('views.project.members.roleLabel')}</Label>
              {rolesLoading ? (
                <p className="text-xs text-zinc-400">{t('views.project.members.loadingRoles')}</p>
              ) : (
                <select
                  id="edit-role-select"
                  value={selectedRoleId || ''}
                  onChange={(e) => setSelectedRoleId(Number(e.target.value))}
                  className="w-full rounded-md border border-zinc-850 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {roles.map((role) => (
                    <option key={role.id} value={role.id}>
                      {role.roleName} ({role.roleCode.replace(/^ROLE_/, '')})
                    </option>
                  ))}
                </select>
              )}
            </div>

            <DialogFooter className="pt-4 border-t border-zinc-900 gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="border-zinc-800 hover:bg-zinc-900 text-zinc-300"
              >
                {t('views.project.members.cancel')}
              </Button>
              <Button
                type="submit"
                disabled={loading}
                className="bg-indigo-600 hover:bg-indigo-500 text-white"
              >
                {loading ? t('views.project.members.saving') : t('views.project.members.saveChanges')}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
export default EditMemberRoleModal

import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Plus, MoreHorizontal, UserMinus, ShieldAlert } from 'lucide-react'
import type { ProjectMember } from '@/types/project'
import { format } from 'date-fns'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator
} from '@/components/ui/dropdown-menu'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import AddMemberModal from './AddMemberModal'
import EditMemberRoleModal from './EditMemberRoleModal'

interface ProjectMemberListProps {
  projectId: number
  members: ProjectMember[]
  loading?: boolean
  canManage?: boolean
  onAddMember: (userId: number, roleId: number, remark?: string) => Promise<unknown>
  onUpdateRole: (userId: number, roleId: number) => Promise<unknown>
  onRemoveMember: (userId: number) => Promise<unknown>
}

export const ProjectMemberList: React.FC<ProjectMemberListProps> = ({
  projectId,
  members = [],
  loading = false,
  canManage = false,
  onAddMember,
  onUpdateRole,
  onRemoveMember
}) => {
  const { t } = useTranslation()
  const [addModalOpen, setAddModalOpen] = useState(false)
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [selectedMember, setSelectedMember] = useState<ProjectMember | null>(null)
  const [confirmState, setConfirmState] = useState<{ open: boolean; message: string; action: () => void }>({ open: false, message: '', action: () => {} })

  const existingMemberIds = React.useMemo(() => {
    return members.map((m) => m.userId)
  }, [members])

  const getRoleBadgeStyles = (roleCode?: string) => {
    switch (roleCode) {
      case 'PRODUCT_MANAGER':
        return 'bg-pink-500/10 border-pink-500/20 text-pink-400'
      case 'DEVELOPER':
        return 'bg-sky-500/10 border-sky-500/20 text-sky-400'
      case 'QA':
        return 'bg-green-500/10 border-green-500/20 text-green-400'
      case 'ADMIN':
      case 'SUPER_ADMIN':
        return 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400'
      default:
        return 'bg-zinc-800/80 border-zinc-700 text-zinc-350' // OTHER
    }
  }

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '-'
    try {
      return format(new Date(dateStr), 'yyyy-MM-dd')
    } catch {
      return dateStr
    }
  }

  const handleEditRole = (member: ProjectMember) => {
    setSelectedMember(member)
    setEditModalOpen(true)
  }

  const handleRemove = (member: ProjectMember) => {
    setConfirmState({
      open: true,
      message: t('views.project.members.removeConfirm', { name: member.realName || member.username }),
      action: () => {
        onRemoveMember(member.userId).catch(() => { /* toast handled in hook/caller */ })
      },
    })
  }

  if (loading) {
    return (
      <div className="bg-zinc-900/40 backdrop-blur-md border border-zinc-800/80 rounded-xl p-5 flex flex-col items-center justify-center min-h-[200px]">
        <div className="w-6 h-6 border-2 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin" />
        <p className="text-xs text-zinc-400 font-mono mt-3">{t('views.project.members.loadingMembers')}</p>
      </div>
    )
  }

  return (
    <div
      className="bg-zinc-900/40 backdrop-blur-md border border-zinc-800/80 rounded-xl p-5"
      style={{ boxShadow: 'inset 0 1px 1px 0 rgba(255, 255, 255, 0.05)' }}
    >
      <div className="flex justify-between items-center border-b border-zinc-850 pb-4 mb-4">
        <h3 className="text-sm font-semibold text-zinc-200 flex items-center gap-2">
          {t('views.project.members.listTitle')}
        </h3>
        {canManage && (
          <button
            onClick={() => setAddModalOpen(true)}
            className="flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300 font-medium transition-colors border-none bg-transparent cursor-pointer"
          >
            <Plus size={13} />
            {t('views.project.members.addMember')}
          </button>
        )}
      </div>

      {members.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-zinc-400 text-xs font-mono mb-3">{t('views.project.members.noMembers')}</p>
          {canManage && (
            <Button
              onClick={() => setAddModalOpen(true)}
              className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs py-1.5 h-8"
            >
              {t('views.project.members.addMember')}
            </Button>
          )}
        </div>
      ) : (
        <div className="divide-y divide-zinc-850/60 max-h-[420px] overflow-y-auto pr-1">
          {members.map((member) => {
            const initials = (member.realName || member.username || 'U').slice(0, 2).toUpperCase()
            return (
              <div key={member.id} className="flex justify-between items-center py-3 first:pt-0 last:pb-0">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar className="w-9 h-9 border border-zinc-850 shrink-0">
                    {member.avatar && <AvatarImage src={member.avatar} />}
                    <AvatarFallback className="bg-zinc-850 text-zinc-350 text-xs">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-zinc-200 truncate">
                        {member.realName || member.username}
                      </span>
                      <span className={`px-1.5 py-0.5 rounded border text-[9px] font-mono leading-none ${getRoleBadgeStyles(member.roleCode)}`}>
                        {member.roleName}
                      </span>
                    </div>
                    <div className="text-[10px] text-zinc-400 font-mono mt-0.5 flex flex-wrap gap-x-2">
                      {member.email && <span className="truncate">{member.email}</span>}
                      {member.joinedAt && <span>{t('views.project.members.joinedAt', { date: formatDate(member.joinedAt) })}</span>}
                    </div>
                  </div>
                </div>

                {canManage && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        className="flex items-center justify-center w-8 h-8 rounded-md text-zinc-400 hover:bg-zinc-850 hover:text-zinc-200 transition-colors border-none bg-transparent cursor-pointer shrink-0"
                        aria-label={t('views.project.members.manageMember')}
                      >
                        <MoreHorizontal size={15} />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-32 bg-zinc-950 border border-zinc-850 text-zinc-100">
                      <DropdownMenuItem onClick={() => handleEditRole(member)} className="flex items-center gap-2 cursor-pointer hover:bg-zinc-900 focus:bg-zinc-900">
                        <ShieldAlert size={13} className="text-zinc-400" />
                        <span>{t('views.project.members.editRole')}</span>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator className="bg-zinc-900" />
                      <DropdownMenuItem onClick={() => handleRemove(member)} className="flex items-center gap-2 cursor-pointer text-pink-400 hover:text-pink-300 hover:bg-zinc-900 focus:bg-zinc-900">
                        <UserMinus size={13} />
                        <span>{t('views.project.members.removeMember')}</span>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Add Member dialog */}
      <AddMemberModal
        open={addModalOpen}
        onOpenChange={setAddModalOpen}
        projectId={projectId}
        existingMemberIds={existingMemberIds}
        onAddMember={onAddMember}
      />

      {/* Edit Role dialog */}
      <EditMemberRoleModal
        open={editModalOpen}
        onOpenChange={setEditModalOpen}
        projectId={projectId}
        member={selectedMember}
        onUpdateRole={onUpdateRole}
      />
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
export default ProjectMemberList

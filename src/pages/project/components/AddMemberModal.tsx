import React, { useState, useEffect, useCallback } from 'react'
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
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { searchUsers, getUserList, type User } from '@/api/modules/user'
import { getRoleList, type RoleSummary } from '@/api/modules/system'

interface AddMemberModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  projectId: number
  existingMemberIds: number[]
  onAddMember: (userId: number, roleId: number, remark?: string) => Promise<unknown>
}

export const AddMemberModal: React.FC<AddMemberModalProps> = ({
  open,
  onOpenChange,
  projectId: _projectId,
  existingMemberIds,
  onAddMember
}) => {
  const { t } = useTranslation()
  const [loading, setLoading] = useState(false)
  const [userLoading, setUserLoading] = useState(false)
  const [rolesLoading, setRolesLoading] = useState(false)

  // Options
  const [users, setUsers] = useState<User[]>([])
  const [roles, setRoles] = useState<RoleSummary[]>([])

  // Form state
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null)
  const [selectedRoleId, setSelectedRoleId] = useState<number | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [remark, setRemark] = useState('')

  // Load default users and roles list
  const loadInitialData = useCallback(async () => {
    setUserLoading(true)
    setRolesLoading(true)
    try {
      // Load first 100 users
      const userRes = await getUserList({ page: 1, pageSize: 100 })
      const filteredUsers = (userRes?.list || []).filter(
        (u) => !existingMemberIds.includes(u.id)
      )
      setUsers(filteredUsers)

      // Load roles list
      const roleRes = await getRoleList()
      setRoles(roleRes || [])
      if (roleRes && roleRes.length > 0) {
        // Find DEVELOPER or first role as default
        const devRole = roleRes.find(r => r.roleCode === 'DEVELOPER' || r.roleCode === 'ROLE_DEVELOPER')
        setSelectedRoleId(devRole ? devRole.id : roleRes[0]?.id ?? null)
      }
    } catch (err: unknown) {
      toast.error(t('toast.project.initFailed', { detail: err instanceof Error ? err.message : '' }))
    } finally {
      setUserLoading(false)
      setRolesLoading(false)
    }
  }, [existingMemberIds, t])

  useEffect(() => {
    if (open) {
      loadInitialData()
      setSelectedUserId(null)
      setSearchQuery('')
      setRemark('')
    }
  }, [open, loadInitialData])

  // Handle user search on input query change
  const handleUserSearch = async (query: string) => {
    setSearchQuery(query)
    if (!query.trim()) {
      loadInitialData()
      return
    }
    setUserLoading(true)
    try {
      const results = await searchUsers(query)
      const filtered = (results || []).filter(
        (u) => !existingMemberIds.includes(u.id)
      )
      setUsers(filtered)
    } catch {
      // ignore failures
    } finally {
      setUserLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedUserId) {
      toast.error(t('toast.project.selectUser'))
      return
    }
    if (!selectedRoleId) {
      toast.error(t('toast.project.selectRole'))
      return
    }

    setLoading(true)
    try {
      await onAddMember(selectedUserId, selectedRoleId, remark || undefined)
      toast.success(t('toast.project.memberAdded'))
      onOpenChange(false)
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t('toast.project.memberAddFailed'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md bg-zinc-950 border border-zinc-800 text-zinc-100">
        <DialogHeader>
          <DialogTitle className="text-zinc-100">{t('views.project.members.addMemberTitle')}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          {/* User Selection */}
          <div className="space-y-1.5 relative">
            <Label className="text-zinc-300">{t('views.project.members.selectUserLabel')}</Label>
            
            {/* Custom searchable input */}
            <div className="flex gap-2">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => handleUserSearch(e.target.value)}
                placeholder={
                  selectedUserId
                    ? users.find(u => u.id === selectedUserId)?.realName || users.find(u => u.id === selectedUserId)?.username || t('views.project.members.userSelected')
                    : t('views.project.members.searchUserPlaceholder')
                }
                className="w-full rounded-md border border-zinc-850 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              {selectedUserId && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setSelectedUserId(null)
                    setSearchQuery('')
                  }}
                  className="border-zinc-800 hover:bg-zinc-900 text-zinc-400 text-xs shrink-0"
                >
                  {t('views.project.members.clear')}
                </Button>
              )}
            </div>

            {/* Custom dropdown suggestions */}
            {!selectedUserId && searchQuery && (
              <div className="absolute z-10 w-full mt-1 bg-zinc-900 border border-zinc-800 rounded-md shadow-lg max-h-48 overflow-y-auto">
                {userLoading ? (
                  <div className="p-3 text-zinc-400 text-xs text-center">{t('views.project.members.searching')}</div>
                ) : users.length === 0 ? (
                  <div className="p-3 text-zinc-400 text-xs text-center">{t('views.project.members.noMatchingUsers')}</div>
                ) : (
                  users.map((u) => {
                    const initials = (u.realName || u.username || 'U').slice(0, 2).toUpperCase()
                    return (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => {
                          setSelectedUserId(u.id)
                          setSearchQuery('')
                        }}
                        className="w-full flex items-center gap-3 px-3 py-2 text-left hover:bg-zinc-800/80 transition-colors border-none bg-transparent"
                      >
                        <Avatar className="w-6 h-6 shrink-0 border border-zinc-800">
                          {u.avatar && <AvatarImage src={u.avatar} />}
                          <AvatarFallback className="bg-zinc-850 text-zinc-300 text-[10px]">
                            {initials}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 truncate">
                          <span className="text-zinc-200 text-xs font-medium mr-2">
                            {u.realName || u.username}
                          </span>
                          <span className="text-zinc-400 text-[10px] font-mono">
                            {u.email}
                          </span>
                        </div>
                      </button>
                    )
                  })
                )}
              </div>
            )}
            
            {/* Quick list of available users if no search is active */}
            {!selectedUserId && !searchQuery && (
              <div className="border border-zinc-850 bg-zinc-900/40 rounded-lg p-2 max-h-36 overflow-y-auto space-y-1">
                {userLoading ? (
                  <div className="text-center text-zinc-400 text-xs py-4">{t('views.project.members.loading')}</div>
                ) : users.length === 0 ? (
                  <div className="text-center text-zinc-400 text-xs py-4">{t('views.project.members.noUsersToAdd')}</div>
                ) : (
                  users.slice(0, 10).map((u) => {
                    const initials = (u.realName || u.username || 'U').slice(0, 2).toUpperCase()
                    return (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => setSelectedUserId(u.id)}
                        className="w-full flex items-center gap-2.5 px-2 py-1.5 rounded hover:bg-zinc-850 text-left border-none bg-transparent transition-colors"
                      >
                        <Avatar className="w-5.5 h-5.5 border border-zinc-800">
                          {u.avatar && <AvatarImage src={u.avatar} />}
                          <AvatarFallback className="bg-zinc-800 text-zinc-300 text-[9px]">
                            {initials}
                          </AvatarFallback>
                        </Avatar>
                        <span className="text-zinc-200 text-xs font-medium truncate flex-1">
                          {u.realName || u.username}
                        </span>
                        <span className="text-[10px] text-zinc-400 font-mono truncate max-w-[120px]">
                          {u.email}
                        </span>
                      </button>
                    )
                  })
                )}
              </div>
            )}

            {/* Selected User display */}
            {selectedUserId && (
              <div className="flex items-center gap-3 p-3 bg-zinc-900/60 border border-zinc-850 rounded-lg">
                {(() => {
                  const u = users.find(x => x.id === selectedUserId)
                  const initials = (u?.realName || u?.username || 'U').slice(0, 2).toUpperCase()
                  return (
                    <>
                      <Avatar className="w-8 h-8 border border-zinc-800">
                        {u?.avatar && <AvatarImage src={u.avatar} />}
                        <AvatarFallback className="bg-indigo-650 text-white text-xs">
                          {initials}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-zinc-100 leading-none truncate">
                          {u?.realName || u?.username}
                        </p>
                        <p className="text-xs text-zinc-400 font-mono mt-1 truncate">
                          {u?.email || t('views.project.members.noEmail')}
                        </p>
                      </div>
                    </>
                  )
                })()}
              </div>
            )}
          </div>

          {/* Role Selection */}
          <div className="space-y-1.5">
            <Label htmlFor="role-select" className="text-zinc-300">{t('views.project.members.roleLabel')}</Label>
            {rolesLoading ? (
              <p className="text-xs text-zinc-400">{t('views.project.members.loadingRoles')}</p>
            ) : (
              <select
                id="role-select"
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
            {selectedRoleId && roles.length > 0 && (
              <p className="text-[10px] text-zinc-400 font-mono italic px-1">
                {roles.find(r => r.id === selectedRoleId)?.description || t('views.project.members.noDescription')}
              </p>
            )}
          </div>

          {/* Remark / Description */}
          <div className="space-y-1.5">
            <Label htmlFor="member-remark" className="text-zinc-300">{t('views.project.members.remarkLabel')}</Label>
            <input
              id="member-remark"
              type="text"
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
              placeholder={t('views.project.members.remarkPlaceholder')}
              className="w-full rounded-md border border-zinc-850 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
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
              disabled={loading || !selectedUserId}
              className="bg-indigo-600 hover:bg-indigo-500 text-white"
            >
              {loading ? t('views.project.members.adding') : t('views.project.members.confirmAdd')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
export default AddMemberModal

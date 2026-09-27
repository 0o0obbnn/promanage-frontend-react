/**
 * 用户信息页（M3-08）。
 * 个人资料查看/编辑，接真实 /api/v1/users（getCurrentUser / updateCurrentUser）。
 */
import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { User as UserIcon, Mail, Phone, Building, Briefcase } from 'lucide-react'
import { getCurrentUser, updateCurrentUser } from '@/api/modules/user'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'

export function UserProfilePage() {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const { data: me } = useQuery({
    queryKey: ['current-user'],
    queryFn: () => getCurrentUser(),
  })

  const [editing, setEditing] = useState(false)
  const [realName, setRealName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [department, setDepartment] = useState('')
  const [position, setPosition] = useState('')

  useEffect(() => {
    if (me) {
      setRealName(me.realName ?? '')
      setEmail(me.email ?? '')
      setPhone(me.phone ?? '')
      setDepartment(me.department ?? '')
      setPosition(me.position ?? '')
    }
  }, [me])

  const updateMutation = useMutation({
    mutationFn: () => updateCurrentUser({ realName, email, phone, department, position }),
    onSuccess: () => {
      toast.success(t('toast.common.profileUpdated'))
      setEditing(false)
      qc.invalidateQueries({ queryKey: ['current-user'] })
    },
  })

  const Field = ({ icon: Icon, label, value, editing: e, onChange }: { icon: typeof Mail; label: string; value: string; editing?: boolean; onChange?: (v: string) => void }) => (
    <div className="flex items-center gap-3 py-2.5 border-b border-zinc-800/60 last:border-0">
      <Icon size={14} className="text-zinc-400 shrink-0" />
      <span className="text-xs text-zinc-400 w-20 shrink-0">{label}</span>
      {e && onChange ? (
        <Input value={value} onChange={(e2) => onChange(e2.target.value)} className="flex-1 h-7 bg-zinc-950 border-zinc-800 text-xs" />
      ) : (
        <span className="text-xs text-zinc-200">{value || '-'}</span>
      )}
    </div>
  )

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-zinc-100">{t('views.user.title')}</h1>
          <p className="text-xs text-zinc-400 mt-0.5">{t('views.user.subtitle')}</p>
        </div>
        {!editing ? (
          <Button onClick={() => setEditing(true)} variant="outline" className="border-zinc-800 text-zinc-300 text-xs h-8">{t('views.user.edit')}</Button>
        ) : (
          <div className="flex gap-2">
            <Button onClick={() => setEditing(false)} variant="outline" className="border-zinc-800 text-zinc-400 text-xs h-8">{t('views.user.cancel')}</Button>
            <Button onClick={() => updateMutation.mutate()} disabled={updateMutation.isPending} className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs h-8">{t('views.user.save')}</Button>
          </div>
        )}
      </div>

      <div className="bg-zinc-900/40 border border-zinc-800 rounded-xl p-5">
        <div className="flex items-center gap-3 pb-4 border-b border-zinc-800">
          <div className="w-12 h-12 rounded-full bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center">
            <UserIcon size={20} className="text-indigo-400" />
          </div>
          <div>
            <div className="text-sm font-medium text-zinc-100">{me?.username ?? '-'}</div>
            <div className="text-xs text-zinc-400">{me?.realName || t('views.user.noName')}</div>
          </div>
        </div>
        <div className="mt-2">
          <Field icon={UserIcon} label={t('views.user.username')} value={me?.username ?? ''} />
          <Field icon={UserIcon} label={t('views.user.realName')} value={realName} editing={editing} onChange={setRealName} />
          <Field icon={Mail} label={t('views.user.email')} value={email} editing={editing} onChange={setEmail} />
          <Field icon={Phone} label={t('views.user.phone')} value={phone} editing={editing} onChange={setPhone} />
          <Field icon={Building} label={t('views.user.department')} value={department} editing={editing} onChange={setDepartment} />
          <Field icon={Briefcase} label={t('views.user.position')} value={position} editing={editing} onChange={setPosition} />
        </div>
      </div>
    </div>
  )
}

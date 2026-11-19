/**
 * 设置页（M3-06）。
 * 个人资料 + 通知偏好，接真实 /api/v1/users（updateCurrentUser）与通知设置端点。
 */
import { useState, useEffect } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getCurrentUser, updateCurrentUser } from '@/api/modules/user'
import { useNotificationSettings, useUpdateNotificationSettings } from '@/hooks/useNotification'
import { OpenPlatformPanel } from './OpenPlatformPanel'
import { SubscriptionPanel } from './SubscriptionPanel'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'

export function SettingsPage() {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const { data: me } = useQuery({
    queryKey: ['current-user'],
    queryFn: () => getCurrentUser(),
  })
  const { data: notifSettings } = useNotificationSettings()
  const updateSettings = useUpdateNotificationSettings()

  const [realName, setRealName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')

  useEffect(() => {
    if (me) {
      setRealName(me.realName ?? '')
      setEmail(me.email ?? '')
      setPhone(me.phone ?? '')
    }
  }, [me])

  const profileMutation = useMutation({
    mutationFn: () => updateCurrentUser({ realName, email, phone }),
    onSuccess: () => {
      toast.success(t('toast.common.profileSaved'))
      qc.invalidateQueries({ queryKey: ['current-user'] })
    },
  })

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-lg font-semibold text-zinc-100">{t('views.settings.pageTitle')}</h1>
        <p className="text-xs text-zinc-400 mt-0.5">{t('views.settings.pageSubtitle')}</p>
      </div>

      {/* 个人资料 */}
      <section className="bg-zinc-900/40 border border-zinc-800 rounded-xl p-5 space-y-4">
        <h2 className="text-sm font-medium text-zinc-200">{t('views.settings.profileSection')}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label className="text-xs text-zinc-400">{t('views.settings.username')}</Label>
            <Input value={me?.username ?? ''} disabled className="bg-zinc-950 border-zinc-800 text-xs text-zinc-400" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs text-zinc-400">{t('views.settings.realName')}</Label>
            <Input value={realName} onChange={(e) => setRealName(e.target.value)} className="bg-zinc-950 border-zinc-800 text-xs" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs text-zinc-400">{t('views.settings.emailField')}</Label>
            <Input value={email} onChange={(e) => setEmail(e.target.value)} className="bg-zinc-950 border-zinc-800 text-xs" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs text-zinc-400">{t('views.settings.phone')}</Label>
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} className="bg-zinc-950 border-zinc-800 text-xs" />
          </div>
        </div>
        <Button
          onClick={() => profileMutation.mutate()}
          disabled={profileMutation.isPending}
          className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs h-8"
        >
          {t('views.settings.saveProfile')}
        </Button>
      </section>

      {/* 通知偏好 */}
      <section className="bg-zinc-900/40 border border-zinc-800 rounded-xl p-5 space-y-4">
        <h2 className="text-sm font-medium text-zinc-200">{t('views.settings.notificationPrefs')}</h2>
        <div className="space-y-3">
          {[
            { key: 'emailEnabled' as const, label: t('views.settings.emailEnabledLabel'), desc: t('views.settings.emailEnabledDesc') },
            { key: 'pushEnabled' as const, label: t('views.settings.pushEnabled'), desc: t('views.settings.pushDesc') },
          ].map((item) => (
            <div key={item.key} className="flex items-center justify-between py-2 border-b border-zinc-800/60 last:border-0">
              <div>
                <div className="text-xs text-zinc-200">{item.label}</div>
                <div className="text-[10px] text-zinc-400 mt-0.5">{item.desc}</div>
              </div>
              <button
                onClick={() => updateSettings.mutate({ [item.key]: !notifSettings?.[item.key] })}
                className={`relative w-10 h-5 rounded-full transition-colors shrink-0 ${notifSettings?.[item.key] ? 'bg-indigo-600' : 'bg-zinc-700'}`}
              >
                <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${notifSettings?.[item.key] ? 'translate-x-5' : 'translate-x-0.5'}`} />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* 开放平台（Webhook + API Token）*/}
      <OpenPlatformPanel />

      {/* 订阅计划（组织级，org:update 可操作）*/}
      <SubscriptionPanel />
    </div>
  )
}

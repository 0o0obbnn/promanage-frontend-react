/**
 * 设置页 — 开放平台面板（M4 开放平台）。
 * API Token 签发/吊销/删除 + Webhook 创建/启停/删除。
 * 明文 token 仅在签发响应中出现一次，弹层展示并提示用户立即保存。
 */
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { openPlatformApi, type ApiToken, type Webhook } from '@/api/modules/openPlatform'
import { useAuthStore } from '@/stores/useAuthStore'

const STATUS_LABEL = {
  webhook: (s: number) => (s === 0 ? 'views.openPlatform.status.enabled' : 'views.openPlatform.status.disabled'),
  token: (s: number) => (s === 0 ? 'views.openPlatform.token.active' : 'views.openPlatform.token.revoked'),
}

export function OpenPlatformPanel() {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const canManage = hasPermission('token:manage') && hasPermission('webhook:manage')
  const canView = hasPermission('token:view') || hasPermission('webhook:view')

  const [tokenName, setTokenName] = useState('')
  const [webhookName, setWebhookName] = useState('')
  const [webhookUrl, setWebhookUrl] = useState('')
  const [createdToken, setCreatedToken] = useState<string | null>(null)

  const { data: tokens = [] } = useQuery({
    queryKey: ['open-platform', 'tokens'],
    queryFn: () => openPlatformApi.listTokens(),
    enabled: canView,
  })
  const { data: webhooks = [] } = useQuery({
    queryKey: ['open-platform', 'webhooks'],
    queryFn: () => openPlatformApi.listWebhooks(),
    enabled: canView,
  })

  const invalidate = (key: string) => qc.invalidateQueries({ queryKey: ['open-platform', key] })

  const createToken = useMutation({
    mutationFn: () => openPlatformApi.createToken({ name: tokenName }),
    onSuccess: (res) => {
      setCreatedToken(res.token)
      setTokenName('')
      toast.success(t('views.openPlatform.token.createdToast'))
      invalidate('tokens')
    },
  })
  const revokeToken = useMutation({
    mutationFn: (id: number) => openPlatformApi.revokeToken(id),
    onSuccess: () => {
      toast.success(t('views.openPlatform.token.revokedToast'))
      invalidate('tokens')
    },
  })
  const deleteToken = useMutation({
    mutationFn: (id: number) => openPlatformApi.deleteToken(id),
    onSuccess: () => {
      toast.success(t('views.openPlatform.token.deletedToast'))
      invalidate('tokens')
    },
  })
  const createWebhook = useMutation({
    mutationFn: () => openPlatformApi.createWebhook({ name: webhookName, url: webhookUrl }),
    onSuccess: () => {
      setWebhookName('')
      setWebhookUrl('')
      toast.success(t('views.openPlatform.webhook.createdToast'))
      invalidate('webhooks')
    },
  })
  const toggleWebhook = useMutation({
    mutationFn: (w: Webhook) =>
      openPlatformApi.updateWebhook(w.id, { status: w.status === 0 ? 'DISABLED' : 'ENABLED' }),
    onSuccess: () => invalidate('webhooks'),
  })
  const deleteWebhook = useMutation({
    mutationFn: (id: number) => openPlatformApi.deleteWebhook(id),
    onSuccess: () => invalidate('webhooks'),
  })

  if (!canView) return null

  return (
    <section className="bg-zinc-900/40 border border-zinc-800 rounded-xl p-5 space-y-4">
      <h2 className="text-sm font-medium text-zinc-200">{t('views.openPlatform.title')}</h2>
      <p className="text-[10px] text-zinc-400">{t('views.openPlatform.subtitle')}</p>

      {/* API Token */}
      <div className="space-y-3">
        <h3 className="text-xs font-medium text-zinc-300">{t('views.openPlatform.token.section')}</h3>
        <div className="flex gap-2">
          <Input
            value={tokenName}
            onChange={(e) => setTokenName(e.target.value)}
            placeholder={t('views.openPlatform.token.namePlaceholder')}
            className="bg-zinc-950 border-zinc-800 text-xs"
            maxLength={100}
          />
          {canManage && (
            <Button
              onClick={() => createToken.mutate()}
              disabled={!tokenName.trim() || createToken.isPending}
              className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs h-8 shrink-0"
            >
              {t('views.openPlatform.token.create')}
            </Button>
          )}
        </div>
        {tokens.map((tk: ApiToken) => (
          <div
            key={tk.id}
            className="flex items-center justify-between py-2 border-b border-zinc-800/60 last:border-0"
          >
            <div className="min-w-0">
              <div className="text-xs text-zinc-200 truncate">
                {tk.name}
                <span className="ml-2 font-mono text-zinc-400">{tk.tokenPrefix}…</span>
                <span
                  className={`ml-2 text-[10px] ${tk.status === 0 ? 'text-emerald-400' : 'text-zinc-400'}`}
                >
                  {t(STATUS_LABEL.token(tk.status))}
                </span>
              </div>
              <div className="text-[10px] text-zinc-400 mt-0.5">
                {tk.scopes}
                {tk.lastUsedAt ? ` · ${t('views.openPlatform.token.lastUsed')}: ${tk.lastUsedAt}` : ''}
              </div>
            </div>
            {canManage && (
              <div className="flex gap-2 shrink-0">
                {tk.status === 0 && (
                  <Button
                    onClick={() => revokeToken.mutate(tk.id)}
                    disabled={revokeToken.isPending}
                    className="bg-amber-600 hover:bg-amber-500 text-white text-xs h-7 px-2"
                  >
                    {t('views.openPlatform.token.revoke')}
                  </Button>
                )}
                <Button
                  onClick={() => deleteToken.mutate(tk.id)}
                  disabled={deleteToken.isPending}
                  className="bg-zinc-700 hover:bg-zinc-600 text-white text-xs h-7 px-2"
                >
                  {t('views.openPlatform.token.delete')}
                </Button>
              </div>
            )}
          </div>
        ))}
        {tokens.length === 0 && (
          <div className="text-[10px] text-zinc-400 py-2">{t('views.openPlatform.token.empty')}</div>
        )}
      </div>

      {/* Webhook */}
      <div className="space-y-3 pt-2 border-t border-zinc-800/60">
        <h3 className="text-xs font-medium text-zinc-300">{t('views.openPlatform.webhook.section')}</h3>
        {canManage && (
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_1.4fr_auto] gap-2">
            <Input
              value={webhookName}
              onChange={(e) => setWebhookName(e.target.value)}
              placeholder={t('views.openPlatform.webhook.namePlaceholder')}
              className="bg-zinc-950 border-zinc-800 text-xs"
              maxLength={100}
            />
            <Input
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
              placeholder="https://example.com/hook"
              className="bg-zinc-950 border-zinc-800 text-xs"
              maxLength={500}
            />
            <Button
              onClick={() => createWebhook.mutate()}
              disabled={!webhookName.trim() || !webhookUrl.trim() || createWebhook.isPending}
              className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs h-8 shrink-0"
            >
              {t('views.openPlatform.webhook.create')}
            </Button>
          </div>
        )}
        {webhooks.map((w: Webhook) => (
          <div
            key={w.id}
            className="flex items-center justify-between py-2 border-b border-zinc-800/60 last:border-0"
          >
            <div className="min-w-0">
              <div className="text-xs text-zinc-200 truncate">
                {w.name}
                <span
                  className={`ml-2 text-[10px] ${w.status === 0 ? 'text-emerald-400' : 'text-zinc-400'}`}
                >
                  {t(STATUS_LABEL.webhook(w.status))}
                </span>
              </div>
              <div className="text-[10px] text-zinc-400 mt-0.5 font-mono truncate">{w.url}</div>
            </div>
            {canManage && (
              <div className="flex gap-2 shrink-0">
                <Button
                  onClick={() => toggleWebhook.mutate(w)}
                  disabled={toggleWebhook.isPending}
                  className="bg-zinc-700 hover:bg-zinc-600 text-white text-xs h-7 px-2"
                >
                  {w.status === 0 ? t('views.openPlatform.webhook.disable') : t('views.openPlatform.webhook.enable')}
                </Button>
                <Button
                  onClick={() => deleteWebhook.mutate(w.id)}
                  disabled={deleteWebhook.isPending}
                  className="bg-zinc-700 hover:bg-zinc-600 text-white text-xs h-7 px-2"
                >
                  {t('views.openPlatform.webhook.delete')}
                </Button>
              </div>
            )}
          </div>
        ))}
        {webhooks.length === 0 && (
          <div className="text-[10px] text-zinc-400 py-2">{t('views.openPlatform.webhook.empty')}</div>
        )}
      </div>

      {/* 明文 token 一次性弹层 */}
      {createdToken && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center px-4">
          <div className="bg-zinc-900 border border-zinc-700 rounded-xl p-5 max-w-lg w-full space-y-3">
            <Label className="text-sm text-zinc-200">{t('views.openPlatform.token.copyTitle')}</Label>
            <p className="text-xs text-amber-400">{t('views.openPlatform.token.copyWarning')}</p>
            <code className="block bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-xs text-emerald-400 font-mono break-all">
              {createdToken}
            </code>
            <div className="flex justify-end">
              <Button
                onClick={() => {
                  void navigator.clipboard?.writeText(createdToken)
                  toast.success(t('views.openPlatform.token.copiedToast'))
                }}
                className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs h-8"
              >
                {t('views.openPlatform.token.copy')}
              </Button>
              <Button
                onClick={() => setCreatedToken(null)}
                className="ml-2 bg-zinc-700 hover:bg-zinc-600 text-white text-xs h-8"
              >
                {t('views.openPlatform.close')}
              </Button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

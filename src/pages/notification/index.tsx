import React, { useState, useEffect } from 'react'
import {
  Bell,
  Mail,
  CheckSquare,
  FileText,
  RefreshCw,
  Bug,
  MessageSquare,
  AtSign,
  Check,
  Trash2,
  Archive,
  User,
  Calendar,
  Settings,
  Sliders,
  FileCheck,
  Loader2,
  ShieldCheck,
  XCircle,
  Pause
} from 'lucide-react'
import {
  useNotifications,
  useNotificationUnreadCount,
  useMarkNotificationAsRead,
  useMarkAllNotificationsAsRead,
  useDeleteNotification,
  useClearReadNotifications,
  useNotificationSettings,
  useUpdateNotificationSettings,
  useNotificationRules
} from '@/hooks/useNotification'
import {
  useInboxItems,
  useInboxApprovals,
  useApproveInboxItem,
  useRejectInboxItem,
  useReassignInboxItem,
  useBatchClaimInboxItems,
  useBatchArchiveInboxItems
} from '@/hooks/useInbox'
import { NotificationType, NotificationPriority } from '@/types/notification'
import type { ApprovalItem } from '@/api/modules/inbox'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/common/Can'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'
import dayjs from 'dayjs'
import { UserPicker } from './components/UserPicker'
import { BulkActions } from '@/components/common/BulkActions'

export function NotificationsPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState<'notifications' | 'inbox' | 'approvals' | 'settings'>('notifications')

  // --- TAB 1: NOTIFICATIONS DATA ---
  const [notiFilterType, setNotiFilterType] = useState<NotificationType | 'ALL'>('ALL')
  const [notiFilterRead, setNotiFilterRead] = useState<'ALL' | 'UNREAD'>('UNREAD')

  const { data: notificationsData, isLoading: isLoadingNoti } = useNotifications({
    type: notiFilterType !== 'ALL' ? notiFilterType : undefined,
    isRead: notiFilterRead === 'UNREAD' ? false : undefined,
    page: 1,
    pageSize: 100
  })

  const { data: unreadCount } = useNotificationUnreadCount()
  const markAsReadMutation = useMarkNotificationAsRead()
  const markAllReadMutation = useMarkAllNotificationsAsRead()
  const deleteNotiMutation = useDeleteNotification()
  const clearReadMutation = useClearReadNotifications()

  // --- TAB 2: INBOX DATA ---
  const [inboxFilterStatus, setInboxFilterStatus] = useState<'PENDING' | 'DONE' | 'ALL'>('PENDING')
  const { data: inboxData, isLoading: isLoadingInbox } = useInboxItems({
    page: 1,
    pageSize: 50,
    status: inboxFilterStatus !== 'ALL' ? inboxFilterStatus : undefined
  })
  const claimMutation = useBatchClaimInboxItems()
  const archiveMutation = useBatchArchiveInboxItems()
  const [selectedInboxIds, setSelectedInboxIds] = useState<number[]>([])

  // Reset inbox selection when filter changes (the visible list changes).
  useEffect(() => {
    setSelectedInboxIds([])
  }, [inboxFilterStatus])

  const toggleInboxItem = (id: number) => {
    setSelectedInboxIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }

  const handleBatchClaim = () => {
    if (selectedInboxIds.length === 0) return
    claimMutation.mutate(
      { itemIds: selectedInboxIds },
      { onSuccess: () => setSelectedInboxIds([]) }
    )
  }

  const handleBatchArchive = () => {
    if (selectedInboxIds.length === 0) return
    archiveMutation.mutate(
      { itemIds: selectedInboxIds },
      { onSuccess: () => setSelectedInboxIds([]) }
    )
  }

  // --- TAB 3: APPROVALS DATA ---
  const { data: approvalsData, isLoading: isLoadingApprovals } = useInboxApprovals({
    page: 1,
    pageSize: 50
  })
  const approveMutation = useApproveInboxItem()
  const rejectMutation = useRejectInboxItem()
  const reassignMutation = useReassignInboxItem()

  // Approval actions dialog state
  const [selectedApproval, setSelectedApproval] = useState<ApprovalItem | null>(null)
  const [approvalActionType, setApprovalActionType] = useState<'approve' | 'reject' | 'reassign'>('approve')
  const [approvalComment, setApprovalComment] = useState('')
  const [reassignUserId, setReassignUserId] = useState('')

  // --- TAB 4: SETTINGS ---
  const { data: settingsData } = useNotificationSettings()
  const updateSettingsMutation = useUpdateNotificationSettings()
  const { data: rulesList = [] } = useNotificationRules()

  const handleApprovalActionSubmit = () => {
    if (!selectedApproval) return
    const payload = { comment: approvalComment.trim() || undefined }
    
    if (approvalActionType === 'approve') {
      approveMutation.mutate({ approvalId: selectedApproval.id, payload }, {
        onSuccess: () => setSelectedApproval(null)
      })
    } else if (approvalActionType === 'reject') {
      rejectMutation.mutate({ approvalId: selectedApproval.id, payload }, {
        onSuccess: () => setSelectedApproval(null)
      })
    } else if (approvalActionType === 'reassign') {
      const assigneeId = parseInt(reassignUserId)
      if (!assigneeId) {
        toast.error(t('toast.common.selectReassignUser'))
        return
      }
      reassignMutation.mutate({
        approvalId: selectedApproval.id,
        payload: { ...payload, targetAssigneeId: assigneeId }
      }, {
        onSuccess: () => setSelectedApproval(null)
      })
    }
  }

  // Helpers
  const getNotiPriorityColor = (priority: NotificationPriority) => {
    switch (priority) {
      case NotificationPriority.URGENT:
        return 'border-l-pink-600 bg-pink-950/5'
      case NotificationPriority.HIGH:
        return 'border-l-amber-500 bg-amber-950/5'
      case NotificationPriority.NORMAL:
        return 'border-l-indigo-500 bg-zinc-900/10'
      case NotificationPriority.LOW:
        return 'border-l-zinc-700 bg-zinc-900/5'
      default:
        return 'border-l-zinc-800'
    }
  }

  const getNotiIcon = (type: NotificationType) => {
    switch (type) {
      case NotificationType.SYSTEM:
        return <Sliders className="w-4 h-4 text-emerald-500" />
      case NotificationType.TASK:
        return <CheckSquare className="w-4 h-4 text-violet-500" />
      case NotificationType.DOCUMENT:
        return <FileText className="w-4 h-4 text-sky-400" />
      case NotificationType.CHANGE:
        return <RefreshCw className="w-4 h-4 text-amber-500" />
      case NotificationType.TEST:
        return <Bug className="w-4 h-4 text-pink-500" />
      case NotificationType.COMMENT:
        return <MessageSquare className="w-4 h-4 text-indigo-400" />
      case NotificationType.MENTION:
        return <AtSign className="w-4 h-4 text-yellow-400" />
      case NotificationType.APPROVAL:
        return <FileCheck className="w-4 h-4 text-teal-400" />
      default:
        return <Bell className="w-4 h-4 text-zinc-400" />
    }
  }

  const getNotiTypeLabel = (type: NotificationType) => {
    switch (type) {
      case NotificationType.SYSTEM:
        return t('views.notification.typeSystem')
      case NotificationType.TASK:
        return t('views.notification.typeTask')
      case NotificationType.DOCUMENT:
        return t('views.notification.typeDocument')
      case NotificationType.CHANGE:
        return t('views.notification.typeChange')
      case NotificationType.TEST:
        return t('views.notification.typeTest')
      case NotificationType.COMMENT:
        return t('views.notification.typeComment')
      case NotificationType.MENTION:
        return t('views.notification.typeMention')
      case NotificationType.APPROVAL:
        return t('views.notification.typeApproval')
      default:
        return t('views.notification.typeDefault')
    }
  }

  return (
    <div className="flex-1 flex flex-col space-y-6 max-w-5xl mx-auto w-full py-4 px-2">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-zinc-100 flex items-center gap-2">
            <Bell className="w-6 h-6 text-indigo-500" />
            {t('views.notification.title')}
          </h1>
          <p className="text-sm text-zinc-400">
            {t('views.notification.subtitle')}
          </p>
        </div>

        {/* Global actions */}
        {activeTab === 'notifications' && notificationsData && notificationsData.list.length > 0 && (
          <div className="flex items-center gap-2">
            <Can permission="notification:update" fallback={null}>
              <Button
                variant="outline"
                size="sm"
                onClick={() => markAllReadMutation.mutate()}
                className="text-xs border-zinc-800 hover:border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-300"
              >
                <Check className="w-3.5 h-3.5 mr-1" />
                {t('views.notification.markAllRead')}
              </Button>
            </Can>
            <Can permission="notification:delete" fallback={null}>
              <Button
                variant="outline"
                size="sm"
                onClick={() => clearReadMutation.mutate()}
                className="text-xs border-zinc-800 hover:border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200"
              >
                <Trash2 className="w-3.5 h-3.5 mr-1" />
                {t('views.notification.clearRead')}
              </Button>
            </Can>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex border-b border-zinc-800 gap-1 overflow-x-auto">
        <button
          onClick={() => setActiveTab('notifications')}
          className={`px-4 py-2.5 border-b-2 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer flex items-center gap-2 ${
            activeTab === 'notifications'
              ? 'border-indigo-500 text-zinc-100 bg-indigo-950/20'
              : 'border-transparent text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Bell className="w-4 h-4" />
          {t('views.notification.tabNotifications')}
          {unreadCount && unreadCount.total > 0 && (
            <span className="ml-1 px-1.5 py-0.5 text-[9px] font-bold bg-indigo-600 text-white rounded-full">
              {unreadCount.total}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('inbox')}
          className={`px-4 py-2.5 border-b-2 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer flex items-center gap-2 ${
            activeTab === 'inbox'
              ? 'border-indigo-500 text-zinc-100 bg-indigo-950/20'
              : 'border-transparent text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Mail className="w-4 h-4" />
          {t('views.notification.tabInbox')}
        </button>

        <button
          onClick={() => setActiveTab('approvals')}
          className={`px-4 py-2.5 border-b-2 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer flex items-center gap-2 ${
            activeTab === 'approvals'
              ? 'border-indigo-500 text-zinc-100 bg-indigo-950/20'
              : 'border-transparent text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <FileCheck className="w-4 h-4" />
          {t('views.notification.tabApprovals')}
          {approvalsData && approvalsData.total > 0 && (
            <span className="ml-1 px-1.5 py-0.5 text-[9px] font-bold bg-teal-600 text-white rounded-full">
              {approvalsData.total}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('settings')}
          className={`px-4 py-2.5 border-b-2 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer flex items-center gap-2 ${
            activeTab === 'settings'
              ? 'border-indigo-500 text-zinc-100 bg-indigo-950/20'
              : 'border-transparent text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Settings className="w-4 h-4" />
          {t('views.notification.tabSettings')}
        </button>
      </div>

      {/* Tab Panels */}
      <div className="flex-1">
        {/* PANEL 1: NOTIFICATIONS */}
        {activeTab === 'notifications' && (
          <div className="space-y-4">
            {/* Filters */}
            <div className="flex flex-wrap gap-2 items-center bg-zinc-950 border border-zinc-850 p-3 rounded-lg text-xs">
              <span className="text-zinc-400 font-semibold mr-2">{t('views.notification.statusLabel')}</span>
              <button
                onClick={() => setNotiFilterRead('UNREAD')}
                className={`px-2.5 py-1 rounded cursor-pointer ${
                  notiFilterRead === 'UNREAD' ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {t('views.notification.filterUnread')}
              </button>
              <button
                onClick={() => setNotiFilterRead('ALL')}
                className={`px-2.5 py-1 rounded cursor-pointer ${
                  notiFilterRead === 'ALL' ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {t('views.notification.filterAll')}
              </button>

              <span className="text-zinc-400 font-semibold mx-3">|</span>

              <span className="text-zinc-400 font-semibold mr-2">{t('views.notification.categoryLabel')}</span>
              <button
                onClick={() => setNotiFilterType('ALL')}
                className={`px-2.5 py-1 rounded cursor-pointer ${
                  notiFilterType === 'ALL' ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {t('views.notification.filterAll')}
              </button>
              {Object.values(NotificationType).map((k) => (
                <button
                  key={k}
                  onClick={() => setNotiFilterType(k)}
                  className={`px-2.5 py-1 rounded cursor-pointer ${
                    notiFilterType === NotificationType[k] ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {getNotiTypeLabel(NotificationType[k])}
                </button>
              ))}
            </div>

            {/* List */}
            {isLoadingNoti ? (
              <div className="h-48 flex items-center justify-center gap-2">
                <Loader2 className="w-6 h-6 animate-spin text-indigo-500" />
                <span className="text-xs text-zinc-400 font-mono">{t('views.notification.loadingNotifications')}</span>
              </div>
            ) : !notificationsData || notificationsData.list.length === 0 ? (
              <div className="h-48 flex items-center justify-center flex-col gap-2 border border-dashed border-zinc-800 rounded-xl">
                <Bell className="w-8 h-8 text-zinc-700" />
                <span className="text-xs text-zinc-400">{t('views.notification.noNotifications')}</span>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2.5">
                {notificationsData.list.map((item) => (
                  <div
                    key={item.id}
                    className={`border border-zinc-850 hover:border-zinc-800 rounded-lg p-3.5 border-l-4 transition-all flex items-start justify-between gap-4 group ${getNotiPriorityColor(
                      item.priority
                    )} ${!item.isRead ? 'shadow-md shadow-indigo-900/5' : 'opacity-70'}`}
                  >
                    <div
                      className="flex-1 flex items-start gap-3 cursor-pointer min-w-0"
                      onClick={() => {
                        if (!item.isRead) markAsReadMutation.mutate(item.id)
                        if (item.link) navigate(item.link)
                      }}
                    >
                      <div className="w-7 h-7 bg-zinc-900 rounded-md border border-zinc-800/80 flex items-center justify-center shrink-0">
                        {getNotiIcon(item.type)}
                      </div>
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-xs font-semibold text-zinc-200 truncate group-hover:text-zinc-100">
                            {item.title}
                          </h4>
                          {!item.isRead && (
                            <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-pulse" />
                          )}
                          <span className="text-[9px] px-1.5 py-0.2 bg-zinc-900 border border-zinc-850 rounded text-zinc-400">
                            {getNotiTypeLabel(item.type)}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-400 leading-relaxed font-sans">{item.content}</p>
                        
                        <div className="flex items-center gap-1.5 text-[9px] text-zinc-400 font-mono">
                          {item.sender && (
                            <>
                              <User className="w-2.5 h-2.5" />
                              <span className="text-zinc-400">{item.sender.name}</span>
                              <span>•</span>
                            </>
                          )}
                          <Calendar className="w-2.5 h-2.5" />
                          <span>{dayjs(item.createdAt).format('YYYY-MM-DD HH:mm')}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {!item.isRead && (
                        <button
                          onClick={() => markAsReadMutation.mutate(item.id)}
                          className="w-7 h-7 bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 rounded flex items-center justify-center text-zinc-400 hover:text-zinc-200 transition-colors"
                          title={t('views.notification.markRead')}
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <Can permission="notification:delete" fallback={null}>
                        <button
                          onClick={() => deleteNotiMutation.mutate(item.id)}
                          className="w-7 h-7 bg-zinc-900 hover:bg-zinc-850/80 border border-zinc-800 rounded flex items-center justify-center text-zinc-400 hover:text-pink-400 transition-colors"
                          title={t('views.notification.deleteNotification')}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </Can>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* PANEL 2: COOPERATION INBOX */}
        {activeTab === 'inbox' && (
          <div className="space-y-4">
            {/* Filters */}
            <div className="flex gap-2 items-center bg-zinc-950 border border-zinc-850 p-3 rounded-lg text-xs">
              <span className="text-zinc-400 font-semibold mr-2">{t('views.notification.statusLabel')}</span>
              <button
                onClick={() => setInboxFilterStatus('PENDING')}
                className={`px-2.5 py-1 rounded cursor-pointer ${
                  inboxFilterStatus === 'PENDING' ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {t('views.notification.filterPending')}
              </button>
              <button
                onClick={() => setInboxFilterStatus('DONE')}
                className={`px-2.5 py-1 rounded cursor-pointer ${
                  inboxFilterStatus === 'DONE' ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {t('views.notification.filterDone')}
              </button>
              <button
                onClick={() => setInboxFilterStatus('ALL')}
                className={`px-2.5 py-1 rounded cursor-pointer ${
                  inboxFilterStatus === 'ALL' ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {t('views.notification.filterAll')}
              </button>
            </div>

            {/* List */}
            {isLoadingInbox ? (
              <div className="h-48 flex items-center justify-center gap-2">
                <Loader2 className="w-6 h-6 animate-spin text-indigo-500" />
                <span className="text-xs text-zinc-400 font-mono">{t('views.notification.loadingInbox')}</span>
              </div>
            ) : !inboxData || inboxData.list.length === 0 ? (
              <div className="h-48 flex items-center justify-center flex-col gap-2 border border-dashed border-zinc-800 rounded-xl">
                <Mail className="w-8 h-8 text-zinc-700" />
                <span className="text-xs text-zinc-400">{t('views.notification.noInboxItems')}</span>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2.5">
                {/* Select-all row */}
                <label className="flex items-center gap-2 text-xs text-zinc-400 cursor-pointer select-none px-1">
                  <input
                    type="checkbox"
                    checked={
                      inboxData.list.length > 0 &&
                      selectedInboxIds.length === inboxData.list.length
                    }
                    onChange={(e) =>
                      setSelectedInboxIds(e.target.checked ? inboxData.list.map((i) => i.id) : [])
                    }
                    className="rounded border-zinc-700 bg-zinc-900 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                  />
                  {t('views.notification.selectAllPage', { count: inboxData.list.length })}
                </label>
                {inboxData.list.map((item) => {
                  const isChecked = selectedInboxIds.includes(item.id)
                  return (
                  <div
                    key={item.id}
                    className={`border bg-zinc-950 hover:bg-zinc-900/60 rounded-xl p-4 flex items-center justify-between gap-4 transition-all group ${
                      isChecked ? 'border-indigo-600/60 ring-1 ring-indigo-600/30' : 'border-zinc-850'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleInboxItem(item.id)}
                        className="rounded border-zinc-700 bg-zinc-900 text-indigo-600 focus:ring-indigo-500 cursor-pointer shrink-0"
                      />
                    <div
                      className="flex-1 min-w-0 cursor-pointer"
                      onClick={() => navigate(item.entityUrl)}
                    >
                      <div className="flex items-center gap-2 mb-1.5">
                        <span className="text-xs font-semibold px-2 py-0.5 bg-zinc-900 border border-zinc-800 text-zinc-300 rounded">
                          {item.type}
                        </span>
                        <span className={`text-[10px] font-bold px-1.5 rounded ${
                          item.priority === 'CRITICAL' ? 'bg-red-950 text-red-400' :
                          item.priority === 'HIGH' ? 'bg-amber-950 text-amber-400' :
                          'bg-zinc-900 text-zinc-400'
                        }`}>
                          {item.priority}
                        </span>
                        {item.dueAt && (
                          <span className="text-[10px] text-pink-400 font-semibold flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {t('views.notification.dueLabel', { date: dayjs(item.dueAt).format('YYYY-MM-DD') })}
                          </span>
                        )}
                      </div>
                      <h4 className="text-sm font-semibold text-zinc-200 group-hover:text-white truncate">
                        {item.title}
                      </h4>
                      <p className="text-[10px] text-zinc-400 font-mono mt-1">
                        {t('views.notification.metaType', { type: item.entityType })} | ID: {item.entityId} | {dayjs(item.createdAt).format('YYYY-MM-DD HH:mm')}
                      </p>
                    </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {item.status === 'PENDING' && (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => claimMutation.mutate({ itemIds: [item.id] })}
                            className="h-8 px-3 text-xs bg-zinc-900 border-zinc-800 hover:bg-zinc-800 text-zinc-300"
                          >
                            {t('views.notification.claim')}
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            disabled
                            title={t('views.notification.suspendTooltip')}
                            className="h-8 px-3 text-xs border-zinc-800 text-zinc-400"
                          >
                            <Pause className="w-3.5 h-3.5 mr-1" />
                            {t('views.notification.suspend')}
                          </Button>
                        </>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => archiveMutation.mutate({ itemIds: [item.id] })}
                        className="h-8 px-3 text-xs border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900"
                      >
                        <Archive className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {/* PANEL 3: APPROVALS */}
        {activeTab === 'approvals' && (
          <div className="space-y-4">
            {isLoadingApprovals ? (
              <div className="h-48 flex items-center justify-center gap-2">
                <Loader2 className="w-6 h-6 animate-spin text-indigo-500" />
                <span className="text-xs text-zinc-400 font-mono">{t('views.notification.loadingApprovals')}</span>
              </div>
            ) : !approvalsData || approvalsData.list.length === 0 ? (
              <div className="h-48 flex items-center justify-center flex-col gap-2 border border-dashed border-zinc-800 rounded-xl">
                <FileCheck className="w-8 h-8 text-zinc-700" />
                <span className="text-xs text-zinc-400">{t('views.notification.noApprovalsPending')}</span>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3">
                {approvalsData.list.map((item) => (
                  <div
                    key={item.id}
                    className="border border-zinc-850 bg-zinc-950 p-4 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                          item.riskLevel === 'CRITICAL' ? 'bg-red-950 text-red-400 border border-red-900/50' :
                          item.riskLevel === 'HIGH' ? 'bg-amber-950 text-amber-400' :
                          'bg-zinc-900 text-zinc-400'
                        }`}>
                          {t('views.notification.riskLevel', { level: item.riskLevel })}
                        </span>
                        <span className="text-xs text-zinc-400">
                          {t('views.notification.entityLabel', { type: item.sourceType, id: item.sourceId })}
                        </span>
                      </div>
                      <h4 className="text-sm font-semibold text-zinc-200">
                        {item.title}
                      </h4>
                      <div className="flex items-center gap-2 text-[10px] text-zinc-400">
                        <span>{t('views.notification.createDate', { date: dayjs(item.createdAt).format('YYYY-MM-DD HH:mm') })}</span>
                        {item.assigneeName && (
                          <>
                            <span>•</span>
                            <span>{t('views.notification.currentAssignee', { name: item.assigneeName })}</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-end md:self-auto">
                      <Button
                        size="sm"
                        onClick={() => {
                          setSelectedApproval(item)
                          setApprovalActionType('approve')
                          setApprovalComment('')
                        }}
                        className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs h-8 px-3"
                      >
                        <ShieldCheck className="w-3.5 h-3.5 mr-1" />
                        {t('views.notification.approve')}
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => {
                          setSelectedApproval(item)
                          setApprovalActionType('reject')
                          setApprovalComment('')
                        }}
                        className="bg-pink-600 hover:bg-pink-500 text-white text-xs h-8 px-3"
                      >
                        <XCircle className="w-3.5 h-3.5 mr-1" />
                        {t('views.notification.reject')}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSelectedApproval(item)
                          setApprovalActionType('reassign')
                          setApprovalComment('')
                          setReassignUserId('')
                        }}
                        className="h-8 px-3 text-xs border-zinc-800 text-zinc-300 hover:bg-zinc-900"
                      >
                        {t('views.notification.reassign')}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* PANEL 4: RULES AND SETTINGS */}
        {activeTab === 'settings' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Notifications settings config */}
            <div className="md:col-span-1 bg-zinc-950 border border-zinc-850 p-5 rounded-xl space-y-4">
              <h3 className="text-sm font-bold text-zinc-200 pb-2 border-b border-zinc-850 flex items-center gap-1.5">
                <Sliders className="w-4 h-4 text-indigo-500" />
                {t('views.notification.channelPushConfig')}
              </h3>

              {settingsData ? (
                <div className="space-y-4 pt-2">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label className="text-zinc-300 text-xs">{t('views.notification.emailChannel')}</Label>
                      <p className="text-[10px] text-zinc-400">{t('views.notification.emailChannelDesc')}</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={settingsData.emailEnabled}
                      onChange={(e) => updateSettingsMutation.mutate({ emailEnabled: e.target.checked })}
                      className="rounded border-zinc-800 bg-zinc-900 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label className="text-zinc-300 text-xs">{t('views.notification.pushChannel')}</Label>
                      <p className="text-[10px] text-zinc-400">{t('views.notification.pushChannelDesc')}</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={settingsData.pushEnabled}
                      onChange={(e) => updateSettingsMutation.mutate({ pushEnabled: e.target.checked })}
                      className="rounded border-zinc-800 bg-zinc-900 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    />
                  </div>
                </div>
              ) : (
                <div className="text-xs text-zinc-400">{t('views.notification.loadingChannelConfig')}</div>
              )}
            </div>

            {/* Notification Rules list */}
            <div className="md:col-span-2 bg-zinc-950 border border-zinc-850 p-5 rounded-xl space-y-4">
              <h3 className="text-sm font-bold text-zinc-200 pb-2 border-b border-zinc-850 flex items-center gap-1.5">
                <Sliders className="w-4 h-4 text-indigo-500" />
                {t('views.notification.rulesTitle')}
              </h3>

              {rulesList.length === 0 ? (
                <div className="py-8 flex flex-col items-center justify-center border border-dashed border-zinc-850 rounded-lg text-zinc-400">
                  <Sliders className="w-6 h-6 mb-1 text-zinc-700" />
                  <span className="text-xs">{t('views.notification.noRules')}</span>
                </div>
              ) : (
                <div className="space-y-3 pt-1">
                  {rulesList.map((rule) => (
                    <div
                      key={rule.id}
                      className="p-3 border border-zinc-850 bg-zinc-900/40 rounded-lg flex items-center justify-between text-xs"
                    >
                      <div className="space-y-1">
                        <div className="font-semibold text-zinc-200 flex items-center gap-2">
                          {rule.name}
                          <span className={`text-[9px] px-1.5 rounded ${
                            rule.enabled ? 'bg-indigo-950 text-indigo-400' : 'bg-zinc-900 text-zinc-400'
                          }`}>
                            {rule.enabled ? t('views.notification.ruleEnabled') : t('views.notification.ruleDisabled')}
                          </span>
                        </div>
                        {rule.trigger && (
                          <div className="text-[10px] text-zinc-400 font-mono">
                            {t('views.notification.matchCondition', { field: rule.trigger.field, operator: rule.trigger.operator, value: rule.trigger.value })}
                          </div>
                        )}
                        <div className="text-[9px] text-zinc-400">
                          {t('views.notification.pushTarget', { channels: rule.channels.join(', ') })}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={rule.enabled}
                          readOnly
                          className="rounded border-zinc-850 bg-zinc-900 text-indigo-600 opacity-60 cursor-not-allowed"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Approvals action comments dialog modal */}
      <Dialog open={!!selectedApproval} onOpenChange={(open) => !open && setSelectedApproval(null)}>
        <DialogContent className="bg-zinc-950 border border-zinc-850 text-zinc-100">
          <DialogHeader>
            <DialogTitle>
              {approvalActionType === 'approve' && t('views.notification.dialogApprove')}
              {approvalActionType === 'reject' && t('views.notification.dialogReject')}
              {approvalActionType === 'reassign' && t('views.notification.dialogReassign')}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {selectedApproval && (
              <div className="p-3 bg-zinc-900 rounded border border-zinc-850 text-xs">
                <span className="text-zinc-400 font-semibold">{t('views.notification.pendingItem')}</span>
                <p className="text-zinc-300 mt-1 font-semibold">{selectedApproval.title}</p>
              </div>
            )}

            {approvalActionType === 'reassign' && (
              <div className="space-y-1.5">
                <Label className="text-zinc-400 font-semibold text-xs">{t('views.notification.reassignTo')}</Label>
                <UserPicker onSelect={(userId, _name) => setReassignUserId(String(userId))} />
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="action-comment" className="text-zinc-400 font-semibold text-xs">{t('views.notification.approvalCommentLabel')}</Label>
              <textarea
                id="action-comment"
                value={approvalComment}
                onChange={(e) => setApprovalComment(e.target.value)}
                placeholder={t('views.notification.approvalCommentPlaceholder')}
                rows={3}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-md p-2 text-sm text-zinc-100 focus:outline-none focus:ring-1 focus:ring-indigo-500 placeholder:text-zinc-400"
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setSelectedApproval(null)}
              className="border-zinc-850 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900"
            >
              {t('views.notification.cancel')}
            </Button>
            <Button
              onClick={handleApprovalActionSubmit}
              className={`text-white text-xs ${
                approvalActionType === 'approve' ? 'bg-emerald-600 hover:bg-emerald-500' :
                approvalActionType === 'reject' ? 'bg-pink-600 hover:bg-pink-500' :
                'bg-indigo-600 hover:bg-indigo-500'
              }`}
            >
              {t('views.notification.confirmSubmit')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bulk actions toolbar (inbox tab) */}
      {activeTab === 'inbox' && (
        <BulkActions
          selectedCount={selectedInboxIds.length}
          onClearSelection={() => setSelectedInboxIds([])}
          actions={[
            { label: t('views.notification.batchClaim'), onClick: handleBatchClaim, hidden: inboxFilterStatus !== 'PENDING' },
            { label: t('views.notification.batchArchive'), onClick: handleBatchArchive },
          ]}
        />
      )}
    </div>
  )
}

export default NotificationsPage

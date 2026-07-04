import React from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'

export interface ConfirmDialogProps {
  /** 受控打开状态。 */
  open: boolean
  /** 标题(默认"确认操作")。 */
  title?: string
  /** 正文信息。 */
  message: string
  /** 确认按钮文案(默认"确认")。 */
  confirmText?: string
  /** 取消按钮文案(默认"取消")。 */
  cancelText?: string
  /** 危险操作样式(如删除), 使用 destructive 变体高亮确认按钮。 */
  variant?: 'danger' | 'default'
  /** 点击确认后回调。 */
  onConfirm: () => void
  /** 点击取消 / 关闭 / 遮罩点击后回调。 */
  onCancel: () => void
}

/**
 * 可复用确认对话框, 替代原生 window.confirm().
 * 用于 C6 (替换原生 confirm) 及 C7 (审批确认) 等场景。
 *
 * 业务逻辑(确认后做什么)请通过 onConfirm 回调传入, 本组件只负责确认交互本身。
 */
export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title = '确认操作',
  message,
  confirmText = '确认',
  cancelText = '取消',
  variant = 'default',
  onConfirm,
  onCancel,
}) => {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onCancel()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-zinc-400">{message}</p>
        <DialogFooter>
          <Button variant="outline" onClick={onCancel} className="h-8 text-xs">
            {cancelText}
          </Button>
          <Button
            variant={variant === 'danger' ? 'destructive' : 'default'}
            onClick={onConfirm}
            className="h-8 text-xs"
          >
            {confirmText}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default ConfirmDialog

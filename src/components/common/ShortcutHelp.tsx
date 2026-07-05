import React from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { SHORTCUT_GROUPS } from './shortcutGroups'

export interface ShortcutHelpProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/**
 * 快捷键帮助弹窗。按 Shift+? 触发。
 * 仅做展示, 不维护任何业务状态。
 */
export const ShortcutHelp: React.FC<ShortcutHelpProps> = ({ open, onOpenChange }) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-zinc-950 border border-zinc-800 text-zinc-100 max-w-md">
        <DialogHeader>
          <DialogTitle>键盘快捷键</DialogTitle>
          <DialogDescription className="text-zinc-400">
            随时按 Shift+? 查看此帮助。
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 pt-1">
          {SHORTCUT_GROUPS.map((group) => (
            <div key={group.heading} className="space-y-2">
              <h4 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                {group.heading}
              </h4>
              <ul className="space-y-1.5">
                {group.items.map((item) => (
                  <li
                    key={item.keys}
                    className="flex items-center justify-between text-xs"
                  >
                    <span className="text-zinc-300">{item.description}</span>
                    <kbd className="px-2 py-0.5 bg-zinc-900 border border-zinc-800 rounded font-mono text-[10px] text-zinc-200">
                      {item.keys}
                    </kbd>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default ShortcutHelp

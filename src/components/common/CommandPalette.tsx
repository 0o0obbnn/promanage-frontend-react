import React, { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Folder,
  CheckSquare,
  Bug,
  FileText,
  ArrowLeftRight,
  Settings as SettingsIcon,
  SunMoon
} from 'lucide-react'
import { useThemeStore } from '@/stores/useThemeStore'
import {
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandShortcut,
  CommandSeparator
} from '@/components/ui/command'

interface CommandPaletteProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export const CommandPalette = ({
  open,
  onOpenChange
}: CommandPaletteProps) => {
  const navigate = useNavigate()

  const toggleTheme = useThemeStore((state) => state.toggleTheme)

  // Listen to keyboard shortcut globally
  useEffect(() => {
    const handleKeydown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        onOpenChange(!open)
      }
    }
    document.addEventListener('keydown', handleKeydown)
    return () => {
      document.removeEventListener('keydown', handleKeydown)
    }
  }, [open, onOpenChange])

  const runCommand = (action: () => void) => {
    action()
    onOpenChange(false)
  }

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput placeholder="搜索命令、导航、操作…" className="border-none bg-zinc-950 text-zinc-100" />
      <CommandList className="bg-zinc-950 border-t border-zinc-800 text-zinc-200">
        <CommandEmpty>未找到匹配命令</CommandEmpty>

        <CommandGroup heading="导航">
          <CommandItem onSelect={() => runCommand(() => navigate('/dashboard'))} className="cursor-pointer hover:bg-zinc-900 focus:bg-zinc-900 flex items-center gap-2">
            <LayoutDashboard size={14} className="text-zinc-500" />
            <span>工作台</span>
            <CommandShortcut>G D</CommandShortcut>
          </CommandItem>
          <CommandItem onSelect={() => runCommand(() => navigate('/projects'))} className="cursor-pointer hover:bg-zinc-900 focus:bg-zinc-900 flex items-center gap-2">
            <Folder size={14} className="text-zinc-500" />
            <span>项目管理</span>
            <CommandShortcut>G P</CommandShortcut>
          </CommandItem>
          <CommandItem onSelect={() => runCommand(() => navigate('/tasks'))} className="cursor-pointer hover:bg-zinc-900 focus:bg-zinc-900 flex items-center gap-2">
            <CheckSquare size={14} className="text-zinc-500" />
            <span>任务管理</span>
            <CommandShortcut>G T</CommandShortcut>
          </CommandItem>
          <CommandItem onSelect={() => runCommand(() => navigate('/documents'))} className="cursor-pointer hover:bg-zinc-900 focus:bg-zinc-900 flex items-center gap-2">
            <FileText size={14} className="text-zinc-500" />
            <span>文档管理</span>
            <CommandShortcut>G D</CommandShortcut>
          </CommandItem>
          <CommandItem onSelect={() => runCommand(() => navigate('/test'))} className="cursor-pointer hover:bg-zinc-900 focus:bg-zinc-900 flex items-center gap-2">
            <Bug size={14} className="text-zinc-500" />
            <span>测试管理</span>
            <CommandShortcut>G E</CommandShortcut>
          </CommandItem>
          <CommandItem onSelect={() => runCommand(() => navigate('/changes'))} className="cursor-pointer hover:bg-zinc-900 focus:bg-zinc-900 flex items-center gap-2">
            <ArrowLeftRight size={14} className="text-zinc-500" />
            <span>变更管理</span>
            <CommandShortcut>G C</CommandShortcut>
          </CommandItem>
        </CommandGroup>

        <CommandSeparator className="bg-zinc-800" />
        <CommandGroup heading="操作">
          <CommandItem onSelect={() => runCommand(() => toggleTheme())} className="cursor-pointer hover:bg-zinc-900 focus:bg-zinc-900 flex items-center gap-2">
            <SunMoon size={14} className="text-zinc-500" />
            <span>切换深色/浅色主题</span>
          </CommandItem>
          <CommandItem onSelect={() => runCommand(() => navigate('/settings'))} className="cursor-pointer hover:bg-zinc-900 focus:bg-zinc-900 flex items-center gap-2">
            <SettingsIcon size={14} className="text-zinc-500" />
            <span>系统设置</span>
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  )
}
export default CommandPalette

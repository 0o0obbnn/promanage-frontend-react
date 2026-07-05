/**
 * 静态快捷键清单 (与 useKeyboardShortcuts 内部注册的快捷键保持一致)。
 * 单独导出以便 ShortcutHelp 弹窗渲染, 同时满足 react-refresh 的单一组件导出约束。
 */
export interface ShortcutItem {
  keys: string
  description: string
}

export interface ShortcutGroup {
  heading: string
  items: ShortcutItem[]
}

export const SHORTCUT_GROUPS: ShortcutGroup[] = [
  {
    heading: '导航',
    items: [
      { keys: 'Alt G', description: '前往工作台' },
      { keys: 'Alt P', description: '前往项目' },
      { keys: 'Alt T', description: '前往任务' },
      { keys: 'Alt D', description: '前往文档' },
      { keys: 'Alt C', description: '前往变更' },
    ],
  },
  {
    heading: '通用',
    items: [
      { keys: '⌘K', description: '打开命令面板' },
      { keys: '⌘B', description: '折叠/展开侧边栏' },
      { keys: '/', description: '聚焦搜索' },
      { keys: 'Shift ?', description: '显示快捷键帮助' },
    ],
  },
]

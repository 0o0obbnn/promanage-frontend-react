/**
 * Tour 步骤定义。单独文件以满足 react-refresh 的单一组件导出约束。
 */
export interface TourStep {
  /** CSS selector for the element to highlight. */
  target: string
  title: string
  content: string
}

export const TOUR_STEPS: TourStep[] = [
  {
    target: '[data-tour="sidebar"]',
    title: '导航',
    content: '使用侧边栏在各模块间切换。快捷键：Alt+G/P/T/D/C',
  },
  {
    target: '[data-tour="search"]',
    title: '全局搜索',
    content: '按 / 或 Cmd+K 快速搜索',
  },
  {
    target: '[data-tour="notifications"]',
    title: '通知',
    content: '查看待办审批和系统通知',
  },
]

export const TOUR_STORAGE_KEY = 'promanage-tour-completed'

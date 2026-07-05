import React from 'react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { RoleSidebar } from '../chassis/RoleSidebar'
import { TopBar } from '../chassis/TopBar'
import { AppShell } from '../chassis/AppShell'
import { useAuthStore } from '@/stores/useAuthStore'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import zhCN from '../../locales/zh-CN'

// i18n mock:解析 nav.* 等键(回退到原始 key)
const getTranslation = (key: string): string => {
  const parts = key.split('.')
  let current: unknown = zhCN
  for (const part of parts) {
    if (current && typeof current === 'object' && part in current) {
      // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
      current = (current as Record<string, unknown>)[part]
    } else {
      return key
    }
  }
  return typeof current === 'string' ? current : key
}

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (str: string, opts?: { defaultValue?: string }) =>
      opts?.defaultValue ?? getTranslation(str),
  }),
}))

// Mock useMenuItems hook(含新 useNavBadges 导出)
vi.mock('@/hooks/useMenuItems', () => ({
  useMenuItems: () => ({
    filteredMenuItems: [
      { key: 'dashboard', label: '指挥甲板', route: '/dashboard', icon: 'DashboardOutlined', group: 'collaboration' },
      { key: 'projects', label: '项目矩阵', route: '/projects', icon: 'ProjectOutlined', badge: '5', group: 'collaboration' }
    ]
  })
}))

describe('Chassis Layout Components', () => {
  beforeEach(() => {
    useAuthStore.setState({
      userInfo: null,
      token: '',
      permissions: [],
    })
  })

  describe('RoleSidebar', () => {
    const defaultProps = {
      role: 'DEVELOPER',
      state: 'expanded' as const,
      activeKey: 'dashboard',
      onToggle: vi.fn(),
      onNavigate: vi.fn()
    }

    beforeEach(() => {
      vi.clearAllMocks()
    })

    it('should render menu items correctly in expanded state', () => {
      render(
        <MemoryRouter>
          <RoleSidebar {...defaultProps} />
        </MemoryRouter>
      )

      expect(screen.getByText('指挥甲板')).toBeInTheDocument()
      expect(screen.getByText('项目矩阵')).toBeInTheDocument()
      expect(screen.getByText('5')).toBeInTheDocument() // Badge
    })

    it('should not display labels in rail state', () => {
      render(
        <MemoryRouter>
          <RoleSidebar {...defaultProps} state="rail" />
        </MemoryRouter>
      )

      expect(screen.queryByText('指挥甲板')).not.toBeInTheDocument()
      expect(screen.queryByText('项目矩阵')).not.toBeInTheDocument()
    })

    it('should trigger navigation on item click', () => {
      render(
        <MemoryRouter>
          <RoleSidebar {...defaultProps} />
        </MemoryRouter>
      )

      fireEvent.click(screen.getByText('项目矩阵'))
      expect(defaultProps.onNavigate).toHaveBeenCalledWith(
        expect.objectContaining({ key: 'projects', route: '/projects' })
      )
    })

    it('should trigger toggle callback on toggle button click', () => {
      render(
        <MemoryRouter>
          <RoleSidebar {...defaultProps} />
        </MemoryRouter>
      )

      // nav.collapse = '折叠为图标栏'
      const toggleBtn = screen.getByRole('button', { name: /折叠为图标栏/i })
      fireEvent.click(toggleBtn)
      expect(defaultProps.onToggle).toHaveBeenCalledWith('rail')
    })
  })

  describe('TopBar', () => {
    const defaultProps = {
      role: 'DEVELOPER',
      showSearch: true,
      enableCmdk: true,
      notificationCount: 12,
      onCmdkOpen: vi.fn(),
      onSearchFocus: vi.fn(),
      onNotificationClick: vi.fn()
    }

    beforeEach(() => {
      vi.clearAllMocks()
    })

    it('should render brand logo, search button and notification count', () => {
      render(<TopBar {...defaultProps} />)

      expect(screen.getByText('PROMANAGE')).toBeInTheDocument()
      expect(screen.getByText('搜索…')).toBeInTheDocument()
      expect(screen.getByText('12')).toBeInTheDocument() // Notification count
    })

    it('should trigger callbacks when buttons are clicked', () => {
      render(<TopBar {...defaultProps} />)

      // Search button
      fireEvent.click(screen.getByRole('button', { name: /搜索 \(⌘\/\)/i }))
      expect(defaultProps.onSearchFocus).toHaveBeenCalled()

      // Cmdk button
      fireEvent.click(screen.getByRole('button', { name: /命令面板/i }))
      expect(defaultProps.onCmdkOpen).toHaveBeenCalled()

      // Notification button
      fireEvent.click(screen.getByRole('button', { name: /通知/i }))
      expect(defaultProps.onNotificationClick).toHaveBeenCalled()
    })

    it('should handle keyboard shortcuts for search and cmdk', () => {
      render(<TopBar {...defaultProps} />)

      // Cmd+/ or Ctrl+/ to search
      const searchEvent = new KeyboardEvent('keydown', { key: '/', metaKey: true })
      document.dispatchEvent(searchEvent)
      expect(defaultProps.onSearchFocus).toHaveBeenCalled()

      // Cmd+K or Ctrl+K to cmdk
      const cmdkEvent = new KeyboardEvent('keydown', { key: 'k', metaKey: true })
      document.dispatchEvent(cmdkEvent)
      expect(defaultProps.onCmdkOpen).toHaveBeenCalled()
    })
  })

  describe('AppShell', () => {
    it('should not render global business role tabs for SUPER_ADMIN', () => {
      useAuthStore.setState({
        token: 'mock-token',
        userInfo: {
          id: 1,
          username: 'admin',
          email: 'admin@example.com',
          status: 1,
          createTime: '',
          updateTime: '',
          roles: [{ id: 1, roleName: 'Super Admin', roleCode: 'SUPER_ADMIN' }],
        },
      })

      const queryClient = new QueryClient({
        defaultOptions: {
          queries: {
            retry: false,
            gcTime: 0,
          },
        },
      })

      render(
        <QueryClientProvider client={queryClient}>
          <MemoryRouter>
            <AppShell>
              <div>Shell Content</div>
            </AppShell>
          </MemoryRouter>
        </QueryClientProvider>
      )

      expect(screen.getByText('Shell Content')).toBeInTheDocument()
      expect(screen.queryByRole('navigation', { name: '角色预览' })).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'PM' })).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'DEV' })).not.toBeInTheDocument()
    })
  })
})

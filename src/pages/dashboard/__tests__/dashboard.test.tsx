import React from 'react'
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, act } from '@testing-library/react'
import { Dashboard } from '../index'
import { useScopeStore } from '@/stores/useScopeStore'
import { useAuthStore } from '@/stores/useAuthStore'
import { UserRole } from '@/types/global'

// Mock the workbenches to isolate the dispatcher routing logic
vi.mock('../workbenches/PMWorkbench', () => ({
  PMWorkbench: () => <div>PM Workbench</div>
}))
vi.mock('../workbenches/DevWorkbench', () => ({
  DevWorkbench: () => <div>Developer Workbench</div>
}))
vi.mock('../workbenches/QAWorkbench', () => ({
  QAWorkbench: () => <div>QA Workbench</div>
}))
vi.mock('../workbenches/ExecWorkbench', () => ({
  ExecWorkbench: () => <div>Executive Workbench</div>
}))
vi.mock('../workbenches/ProductManagerWorkbench', () => ({
  ProductManagerWorkbench: () => <div>Product Manager Workbench</div>
}))
vi.mock('../workbenches/ExtAuditorWorkbench', () => ({
  ExtAuditorWorkbench: () => <div>External Auditor Workbench</div>
}))
vi.mock('../workbenches/ExtCustomerWorkbench', () => ({
  ExtCustomerWorkbench: () => <div>External Customer Workbench</div>
}))
vi.mock('../workbenches/ExtVendorWorkbench', () => ({
  ExtVendorWorkbench: () => <div>External Vendor Workbench</div>
}))
vi.mock('../workbenches/AdminWorkbench', () => ({
  AdminWorkbench: () => <div>System Admin Workbench</div>
}))
vi.mock('../workbenches/ViewerWorkbench', () => ({
  ViewerWorkbench: () => <div>Read Only Workbench</div>
}))

describe('Dashboard Workbench Dispatcher', () => {
  beforeEach(() => {
    useScopeStore.setState({ previewRole: null })
    useAuthStore.setState({ userInfo: null })
  })

  const mockUserInfo = (role: UserRole) => {
    useAuthStore.setState({
      userInfo: {
        id: 1,
        username: 'testuser',
        email: 'test@example.com',
        status: 1,
        createTime: '',
        updateTime: '',
        roles: [{ id: 1, roleName: role, roleCode: role }],
      },
    })
  }

  it('should render PMWorkbench when role is PROJECT_MANAGER', async () => {
    mockUserInfo(UserRole.PROJECT_MANAGER)
    render(<Dashboard />)
    expect(await screen.findByText('PM Workbench')).toBeInTheDocument()
  })

  it('should render DevWorkbench when role is DEVELOPER', async () => {
    mockUserInfo(UserRole.DEVELOPER)
    render(<Dashboard />)
    expect(await screen.findByText('Developer Workbench')).toBeInTheDocument()
  })

  it('should render QAWorkbench when role is QA', async () => {
    mockUserInfo(UserRole.QA)
    render(<Dashboard />)
    expect(await screen.findByText('QA Workbench')).toBeInTheDocument()
  })

  it('should render ExecWorkbench when role is EXECUTIVE', async () => {
    mockUserInfo(UserRole.EXECUTIVE)
    render(<Dashboard />)
    expect(await screen.findByText('Executive Workbench')).toBeInTheDocument()
  })

  it('should render ProductManagerWorkbench when role is PRODUCT_MANAGER', async () => {
    mockUserInfo(UserRole.PRODUCT_MANAGER)
    render(<Dashboard />)
    expect(await screen.findByText('Product Manager Workbench')).toBeInTheDocument()
  })

  it('should render ExtAuditorWorkbench when role is EXTERNAL_AUDITOR', async () => {
    mockUserInfo(UserRole.EXTERNAL_AUDITOR)
    render(<Dashboard />)
    expect(await screen.findByText('External Auditor Workbench')).toBeInTheDocument()
  })

  it('should render ExtCustomerWorkbench when role is EXTERNAL_CUSTOMER', async () => {
    mockUserInfo(UserRole.EXTERNAL_CUSTOMER)
    render(<Dashboard />)
    expect(await screen.findByText('External Customer Workbench')).toBeInTheDocument()
  })

  it('should render ExtVendorWorkbench when role is EXTERNAL_VENDOR', async () => {
    mockUserInfo(UserRole.EXTERNAL_VENDOR)
    render(<Dashboard />)
    expect(await screen.findByText('External Vendor Workbench')).toBeInTheDocument()
  })

  it('should render AdminWorkbench when role is SUPER_ADMIN', async () => {
    mockUserInfo(UserRole.SUPER_ADMIN)
    render(<Dashboard />)
    expect(await screen.findByText('System Admin Workbench')).toBeInTheDocument()
    expect(screen.queryByText('Product Manager Workbench')).not.toBeInTheDocument()
  })

  it('should render ViewerWorkbench when role is VIEWER', async () => {
    mockUserInfo(UserRole.VIEWER)
    render(<Dashboard />)
    expect(await screen.findByText('Read Only Workbench')).toBeInTheDocument()
    expect(screen.queryByText('Developer Workbench')).not.toBeInTheDocument()
  })

  it('should ignore previewRole in the daily dashboard dispatcher', async () => {
    mockUserInfo(UserRole.DEVELOPER)
    render(<Dashboard />)
    expect(await screen.findByText('Developer Workbench')).toBeInTheDocument()

    act(() => {
      useScopeStore.setState({ previewRole: UserRole.PROJECT_MANAGER })
    })
    expect(screen.getByText('Developer Workbench')).toBeInTheDocument()
    expect(screen.queryByText('PM Workbench')).not.toBeInTheDocument()
  })
})

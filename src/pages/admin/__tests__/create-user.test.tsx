import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { CreateUserDialog } from '../users/CreateUserDialog'
import * as userApi from '@/api/modules/user'

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

vi.mock('@/api/modules/user', () => ({
  createUser: vi.fn(),
}))

const testQueryClient = new QueryClient({
  defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
})

const withQueryClient = (ui: React.ReactElement) => (
  <QueryClientProvider client={testQueryClient}>{ui}</QueryClientProvider>
)

describe('CreateUserDialog (B1)', () => {
  it('填写用户名和密码后调用 createUser', async () => {
    vi.mocked(userApi.createUser).mockResolvedValue({
      id: 1,
      username: 'newuser',
    })

    render(
      withQueryClient(
        <CreateUserDialog open={true} onClose={() => {}} />
      )
    )

    fireEvent.change(screen.getByPlaceholderText('登录用户名'), { target: { value: 'newuser' } })
    fireEvent.change(screen.getByPlaceholderText('初始密码'), { target: { value: 'Pass1234' } })

    fireEvent.click(screen.getByRole('button', { name: '创建' }))

    await waitFor(() => {
      expect(userApi.createUser).toHaveBeenCalledWith({
        username: 'newuser',
        password: 'Pass1234',
        realName: undefined,
        email: undefined,
        phone: undefined,
        department: undefined,
        position: undefined,
      })
    })
  })

  it('用户名或密码为空时不调用 createUser', async () => {
    vi.mocked(userApi.createUser).mockClear()

    render(
      withQueryClient(
        <CreateUserDialog open={true} onClose={() => {}} />
      )
    )

    fireEvent.click(screen.getByRole('button', { name: '创建' }))

    await waitFor(() => {
      expect(userApi.createUser).not.toHaveBeenCalled()
    })
  })
})

import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { UserPicker } from '../components/UserPicker'
import * as userApi from '@/api/modules/user'

vi.mock('@/api/modules/user', () => ({
  searchUsers: vi.fn(),
}))

const testQueryClient = new QueryClient({
  defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
})

const withQueryClient = (ui: React.ReactElement) => (
  <QueryClientProvider client={testQueryClient}>{ui}</QueryClientProvider>
)

describe('UserPicker (B3)', () => {
  it('输入关键字后显示匹配用户下拉列表', async () => {
    vi.mocked(userApi.searchUsers).mockResolvedValue([
      { id: 1, username: 'alice', realName: '爱丽丝' },
      { id: 2, username: 'alex', realName: '亚历克斯' },
    ])

    render(withQueryClient(<UserPicker onSelect={() => {}} />))

    const input = screen.getByPlaceholderText('搜索用户名/姓名...')
    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: 'a' } })

    await waitFor(() => {
      expect(userApi.searchUsers).toHaveBeenCalledWith('a')
    })

    // 下拉列表出现两个用户
    await waitFor(() => {
      expect(screen.getByText('爱丽丝')).toBeTruthy()
      expect(screen.getByText('亚历克斯')).toBeTruthy()
    })
  })

  it('点击用户后调用 onSelect 并传入正确的 id 和 displayName', async () => {
    vi.mocked(userApi.searchUsers).mockResolvedValue([
      { id: 42, username: 'bob', realName: '鲍勃' },
    ])

    const handleSelect = vi.fn()
    render(withQueryClient(<UserPicker onSelect={handleSelect} />))

    const input = screen.getByPlaceholderText('搜索用户名/姓名...')
    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: 'bob' } })

    await waitFor(() => {
      expect(screen.getByText('鲍勃')).toBeTruthy()
    })

    fireEvent.click(screen.getByText('鲍勃'))

    expect(handleSelect).toHaveBeenCalledWith(42, '鲍勃')
  })

  it('关键字为空时不调用 searchUsers', async () => {
    vi.mocked(userApi.searchUsers).mockClear()

    render(withQueryClient(<UserPicker onSelect={() => {}} />))

    // 仅渲染，不输入任何内容
    expect(userApi.searchUsers).not.toHaveBeenCalled()
  })
})

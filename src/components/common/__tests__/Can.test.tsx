import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Can } from '../Can'
import { useAuthStore } from '@/stores/useAuthStore'

describe('<Can> component', () => {
  beforeEach(() => {
    useAuthStore.setState({
      permissions: [],
      userInfo: {
        id: 1, username: 'dev', email: 'dev@x.com', status: 1,
        createTime: '', updateTime: '',
        roles: [{ id: 2, roleName: 'Dev', roleCode: 'DEVELOPER' }]
      }
    })
  })

  it('renders children when user has permission', () => {
    useAuthStore.setState({ permissions: ['testcase:delete'] })
    render(<Can permission="testcase:delete"><button>删除</button></Can>)
    expect(screen.getByText('删除')).toBeInTheDocument()
  })

  it('renders nothing when user lacks permission', () => {
    useAuthStore.setState({ permissions: [] })
    render(<Can permission="testcase:delete"><button>删除</button></Can>)
    expect(screen.queryByText('删除')).not.toBeInTheDocument()
  })

  it('renders fallback when provided and permission denied', () => {
    useAuthStore.setState({ permissions: [] })
    render(<Can permission="testcase:delete" fallback={<span>无权</span>}><button>删除</button></Can>)
    expect(screen.getByText('无权')).toBeInTheDocument()
    expect(screen.queryByText('删除')).not.toBeInTheDocument()
  })

  it('SUPER_ADMIN bypasses check', () => {
    useAuthStore.setState({
      permissions: [],
      userInfo: {
        id: 1, username: 'admin', email: 'a@x.com', status: 1,
        createTime: '', updateTime: '',
        roles: [{ id: 1, roleName: 'Admin', roleCode: 'SUPER_ADMIN' }]
      }
    })
    render(<Can permission="anything"><button>管理</button></Can>)
    expect(screen.getByText('管理')).toBeInTheDocument()
  })

  it('anyOf uses OR logic', () => {
    useAuthStore.setState({ permissions: ['doc:preview'] })
    render(<Can anyOf={['doc:read', 'doc:preview']}><button>预览</button></Can>)
    expect(screen.getByText('预览')).toBeInTheDocument()
  })

  it('allOf uses AND logic', () => {
    useAuthStore.setState({ permissions: ['doc:read'] })
    render(<Can allOf={['doc:read', 'doc:write']}><button>编辑</button></Can>)
    expect(screen.queryByText('编辑')).not.toBeInTheDocument()
  })
})

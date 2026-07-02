import { describe, it, expect } from 'vitest'
import { z } from 'zod'
import { act } from '@testing-library/react'
import { renderHook } from '@testing-library/react'
import { PageResultSchema, derivePager, usePagination } from '../pagination'

describe('PageResultSchema', () => {
  const itemSchema = z.object({ id: z.number() })

  it('解析符合 {list, total} 契约的对象', () => {
    const raw = { list: [{ id: 1 }, { id: 2 }], total: 2 }
    const parsed = PageResultSchema(itemSchema).parse(raw)
    expect(parsed.list).toEqual([{ id: 1 }, { id: 2 }])
    expect(parsed.total).toBe(2)
  })

  it('后端缺省 page/pageSize/totalPages 时给默认值', () => {
    const raw = { list: [], total: 0 }
    const parsed = PageResultSchema(itemSchema).parse(raw)
    expect(parsed.page).toBe(1)
    expect(parsed.pageSize).toBe(10)
    expect(parsed.totalPages).toBe(1)
  })

  it('尊重后端返回的 page/pageSize/totalPages', () => {
    const raw = { list: [{ id: 1 }], total: 25, page: 2, pageSize: 10, totalPages: 3 }
    const parsed = PageResultSchema(itemSchema).parse(raw)
    expect(parsed.page).toBe(2)
    expect(parsed.pageSize).toBe(10)
    expect(parsed.totalPages).toBe(3)
  })

  it('拒绝缺少 list 的响应（契约强制）', () => {
    expect(() => PageResultSchema(itemSchema).parse({ total: 0 })).toThrow()
  })
})

describe('usePagination', () => {
  it('初始 page=1，pageSize=传入值', () => {
    const { result } = renderHook(() => usePagination(12))
    expect(result.current.page).toBe(1)
    expect(result.current.pageSize).toBe(12)
  })

  it('默认 pageSize=10', () => {
    const { result } = renderHook(() => usePagination())
    expect(result.current.pageSize).toBe(10)
  })

  it('goNext/goPrev/reset 正确更新 page', () => {
    const { result } = renderHook(() => usePagination())
    act(() => result.current.goNext())
    expect(result.current.page).toBe(2)
    act(() => result.current.goNext())
    expect(result.current.page).toBe(3)
    act(() => result.current.goPrev())
    expect(result.current.page).toBe(2)
    act(() => result.current.reset())
    expect(result.current.page).toBe(1)
  })

  it('goPrev 不会低于 1', () => {
    const { result } = renderHook(() => usePagination())
    act(() => result.current.goPrev())
    expect(result.current.page).toBe(1)
  })

  it('setPage 直接设置 page', () => {
    const { result } = renderHook(() => usePagination())
    act(() => result.current.setPage(5))
    expect(result.current.page).toBe(5)
  })
})

describe('derivePager', () => {
  const result = { list: [1, 2, 3], total: 25, page: 2, pageSize: 10, totalPages: 3 }

  it('派生 hasPrev/hasNext/range', () => {
    const pager = derivePager(result, 2, 10)
    expect(pager.total).toBe(25)
    expect(pager.totalPages).toBe(3)
    expect(pager.hasPrev).toBe(true)
    expect(pager.hasNext).toBe(true)
    expect(pager.rangeStart).toBe(11)
    expect(pager.rangeEnd).toBe(20)
  })

  it('第一页 hasPrev=false', () => {
    const pager = derivePager(result, 1, 10)
    expect(pager.hasPrev).toBe(false)
    expect(pager.rangeStart).toBe(1)
  })

  it('最后一页 hasNext=false', () => {
    const pager = derivePager(result, 3, 10)
    expect(pager.hasNext).toBe(false)
    expect(pager.rangeEnd).toBe(25)
  })

  it('undefined result 时返回全 0/默认', () => {
    const pager = derivePager(undefined, 1, 10)
    expect(pager.total).toBe(0)
    expect(pager.totalPages).toBe(1)
    expect(pager.hasPrev).toBe(false)
    expect(pager.hasNext).toBe(false)
    expect(pager.rangeStart).toBe(0)
  })
})

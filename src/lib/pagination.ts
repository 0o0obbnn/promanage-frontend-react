/**
 * 统一分页契约（治理版 M3-03 / P1-12）。
 *
 * 全前端统一消费 PageResult { list, page, pageSize, total, totalPages }。
 * 字段口径与后端 PageResult 实现对齐（非任务卡原写的 items/size/total），
 * 该口径决策已在 任务卡-M3 / API 设计文档中登记。
 */
import { useState, useCallback } from 'react'
import { z } from 'zod'
import type { PageResult } from '@/types/global'

export const DEFAULT_PAGE_SIZE = 10

/**
 * 统一的 PageResult zod schema，供各领域 query hook 复用，消除各 hook 内联重复。
 * 后端对 page/pageSize/totalPages 偶尔缺省时给默认值（page=1, pageSize=10, totalPages=1）。
 */
export function PageResultSchema<T extends z.ZodTypeAny>(itemSchema: T) {
  return z.object({
    list: z.array(itemSchema),
    total: z.number(),
    page: z.number().optional().default(1),
    pageSize: z.number().optional().default(DEFAULT_PAGE_SIZE),
    totalPages: z.number().optional().default(1),
  })
}

/**
 * 分页 UI 状态 hook：管理 page/pageSize 与派生导航标志。
 *
 * 消费示例：
 *   const { page, pageSize, setPage, hasNext, hasPrev } = usePagination()
 *   const { data } = useProjects({ page, pageSize })
 *
 * 与 query hook 解耦：本 hook 只管本地 state，queryKey 由调用方组合。
 */
export function usePagination(initialPageSize = DEFAULT_PAGE_SIZE) {
  const [page, setPage] = useState(1)
  const [pageSize] = useState(initialPageSize)

  const goNext = useCallback(() => setPage((p) => p + 1), [])
  const goPrev = useCallback(() => setPage((p) => Math.max(1, p - 1)), [])
  const reset = useCallback(() => setPage(1), [])

  return { page, pageSize, setPage, goNext, goPrev, reset }
}

/**
 * 由 PageResult 与当前 page/pageSize 派生导航标志（纯函数，调用方按需 memo）。
 */
export function derivePager<T>(result: PageResult<T> | undefined, page: number, pageSize: number) {
  const total = result?.total ?? 0
  const totalPages = result?.totalPages ?? Math.max(1, Math.ceil(total / pageSize))
  return {
    total,
    totalPages,
    hasPrev: page > 1,
    hasNext: page < totalPages,
    rangeStart: total === 0 ? 0 : (page - 1) * pageSize + 1,
    rangeEnd: Math.min(page * pageSize, total),
  }
}

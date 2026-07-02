import { describe, it, expect } from 'vitest'
import { AxiosError } from 'axios'
import { toApiError } from '../request'
import { isApiError } from '@/lib/errors'
import type { ProblemDetail } from '@/types/global'

interface FakeResponse {
  status: number
  statusText: string
  headers: Record<string, string>
  config: { headers: Record<string, string> }
  data: unknown
}

/** 构造一个最小 AxiosError，response.data 可控。 */
function makeAxiosError(status: number, data: unknown, message = 'Request failed'): AxiosError {
  const response: FakeResponse = {
    status,
    statusText: '',
    headers: {},
    config: { headers: {} },
    data,
  }
  // 测试桩：FakeResponse 与 AxiosResponse 结构不可静态对齐（InternalAxiosRequestConfig 等）。
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
  return new AxiosError(message, AxiosError.ERR_BAD_REQUEST, undefined, null, response as unknown as AxiosError['response'])
}

describe('toApiError — RFC 9457 problem+json 解析', () => {
  it('解析标准 problem+json，提取 title/detail', () => {
    const problem: ProblemDetail = {
      type: 'https://promanage/errors/PROJECT_NAME_EXISTS',
      title: '项目名称已存在',
      status: 409,
      detail: "名称 'ProManage' 在当前组织下已被使用",
      instance: '/api/v1/projects',
      code: 4002,
      traceId: 'a1b2c3',
    }
    const apiError = toApiError(makeAxiosError(409, problem))

    expect(isApiError(apiError)).toBe(true)
    expect(apiError.status).toBe(409)
    expect(apiError.title).toBe('项目名称已存在')
    expect(apiError.detail).toBe("名称 'ProManage' 在当前组织下已被使用")
    // title 优先作为展示 message
    expect(apiError.message).toBe('项目名称已存在')
    expect(apiError.code).toBe('4002')
    expect(apiError.traceId).toBe('a1b2c3')
  })

  it('解析 422 problem 的 errors[]，映射为 fieldErrors', () => {
    const problem: ProblemDetail = {
      type: 'https://promanage/errors/VALIDATION_ERROR',
      title: '校验失败',
      status: 422,
      errors: [
        { field: 'name', message: '不能为空' },
        { field: 'email', message: '格式不正确' },
      ],
    }
    const apiError = toApiError(makeAxiosError(422, problem))

    expect(apiError.status).toBe(422)
    expect(apiError.fieldErrors).toEqual([
      { field: 'name', message: '不能为空' },
      { field: 'email', message: '格式不正确' },
    ])
  })

  it('problem 无 title 时回退 detail 作为展示', () => {
    const problem: ProblemDetail = {
      type: 'https://promanage/errors/X',
      status: 500,
      detail: '空指针异常',
    }
    const apiError = toApiError(makeAxiosError(500, problem))
    expect(apiError.message).toBe('空指针异常')
    expect(apiError.title).toBeUndefined()
    expect(apiError.detail).toBe('空指针异常')
  })

  it('problem 无 title/detail 时回退 axios message', () => {
    const problem: ProblemDetail = { type: 'https://promanage/errors/X', status: 503 }
    const apiError = toApiError(makeAxiosError(503, problem, 'timeout of 30000ms exceeded'))
    expect(apiError.message).toBe('timeout of 30000ms exceeded')
    expect(apiError.status).toBe(503)
  })

  it('403 problem 正确携带状态码', () => {
    const problem: ProblemDetail = {
      type: 'https://promanage/errors/NOT_PROJECT_MEMBER',
      title: '非项目成员',
      status: 403,
    }
    const apiError = toApiError(makeAxiosError(403, problem))
    expect(apiError.status).toBe(403)
    expect(apiError.title).toBe('非项目成员')
  })
})

describe('toApiError — 旧 Result 信封兼容（过渡期）', () => {
  it('识别旧 {code, message, data} 信封', () => {
    const envelope = { code: 1003, message: '数据已存在', data: null, timestamp: 0 }
    const apiError = toApiError(makeAxiosError(409, envelope))
    expect(apiError.message).toBe('数据已存在')
    expect(apiError.status).toBe(409)
    expect(apiError.code).toBe('1003')
    // 旧信封不应被误判为 problem（无 title/fieldErrors）
    expect(apiError.title).toBeUndefined()
    expect(apiError.fieldErrors).toBeUndefined()
  })
})

describe('toApiError — 无 body / 纯文本兜底', () => {
  it('response 无 data 时回退 axios message', () => {
    const err = new AxiosError('Network Error')
    const apiError = toApiError(err)
    expect(apiError.status).toBe(0)
    expect(apiError.message).toBe('Network Error')
  })

  it('body 为纯字符串时回退 axios message', () => {
    const apiError = toApiError(makeAxiosError(500, 'Internal Server Error'))
    expect(apiError.message).toBe('Request failed')
    expect(apiError.status).toBe(500)
  })

  it('body 为空对象时回退 axios message', () => {
    const apiError = toApiError(makeAxiosError(500, {}))
    expect(apiError.message).toBe('Request failed')
  })
})

describe('toApiError — problem 识别边界', () => {
  it('成功信封 {code:200, data} 不被误判为 problem', () => {
    // 模拟一个 500 但 body 是误传的成功信封（不应作为 problem 解析）
    const envelope = { code: 200, message: 'ok', data: { id: 1 } }
    const apiError = toApiError(makeAxiosError(500, envelope))
    // 应走旧信封分支
    expect(apiError.title).toBeUndefined()
    expect(apiError.message).toBe('ok')
  })
})

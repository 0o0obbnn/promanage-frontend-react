/**
 * 表单字段错误映射工具。
 *
 * 将 RFC 9457 problem+json 的扩展 errors[]（422 语义校验失败）映射为表单库
 * 所需的 { field: message } 结构，供 react-hook-form / 受控表单消费。
 *
 * 消费示例（react-hook-form）：
 *   try {
 *     await createProject(payload)
 *   } catch (e) {
 *     if (isApiError(e) && e.fieldErrors) {
 *       for (const { field, message } of e.fieldErrors) {
 *         setError(field, { message })
 *       }
 *     }
 *   }
 */
import { isApiError, type ApiError, type FieldError } from './errors'

/**
 * 将 ApiError.fieldErrors[] 转为 { [fieldName]: message } 映射。
 * 无字段错误时返回空对象。
 */
export function toFieldErrorMap(error: unknown): Record<string, string> {
  if (!isApiError(error) || !error.fieldErrors) return {}
  const map: Record<string, string> = {}
  for (const { field, message } of error.fieldErrors) {
    map[field] = message
  }
  return map
}

/**
 * 取 ApiError 的字段级错误数组（无则返回空数组）。
 */
export function getFieldErrors(error: unknown): FieldError[] {
  return isApiError(error) && error.fieldErrors ? error.fieldErrors : []
}

/**
 * 类型守卫：错误是否携带 422 字段级校验错误。
 */
export function hasFieldErrors(error: unknown): error is ApiError {
  return isApiError(error) && !!error.fieldErrors && error.fieldErrors.length > 0
}

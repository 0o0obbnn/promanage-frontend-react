import { isFeatureEnabled, type FeatureKey } from '@/config/features'

/**
 * 消费 feature flag 的 hook。
 * 当前 flag 为编译时门槛(env 驱动),不涉及运行时订阅,故无需 useState/useEffect。
 * 后续若引入远程配置,可在此扩展为响应式。
 */
export function useFeatureFlag(key: FeatureKey): boolean {
  return isFeatureEnabled(key)
}

/**
 * Feature flag 注册表。
 *
 * 设计原则:
 * - flag = 特性是否存在于代码/导航中,与 permission(能否使用)正交解耦。
 * - fail-safe default:未显式开启的 flag 默认 false(路线图能力不出现在生产)。
 * - 强类型 key:防止散落字符串;新增 flag 必须在此注册。
 *
 * 环境变量约定:`VITE_FEATURE_<KEY>` = 'true' | 'false'(缺省 = false)。
 * 切换 flag 需重新构建(编译时门槛,非运行时灰度)。
 */

export const FEATURE_KEYS = [
  'AI_DRAFT',          // AI god-store / AIDraftOverlay(D2:默认关)
  'ROADMAP',           // 未实现页面
  'FEEDBACK',          // 未实现页面
  'COMPETITORS',       // 未实现页面
  'EXEC_RISK',         // 高层-风险审批:未实现
  'EXEC_BRIEFING',     // 高层-投资人简报:未实现
  'EXEC_AUDIT',        // 高层-审计队列:未实现
  'DEV_PRS',           // 开发-PR评审:未实现
  'DEV_AGENT',         // 开发-Agent控制台:未实现
  'QA_LAB',            // QA-测试矩阵:未实现
  'QA_RELEASE',        // QA-发行门径:未实现
  'QA_AITEST',         // QA-AI测试:未实现
  'VENDOR_CONTRACT',   // 供应商-合同:未实现
  'VENDOR_DELIVERABLES',// 供应商-交付物:未实现
  'AUDITOR_TIMELINE',  // 审计-时间线:未实现
  'CUSTOMER_PROJECT',  // 客户-项目协同:未实现
  'ADMIN_USERS',       // 管理台-用户管理:未实现
  'ADMIN_ROLES',       // 管理台-角色管理:未实现
  'ADMIN_SYSTEM',      // 管理台-系统设置:未实现
] as const

export type FeatureKey = (typeof FEATURE_KEYS)[number]

/**
 * 某个 feature flag 是否开启。默认 false(fail-safe)。
 *
 * 直接内联读取 `import.meta.env[VITE_FEATURE_<KEY>]`,无需类型断言:
 * Vite 的 ImportMetaEnv 带有 `[key: string]: any` 索引签名,模板键访问可安全类型检查,
 * `any === 'true'` 结果为 boolean。这样既规避了 `as` 断言,又保持 fail-safe 默认。
 */
export function isFeatureEnabled(key: FeatureKey): boolean {
  return import.meta.env[`VITE_FEATURE_${key}`] === 'true'
}

/**
 * Dashboard API
 */
import { get } from '../request'
import type { DevTaskFlow, ExecPortfolio, PmFeedbackAggregate, QaLab, VendorScope, AuditorTimeline, CustomerHealth } from '@/types/dashboard'

/**
 * 获取高层工作台项目组合数据
 */
export function getExecPortfolio() {
  return get<ExecPortfolio>('/api/v1/dashboard/exec/portfolio')
}

/**
 * 获取开发工作台任务流数据
 */
export function getDevTaskFlow() {
  return get<DevTaskFlow>('/api/v1/dashboard/dev/task-flow')
}

/**
 * 获取产品经理工作台的反馈聚合数据
 */
export function getPmFeedbackAggregate() {
  return get<PmFeedbackAggregate>('/api/v1/dashboard/pm/feedback-aggregate')
}

/**
 * 获取测试QA工作台的实验室大盘数据
 */
export function getQaLab() {
  return get<QaLab>('/api/v1/dashboard/qa/lab')
}

/**
 * 获取供应商工作台的合同与交付范围数据
 * @deprecated 后端推迟实现，请使用前端兜底显示
 */
export function getVendorScope() {
  return get<VendorScope>('/api/v1/dashboard/ext-vendor/scope')
}

/**
 * 获取审计员工作台的审计时间线数据
 */
export function getAuditorTimeline() {
  return get<AuditorTimeline>('/api/v1/dashboard/ext-auditor/timeline')
}

/**
 * 获取客户协同工作台的健康度与里程碑数据
 * @deprecated 后端推迟实现，请使用前端兜底显示
 */
export function getCustomerHealth() {
  return get<CustomerHealth>('/api/v1/dashboard/ext-customer/health')
}

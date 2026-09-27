import { ProjectStatus } from '@/types/project'
import type { Project } from '@/types/project'

export type ProjectHealthStatus = 'STABLE' | 'CAUTION' | 'ACTIVE' | 'OVERDUE_RISK'

export interface HealthMapping {
  status: ProjectHealthStatus
  label: string
  color: string
  bgColor: string
  borderColor: string
}

export function getProjectHealth(project: Project): HealthMapping {
  const progress = project.progress || 0
  const status = project.status

  // Overdue risk: high progress but not completed with issues
  if (progress > 85 && status !== ProjectStatus.COMPLETED) {
    return {
      status: 'OVERDUE_RISK',
      label: 'OVERDUE_RISK',
      color: '#ec4899', // pink-500
      bgColor: 'rgba(236, 72, 153, 0.1)',
      borderColor: 'rgba(236, 72, 153, 0.2)'
    }
  }

  // Caution: suspended or mid progress
  if (status === ProjectStatus.SUSPENDED || (progress > 40 && progress < 70)) {
    return {
      status: 'CAUTION',
      label: 'CAUTION',
      color: '#eab308', // yellow-500
      bgColor: 'rgba(234, 179, 8, 0.1)',
      borderColor: 'rgba(234, 179, 8, 0.2)'
    }
  }

  // Active: in progress
  if (status === ProjectStatus.ACTIVE) {
    return {
      status: 'ACTIVE',
      label: 'ACTIVE',
      color: '#06b6d4', // cyan-500
      bgColor: 'rgba(6, 182, 212, 0.1)',
      borderColor: 'rgba(6, 182, 212, 0.2)'
    }
  }

  // Stable: completed or planning with good metrics
  return {
    status: 'STABLE',
    label: 'STABLE',
    color: '#22c55e', // green-500
    bgColor: 'rgba(34, 197, 94, 0.1)',
    borderColor: 'rgba(34, 197, 94, 0.2)'
  }
}

export function getStatusText(status: ProjectStatus): string {
  const map: Record<string, string> = {
    [ProjectStatus.PLANNING]: '规划中',
    [ProjectStatus.ACTIVE]: '进行中',
    [ProjectStatus.COMPLETED]: '已完成',
    [ProjectStatus.ARCHIVED]: '已归档',
    [ProjectStatus.SUSPENDED]: '已暂停'
  }
  return map[status] || '未知'
}

export interface DashboardMetrics {
  activeProjects: number
  healthyCount: number
  atRiskCount: number
  weekDelivery: number
  healthyRatio: number
}

export function calculateMetrics(projects: Project[]): DashboardMetrics {
  const activeProjects = projects.filter(
    p => p.status === ProjectStatus.ACTIVE || p.status === ProjectStatus.PLANNING
  ).length

  const healthyCount = projects.filter(
    p => p.progress > 60 && p.status !== ProjectStatus.SUSPENDED
  ).length

  const atRiskCount = projects.filter(
    p => p.progress > 85 && p.status !== ProjectStatus.COMPLETED
  ).length

  const weekDelivery = projects.filter(
    p => p.progress > 80 && p.status === ProjectStatus.ACTIVE
  ).length

  const healthyRatio = projects.length > 0
    ? Math.round((healthyCount / projects.length) * 100)
    : 0

  return {
    activeProjects,
    healthyCount,
    atRiskCount,
    weekDelivery,
    healthyRatio
  }
}

export interface AIInsight {
  id: string
  type: 'primary' | 'danger' | 'success'
  message: string
  actionText: string
  projectName?: string
}

export interface TimelineEvent {
  id: string
  time: string
  type: string
  user: string
  userColor: string
  projectName: string
  dotColor: string
}

export const mockAIInsights: AIInsight[] = [
  {
    id: '1',
    type: 'primary',
    message: 'Atlas 升级项目资源冲突：研发人员与 Nova 项目重合度 40%。',
    actionText: '查看解决方案',
    projectName: 'Atlas'
  },
  {
    id: '2',
    type: 'danger',
    message: 'Helios 项目极高概率无法在周五前通过验收环境测试。',
    actionText: '查看详细诊断',
    projectName: 'Helios'
  },
  {
    id: '3',
    type: 'success',
    message: 'Phoenix 重构效率提升：采用新的 CI 流程后，构建速度提升 22%。',
    actionText: '查看数据报表',
    projectName: 'Phoenix'
  }
]

export const mockTimelineEvents: TimelineEvent[] = [
  {
    id: '1',
    time: '14:20',
    type: 'update',
    user: '李航',
    userColor: '#06b6d4',
    projectName: 'Phoenix',
    dotColor: '#06b6d4'
  },
  {
    id: '2',
    time: '12:05',
    type: 'alert',
    user: '系统',
    userColor: '#eab308',
    projectName: 'Atlas',
    dotColor: '#eab308'
  },
  {
    id: '3',
    time: '09:45',
    type: 'bug',
    user: '王琪',
    userColor: '#06b6d4',
    projectName: 'Helios',
    dotColor: '#ec4899'
  },
  {
    id: '4',
    time: '昨天',
    type: 'delivery',
    user: '自动',
    userColor: '#22c55e',
    projectName: 'Nova',
    dotColor: '#22c55e'
  },
  {
    id: '5',
    time: '昨天',
    type: 'system',
    user: 'HERMES',
    userColor: '#06b6d4',
    projectName: '系统服务',
    dotColor: '#06b6d4'
  }
]

import type { NavItem } from '@/types/chassis'

export const SYSTEM_MENU_CONFIG: NavItem[] = [
  { key: 'dashboard', label: '工作台', route: '/dashboard', icon: 'DashboardOutlined' },
  { key: 'projects', label: '我的项目', route: '/projects', icon: 'FolderOutlined', permissions: ['project:view'] },
  { key: 'tasks', label: '我的任务', route: '/tasks', icon: 'CheckSquareOutlined', permissions: ['task:view'] },
  { key: 'test', label: '测试管理', route: '/test/bugs', icon: 'BugOutlined', permissions: ['test:view'] },
  { key: 'documents', label: '文档中心', route: '/documents', icon: 'FileTextOutlined', permissions: ['document:view'] },
  { key: 'changes', label: '变更记录', route: '/changes', icon: 'SwapOutlined', permissions: ['change:view'] },

  { key: 'roadmap', label: 'Roadmap', route: '/roadmap', icon: 'ProjectOutlined', permissions: ['roadmap:read'] },
  { key: 'feedback', label: 'Feedback', route: '/feedback', icon: 'MessageOutlined', permissions: ['feedback:read'] },
  { key: 'competitors', label: '竞品对位', route: '/competitors', icon: 'RadarChartOutlined', permissions: ['competitors:read'] },
  { key: 'exec.risk', label: '风险审批', route: '/dashboard/risk-approval', icon: 'AlertOutlined', permissions: ['risk:approve'] },
  { key: 'exec.briefing', label: '投资人简报', route: '/dashboard/briefing', icon: 'BriefingOutlined', permissions: ['briefing:read'] },
  { key: 'exec.audit', label: '审计队列', route: '/dashboard/audit-queue', icon: 'AuditOutlined', permissions: ['audit:read'] },
  { key: 'dev.prs', label: 'PR 评审', route: '/dashboard/pull-requests', icon: 'GitPullRequestOutlined', permissions: ['pr:review'] },
  { key: 'dev.agent', label: 'Agent 控制台', route: '/dashboard/agent', icon: 'RobotOutlined', permissions: ['agent:control'] },
  { key: 'qa.lab', label: '测试矩阵', route: '/dashboard/test/lab', icon: 'ExperimentOutlined', permissions: ['test:lab'] },
  { key: 'qa.release', label: '发行门径', route: '/dashboard/test/release', icon: 'RocketOutlined', permissions: ['test:release'] },
  { key: 'qa.aitest', label: 'AI 测试', route: '/dashboard/test/ai', icon: 'RobotOutlined', permissions: ['test:ai'] },
  { key: 'vendor.contract', label: '我的合同', route: '/dashboard/vendor/contract', icon: 'FileTextOutlined', permissions: ['vendor:contract'] },
  { key: 'vendor.deliverables', label: '交付物', route: '/dashboard/vendor/deliverables', icon: 'FolderOutlined', permissions: ['vendor:deliverables'] },
  { key: 'auditor.timeline', label: '审计时间线', route: '/dashboard/auditor/timeline', icon: 'ClockCircleOutlined', permissions: ['auditor:timeline'] },
  { key: 'customer.project', label: '项目协同', route: '/dashboard/customer/project', icon: 'TeamOutlined', permissions: ['customer:project'] },
  { key: 'admin.users', label: '用户管理', route: '/admin/users', icon: 'TeamOutlined', permissions: ['user:write'] },
  { key: 'admin.roles', label: '角色管理', route: '/admin/roles', icon: 'SafetyCertificateOutlined', permissions: ['role:write'] },
  { key: 'admin.system', label: '系统设置', route: '/settings', icon: 'SettingOutlined', permissions: ['system:write'] },
]

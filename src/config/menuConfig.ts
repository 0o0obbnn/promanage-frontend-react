import type { NavItem } from '@/types/chassis'

/**
 * 系统菜单配置。
 *
 * 未实现的路由挂在 feature flag 后(featureFlag 字段,默认关),
 * 不进生产导航,避免暴露 404。flag 开启后菜单项才可能出现。
 */
export const SYSTEM_MENU_CONFIG: NavItem[] = [
  // —— 已实现的核心页 ——
  { key: 'dashboard', label: '工作台', route: '/dashboard', icon: 'DashboardOutlined' },
  { key: 'projects', label: '我的项目', route: '/projects', icon: 'FolderOutlined', permissions: ['project:view'] },
  { key: 'tasks', label: '我的任务', route: '/tasks', icon: 'CheckSquareOutlined', permissions: ['task:view'] },
  { key: 'test', label: '测试管理', route: '/test', icon: 'BugOutlined', permissions: ['test:view'] },
  { key: 'documents', label: '文档中心', route: '/documents', icon: 'FileTextOutlined', permissions: ['document:view'] },
  { key: 'changes', label: '变更记录', route: '/changes', icon: 'SwapOutlined', permissions: ['change:view'] },

  // —— 未实现,挂在 feature flag 后(默认关)——
  { key: 'roadmap', label: 'Roadmap', route: '/roadmap', icon: 'ProjectOutlined', permissions: ['roadmap:read'], featureFlag: 'ROADMAP' },
  { key: 'feedback', label: 'Feedback', route: '/feedback', icon: 'MessageOutlined', permissions: ['feedback:read'], featureFlag: 'FEEDBACK' },
  { key: 'competitors', label: '竞品对位', route: '/competitors', icon: 'RadarChartOutlined', permissions: ['competitors:read'], featureFlag: 'COMPETITORS' },
  { key: 'exec.risk', label: '风险审批', route: '/dashboard/risk-approval', icon: 'AlertOutlined', permissions: ['risk:approve'], featureFlag: 'EXEC_RISK' },
  { key: 'exec.briefing', label: '投资人简报', route: '/dashboard/briefing', icon: 'BriefingOutlined', permissions: ['briefing:read'], featureFlag: 'EXEC_BRIEFING' },
  { key: 'exec.audit', label: '审计队列', route: '/dashboard/audit-queue', icon: 'AuditOutlined', permissions: ['audit:read'], featureFlag: 'EXEC_AUDIT' },
  { key: 'dev.prs', label: 'PR 评审', route: '/dashboard/pull-requests', icon: 'GitPullRequestOutlined', permissions: ['pr:review'], featureFlag: 'DEV_PRS' },
  { key: 'dev.agent', label: 'Agent 控制台', route: '/dashboard/agent', icon: 'RobotOutlined', permissions: ['agent:control'], featureFlag: 'DEV_AGENT' },
  { key: 'qa.lab', label: '测试矩阵', route: '/dashboard/test/lab', icon: 'ExperimentOutlined', permissions: ['test:lab'], featureFlag: 'QA_LAB' },
  { key: 'qa.release', label: '发行门径', route: '/dashboard/test/release', icon: 'RocketOutlined', permissions: ['test:release'], featureFlag: 'QA_RELEASE' },
  { key: 'qa.aitest', label: 'AI 测试', route: '/dashboard/test/ai', icon: 'RobotOutlined', permissions: ['test:ai'], featureFlag: 'QA_AITEST' },
  { key: 'vendor.contract', label: '我的合同', route: '/dashboard/vendor/contract', icon: 'FileTextOutlined', permissions: ['vendor:contract'], featureFlag: 'VENDOR_CONTRACT' },
  { key: 'vendor.deliverables', label: '交付物', route: '/dashboard/vendor/deliverables', icon: 'FolderOutlined', permissions: ['vendor:deliverables'], featureFlag: 'VENDOR_DELIVERABLES' },
  { key: 'auditor.timeline', label: '审计时间线', route: '/dashboard/auditor/timeline', icon: 'ClockCircleOutlined', permissions: ['auditor:timeline'], featureFlag: 'AUDITOR_TIMELINE' },
  { key: 'customer.project', label: '项目协同', route: '/dashboard/customer/project', icon: 'TeamOutlined', permissions: ['customer:project'], featureFlag: 'CUSTOMER_PROJECT' },
  { key: 'admin.users', label: '用户管理', route: '/admin/users', icon: 'TeamOutlined', permissions: ['user:write'], featureFlag: 'ADMIN_USERS' },
  { key: 'admin.roles', label: '角色管理', route: '/admin/roles', icon: 'SafetyCertificateOutlined', permissions: ['role:write'], featureFlag: 'ADMIN_ROLES' },
  { key: 'admin.system', label: '系统设置', route: '/settings', icon: 'SettingOutlined', permissions: ['system:write'], featureFlag: 'ADMIN_SYSTEM' },
]

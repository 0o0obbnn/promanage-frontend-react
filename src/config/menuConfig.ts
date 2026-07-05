import type { NavItem } from '@/types/chassis'

/**
 * 系统菜单配置（深度重构 2026-07-05）。
 *
 * 4 组语义化分组：collaboration / quality / communication / admin
 * 角色适配：meta.roles 驱动（未设 meta.roles 的项对所有角色可见）
 * 孤儿路由补全：inbox / feed / admin.organizations / admin.policies / admin.audit-logs
 * 管理中心用子菜单（children）折叠
 *
 * 未实现的路由挂在 feature flag 后(featureFlag 字段,默认关),
 * 不进生产导航,避免暴露 404。flag 开启后菜单项才可能出现。
 */
export const SYSTEM_MENU_CONFIG: NavItem[] = [
  // ════════ 核心协作 (collaboration) ════════
  { key: 'dashboard', label: '工作台', route: '/dashboard', icon: 'DashboardOutlined', group: 'collaboration', shortcut: '⌥1' },
  { key: 'projects', label: '我的项目', route: '/projects', icon: 'FolderOutlined', permissions: ['project:view'], group: 'collaboration', shortcut: '⌥2' },
  { key: 'tasks', label: '我的任务', route: '/tasks', icon: 'CheckSquareOutlined', permissions: ['task:view'], group: 'collaboration', shortcut: '⌥3' },
  { key: 'documents', label: '文档中心', route: '/documents', icon: 'FileTextOutlined', permissions: ['document:view'], group: 'collaboration', shortcut: '⌥4' },

  // ════════ 质量管理 (quality) ════════
  { key: 'test', label: '测试管理', route: '/test', icon: 'BugOutlined', permissions: ['test:view'], group: 'quality', shortcut: '⌥5' },
  { key: 'changes', label: '变更记录', route: '/changes', icon: 'SwapOutlined', permissions: ['change:view'], group: 'quality', shortcut: '⌥6' },

  // ════════ 沟通收件 (communication) — 补全孤儿路由 ════════
  { key: 'inbox', label: '收件箱', route: '/inbox', icon: 'InboxOutlined', group: 'communication', shortcut: '⌥I' },
  { key: 'feed', label: '内容流', route: '/feed', icon: 'RssOutlined', group: 'communication' },
  { key: 'notifications', label: '通知', route: '/notifications', icon: 'BellOutlined', group: 'communication' },

  // ════════ 管理中心 (admin) — 折叠子菜单 ════════
  {
    key: 'admin',
    label: '管理中心',
    icon: 'SettingOutlined',
    group: 'admin',
    permissions: ['user:write'],
    children: [
      { key: 'admin.users', label: '用户管理', route: '/admin/users', icon: 'TeamOutlined', permissions: ['user:write'], group: 'admin', shortcut: '⌥U' },
      { key: 'admin.roles', label: '角色管理', route: '/admin/roles', icon: 'SafetyCertificateOutlined', permissions: ['role:write'], group: 'admin', shortcut: '⌥R' },
      { key: 'admin.organizations', label: '组织管理', route: '/admin/organizations', icon: 'ClusterOutlined', permissions: ['user:write'], group: 'admin' },
      { key: 'admin.policies', label: '策略管理', route: '/admin/policies', icon: 'FileProtectOutlined', permissions: ['user:write'], group: 'admin' },
      { key: 'admin.audit-logs', label: '审计日志', route: '/admin/audit-logs', icon: 'FileSearchOutlined', permissions: ['user:write'], group: 'admin' },
      { key: 'admin.system', label: '系统设置', route: '/settings', icon: 'ToolOutlined', permissions: ['system:write'], group: 'admin', shortcut: '⌥S' },
    ],
  },

  // ════════ 角色专属项（feature flag 后，meta.roles 适配）════════
  // 这些项默认关闭，flag 开启后按角色过滤显示
  { key: 'roadmap', label: '路线图', route: '/roadmap', icon: 'ProjectOutlined', permissions: ['roadmap:read'], featureFlag: 'ROADMAP', group: 'collaboration', meta: { roles: ['PROJECT_MANAGER', 'EXECUTIVE', 'SUPER_ADMIN'] } },
  { key: 'feedback', label: '反馈', route: '/feedback', icon: 'MessageOutlined', permissions: ['feedback:read'], featureFlag: 'FEEDBACK', group: 'communication' },
  { key: 'competitors', label: '竞品对位', route: '/competitors', icon: 'RadarChartOutlined', permissions: ['competitors:read'], featureFlag: 'COMPETITORS', group: 'collaboration', meta: { roles: ['PROJECT_MANAGER', 'EXECUTIVE', 'SUPER_ADMIN'] } },

  // 高管专属
  { key: 'exec.risk', label: '风险审批', route: '/dashboard/risk-approval', icon: 'AlertOutlined', permissions: ['risk:approve'], featureFlag: 'EXEC_RISK', group: 'collaboration', meta: { roles: ['EXECUTIVE', 'SUPER_ADMIN'] } },
  { key: 'exec.briefing', label: '投资人简报', route: '/dashboard/briefing', icon: 'BriefingOutlined', permissions: ['briefing:read'], featureFlag: 'EXEC_BRIEFING', group: 'collaboration', meta: { roles: ['EXECUTIVE', 'SUPER_ADMIN'] } },
  { key: 'exec.audit', label: '审计队列', route: '/dashboard/audit-queue', icon: 'AuditOutlined', permissions: ['audit:read'], featureFlag: 'EXEC_AUDIT', group: 'quality', meta: { roles: ['EXECUTIVE', 'SUPER_ADMIN'] } },

  // 开发专属
  { key: 'dev.prs', label: 'PR 评审', route: '/dashboard/pull-requests', icon: 'GitPullRequestOutlined', permissions: ['pr:review'], featureFlag: 'DEV_PRS', group: 'collaboration', meta: { roles: ['DEVELOPER', 'SUPER_ADMIN'] } },
  { key: 'dev.agent', label: 'Agent 控制台', route: '/dashboard/agent', icon: 'RobotOutlined', permissions: ['agent:control'], featureFlag: 'DEV_AGENT', group: 'collaboration', meta: { roles: ['DEVELOPER', 'SUPER_ADMIN'] } },

  // 测试专属
  { key: 'qa.lab', label: '测试矩阵', route: '/dashboard/test/lab', icon: 'ExperimentOutlined', permissions: ['test:lab'], featureFlag: 'QA_LAB', group: 'quality', meta: { roles: ['QA', 'SUPER_ADMIN'] } },
  { key: 'qa.release', label: '发行门径', route: '/dashboard/test/release', icon: 'RocketOutlined', permissions: ['test:release'], featureFlag: 'QA_RELEASE', group: 'quality', meta: { roles: ['QA', 'SUPER_ADMIN'] } },
  { key: 'qa.aitest', label: 'AI 测试', route: '/dashboard/test/ai', icon: 'RobotOutlined', permissions: ['test:ai'], featureFlag: 'QA_AITEST', group: 'quality', meta: { roles: ['QA', 'SUPER_ADMIN'] } },

  // 外部供应商专属
  { key: 'vendor.contract', label: '我的合同', route: '/dashboard/vendor/contract', icon: 'FileTextOutlined', permissions: ['vendor:contract'], featureFlag: 'VENDOR_CONTRACT', group: 'collaboration', meta: { roles: ['EXTERNAL_VENDOR', 'SUPER_ADMIN'] } },
  { key: 'vendor.deliverables', label: '交付物', route: '/dashboard/vendor/deliverables', icon: 'FolderOutlined', permissions: ['vendor:deliverables'], featureFlag: 'VENDOR_DELIVERABLES', group: 'collaboration', meta: { roles: ['EXTERNAL_VENDOR', 'SUPER_ADMIN'] } },

  // 外部审计专属
  { key: 'auditor.timeline', label: '审计时间线', route: '/dashboard/auditor/timeline', icon: 'ClockCircleOutlined', permissions: ['auditor:timeline'], featureFlag: 'AUDITOR_TIMELINE', group: 'quality', meta: { roles: ['EXTERNAL_AUDITOR', 'SUPER_ADMIN'] } },

  // 外部客户专属
  { key: 'customer.project', label: '项目协同', route: '/dashboard/customer/project', icon: 'TeamOutlined', permissions: ['customer:project'], featureFlag: 'CUSTOMER_PROJECT', group: 'collaboration', meta: { roles: ['EXTERNAL_CUSTOMER', 'SUPER_ADMIN'] } },
]

/** 管理中心子菜单展开/折叠的 localStorage key */
export const ADMIN_SUBMENU_OPEN_KEY = 'promanage-nav-admin-open'

import { create } from 'zustand'
import type {
  AgentContext,
  ChatMessage,
  DraftTask,
  WhatIfScenario,
  CotNode,
  SubAgent,
  AgentSkill
} from '@/types/agent'

interface AgentState {
  // Base conversation states
  currentContext: AgentContext
  isAgentActive: boolean
  isThinking: boolean
  chatHistory: ChatMessage[]

  // AI Core states
  mainStatus: 'idle' | 'thinking' | 'executing' | 'waiting_approval' | 'recovering'
  activeRole: 'ROLE_PROJECT_MANAGER' | 'ROLE_DEVELOPER' | 'ROLE_QA'
  copilotState: 'idle' | 'thinking' | 'waiting_approval' | 'completed'
  lastAgentError: string | null

  // Mock modes
  isAgentMockMode: boolean
  agentModeLabel: string
  agentModeNotice: string

  // Cockpit / HIL extension states
  dailyPulseBrief: string
  antiPatterns: Array<{ id: string; type: string; title: string; desc: string; severity: 'Red' | 'Yellow' }>
  chatMessages: ChatMessage[]
  activeDraftType: 'requirement_split' | 'what_if_simulation' | 'weekly_report' | null
  draftTasks: DraftTask[]
  draftWeeklyReport: string
  whatIfResult: WhatIfScenario | null

  // CoT trees
  cotTree: CotNode[]
  skills: AgentSkill[]
  activeSubAgents: SubAgent[]

  // Approvals
  pendingApproval: {
    id?: string
    approvalId?: string
    title: string
    action: string
    expectedOutcome: string
    codeDiffBefore?: string
    codeDiffAfter?: string
  } | null

  // Actions
  updateContext: (context: Partial<AgentContext>) => void
  toggleAgent: (force?: boolean) => void
  addMessage: (msg: Omit<ChatMessage, 'id' | 'timestamp'>) => void
  sendMessage: (content: string) => Promise<void>
  createCustomSkill: (name: string, desc: string, trigger?: 'Event' | 'Manual' | 'Cron') => void
  runE2EPipelineSimulation: () => Promise<void>
  approveAction: () => Promise<void>
  rejectAction: () => void
  resetCopilot: () => void
  triggerSelfHeal: (id: string, title: string) => Promise<void>
  triggerRequirementSplit: (id: string, title: string) => Promise<void>
  triggerWhatIfSimulation: (id: string, title: string) => Promise<void>
  triggerWeeklyReport: () => Promise<void>
  triggerPromptCorrection: (prompt: string) => Promise<void>
  updateDraftTask: (id: string, updatedFields: Partial<DraftTask>) => void
  deleteDraftTask: (id: string) => void
  addDraftTask: () => void
  applyDraftToProduction: () => void
  triggerPipelineScan: (id: string, title: string) => Promise<void>
  resolveApproval: (status: 'approved' | 'rejected') => Promise<void>
}

const isMockMode = import.meta.env.VITE_AGENT_MOCK === 'true'

const initialSeedState = {
  dailyPulseBrief: isMockMode
    ? 'Demo 模式：早安，项目经理！今天项目整体健康度为 94%。昨夜 AI 模拟协助开发人员自愈了 2 个白屏崩溃 Bug；目前有 1 项付款需求亟待拆解。'
    : 'Agent Demo 未启用。设置 VITE_AGENT_MOCK=true 后才会展示模拟推理、审批和自愈结果。',
  antiPatterns: isMockMode
    ? [
        { id: 'ap-1', type: 'Scope Creep', title: '需求漫灌', desc: 'Demo 数据：本周期需求量超出前端开发承诺容量的 150%。', severity: 'Yellow' as const },
        { id: 'ap-2', type: 'Parallel Explosion', title: '并行爆炸', desc: 'Demo 数据：核心开发人员“阿伟”同时负责了超过 4 个并行高优里程碑。', severity: 'Red' as const }
      ]
    : [],
  skills: isMockMode
    ? [
        { id: 'e2e-crash-recovery', name: 'E2E 崩溃自愈排查', description: 'Demo 技能：分析 Playwright 测试报告，截图并智能定位 UI 元素碰撞，自动分配给匹配 of 开发。', status: 'active' as const, triggerType: 'Event' as const, lastRun: '2小时前' },
        { id: 'batch-assign-bugs', name: '跨模块 Bug 批量分拨', description: 'Demo 技能：自动比对缺陷描述与团队人员技术画像，执行最优人员匹配和一键批量派发。', status: 'active' as const, triggerType: 'Manual' as const, lastRun: '1天前' },
        { id: 'perf-lighthouse-watch', name: '性能衰退自动拦截', description: 'Demo 技能：定时夜间审计 Lighthouse 分数，若发生超过 10% 的衰减，则自动截屏、归档并发出警报。', status: 'active' as const, triggerType: 'Cron' as const, lastRun: '今天凌晨' }
      ]
    : [],
  activeSubAgents: isMockMode
    ? [
        { id: 'sub-qa', name: 'Agent-QA', role: 'QA' as const, status: 'idle' as const, currentAction: '待命中', progress: 0 },
        { id: 'sub-ops', name: 'Agent-Ops', role: 'Ops' as const, status: 'idle' as const, currentAction: '待命中', progress: 0 },
        { id: 'sub-dev', name: 'Agent-Dev', role: 'Dev' as const, status: 'idle' as const, currentAction: '待命中', progress: 0 }
      ]
    : []
}

export const useAgentStore = create<AgentState>((set, get) => {
  const assertAvailable = (action: string) => {
    if (!isMockMode) {
      throw new Error(`${action} is a Demo-only agent action. Set VITE_AGENT_MOCK=true to enable simulated results.`)
    }
  }

  return {
    currentContext: { routePath: '/', routeName: 'Dashboard' },
    isAgentActive: false,
    isThinking: false,
    chatHistory: [],

    mainStatus: 'idle',
    activeRole: 'ROLE_DEVELOPER',
    copilotState: 'idle',
    lastAgentError: null,

    isAgentMockMode: isMockMode,
    agentModeLabel: isMockMode ? 'Demo' : 'Agent Demo disabled',
    agentModeNotice: isMockMode
      ? 'Demo 模式：以下 AI 推理、审批、合并和自愈结果均为前端模拟数据。'
      : 'Agent Demo 未启用。设置 VITE_AGENT_MOCK=true 后才会展示模拟推理、审批和自愈结果。',

    dailyPulseBrief: initialSeedState.dailyPulseBrief,
    antiPatterns: initialSeedState.antiPatterns,
    chatMessages: [],
    activeDraftType: null,
    draftTasks: [],
    draftWeeklyReport: '',
    whatIfResult: null,

    cotTree: [],
    skills: initialSeedState.skills,
    activeSubAgents: initialSeedState.activeSubAgents,

    pendingApproval: null,

    updateContext: (context) => {
      set((state) => ({ currentContext: { ...state.currentContext, ...context } }))
    },

    toggleAgent: (force) => {
      set((state) => ({ isAgentActive: force !== undefined ? force : !state.isAgentActive }))
    },

    addMessage: (msg) => {
      const chatMessage: ChatMessage = {
        ...msg,
        id: Math.random().toString(36).substring(2, 9),
        timestamp: Date.now()
      }
      set((state) => ({ chatHistory: [...state.chatHistory, chatMessage] }))
    },

    sendMessage: async (content) => {
      assertAvailable('sendMessage')
      get().addMessage({ role: 'user', content })
      set({ isThinking: true })
      await new Promise((resolve) => setTimeout(resolve, 1500))

      if (content.includes('高优') || content.includes('bug') || content.includes('分配')) {
        get().addMessage({
          role: 'assistant',
          content: '我已为您提取出相关的高优缺陷。您是否需要将它们一键指派给开发人员？',
          uiComponent: 'BatchAssignCard',
          uiProps: { itemsCount: 3, priority: 'HIGH' }
        })
      } else if (content.includes('进度') || content.includes('燃尽图')) {
        get().addMessage({
          role: 'assistant',
          content: '这是当前项目的燃尽图与进度预测。根据当前速率，存在轻微延期风险。',
          uiComponent: 'BurnDownChart',
          uiProps: { projectId: get().currentContext.selectedEntityId }
        })
      } else {
        get().addMessage({
          role: 'assistant',
          content: `收到。在 **${get().currentContext.routeName}** 页面下，我能帮您自动整理需求、生成用例，或者批量操作任务。`
        })
      }
      set({ isThinking: false })
    },

    createCustomSkill: (name, desc, trigger = 'Manual') => {
      assertAvailable('createCustomSkill')
      const newSkill: AgentSkill = {
        id: `custom-${Math.random().toString(36).substring(2, 6)}`,
        name,
        description: desc,
        status: 'active',
        triggerType: trigger,
        lastRun: '从未运行'
      }
      set((state) => ({ skills: [newSkill, ...state.skills] }))
    },

    runE2EPipelineSimulation: async () => {
      assertAvailable('runE2EPipelineSimulation')
      set({ mainStatus: 'executing', cotTree: [], pendingApproval: null })

      // Reset sub-agents
      const nextSubAgents = get().activeSubAgents.map((a) => ({
        ...a,
        status: 'idle' as const,
        currentAction: '就绪',
        progress: 0
      }))
      set({ activeSubAgents: nextSubAgents })

      const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

      // 1. Trigger pipeline crash
      set((state) => ({
        cotTree: [
          ...state.cotTree,
          { id: '1', stepNumber: 1, type: 'event', label: '捕获到流水线 Pipeline #1084 崩溃事件', details: '分支: main | 模块: ProManage-Frontend | 崩溃类型: E2E UI Collision', status: 'success' }
        ]
      }))
      await sleep(1000)

      // 2. Retrieval memory
      set((state) => ({
        cotTree: [
          ...state.cotTree,
          { id: '2', stepNumber: 2, type: 'retrieval', label: '调取向量数据库检索类似 Bug 修复历史...', status: 'running' }
        ]
      }))
      await sleep(1200)

      set((state) => {
        const nextCot = state.cotTree.map((node) =>
          node.id === '2'
            ? { ...node, status: 'success' as const, details: '检索成功：在 3 周前曾出现过类似的【Avatar 成员列表渲染异常】。当时由前端李四通过在 projectStore.ts 中加入 || [] 兜底数组解决。置信度：92%' }
            : node
        )
        return { cotTree: nextCot }
      })

      // 3. Dispatch subagents
      set((state) => ({
        cotTree: [
          ...state.cotTree,
          { id: '3', stepNumber: 3, type: 'tool_call', label: '分派子智能体并发处理：Agent-QA 启动 Headless Chrome 拍照；Agent-Dev 分析源码', status: 'running' }
        ],
        activeSubAgents: state.activeSubAgents.map((a) => {
          if (a.id === 'sub-qa') return { ...a, status: 'working', currentAction: 'Playwright Headless 截图审计中...', progress: 30 }
          if (a.id === 'sub-dev') return { ...a, status: 'working', currentAction: '检索 projectStore.ts 和 Detail.vue 源码...', progress: 50 }
          return a
        })
      }))
      await sleep(1500)

      set((state) => {
        const nextCot = state.cotTree.map((node) =>
          node.id === '3'
            ? { ...node, status: 'success' as const, details: 'Agent-QA 发现详情页成员列表在 1280px 宽度下因为 DOM 加载延时发生 Null-Pointer 报错致使组件崩溃。\nAgent-Dev 精准匹配错误在 src/views/project/Detail.vue L368。' }
            : node
        )
        const nextAgents = state.activeSubAgents.map((a) => {
          if (a.id === 'sub-qa' || a.id === 'sub-dev') return { ...a, progress: 100 }
          return a
        })
        return { cotTree: nextCot, activeSubAgents: nextAgents }
      })

      // 4. Healing
      set((state) => ({
        mainStatus: 'recovering',
        cotTree: [
          ...state.cotTree,
          { id: '4', stepNumber: 4, type: 'error', label: '代码试错与自愈中：尝试注入 DOM 等待加载等待时间，重跑测试...', status: 'running' }
        ]
      }))
      await sleep(1500)

      set((state) => {
        const nextCot = state.cotTree.map((node) =>
          node.id === '4'
            ? { ...node, status: 'success' as const, details: 'Demo 模拟：通过在 Detail.vue 中挂载 wait_for_selector(L368) 替代原有的直接渲染，展示 UI 崩溃自愈流程；未修改真实代码。' }
            : node
        )
        return { cotTree: nextCot }
      })

      // 5. Intercepting approvals
      set((state) => ({
        mainStatus: 'waiting_approval',
        cotTree: [
          ...state.cotTree,
          { id: '5', stepNumber: 5, type: 'approval', label: 'Demo 模拟：预览 Hotfix PR 审批链路', status: 'running' }
        ],
        pendingApproval: {
          id: 'app-001',
          title: 'Demo：预览 Hotfix PR',
          action: 'Demo only: preview git diff for wait_for_selector fallback',
          expectedOutcome: '仅展示审批链路；不会提交、推送或合并真实代码。'
        }
      }))
    },

    approveAction: async () => {
      assertAvailable('approveAction')
      if (!get().pendingApproval) return
      set({ mainStatus: 'executing' })

      set((state) => {
        const nextCot = state.cotTree.map((node) =>
          node.id === '5'
            ? { ...node, status: 'success' as const, details: 'Demo 模拟：用户已授权，系统仅展示 PR 审批完成流程；未提交、推送或合并真实代码。' }
            : node
        )
        return { cotTree: nextCot }
      })

      const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
      await sleep(1200)

      // 6. Skill evolution
      set((state) => ({
        cotTree: [
          ...state.cotTree,
          {
            id: '6',
            stepNumber: 6,
            type: 'success',
            label: 'Demo 模拟：技能树沉淀预览完成',
            details: 'Demo 模拟：本次【DOM 加载延时等待】步骤仅写入前端展示状态，未更新真实技能脚本。',
            status: 'success'
          }
        ],
        mainStatus: 'idle',
        pendingApproval: null,
        activeSubAgents: state.activeSubAgents.map((a) => ({ ...a, status: 'idle', currentAction: '待命中', progress: 0 })),
        skills: state.skills.map((s) => s.id === 'e2e-crash-recovery' ? { ...s, lastRun: '刚刚' } : s)
      }))
    },

    rejectAction: () => {
      if (!get().pendingApproval) return
      set((state) => {
        const nextCot = state.cotTree.map((node) =>
          node.id === '5'
            ? { ...node, status: 'failed' as const, details: '用户拒绝了操作授权。Agent 执行已被安全中止。本次自动修复的代码已在本地沙箱安全清除，未对代码库造成影响。' }
            : node
        )
        const nextAgents = state.activeSubAgents.map((a) => ({ ...a, status: 'idle', currentAction: '待命中', progress: 0 }))
        return {
          mainStatus: 'idle',
          pendingApproval: null,
          cotTree: nextCot,
          activeSubAgents: nextAgents
        }
      })
    },

    resetCopilot: () => {
      set({
        copilotState: 'idle',
        currentContext: { routePath: '/', routeName: 'Dashboard' },
        cotTree: [],
        pendingApproval: null,
        activeDraftType: null
      })
    },

    triggerSelfHeal: async (id, title) => {
      assertAvailable('triggerSelfHeal')
      get().resetCopilot()
      set({
        copilotState: 'thinking',
        currentContext: {
          id,
          title: `自愈缺陷: ${title}`,
          type: 'DEV',
          routePath: '/dashboard',
          routeName: 'Dashboard'
        }
      })

      const mockSteps: CotNode[] = [
        { id: '1', stepNumber: 1, nodeType: 'retrieval', type: 'retrieval', label: '正在定位源文件 ProjectCard.vue', status: 'success' },
        { id: '2', stepNumber: 2, nodeType: 'tool_call', type: 'tool_call', label: 'Demo 模拟：沙箱内运行复现用例并预览补丁', status: 'success' },
        { id: '3', stepNumber: 3, nodeType: 'approval', type: 'approval', label: 'Demo 模拟：申请预览 PR 补丁', status: 'pending' }
      ]

      set(() => ({ cotTree: [mockSteps[0]!] }))

      const runSteps = async () => {
        for (let i = 1; i < mockSteps.length; i++) {
          await new Promise((resolve) => setTimeout(resolve, 300))
          set((state) => ({ cotTree: [...state.cotTree, mockSteps[i]!] }))
          if (mockSteps[i]!.nodeType === 'approval') {
            set({
              copilotState: 'waiting_approval',
              pendingApproval: {
                approvalId: `APP-${id}`,
                title: 'Demo：排查布局自适应折叠 PR',
                action: 'Demo only: preview patch_flex_fix.diff',
                expectedOutcome: '仅预览布局修复和测试结果，不写入真实代码库。',
                codeDiffBefore: `  .card-priority {\n-   flex-shrink: 1;\n+   flex-shrink: 0;\n    font-size: 12px;\n  }`,
                codeDiffAfter: `  .card-priority {\n+   flex-shrink: 0;\n+   flex-wrap: wrap;\n    font-size: 12px;\n  }`
              }
            })
          }
        }
      }

      runSteps()
    },

    triggerRequirementSplit: async (id, title) => {
      assertAvailable('triggerRequirementSplit')
      get().resetCopilot()
      set({
        copilotState: 'thinking',
        currentContext: {
          id,
          title: `分解需求: ${title}`,
          type: 'PM',
          routePath: '/dashboard',
          routeName: 'Dashboard'
        },
        activeDraftType: 'requirement_split',
        draftTasks: [
          { id: 'task-1', title: '前端图片拉伸与高保真比例裁剪组件', assignee: '小明', priority: 'High' },
          { id: 'task-2', title: '后端 OSS 签名直传与 Token 颁发接口', assignee: '阿伟', priority: 'High' }
        ]
      })

      const steps: CotNode[] = [
        { id: '1', stepNumber: 1, nodeType: 'retrieval', type: 'retrieval', label: '拉取现有类似上传卡片模板', status: 'success' },
        { id: '2', stepNumber: 2, nodeType: 'tool_call', type: 'tool_call', label: '利用 LLM 自动匹配最适合的开发团队', status: 'success' },
        { id: '3', stepNumber: 3, nodeType: 'approval', type: 'approval', label: '待 PM 授权自动下发子卡片', status: 'pending' }
      ]

      set(() => ({ cotTree: [steps[0]!] }))

      const runSteps = async () => {
        for (let i = 1; i < steps.length; i++) {
          await new Promise((resolve) => setTimeout(resolve, 300))
          set((state) => ({ cotTree: [...state.cotTree, steps[i]!] }))
          if (steps[i]!.nodeType === 'approval') {
            set({
              copilotState: 'waiting_approval',
              pendingApproval: {
                approvalId: `APP-${id}`,
                title: 'Demo：发布拆分后的敏捷任务卡',
                action: 'Demo only: create draft tasks inside Pinia Stores',
                expectedOutcome: '仅在前端草稿区展示，不创建真实工单。'
              }
            })
          }
        }
      }

      runSteps()
    },

    triggerWhatIfSimulation: async (id, title) => {
      assertAvailable('triggerWhatIfSimulation')
      get().resetCopilot()
      set({
        copilotState: 'thinking',
        currentContext: {
          id,
          title: `排期模拟: ${title}`,
          type: 'PM',
          routePath: '/dashboard',
          routeName: 'Dashboard'
        },
        activeDraftType: 'what_if_simulation',
        whatIfResult: {
          originalDate: '2026-06-01',
          predictedDate: '2026-06-05',
          criticalPathChange: '由于支付接口联调受卡点，关键路径整体延期 4 天',
          riskLevel: 'Yellow'
        }
      })

      const steps: CotNode[] = [
        { id: 'w1', stepNumber: 1, nodeType: 'retrieval', type: 'retrieval', label: '分析当前甘特图依赖和人力饱和度', status: 'success' },
        { id: 'w2', stepNumber: 2, nodeType: 'tool_call', type: 'tool_call', label: '运行 CPM (关键路径法) 排期预测引擎', status: 'success' },
        { id: 'w3', stepNumber: 3, nodeType: 'approval', type: 'approval', label: '排期模拟计算完成，待授权应用', status: 'pending' }
      ]

      set(() => ({ cotTree: [steps[0]!] }))

      const runSteps = async () => {
        for (let i = 1; i < steps.length; i++) {
          await new Promise((resolve) => setTimeout(resolve, 300))
          set((state) => ({ cotTree: [...state.cotTree, steps[i]!] }))
          if (steps[i]!.nodeType === 'approval') {
            set({ copilotState: 'waiting_approval' })
          }
        }
      }
      runSteps()
    },

    triggerWeeklyReport: async () => {
      assertAvailable('triggerWeeklyReport')
      get().resetCopilot()
      set({
        copilotState: 'thinking',
        currentContext: {
          id: 'rep-01',
          title: '一键生成项目周报',
          type: 'PM',
          routePath: '/dashboard',
          routeName: 'Dashboard'
        },
        activeDraftType: 'weekly_report',
        draftWeeklyReport: `### 本周项目周报草稿\n- **进度概况**：ProManage-Frontend 开发工作整体就绪 85%。\n- **已完成项**：交付了全新的多工作台融合架构；QA 单元测试覆盖率达 100%。\n- **核心风险**：由于小明请假，前端团队可用负载略高，存在轻微延期隐患。\n- **下周计划**：完成 PM 晨间智脑驾驶舱（Morning Cockpit）上线与人机纠错双反馈环联调。`
      })

      const steps: CotNode[] = [
        { id: 'rep1', stepNumber: 1, nodeType: 'retrieval', type: 'retrieval', label: '检索本周所有代码 Commit、工单流转与测试流水线', status: 'success' },
        { id: 'rep2', stepNumber: 2, nodeType: 'success', type: 'success', label: 'Demo 模拟：根据项目多源异构数据生成周报草稿', status: 'success' }
      ]

      set(() => ({ cotTree: [steps[0]!] }))

      const runSteps = async () => {
        for (let i = 1; i < steps.length; i++) {
          await new Promise((resolve) => setTimeout(resolve, 300))
          set((state) => ({ cotTree: [...state.cotTree, steps[i]!] }))
        }
        set({ copilotState: 'waiting_approval' })
      }
      runSteps()
    },

    triggerPromptCorrection: async (prompt) => {
      assertAvailable('triggerPromptCorrection')
      const newMsg: ChatMessage = {
        id: Math.random().toString(36).substring(2, 6),
        role: 'user',
        content: prompt,
        timestamp: Date.now()
      }
      set((state) => ({ chatMessages: [...state.chatMessages, newMsg], copilotState: 'thinking' }))

      const isTest = typeof process !== 'undefined' && process.env?.NODE_ENV === 'test'
      await new Promise((resolve) => setTimeout(resolve, isTest ? 1 : 500))

      if (get().activeDraftType === 'requirement_split') {
        if (prompt.includes('安全审计')) {
          set((state) => ({
            draftTasks: [
              ...state.draftTasks,
              { id: 'task-sec', title: '安全审计与接口漏洞扫描任务', assignee: 'QA智脑', priority: 'High' }
            ]
          }))
        }
        if (prompt.includes('小李')) {
          set((state) => ({
            draftTasks: state.draftTasks.map((t) =>
              t.title.includes('前端') ? { ...t, assignee: '小李' } : t
            )
          }))
        }
        set((state) => ({
          chatMessages: [
            ...state.chatMessages,
            { id: Math.random().toString(36).substring(2, 6), role: 'assistant', content: '已根据您的纠偏指令重新优化了需求拆解方案：已将前端组件任务指派给小李，并新增了安全审计子任务！', timestamp: Date.now() }
          ]
        }))
      } else if (get().activeDraftType === 'what_if_simulation') {
        if (prompt.includes('增加1位后端') || prompt.includes('增加1个后端')) {
          set({
            whatIfResult: {
              originalDate: '2026-06-01',
              predictedDate: '2026-05-31',
              criticalPathChange: '增加小张作为后端资源，瓶颈支付接口工时缩减 2 定，发版预测提前 1 天！',
              riskLevel: 'Green'
            }
          })
        }
        set((state) => ({
          chatMessages: [
            ...state.chatMessages,
            { id: Math.random().toString(36).substring(2, 6), role: 'assistant', content: '排期模拟重新计算完成。已在 CPM 关键路径中为您追加 1 名后端工程师，延期风险完全消除！', timestamp: Date.now() }
          ]
        }))
      } else if (get().activeDraftType === 'weekly_report') {
        if (prompt.includes('简练') || prompt.includes('高管')) {
          set({
            draftWeeklyReport: `### 周报摘要 (高管视角)\n- **核心结论**：项目整体进度平稳，下周如期交付。\n- **关键风险**：前端人员亏空对冲中，建议高管协调运维团队提早配合部署。`
          })
        }
        set((state) => ({
          chatMessages: [
            ...state.chatMessages,
            { id: Math.random().toString(36).substring(2, 6), role: 'assistant', content: '已为您切换至【高管简练视角】，周报草稿已提炼完成 Jockey。', timestamp: Date.now() }
          ]
        }))
      }

      set({ copilotState: 'waiting_approval' })
    },

    updateDraftTask: (id, updatedFields) => {
      set((state) => ({
        draftTasks: state.draftTasks.map((t) => (t.id === id ? { ...t, ...updatedFields } : t))
      }))
    },

    deleteDraftTask: (id) => {
      set((state) => ({
        draftTasks: state.draftTasks.filter((t) => t.id !== id)
      }))
    },

    addDraftTask: () => {
      assertAvailable('addDraftTask')
      const newTask: DraftTask = {
        id: `new-${Math.random().toString(36).substring(2, 6)}`,
        title: '新拆解子任务',
        assignee: '未指派',
        priority: 'Medium'
      }
      set((state) => ({
        draftTasks: [...state.draftTasks, newTask]
      }))
    },

    applyDraftToProduction: () => {
      assertAvailable('applyDraftToProduction')
      set((state) => ({
        copilotState: 'completed',
        cotTree: [
          ...state.cotTree,
          {
            id: `success-${Math.random().toString(36).substring(2, 6)}`,
            stepNumber: state.cotTree.length + 1,
            type: 'success',
            nodeType: 'success',
            label: 'Demo 模拟：草稿方案授权预览完成，未同步真实工单库。',
            status: 'success'
          }
        ],
        activeDraftType: null
      }))
    },

    triggerPipelineScan: async (id, title) => {
      assertAvailable('triggerPipelineScan')
      get().resetCopilot()
      set({
        copilotState: 'thinking',
        currentContext: {
          id,
          title: `排查流水线: ${title}`,
          type: 'QA',
          routePath: '/dashboard',
          routeName: 'Dashboard'
        }
      })

      const steps: CotNode[] = [
        { id: '1', stepNumber: 1, nodeType: 'retrieval', type: 'retrieval', label: '拉取流水线 CI/CD 失败控制台日志', status: 'success' },
        { id: '2', stepNumber: 2, nodeType: 'tool_call', type: 'tool_call', label: '触发 Headless 模拟录屏 & 智能截屏分析', status: 'success' },
        { id: '3', stepNumber: 3, nodeType: 'success', type: 'success', label: 'Demo 模拟：测试用例修正预览完成，未改写真实用例。', status: 'success' }
      ]

      set(() => ({ cotTree: [steps[0]!] }))

      const runSteps = async () => {
        for (let i = 1; i < steps.length; i++) {
          await new Promise((resolve) => setTimeout(resolve, 300))
          set((state) => ({ cotTree: [...state.cotTree, steps[i]!] }))
        }
        set({ copilotState: 'completed' })
      }

      runSteps()
    },

    resolveApproval: async (status) => {
      if (status === 'approved') {
        assertAvailable('resolveApproval')
        set((state) => {
          const nextCot = state.cotTree.map((s) =>
            s.nodeType === 'approval' || s.type === 'approval' ? { ...s, status: 'success' as const } : s
          )
          nextCot.push({
            id: Math.random().toString(36).substring(2, 6),
            stepNumber: nextCot.length + 1,
            type: 'success',
            nodeType: 'success',
            label: 'Demo 模拟：授权流程预览完成',
            details: 'Demo 模拟：AI 协作流程仅在前端状态中完成，未发布任务、未提交 PR、未合并代码。',
            status: 'success'
          })
          return {
            copilotState: 'completed',
            cotTree: nextCot,
            pendingApproval: null
          }
        })
      } else {
        get().resetCopilot()
      }
    }
  }
})

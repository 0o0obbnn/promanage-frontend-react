import { create } from 'zustand'
import type {
  AgentContext,
  ChatMessage,
  DraftTask,
  WhatIfScenario,
  CotNode
} from '@/types/agent'

/**
 * AI Copilot / AIDraft 运行时状态。
 *
 * 该 store 仅承载 AI 协同演示（HIL Copilot）与草稿编辑（AIDraft）两个紧耦合的
 * 运行时状态：消费方为 dashboard workbenches（触发 CoT / 简报 / 模拟）和
 * AIDraftOverlay（草稿预览 / 纠偏 / 应用）。所有 mutation 均为 demo-only，
 * 受 VITE_AGENT_MOCK 门控，不写入真实业务库。
 *
 * 演进自原 god-store（712 行），删除了无消费方的 dead surface
 * （mainStatus / activeRole / skills / subAgents / E2E 模拟 / 审批 resolve 等），
 * 收敛为本 store 的单一职责。
 */

interface CopilotState {
  // 运行时上下文（workbench 读取以驱动 loading 态）
  currentContext: AgentContext
  copilotState: 'idle' | 'thinking' | 'waiting_approval' | 'completed'

  // 模式标记（demo 门控提示）
  isAgentMockMode: boolean
  agentModeNotice: string

  // 工作台简报 / 反模式（PM Workbench）
  dailyPulseBrief: string
  antiPatterns: Array<{ id: string; type: string; title: string; desc: string; severity: 'Red' | 'Yellow' }>

  // CoT 推理树（触发动作的副作用载体）
  cotTree: CotNode[]

  // 对话（workbench chat + 草稿纠偏 chat）
  chatHistory: ChatMessage[]
  chatMessages: ChatMessage[]

  // 草稿编辑（AIDraft Overlay）
  activeDraftType: 'requirement_split' | 'what_if_simulation' | 'weekly_report' | null
  draftTasks: DraftTask[]
  draftWeeklyReport: string
  whatIfResult: WhatIfScenario | null

  // Actions
  updateContext: (context: Partial<AgentContext>) => void
  addMessage: (msg: Omit<ChatMessage, 'id' | 'timestamp'>) => void
  sendMessage: (content: string) => Promise<void>
  runRequirementSplit: (id: string, title: string) => Promise<void>
  runWhatIfSimulation: (id: string, title: string) => Promise<void>
  runWeeklyReport: () => Promise<void>
  runSelfHeal: (id: string, title: string) => Promise<void>
  runPipelineScan: (id: string, title: string) => Promise<void>
  correctPrompt: (prompt: string) => Promise<void>
  updateDraftTask: (id: string, updatedFields: Partial<DraftTask>) => void
  deleteDraftTask: (id: string) => void
  addDraftTask: () => void
  applyDraftToProduction: () => void
  resetCopilot: () => void
}

const isMockMode = import.meta.env.VITE_AGENT_MOCK === 'true'

const initialDailyPulseBrief = isMockMode
  ? 'Demo 模式：早安，项目经理！今天项目整体健康度为 94%。昨夜 AI 模拟协助开发人员自愈了 2 个白屏崩溃 Bug；目前有 1 项付款需求亟待拆解。'
  : 'Agent Demo 未启用。设置 VITE_AGENT_MOCK=true 后才会展示模拟推理、审批和自愈结果。'

const initialAntiPatterns = isMockMode
  ? [
      { id: 'ap-1', type: 'Scope Creep', title: '需求漫灌', desc: 'Demo 数据：本周期需求量超出前端开发承诺容量的 150%。', severity: 'Yellow' as const },
      { id: 'ap-2', type: 'Parallel Explosion', title: '并行爆炸', desc: 'Demo 数据：核心开发人员"阿伟"同时负责了超过 4 个并行高优里程碑。', severity: 'Red' as const }
    ]
  : []

export const useCopilotStore = create<CopilotState>((set, get) => {
  const assertMock = (action: string) => {
    if (!isMockMode) {
      throw new Error(`${action} is a Demo-only agent action. Set VITE_AGENT_MOCK=true to enable simulated results.`)
    }
  }

  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

  /**
   * 通用 CoT 步骤串行推进器：依次 push 步骤节点；遇到 approval 类型即置
   * copilotState 为 waiting_approval。
   */
  const runCotSteps = async (steps: CotNode[]) => {
    const first = steps[0]
    if (!first) return
    set(() => ({ cotTree: [first] }))
    for (let i = 1; i < steps.length; i++) {
      const step = steps[i]
      if (!step) continue
      const isTest = typeof process !== 'undefined' && process.env?.NODE_ENV === 'test'
      await sleep(isTest ? 1 : 300)
      set((state) => ({ cotTree: [...state.cotTree, step] }))
      if (step.nodeType === 'approval' || step.type === 'approval') {
        set({ copilotState: 'waiting_approval' })
      }
    }
  }

  return {
    currentContext: { routePath: '/', routeName: 'Dashboard' },
    copilotState: 'idle',

    isAgentMockMode: isMockMode,
    agentModeNotice: isMockMode
      ? 'Demo 模式：以下 AI 推理、审批、合并和自愈结果均为前端模拟数据。'
      : 'Agent Demo 未启用。设置 VITE_AGENT_MOCK=true 后才会展示模拟推理、审批和自愈结果。',

    dailyPulseBrief: initialDailyPulseBrief,
    antiPatterns: initialAntiPatterns,

    cotTree: [],

    chatHistory: [],
    chatMessages: [],

    activeDraftType: null,
    draftTasks: [],
    draftWeeklyReport: '',
    whatIfResult: null,

    updateContext: (context) => {
      set((state) => ({ currentContext: { ...state.currentContext, ...context } }))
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
      assertMock('sendMessage')
      get().addMessage({ role: 'user', content })
      set({ copilotState: 'thinking' })
      await sleep(1500)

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
      set({ copilotState: 'idle' })
    },

    runRequirementSplit: async (id, title) => {
      assertMock('runRequirementSplit')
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

      await runCotSteps([
        { id: '1', stepNumber: 1, nodeType: 'retrieval', type: 'retrieval', label: '拉取现有类似上传卡片模板', status: 'success' },
        { id: '2', stepNumber: 2, nodeType: 'tool_call', type: 'tool_call', label: '利用 LLM 自动匹配最适合的开发团队', status: 'success' },
        { id: '3', stepNumber: 3, nodeType: 'approval', type: 'approval', label: '待 PM 授权自动下发子卡片', status: 'pending' }
      ])
    },

    runWhatIfSimulation: async (id, title) => {
      assertMock('runWhatIfSimulation')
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

      await runCotSteps([
        { id: 'w1', stepNumber: 1, nodeType: 'retrieval', type: 'retrieval', label: '分析当前甘特图依赖和人力饱和度', status: 'success' },
        { id: 'w2', stepNumber: 2, nodeType: 'tool_call', type: 'tool_call', label: '运行 CPM (关键路径法) 排期预测引擎', status: 'success' },
        { id: 'w3', stepNumber: 3, nodeType: 'approval', type: 'approval', label: '排期模拟计算完成，待授权应用', status: 'pending' }
      ])
    },

    runWeeklyReport: async () => {
      assertMock('runWeeklyReport')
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

      await runCotSteps([
        { id: 'rep1', stepNumber: 1, nodeType: 'retrieval', type: 'retrieval', label: '检索本周所有代码 Commit、工单流转与测试流水线', status: 'success' },
        { id: 'rep2', stepNumber: 2, nodeType: 'success', type: 'success', label: 'Demo 模拟：根据项目多源异构数据生成周报草稿', status: 'success' }
      ])
    },

    runSelfHeal: async (id, title) => {
      assertMock('runSelfHeal')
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

      await runCotSteps([
        { id: '1', stepNumber: 1, nodeType: 'retrieval', type: 'retrieval', label: '正在定位源文件 ProjectCard.vue', status: 'success' },
        { id: '2', stepNumber: 2, nodeType: 'tool_call', type: 'tool_call', label: 'Demo 模拟：沙箱内运行复现用例并预览补丁', status: 'success' },
        { id: '3', stepNumber: 3, nodeType: 'approval', type: 'approval', label: 'Demo 模拟：申请预览 PR 补丁', status: 'pending' }
      ])
    },

    runPipelineScan: async (id, title) => {
      assertMock('runPipelineScan')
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

      await runCotSteps([
        { id: '1', stepNumber: 1, nodeType: 'retrieval', type: 'retrieval', label: '拉取流水线 CI/CD 失败控制台日志', status: 'success' },
        { id: '2', stepNumber: 2, nodeType: 'tool_call', type: 'tool_call', label: '触发 Headless 模拟录屏 & 智能截屏分析', status: 'success' },
        { id: '3', stepNumber: 3, nodeType: 'success', type: 'success', label: 'Demo 模拟：测试用例修正预览完成，未改写真实用例。', status: 'success' }
      ])
      set({ copilotState: 'completed' })
    },

    correctPrompt: async (prompt) => {
      assertMock('correctPrompt')
      const newMsg: ChatMessage = {
        id: Math.random().toString(36).substring(2, 6),
        role: 'user',
        content: prompt,
        timestamp: Date.now()
      }
      set((state) => ({ chatMessages: [...state.chatMessages, newMsg], copilotState: 'thinking' }))

      const isTest = typeof process !== 'undefined' && process.env?.NODE_ENV === 'test'
      await sleep(isTest ? 1 : 500)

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
      assertMock('addDraftTask')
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
      assertMock('applyDraftToProduction')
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

    resetCopilot: () => {
      set({
        copilotState: 'idle',
        currentContext: { routePath: '/', routeName: 'Dashboard' },
        cotTree: [],
        activeDraftType: null
      })
    }
  }
})

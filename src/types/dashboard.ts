/**
 * Dashboard 工作台数据类型
 * @see ../docs/history/vue-frontend/archive/合并来源/2026-06-18-设计规格/2026-05-22-multi-role-product-uiux-plan.md 附录 F §3
 */

export interface ExecPortfolio {
  pulse: {
    activeProjects: number
    quarterRevenue: number
    riskCount: { critical: number; high: number; med: number; low: number }
    agentUptime: number
    deploymentVelocity: number
  }
  portfolios: Array<{
    id: string
    name: string
    projectCount: number
    healthScore: number
    deltaWoW: number
  }>
  riskApprovalQueue: Array<{
    id: number
    projectName: string
    severity: 'critical' | 'high'
    submittedBy: string
    submittedAt: string
    summary: string
  }>
}

export interface PmFeedbackAggregate {
  urgentTopics: Array<{
    topic: string
    feedbackCount: number
    sentiment: 'positive' | 'neutral' | 'negative'
    suggestedAction: 'create-prd' | 'create-experiment' | 'investigate'
  }>
  prdDrafts: Array<{ id: number; title: string; updatedAt: string; status: string }>
  experimentDecisions: Array<{
    id: number
    name: string
    status: 'completed-pending-decision' | 'running' | 'aborted'
    metric: { name: string; delta: number; ci95: [number, number] }
  }>
  competitorRadar: Array<{
    competitor: string
    moves: Array<{ date: string; summary: string; impact: 'high' | 'med' | 'low' }>
  }>
}

export interface DevTaskFlow {
  myTasks: Array<{ id: number; title: string; status: string; priority: string; sprintId: number }>
  prQueue: Array<{
    id: number
    title: string
    repo: string
    author: string
    autoHeal?: { proposedDiff: string; passing: boolean }
    reviewersRequested: string[]
    state: 'open' | 'changes-requested' | 'approved' | 'merged'
  }>
  bugList: Array<{ id: number; title: string; severity: string; reportedAt: string }>
  buildPipeline: Array<{
    stage: string
    status: 'pending' | 'running' | 'success' | 'failure'
    durationMs?: number
  }>
  agentConsole: {
    activeAgents: number
    suggestionsPending: number
  }
}

export interface QaLab {
  testMatrix: Array<{
    suiteId: number
    suiteName: string
    coverage: number
    lastRun: string
    pass: number
    fail: number
    skip: number
  }>
  defectLifecycle: Array<{
    id: number
    title: string
    state: 'new' | 'in-progress' | 'fixed' | 'verified' | 'closed' | 'reopened'
    severity: string
    age: number
  }>
  releaseGate: {
    sprintId: number
    decision: 'pending' | 'pass' | 'block'
    blockers: string[]
  }
  aiTestQueue: Array<{
    id: number
    suggestedCase: string
    confidence: number
    awaitingHumanReview: boolean
  }>
}

export interface VendorScope {
  contracts: Array<{ id: number; name: string; status: string; amount: number; currency: string }>
  deliverables: Array<{
    id: number
    contractId: number
    title: string
    state: 'draft' | 'submitted' | 'approved' | 'rejected'
    dueAt: string
  }>
  paymentSchedule: Array<{ milestone: string; amount: number; expectedDate: string; status: string }>
  auditTrail: Array<unknown>
}

export interface AuditorTimeline {
  changes: Array<{
    id: number
    projectId: number
    actor: string
    action: string
    before: unknown
    after: unknown
    timestamp: string
    riskScore: number
  }>
  flaggedItems: Array<{ id: number; reason: string; flaggedAt: string; followUpRequired: boolean }>
  policyMatrix: Array<{ policy: string; compliance: 'pass' | 'fail' | 'warning' }>
}

export interface CustomerHealth {
  projects: Array<{
    id: number
    name: string
    healthScore: number
    milestones: Array<{ name: string; dueAt: string; status: string; progress: number }>
    pendingAcceptance: Array<{
      changeId: number
      summary: string
      submittedAt: string
      requiresDecision: boolean
    }>
  }>
  feedbackHistory: Array<{ id: number; topic: string; submittedAt: string; resolvedAt?: string }>
}

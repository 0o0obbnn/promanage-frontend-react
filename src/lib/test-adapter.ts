import {
  TestCase,
  TestCasePriority,
  TestCaseStatus,
  TestCaseType,
  TestStep,
  TestExecution,
  TestPlan,
  Bug,
  BugSeverity,
  BugStatus,
  BugComment,
  TestStatistics,
  TestCaseFormData,
  BugFormData,
  TestCaseWirePayload,
  BugWirePayload
} from '@/types/test'
import {
  TestCaseDto,
  TestExecutionDto,
  TestPlanDto,
  BugDto,
  BugCommentDto,
  TestStatisticsDto,
  TestStepDto
} from '@/schemas/test'

interface AttachmentLike {
  id?: number
  name?: string
  url?: string
  size?: number
}

/** 从 unknown 安全提取附件字段(运行时形状不可静态保证)。 */
function toAttachmentObject(item: unknown): AttachmentLike {
  if (typeof item !== 'object' || item === null) return {}
  // 已守卫为 object;按记录解释字段。
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
  const rec = item as Record<string, unknown>
  return {
    id: typeof rec.id === 'number' ? rec.id : undefined,
    name: typeof rec.name === 'string' ? rec.name : undefined,
    url: typeof rec.url === 'string' ? rec.url : undefined,
    size: typeof rec.size === 'number' ? rec.size : undefined
  }
}

interface PersonLike {
  id: number
  name?: string | null
  avatar?: string | null
}

/** DTO 人员对象归一化为域模型:DTO 允许 name/avatar 为 null,域模型要求 name 必填。 */
function toPerson(p: PersonLike | null | undefined): { id: number; name: string; avatar?: string } | undefined {
  if (!p) return undefined
  return {
    id: p.id,
    name: p.name ?? 'Unknown',
    avatar: p.avatar ?? undefined
  }
}

function toPersonList(list: PersonLike[] | null | undefined): Array<{ id: number; name: string; avatar?: string }> {
  return (list ?? []).map(p => ({
    id: p.id,
    name: p.name ?? 'Unknown',
    avatar: p.avatar ?? undefined
  }))
}

// Status mapping helpers
const STATUS_DTO_TO_DOMAIN: Record<number | string, TestCaseStatus> = {
  0: TestCaseStatus.DRAFT,
  1: TestCaseStatus.READY,
  2: TestCaseStatus.IN_PROGRESS,
  3: TestCaseStatus.PASSED,
  4: TestCaseStatus.FAILED,
  5: TestCaseStatus.BLOCKED,
  6: TestCaseStatus.SKIPPED,
  'DRAFT': TestCaseStatus.DRAFT,
  'READY': TestCaseStatus.READY,
  'IN_PROGRESS': TestCaseStatus.IN_PROGRESS,
  'PASSED': TestCaseStatus.PASSED,
  'FAILED': TestCaseStatus.FAILED,
  'BLOCKED': TestCaseStatus.BLOCKED,
  'SKIPPED': TestCaseStatus.SKIPPED
}

// Type mapping helpers
const TYPE_DTO_TO_DOMAIN: Record<string | number, TestCaseType> = {
  'FUNCTIONAL': TestCaseType.FUNCTIONAL,
  'PERFORMANCE': TestCaseType.PERFORMANCE,
  'SECURITY': TestCaseType.SECURITY,
  'UI': TestCaseType.UI,
  'INTEGRATION': TestCaseType.INTEGRATION,
  'REGRESSION': TestCaseType.REGRESSION,
  'ACCEPTANCE': TestCaseType.ACCEPTANCE,
  'UNIT': TestCaseType.UNIT
}

const EXECUTION_STATUS_MAP: Record<string, 'PASSED' | 'FAILED' | 'BLOCKED' | 'SKIPPED'> = {
  'PASSED': 'PASSED',
  'FAILED': 'FAILED',
  'BLOCKED': 'BLOCKED',
  'SKIPPED': 'SKIPPED'
}

const TEST_PLAN_STATUS_MAP: Record<string, 'planning' | 'in_progress' | 'completed' | 'cancelled'> = {
  'planning': 'planning',
  'in_progress': 'in_progress',
  'completed': 'completed',
  'cancelled': 'cancelled'
}

const BUG_SEVERITY_MAP: Record<string, BugSeverity> = {
  'BLOCKER': BugSeverity.BLOCKER,
  'CRITICAL': BugSeverity.CRITICAL,
  'MAJOR': BugSeverity.MAJOR,
  'MINOR': BugSeverity.MINOR,
  'TRIVIAL': BugSeverity.TRIVIAL
}

const BUG_STATUS_MAP: Record<string, BugStatus> = {
  'OPEN': BugStatus.OPEN,
  'IN_PROGRESS': BugStatus.IN_PROGRESS,
  'RESOLVED': BugStatus.RESOLVED,
  'CLOSED': BugStatus.CLOSED,
  'REOPENED': BugStatus.REOPENED
}

// Priority mapping helpers
const PRIORITY_DTO_TO_DOMAIN: Record<number | string, TestCasePriority> = {
  1: TestCasePriority.LOW,
  2: TestCasePriority.MEDIUM,
  3: TestCasePriority.HIGH,
  4: TestCasePriority.URGENT,
  'LOW': TestCasePriority.LOW,
  'MEDIUM': TestCasePriority.MEDIUM,
  'HIGH': TestCasePriority.HIGH,
  'URGENT': TestCasePriority.URGENT
}

const PRIORITY_DOMAIN_TO_DTO: Record<TestCasePriority, number> = {
  [TestCasePriority.LOW]: 1,
  [TestCasePriority.MEDIUM]: 2,
  [TestCasePriority.HIGH]: 3,
  [TestCasePriority.URGENT]: 4
}

/**
 * Parses TestCase steps from API DTO.
 * The steps field can be a JSON string or an array of TestStep.
 * If parsing fails, falls back to splitting plain text by newlines.
 */
export function parseSteps(stepsRaw: string | TestStepDto[] | null | undefined): TestStep[] {
  if (!stepsRaw) return []

  if (Array.isArray(stepsRaw)) {
    return stepsRaw.map((s, idx) => ({
      id: s.id ?? idx + 1,
      stepNumber: s.stepNumber ?? s.step_number ?? s.step ?? idx + 1,
      description: s.description ?? s.action ?? '',
      expectedResult: s.expectedResult ?? s.expected_result ?? s.expected ?? '',
      actualResult: s.actualResult ?? s.actual_result ?? s.actual ?? undefined,
      status: s.status ?? undefined,
      screenshots: (s.screenshots ?? []).map(sc => ({
        id: sc.id,
        stepId: sc.stepId ?? sc.step_id ?? 0,
        url: sc.url,
        thumbnailUrl: sc.thumbnailUrl ?? sc.thumbnail_url ?? undefined,
        fileName: sc.fileName ?? sc.file_name ?? '',
        fileSize: sc.fileSize ?? sc.file_size ?? 0,
        mimeType: sc.mimeType ?? sc.mime_type ?? '',
        width: sc.width ?? undefined,
        height: sc.height ?? undefined,
        capturedAt: sc.capturedAt ?? sc.captured_at ?? '',
        capturedBy: sc.capturedBy ?? sc.captured_by ?? undefined
      }))
    }))
  }

  if (typeof stepsRaw === 'string') {
    const trimmed = stepsRaw.trim()
    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
      try {
        const parsed = JSON.parse(trimmed)
        if (Array.isArray(parsed)) {
          return parseSteps(parsed)
        }
      } catch {
        // Fall through to plain text parsing if JSON parse errors
      }
    }

    // Fallback: Parse line by line
    return trimmed.split('\n').filter(line => line.trim().length > 0).map((line, idx) => {
      // Look for expected result separator (e.g. "预期：", "预期结果：", "expected:", "->")
      const expectedSeps = [/预期[结果]*[：:]/i, /expected[result]*[：:]/i, /->/]
      let description = line
      let expectedResult = ''

      for (const sep of expectedSeps) {
        const match = line.match(sep)
        if (match && match.index !== undefined) {
          description = line.substring(0, match.index).trim()
          expectedResult = line.substring(match.index + match[0].length).trim()
          break
        }
      }

      // Clean prefix numbers like "1. ", "1、"
      description = description.replace(/^\d+[.、\s]*/, '')

      return {
        id: idx + 1,
        stepNumber: idx + 1,
        description,
        expectedResult: expectedResult || '执行成功'
      }
    })
  }

  return []
}

/**
 * Adapt TestCaseDto to TestCase Domain model
 */
export function adaptTestCase(dto: TestCaseDto): TestCase {
  const status = STATUS_DTO_TO_DOMAIN[dto.status] ?? TestCaseStatus.READY
  const priority = PRIORITY_DTO_TO_DOMAIN[dto.priority] ?? TestCasePriority.MEDIUM
  const type = TYPE_DTO_TO_DOMAIN[dto.type] ?? TestCaseType.FUNCTIONAL

  const steps = parseSteps(dto.steps)

  let tags: string[] = []
  if (Array.isArray(dto.tags)) {
    tags = dto.tags
  } else if (typeof dto.tags === 'string' && dto.tags.trim().length > 0) {
    tags = dto.tags.split(',').map(t => t.trim()).filter(Boolean)
  }

  const author = toPerson(dto.author) ?? {
    id: dto.creatorId ?? dto.creator_id ?? 0,
    name: dto.creatorName ?? dto.creator_name ?? 'Unknown',
    avatar: dto.creatorAvatar ?? dto.creator_avatar ?? undefined
  }

  const assignee = toPerson(dto.assignee) ?? (dto.assigneeId || dto.assignee_id ? {
    id: dto.assigneeId ?? dto.assignee_id ?? 0,
    name: dto.assigneeName ?? dto.assignee_name ?? 'Unknown',
    avatar: dto.assigneeAvatar ?? dto.assignee_avatar ?? undefined
  } : undefined)

  return {
    id: dto.id,
    title: dto.title,
    description: dto.description ?? '',
    priority,
    status,
    type,
    projectId: dto.projectId ?? dto.project_id ?? 0,
    projectName: dto.projectName ?? dto.project_name ?? undefined,
    moduleId: dto.moduleId ?? dto.module_id ?? undefined,
    moduleName: dto.moduleName ?? dto.module_name ?? dto.module ?? undefined,
    preconditions: dto.preconditions ?? undefined,
    expectedResult: dto.expectedResult ?? dto.expected_result ?? undefined,
    steps,
    testData: dto.testData ?? dto.test_data ?? undefined,
    assignee,
    author,
    tags,
    executionCount: dto.executionCount ?? dto.execution_count ?? 0,
    passedCount: dto.passedCount ?? dto.passed_count ?? 0,
    failedCount: dto.failedCount ?? dto.failed_count ?? 0,
    lastExecutionTime: dto.lastExecutedAt ?? dto.last_executed_at ?? undefined,
    createdAt: dto.createdAt ?? dto.created_at ?? dto.createTime ?? dto.create_time ?? '',
    updatedAt: dto.updatedAt ?? dto.updated_at ?? dto.updateTime ?? dto.update_time ?? '',
    linkedBugs: dto.linkedTestCases ?? dto.linked_test_cases ?? undefined
  }
}

/**
 * Adapt TestExecutionDto to TestExecution Domain model
 */
export function adaptTestExecution(dto: TestExecutionDto): TestExecution {
  const steps = (dto.steps ?? []).map(s => ({
    stepId: s.stepId ?? s.step_id ?? 0,
    status: s.status,
    actualResult: s.actualResult ?? s.actual_result ?? undefined,
    screenshot: s.screenshot ?? undefined
  }))

  const executor = toPerson(dto.executor) ?? {
    id: dto.executorId ?? dto.executor_id ?? 0,
    name: dto.executorName ?? dto.executor_name ?? 'Unknown',
    avatar: dto.executorAvatar ?? dto.executor_avatar ?? undefined
  }

  // rawAttachments may be:
  //   - a JSON string (e.g. '["url1","url2"]') when returned from the execution history endpoint
  //   - an array of strings (upload response)
  //   - an array of attachment objects
  const rawAttachmentsRaw = dto.attachments
  let parsedAttachments: unknown = rawAttachmentsRaw
  if (typeof rawAttachmentsRaw === 'string' && rawAttachmentsRaw.trim().startsWith('[')) {
    try {
      parsedAttachments = JSON.parse(rawAttachmentsRaw)
    } catch {
      parsedAttachments = []
    }
  }

  let adaptedAttachments: { id: number; name: string; url: string; size: number }[] | undefined = undefined
  if (Array.isArray(parsedAttachments)) {
    adaptedAttachments = parsedAttachments.map((item, index) => {
      if (typeof item === 'string') {
        const parts = item.split('/')
        const name = parts[parts.length - 1] || `attachment-${index}`
        return {
          id: index + 1,
          name,
          url: item,
          size: 0
        }
      }
      const obj = toAttachmentObject(item)
      return {
        id: obj.id ?? index + 1,
        name: obj.name ?? `attachment-${index}`,
        url: obj.url ?? '',
        size: obj.size ?? 0
      }
    })
  }

  return {
    id: dto.id,
    testCaseId: dto.testCaseId ?? dto.test_case_id ?? 0,
    testCaseTitle: dto.testCaseTitle ?? dto.test_case_title ?? '',
    testPlanId: dto.testPlanId ?? dto.test_plan_id ?? undefined,
    executor,
    status: EXECUTION_STATUS_MAP[dto.status ?? dto.result ?? 'PASSED'] ?? 'PASSED',
    steps,
    notes: dto.notes ?? undefined,
    duration: dto.duration ?? undefined,
    environment: dto.environment ?? dto.executionEnvironment ?? dto.execution_environment ?? undefined,
    attachments: adaptedAttachments,
    bugIds: dto.bugIds ?? dto.bug_ids ?? undefined,
    executedAt: dto.executedAt ?? dto.executed_at ?? dto.executionTime ?? dto.execution_time ?? ''
  }
}

/**
 * Adapt TestPlanDto to TestPlan Domain model
 */
export function adaptTestPlan(dto: TestPlanDto): TestPlan {
  const owner = toPerson(dto.owner) ?? {
    id: dto.ownerId ?? dto.owner_id ?? 0,
    name: 'Unknown',
    avatar: undefined
  }

  return {
    id: dto.id,
    name: dto.name,
    description: dto.description ?? '',
    projectId: dto.projectId ?? dto.project_id ?? 0,
    projectName: dto.projectName ?? dto.project_name ?? undefined,
    startDate: dto.startDate ?? dto.start_date ?? '',
    endDate: dto.endDate ?? dto.end_date ?? '',
    status: TEST_PLAN_STATUS_MAP[dto.status ?? 'planning'] ?? 'planning',
    testCaseIds: dto.testCaseIds ?? dto.test_case_ids ?? [],
    testCaseCount: dto.testCaseCount ?? dto.test_case_count ?? 0,
    passedCount: dto.passedCount ?? dto.passed_count ?? 0,
    failedCount: dto.failedCount ?? dto.failed_count ?? 0,
    blockedCount: dto.blockedCount ?? dto.blocked_count ?? 0,
    skippedCount: dto.skippedCount ?? dto.skipped_count ?? 0,
    progress: dto.progress ?? 0,
    owner,
    members: toPersonList(dto.members),
    createdAt: dto.createdAt ?? dto.created_at ?? '',
    updatedAt: dto.updatedAt ?? dto.updated_at ?? ''
  }
}

/**
 * Adapt BugCommentDto to BugComment Domain model
 */
export function adaptBugComment(dto: BugCommentDto): BugComment {
  const author = toPerson(dto.author) ?? {
    id: dto.commenterId ?? dto.commenter_id ?? 0,
    name: dto.commenterName ?? dto.commenter_name ?? 'Unknown',
    avatar: dto.commenterAvatar ?? dto.commenter_avatar ?? undefined
  }

  return {
    id: dto.id,
    bugId: dto.bugId ?? dto.bug_id ?? 0,
    content: dto.content,
    author,
    attachments: dto.attachments ?? undefined,
    createdAt: dto.createdAt ?? dto.created_at ?? '',
    updatedAt: dto.updatedAt ?? dto.updated_at ?? ''
  }
}

/**
 * Adapt BugDto to Bug Domain model
 */
export function adaptBug(dto: BugDto): Bug {
  const severity = BUG_SEVERITY_MAP[dto.severity] ?? BugSeverity.MAJOR
  const priority = PRIORITY_DTO_TO_DOMAIN[dto.priority] ?? TestCasePriority.MEDIUM
  const status = BUG_STATUS_MAP[dto.status] ?? BugStatus.OPEN

  const stepsToReproduce = dto.stepsToReproduce ?? dto.steps_to_reproduce ?? []

  const assignee = toPerson(dto.assignee) ?? (dto.assigneeId ?? dto.assignee_id ? {
    id: dto.assigneeId ?? dto.assignee_id ?? 0,
    name: 'Unknown',
    avatar: undefined
  } : undefined)

  const reporter = toPerson(dto.reporter) ?? {
    id: dto.reporterId ?? dto.reporter_id ?? 0,
    name: 'Unknown',
    avatar: undefined
  }

  const comments = (dto.comments ?? []).map(adaptBugComment)

  const statusHistory = (dto.statusHistory ?? dto.status_history ?? []).map(h => ({
    status: BUG_STATUS_MAP[h.status] ?? BugStatus.OPEN,
    changedBy: h.changedBy ?? h.changed_by ?? 'Unknown',
    changedAt: h.changedAt ?? h.changed_at ?? '',
    comment: h.comment ?? undefined
  }))

  return {
    id: dto.id,
    title: dto.title,
    description: dto.description ?? '',
    severity,
    priority,
    status,
    projectId: dto.projectId ?? dto.project_id ?? 0,
    projectName: dto.projectName ?? dto.project_name ?? undefined,
    moduleId: dto.moduleId ?? dto.module_id ?? undefined,
    moduleName: dto.moduleName ?? dto.module_name ?? undefined,
    environment: dto.environment ?? undefined,
    stepsToReproduce,
    expectedBehavior: dto.expectedBehavior ?? dto.expected_behavior ?? undefined,
    actualBehavior: dto.actualBehavior ?? dto.actual_behavior ?? undefined,
    attachments: dto.attachments?.map(a => ({
      id: a.id,
      name: a.name,
      url: a.url,
      size: a.size ?? 0
    })),
    assignee,
    reporter,
    linkedTestCases: dto.linkedTestCases ?? dto.linked_test_cases ?? undefined,
    tags: dto.tags ?? [],
    comments,
    statusHistory,
    createdAt: dto.createdAt ?? dto.created_at ?? '',
    updatedAt: dto.updatedAt ?? dto.updated_at ?? '',
    resolvedAt: dto.resolvedAt ?? dto.resolved_at ?? undefined,
    closedAt: dto.closedAt ?? dto.closed_at ?? undefined
  }
}

/**
 * Adapt TestStatisticsDto to TestStatistics Domain model
 */
export function adaptTestStatistics(dto: TestStatisticsDto): TestStatistics {
  const caseStatsDto = dto.testCaseStats ?? dto.test_case_stats
  const bugStatsDto = dto.bugStats ?? dto.bug_stats
  const execStatsDto = dto.executionStats ?? dto.execution_stats
  const planStatsDto = dto.testPlanStats ?? dto.test_plan_stats

  // Check if it is a flat response from backend (contains totalCount)
  const isFlat = typeof dto.totalCount === 'number'

  return {
    testCaseStats: {
      total: isFlat ? (dto.totalCount ?? 0) : (caseStatsDto?.total ?? 0),
      draft: isFlat ? (dto.draftCount ?? 0) : (caseStatsDto?.draft ?? 0),
      ready: isFlat ? ((dto.totalCount ?? 0) - (dto.draftCount ?? 0)) : (caseStatsDto?.ready ?? 0),
      passed: isFlat ? (dto.passedCount ?? 0) : (caseStatsDto?.passed ?? 0),
      failed: isFlat ? (dto.failedCount ?? 0) : (caseStatsDto?.failed ?? 0),
      blocked: isFlat ? (dto.blockedCount ?? 0) : (caseStatsDto?.blocked ?? 0),
      skipped: isFlat ? (dto.skippedCount ?? 0) : (caseStatsDto?.skipped ?? 0),
      passRate: isFlat ? (dto.passRate ?? 0) : (caseStatsDto?.passRate ?? 0)
    },
    bugStats: {
      total: isFlat ? 0 : (bugStatsDto?.total ?? 0),
      open: isFlat ? 0 : (bugStatsDto?.open ?? 0),
      inProgress: isFlat ? 0 : (bugStatsDto?.inProgress ?? bugStatsDto?.in_progress ?? 0),
      resolved: isFlat ? 0 : (bugStatsDto?.resolved ?? 0),
      closed: isFlat ? 0 : (bugStatsDto?.closed ?? 0),
      reopened: isFlat ? 0 : (bugStatsDto?.reopened ?? 0),
      byPriority: {
        critical: isFlat ? 0 : (bugStatsDto?.byPriority?.critical ?? bugStatsDto?.by_priority?.critical ?? 0),
        high: isFlat ? 0 : (bugStatsDto?.byPriority?.high ?? bugStatsDto?.by_priority?.high ?? 0),
        medium: isFlat ? 0 : (bugStatsDto?.byPriority?.medium ?? bugStatsDto?.by_priority?.medium ?? 0),
        low: isFlat ? 0 : (bugStatsDto?.byPriority?.low ?? bugStatsDto?.by_priority?.low ?? 0)
      },
      bySeverity: {
        blocker: isFlat ? 0 : (bugStatsDto?.bySeverity?.blocker ?? bugStatsDto?.by_severity?.blocker ?? 0),
        critical: isFlat ? 0 : (bugStatsDto?.bySeverity?.critical ?? bugStatsDto?.by_severity?.critical ?? 0),
        major: isFlat ? 0 : (bugStatsDto?.bySeverity?.major ?? bugStatsDto?.by_severity?.major ?? 0),
        minor: isFlat ? 0 : (bugStatsDto?.bySeverity?.minor ?? bugStatsDto?.by_severity?.minor ?? 0),
        trivial: isFlat ? 0 : (bugStatsDto?.bySeverity?.trivial ?? bugStatsDto?.by_severity?.trivial ?? 0)
      }
    },
    executionStats: {
      totalExecutions: isFlat ? (dto.totalExecutions ?? 0) : (execStatsDto?.totalExecutions ?? execStatsDto?.total_executions ?? 0),
      recentExecutions: isFlat ? [] : (execStatsDto?.recentExecutions ?? execStatsDto?.recent_executions ?? []).map(adaptTestExecution),
      passRate: isFlat ? 0 : (execStatsDto?.passRate ?? execStatsDto?.pass_rate ?? 0),
      avgDuration: isFlat ? 0 : (execStatsDto?.avgDuration ?? execStatsDto?.avg_duration ?? 0)
    },
    testPlanStats: {
      total: isFlat ? 0 : (planStatsDto?.total ?? 0),
      planning: isFlat ? 0 : (planStatsDto?.planning ?? 0),
      inProgress: isFlat ? 0 : (planStatsDto?.inProgress ?? planStatsDto?.in_progress ?? 0),
      completed: isFlat ? 0 : (planStatsDto?.completed ?? 0),
      cancelled: isFlat ? 0 : (planStatsDto?.cancelled ?? 0)
    }
  }
}

/**
 * Map TestCaseFormData to Backend Wire DTO
 */
export function mapTestCaseFormDataToWire(data: TestCaseFormData): TestCaseWirePayload {
  // Convert steps to JSON string
  const stepsString = JSON.stringify(data.steps.map((s, idx) => ({
    stepNumber: idx + 1,
    description: s.description,
    expectedResult: s.expectedResult
  })))

  const priorityVal = PRIORITY_DOMAIN_TO_DTO[data.priority] ?? 2

  // Tags are comma separated string in backend API DTO
  const tagsString = (data.tags ?? []).join(',')

  return {
    projectId: data.projectId,
    moduleId: data.moduleId ?? null,
    title: data.title,
    description: data.description ?? '',
    preconditions: data.preconditions ?? '',
    steps: stepsString,
    expectedResult: data.steps[data.steps.length - 1]?.expectedResult ?? '执行成功',
    type: data.type,
    priority: priorityVal,
    testData: data.testData ?? '',
    tags: tagsString,
    assigneeId: data.assigneeId ?? null
  }
}

/**
 * Map BugFormData to Backend Wire DTO
 */
export function mapBugFormDataToWire(data: BugFormData): BugWirePayload {
  return {
    projectId: data.projectId,
    moduleId: data.moduleId ?? null,
    title: data.title,
    description: data.description,
    severity: data.severity,
    priority: data.priority,
    environment: data.environment ?? '',
    stepsToReproduce: data.stepsToReproduce,
    expectedBehavior: data.expectedBehavior ?? '',
    actualBehavior: data.actualBehavior ?? '',
    assigneeId: data.assigneeId ?? null,
    tags: data.tags ?? [],
    linkedTestCases: data.linkedTestCases ?? []
  }
}

import { z } from 'zod'

/**
 * Test step screenshot schema
 */
export const TestStepScreenshotSchema = z.object({
  id: z.number(),
  stepId: z.number().nullable().optional(),
  step_id: z.number().nullable().optional(),
  url: z.string(),
  thumbnailUrl: z.string().nullable().optional(),
  thumbnail_url: z.string().nullable().optional(),
  fileName: z.string().nullable().optional(),
  file_name: z.string().nullable().optional(),
  fileSize: z.number().nullable().optional(),
  file_size: z.number().nullable().optional(),
  mimeType: z.string().nullable().optional(),
  mime_type: z.string().nullable().optional(),
  width: z.number().nullable().optional(),
  height: z.number().nullable().optional(),
  capturedAt: z.string().nullable().optional(),
  captured_at: z.string().nullable().optional(),
  capturedBy: z.object({
    id: z.number(),
    name: z.string()
  }).nullable().optional(),
  captured_by: z.object({
    id: z.number(),
    name: z.string()
  }).nullable().optional(),
})

export type TestStepScreenshotDto = z.infer<typeof TestStepScreenshotSchema>

/**
 * Test step schema
 */
export const TestStepSchema = z.object({
  id: z.number().nullable().optional(),
  stepNumber: z.number().nullable().optional(),
  step_number: z.number().nullable().optional(),
  step: z.number().nullable().optional(), // 兼容后端 entity 中的 step 命名
  description: z.string().nullable().optional(),
  action: z.string().nullable().optional(), // 兼容可能得 action 字段
  expectedResult: z.string().nullable().optional(),
  expected_result: z.string().nullable().optional(),
  expected: z.string().nullable().optional(),
  actualResult: z.string().nullable().optional(),
  actual_result: z.string().nullable().optional(),
  actual: z.string().nullable().optional(),
  status: z.enum(['PASSED', 'FAILED', 'BLOCKED']).nullable().optional(),
  screenshots: z.array(TestStepScreenshotSchema).nullable().optional()
})

export type TestStepDto = z.infer<typeof TestStepSchema>

/**
 * Test Case DTO Schema (raw backend response structure)
 */
export const TestCaseDtoSchema = z.object({
  id: z.number(),
  title: z.string(),
  description: z.string().nullable().optional(),
  preconditions: z.string().nullable().optional(),
  steps: z.union([z.string(), z.array(TestStepSchema)]).nullable().optional(), // 后端目前返回 String
  expectedResult: z.string().nullable().optional(),
  expected_result: z.string().nullable().optional(),
  actualResult: z.string().nullable().optional(),
  actual_result: z.string().nullable().optional(),
  type: z.string(),
  status: z.union([z.number().int(), z.string()]), // 0-6 or string
  priority: z.union([z.number().int(), z.string()]), // 1-4 or string
  projectId: z.number().nullable().optional(),
  project_id: z.number().nullable().optional(),
  projectName: z.string().nullable().optional(),
  project_name: z.string().nullable().optional(),
  requirementId: z.number().nullable().optional(),
  requirement_id: z.number().nullable().optional(),
  taskId: z.number().nullable().optional(),
  task_id: z.number().nullable().optional(),
  taskTitle: z.string().nullable().optional(),
  task_title: z.string().nullable().optional(),
  module: z.string().nullable().optional(),
  moduleId: z.number().nullable().optional(),
  module_id: z.number().nullable().optional(),
  moduleName: z.string().nullable().optional(),
  module_name: z.string().nullable().optional(),
  tags: z.union([z.array(z.string()), z.string()]).nullable().optional(),
  creatorId: z.number().nullable().optional(),
  creator_id: z.number().nullable().optional(),
  creatorName: z.string().nullable().optional(),
  creator_name: z.string().nullable().optional(),
  creatorAvatar: z.string().nullable().optional(),
  creator_avatar: z.string().nullable().optional(),
  author: z.object({
    id: z.number(),
    name: z.string().nullable().optional(),
    avatar: z.string().nullable().optional()
  }).nullable().optional(),
  assigneeId: z.number().nullable().optional(),
  assignee_id: z.number().nullable().optional(),
  assigneeName: z.string().nullable().optional(),
  assignee_name: z.string().nullable().optional(),
  assigneeAvatar: z.string().nullable().optional(),
  assignee_avatar: z.string().nullable().optional(),
  assignee: z.object({
    id: z.number(),
    name: z.string().nullable().optional(),
    avatar: z.string().nullable().optional()
  }).nullable().optional(),
  reviewerId: z.number().nullable().optional(),
  reviewer_id: z.number().nullable().optional(),
  reviewerName: z.string().nullable().optional(),
  reviewer_name: z.string().nullable().optional(),
  reviewerAvatar: z.string().nullable().optional(),
  reviewer_avatar: z.string().nullable().optional(),
  estimatedTime: z.number().nullable().optional(),
  estimated_time: z.number().nullable().optional(),
  actualTime: z.number().nullable().optional(),
  actual_time: z.number().nullable().optional(),
  executionEnvironment: z.string().nullable().optional(),
  execution_environment: z.string().nullable().optional(),
  testData: z.string().nullable().optional(),
  test_data: z.string().nullable().optional(),
  failureReason: z.string().nullable().optional(),
  failure_reason: z.string().nullable().optional(),
  severity: z.union([z.number().int(), z.string()]).nullable().optional(),
  lastExecutedAt: z.string().nullable().optional(),
  last_executed_at: z.string().nullable().optional(),
  lastExecutedById: z.number().nullable().optional(),
  last_executed_by_id: z.number().nullable().optional(),
  lastExecutedByName: z.string().nullable().optional(),
  last_executed_by_name: z.string().nullable().optional(),
  version: z.string().nullable().optional(),
  versionNumber: z.string().nullable().optional(),
  version_number: z.string().nullable().optional(),
  commentCount: z.number().nullable().optional(),
  comment_count: z.number().nullable().optional(),
  executionCount: z.number().nullable().optional(),
  execution_count: z.number().nullable().optional(),
  passedCount: z.number().nullable().optional(),
  passed_count: z.number().nullable().optional(),
  failedCount: z.number().nullable().optional(),
  failed_count: z.number().nullable().optional(),
  createTime: z.string().nullable().optional(),
  create_time: z.string().nullable().optional(),
  createdAt: z.string().nullable().optional(),
  created_at: z.string().nullable().optional(),
  updateTime: z.string().nullable().optional(),
  update_time: z.string().nullable().optional(),
  updatedAt: z.string().nullable().optional(),
  updated_at: z.string().nullable().optional(),
  linkedTestCases: z.array(z.number()).nullable().optional(),
  linked_test_cases: z.array(z.number()).nullable().optional(),
})

export type TestCaseDto = z.infer<typeof TestCaseDtoSchema>

/**
 * Test Execution DTO Schema
 */
export const TestExecutionDtoSchema = z.object({
  id: z.number(),
  testCaseId: z.number().nullable().optional(),
  test_case_id: z.number().nullable().optional(),
  testCaseTitle: z.string().nullable().optional(),
  test_case_title: z.string().nullable().optional(),
  testPlanId: z.number().nullable().optional(),
  test_plan_id: z.number().nullable().optional(),
  status: z.string().nullable().optional(), // PASSED, FAILED, BLOCKED, SKIPPED
  result: z.string().nullable().optional(), // 兼容后端 result / status 命名漂移
  notes: z.string().nullable().optional(),
  duration: z.number().nullable().optional(),
  environment: z.string().nullable().optional(),
  executionEnvironment: z.string().nullable().optional(),
  execution_environment: z.string().nullable().optional(),
  executorId: z.number().nullable().optional(),
  executor_id: z.number().nullable().optional(),
  executorName: z.string().nullable().optional(),
  executor_name: z.string().nullable().optional(),
  executorAvatar: z.string().nullable().optional(),
  executor_avatar: z.string().nullable().optional(),
  executor: z.object({
    id: z.number(),
    name: z.string().nullable().optional(),
    avatar: z.string().nullable().optional()
  }).nullable().optional(),
  attachments: z.union([
    z.string(),                   // raw JSON string from DB (execution history endpoint)
    z.array(z.string()),
    z.array(z.object({
      id: z.number(),
      name: z.string(),
      url: z.string(),
      size: z.number().nullable().optional()
    }))
  ]).nullable().optional(),
  bugIds: z.array(z.number()).nullable().optional(),
  bug_ids: z.array(z.number()).nullable().optional(),
  executedAt: z.string().nullable().optional(),
  executed_at: z.string().nullable().optional(),
  executionTime: z.string().nullable().optional(),
  execution_time: z.string().nullable().optional(),
  steps: z.array(z.object({
    stepId: z.number().nullable().optional(),
    step_id: z.number().nullable().optional(),
    status: z.enum(['PASSED', 'FAILED', 'BLOCKED']),
    actualResult: z.string().nullable().optional(),
    actual_result: z.string().nullable().optional(),
    screenshot: z.string().nullable().optional()
  })).nullable().optional()
})

export type TestExecutionDto = z.infer<typeof TestExecutionDtoSchema>

/**
 * Test Plan DTO Schema
 */
export const TestPlanDtoSchema = z.object({
  id: z.number(),
  name: z.string(),
  description: z.string().nullable().optional(),
  projectId: z.number().nullable().optional(),
  project_id: z.number().nullable().optional(),
  projectName: z.string().nullable().optional(),
  project_name: z.string().nullable().optional(),
  startDate: z.string().nullable().optional(),
  start_date: z.string().nullable().optional(),
  endDate: z.string().nullable().optional(),
  end_date: z.string().nullable().optional(),
  status: z.string(), // planning, in_progress, completed, cancelled
  testCaseIds: z.array(z.number()).nullable().optional(),
  test_case_ids: z.array(z.number()).nullable().optional(),
  testCaseCount: z.number().nullable().optional(),
  test_case_count: z.number().nullable().optional(),
  passedCount: z.number().nullable().optional(),
  passed_count: z.number().nullable().optional(),
  failedCount: z.number().nullable().optional(),
  failed_count: z.number().nullable().optional(),
  blockedCount: z.number().nullable().optional(),
  blocked_count: z.number().nullable().optional(),
  skippedCount: z.number().nullable().optional(),
  skipped_count: z.number().nullable().optional(),
  progress: z.number().nullable().optional(),
  ownerId: z.number().nullable().optional(),
  owner_id: z.number().nullable().optional(),
  owner: z.object({
    id: z.number(),
    name: z.string().nullable().optional(),
    avatar: z.string().nullable().optional()
  }).nullable().optional(),
  members: z.array(z.object({
    id: z.number(),
    name: z.string().nullable().optional(),
    avatar: z.string().nullable().optional()
  })).nullable().optional(),
  createdAt: z.string().nullable().optional(),
  created_at: z.string().nullable().optional(),
  updatedAt: z.string().nullable().optional(),
  updated_at: z.string().nullable().optional(),
})

export type TestPlanDto = z.infer<typeof TestPlanDtoSchema>

/**
 * Bug Comment DTO Schema
 */
export const BugCommentDtoSchema = z.object({
  id: z.number(),
  bugId: z.number().nullable().optional(),
  bug_id: z.number().nullable().optional(),
  content: z.string(),
  author: z.object({
    id: z.number(),
    name: z.string().nullable().optional(),
    avatar: z.string().nullable().optional()
  }).nullable().optional(),
  commenterId: z.number().nullable().optional(),
  commenter_id: z.number().nullable().optional(),
  commenterName: z.string().nullable().optional(),
  commenter_name: z.string().nullable().optional(),
  commenterAvatar: z.string().nullable().optional(),
  commenter_avatar: z.string().nullable().optional(),
  createdAt: z.string().nullable().optional(),
  created_at: z.string().nullable().optional(),
  updatedAt: z.string().nullable().optional(),
  updated_at: z.string().nullable().optional(),
  attachments: z.array(z.object({
    id: z.number(),
    name: z.string(),
    url: z.string()
  })).nullable().optional(),
})

export type BugCommentDto = z.infer<typeof BugCommentDtoSchema>

/**
 * Bug DTO Schema
 */
export const BugDtoSchema = z.object({
  id: z.number(),
  title: z.string(),
  description: z.string().nullable().optional(),
  severity: z.string(), // BLOCKER, CRITICAL, MAJOR, MINOR, TRIVIAL
  priority: z.string(), // LOW, MEDIUM, HIGH, URGENT
  status: z.string(), // OPEN, IN_PROGRESS, RESOLVED, CLOSED, REOPENED
  projectId: z.number().nullable().optional(),
  project_id: z.number().nullable().optional(),
  projectName: z.string().nullable().optional(),
  project_name: z.string().nullable().optional(),
  moduleId: z.number().nullable().optional(),
  module_id: z.number().nullable().optional(),
  moduleName: z.string().nullable().optional(),
  module_name: z.string().nullable().optional(),
  environment: z.string().nullable().optional(),
  stepsToReproduce: z.array(z.string()).nullable().optional(),
  steps_to_reproduce: z.array(z.string()).nullable().optional(),
  expectedBehavior: z.string().nullable().optional(),
  expected_behavior: z.string().nullable().optional(),
  actualBehavior: z.string().nullable().optional(),
  actual_behavior: z.string().nullable().optional(),
  attachments: z.array(z.object({
    id: z.number(),
    name: z.string(),
    url: z.string(),
    size: z.number().nullable().optional()
  })).nullable().optional(),
  assignee: z.object({
    id: z.number(),
    name: z.string().nullable().optional(),
    avatar: z.string().nullable().optional()
  }).nullable().optional(),
  assigneeId: z.number().nullable().optional(),
  assignee_id: z.number().nullable().optional(),
  reporter: z.object({
    id: z.number(),
    name: z.string().nullable().optional(),
    avatar: z.string().nullable().optional()
  }).nullable().optional(),
  reporterId: z.number().nullable().optional(),
  reporter_id: z.number().nullable().optional(),
  linkedTestCases: z.array(z.number()).nullable().optional(),
  linked_test_cases: z.array(z.number()).nullable().optional(),
  tags: z.array(z.string()).nullable().optional(),
  comments: z.array(BugCommentDtoSchema).nullable().optional(),
  statusHistory: z.array(z.object({
    status: z.string(),
    changedBy: z.string().nullable().optional(),
    changed_by: z.string().nullable().optional(),
    changedAt: z.string().nullable().optional(),
    changed_at: z.string().nullable().optional(),
    comment: z.string().nullable().optional()
  })).nullable().optional(),
  status_history: z.array(z.object({
    status: z.string(),
    changedBy: z.string().nullable().optional(),
    changed_by: z.string().nullable().optional(),
    changedAt: z.string().nullable().optional(),
    changed_at: z.string().nullable().optional(),
    comment: z.string().nullable().optional()
  })).nullable().optional(),
  createdAt: z.string().nullable().optional(),
  created_at: z.string().nullable().optional(),
  updatedAt: z.string().nullable().optional(),
  updated_at: z.string().nullable().optional(),
  resolvedAt: z.string().nullable().optional(),
  resolved_at: z.string().nullable().optional(),
  closedAt: z.string().nullable().optional(),
  closed_at: z.string().nullable().optional(),
})

export type BugDto = z.infer<typeof BugDtoSchema>

/**
 * Test Statistics DTO Schema
 */
export const TestStatisticsDtoSchema = z.object({
  testCaseStats: z.object({
    total: z.number(),
    draft: z.number(),
    ready: z.number(),
    passed: z.number(),
    failed: z.number(),
    blocked: z.number(),
    skipped: z.number(),
    passRate: z.number()
  }).nullable().optional(),
  test_case_stats: z.object({
    total: z.number(),
    draft: z.number(),
    ready: z.number(),
    passed: z.number(),
    failed: z.number(),
    blocked: z.number(),
    skipped: z.number(),
    passRate: z.number()
  }).nullable().optional(),
  bugStats: z.object({
    total: z.number(),
    open: z.number(),
    inProgress: z.number(),
    in_progress: z.number().nullable().optional(),
    resolved: z.number(),
    closed: z.number(),
    reopened: z.number(),
    byPriority: z.object({
      critical: z.number().nullable().optional(),
      high: z.number(),
      medium: z.number(),
      low: z.number()
    }).nullable().optional(),
    by_priority: z.object({
      critical: z.number().nullable().optional(),
      high: z.number(),
      medium: z.number(),
      low: z.number()
    }).nullable().optional(),
    bySeverity: z.object({
      blocker: z.number(),
      critical: z.number(),
      major: z.number(),
      minor: z.number(),
      trivial: z.number()
    }).nullable().optional(),
    by_severity: z.object({
      blocker: z.number(),
      critical: z.number(),
      major: z.number(),
      minor: z.number(),
      trivial: z.number()
    }).nullable().optional(),
  }).nullable().optional(),
  bug_stats: z.object({
    total: z.number(),
    open: z.number(),
    inProgress: z.number().nullable().optional(),
    in_progress: z.number().nullable().optional(),
    resolved: z.number(),
    closed: z.number(),
    reopened: z.number(),
    byPriority: z.object({
      critical: z.number().nullable().optional(),
      high: z.number().nullable().optional(),
      medium: z.number().nullable().optional(),
      low: z.number().nullable().optional()
    }).nullable().optional(),
    by_priority: z.object({
      critical: z.number().nullable().optional(),
      high: z.number().nullable().optional(),
      medium: z.number().nullable().optional(),
      low: z.number().nullable().optional()
    }).nullable().optional(),
    bySeverity: z.object({
      blocker: z.number().nullable().optional(),
      critical: z.number().nullable().optional(),
      major: z.number().nullable().optional(),
      minor: z.number().nullable().optional(),
      trivial: z.number().nullable().optional()
    }).nullable().optional(),
    by_severity: z.object({
      blocker: z.number().nullable().optional(),
      critical: z.number().nullable().optional(),
      major: z.number().nullable().optional(),
      minor: z.number().nullable().optional(),
      trivial: z.number().nullable().optional()
    }).nullable().optional(),
  }).nullable().optional(),
  executionStats: z.object({
    totalExecutions: z.number(),
    total_executions: z.number().nullable().optional(),
    recentExecutions: z.array(TestExecutionDtoSchema).nullable().optional(),
    recent_executions: z.array(TestExecutionDtoSchema).nullable().optional(),
    passRate: z.number(),
    pass_rate: z.number().nullable().optional(),
    avgDuration: z.number(),
    avg_duration: z.number().nullable().optional()
  }).nullable().optional(),
  execution_stats: z.object({
    total_executions: z.number(),
    totalExecutions: z.number().nullable().optional(),
    recent_executions: z.array(TestExecutionDtoSchema).nullable().optional(),
    recentExecutions: z.array(TestExecutionDtoSchema).nullable().optional(),
    pass_rate: z.number(),
    passRate: z.number().nullable().optional(),
    avg_duration: z.number(),
    avgDuration: z.number().nullable().optional()
  }).nullable().optional(),
  testPlanStats: z.object({
    total: z.number(),
    planning: z.number(),
    inProgress: z.number(),
    in_progress: z.number().nullable().optional(),
    completed: z.number(),
    cancelled: z.number()
  }).nullable().optional(),
  test_plan_stats: z.object({
    total: z.number(),
    planning: z.number(),
    in_progress: z.number(),
    inProgress: z.number().nullable().optional(),
    completed: z.number(),
    cancelled: z.number()
  }).nullable().optional(),

  // Flat statistics fallbacks for compatibility
  totalCount: z.number().optional(),
  draftCount: z.number().optional(),
  pendingCount: z.number().optional(),
  inProgressCount: z.number().optional(),
  passedCount: z.number().optional(),
  failedCount: z.number().optional(),
  blockedCount: z.number().optional(),
  skippedCount: z.number().optional(),
  passRate: z.number().optional(),
  totalExecutions: z.number().optional(),
  lastExecutionTime: z.string().nullable().optional(),
})

export type TestStatisticsDto = z.infer<typeof TestStatisticsDtoSchema>

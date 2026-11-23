import { describe, it, expect } from 'vitest'
import {
  parseSteps,
  adaptTestCase,
  adaptTestExecution,
  adaptTestPlan,
  adaptBug,
  adaptTestStatistics,
  mapTestCaseFormDataToWire,
  mapBugFormDataToWire
} from '../test-adapter'
import { TestCaseStatus, TestCasePriority, TestCaseType, BugSeverity, BugStatus } from '@/types/test'
import { TestCaseDto, TestExecutionDto, TestPlanDto, BugDto, TestStatisticsDto } from '@/schemas/test'

describe('test-adapter', () => {
  describe('parseSteps', () => {
    it('should parse steps from array', () => {
      const input = [
        { id: 1, stepNumber: 1, description: 'Step 1', expectedResult: 'Pass 1' },
        { id: 2, step_number: 2, action: 'Step 2', expected_result: 'Pass 2' }
      ]
      const result = parseSteps(input)
      expect(result).toHaveLength(2)
      expect(result[0]?.description).toBe('Step 1')
      expect(result[0]?.expectedResult).toBe('Pass 1')
      expect(result[1]?.description).toBe('Step 2')
      expect(result[1]?.expectedResult).toBe('Pass 2')
    })

    it('should parse steps from JSON string', () => {
      const input = '[{"stepNumber":1,"description":"Step A","expectedResult":"Expected A"}]'
      const result = parseSteps(input)
      expect(result).toHaveLength(1)
      expect(result[0]?.description).toBe('Step A')
      expect(result[0]?.expectedResult).toBe('Expected A')
    })

    it('should fallback to plain text parsing if not valid JSON string', () => {
      const input = '1. Open homepage\n2. Click login -> Show form\n3. Enter credentials 预期：Success'
      const result = parseSteps(input)
      expect(result).toHaveLength(3)
      expect(result[0]?.description).toBe('Open homepage')
      expect(result[0]?.expectedResult).toBe('执行成功')
      expect(result[1]?.description).toBe('Click login')
      expect(result[1]?.expectedResult).toBe('Show form')
      expect(result[2]?.description).toBe('Enter credentials')
      expect(result[2]?.expectedResult).toBe('Success')
    })

    it('should return empty array for null or undefined', () => {
      expect(parseSteps(null)).toEqual([])
      expect(parseSteps(undefined)).toEqual([])
    })
  })

  describe('adaptTestCase', () => {
    it('should adapt DTO to TestCase object correctly', () => {
      const dto: TestCaseDto = {
        id: 42,
        title: 'Login Test',
        description: 'Check user login',
        status: 1, // READY
        priority: 3, // HIGH
        type: 'FUNCTIONAL',
        project_id: 101,
        project_name: 'Test Project',
        steps: '[{"stepNumber":1,"description":"Open","expectedResult":"Opened"}]',
        tags: 'smoke,core',
        creator_id: 1,
        creator_name: 'Bob',
        creator_avatar: 'bob-avatar',
        create_time: '2026-06-14T00:00:00Z',
        update_time: '2026-06-14T01:00:00Z',
        execution_count: 5,
        passed_count: 4,
        failed_count: 1
      }

      const caseObj = adaptTestCase(dto)
      expect(caseObj.id).toBe(42)
      expect(caseObj.title).toBe('Login Test')
      expect(caseObj.status).toBe(TestCaseStatus.READY)
      expect(caseObj.priority).toBe(TestCasePriority.HIGH)
      expect(caseObj.type).toBe(TestCaseType.FUNCTIONAL)
      expect(caseObj.projectId).toBe(101)
      expect(caseObj.projectName).toBe('Test Project')
      expect(caseObj.tags).toEqual(['smoke', 'core'])
      expect(caseObj.author.id).toBe(1)
      expect(caseObj.author.name).toBe('Bob')
      expect(caseObj.author.avatar).toBe('bob-avatar')
      expect(caseObj.steps).toHaveLength(1)
      expect(caseObj.steps[0]?.description).toBe('Open')
      expect(caseObj.steps[0]?.expectedResult).toBe('Opened')
      expect(caseObj.executionCount).toBe(5)
      expect(caseObj.passedCount).toBe(4)
      expect(caseObj.failedCount).toBe(1)
    })
  })

  describe('adaptTestExecution', () => {
    it('should adapt TestExecution DTO correctly', () => {
      const dto: TestExecutionDto = {
        id: 1,
        test_case_id: 42,
        test_case_title: 'Login Test',
        test_plan_id: 5,
        status: 'FAILED',
        duration: 120,
        execution_environment: 'Chrome 120',
        executor_id: 2,
        executor_name: 'Alice',
        executor_avatar: 'alice-avatar',
        executed_at: '2026-06-14T02:00:00Z',
        steps: [
          {
            step_id: 1,
            status: 'FAILED',
            actual_result: 'Not working'
          }
        ]
      }

      const exec = adaptTestExecution(dto)
      expect(exec.id).toBe(1)
      expect(exec.testCaseId).toBe(42)
      expect(exec.testCaseTitle).toBe('Login Test')
      expect(exec.testPlanId).toBe(5)
      expect(exec.status).toBe('FAILED')
      expect(exec.executor.id).toBe(2)
      expect(exec.executor.name).toBe('Alice')
      expect(exec.environment).toBe('Chrome 120')
      expect(exec.steps).toHaveLength(1)
      expect(exec.steps[0]?.stepId).toBe(1)
      expect(exec.steps[0]?.status).toBe('FAILED')
      expect(exec.steps[0]?.actualResult).toBe('Not working')
    })

    it('should adapt TestExecution attachments from array of strings', () => {
      const dto: TestExecutionDto = {
        id: 2,
        status: 'PASSED',
        attachments: ['http://foo/bar.png', 'http://foo/baz.png']
      }
      const exec = adaptTestExecution(dto)
      expect(exec.attachments).toHaveLength(2)
      expect(exec.attachments?.[0]?.url).toBe('http://foo/bar.png')
      expect(exec.attachments?.[0]?.name).toBe('bar.png')
      expect(exec.attachments?.[1]?.url).toBe('http://foo/baz.png')
      expect(exec.attachments?.[1]?.name).toBe('baz.png')
    })

    it('should adapt TestExecution attachments from JSON string', () => {
      const dto: TestExecutionDto = {
        id: 3,
        status: 'PASSED',
        attachments: '["http://foo/bar.png", "http://foo/baz.png"]'
      }
      const exec = adaptTestExecution(dto)
      expect(exec.attachments).toHaveLength(2)
      expect(exec.attachments?.[0]?.url).toBe('http://foo/bar.png')
      expect(exec.attachments?.[0]?.name).toBe('bar.png')
    })

    it('should handle invalid JSON string attachments gracefully', () => {
      const dto: TestExecutionDto = {
        id: 4,
        status: 'PASSED',
        attachments: '{invalid-json'
      }
      const exec = adaptTestExecution(dto)
      expect(exec.attachments).toBeUndefined()
    })
  })

  describe('adaptTestPlan', () => {
    it('should adapt TestPlan DTO correctly', () => {
      const dto: TestPlanDto = {
        id: 5,
        name: 'Sprint 1 Plan',
        description: 'Test all features in Sprint 1',
        project_id: 101,
        start_date: '2026-06-01',
        end_date: '2026-06-15',
        status: 'in_progress',
        test_case_ids: [42, 43],
        test_case_count: 2,
        passed_count: 1,
        failed_count: 0,
        progress: 50,
        owner_id: 2,
        owner: { id: 2, name: 'Alice' }
      }

      const plan = adaptTestPlan(dto)
      expect(plan.id).toBe(5)
      expect(plan.name).toBe('Sprint 1 Plan')
      expect(plan.status).toBe('in_progress')
      expect(plan.testCaseIds).toEqual([42, 43])
      expect(plan.progress).toBe(50)
      expect(plan.owner.id).toBe(2)
    })
  })

  describe('adaptBug', () => {
    it('should adapt Bug DTO correctly', () => {
      const dto: BugDto = {
        id: 10,
        title: 'Login crash',
        description: 'Crash on login page',
        severity: 'CRITICAL',
        priority: 'URGENT',
        status: 'OPEN',
        project_id: 101,
        steps_to_reproduce: ['1. Go to page', '2. Click login'],
        expected_behavior: 'Login succeeds',
        actual_behavior: 'App crashes',
        reporter_id: 2,
        tags: ['crash', 'auth'],
        comments: [
          {
            id: 1,
            content: 'I will take a look',
            commenter_id: 3,
            commenter_name: 'Dev Bob',
            created_at: '2026-06-14T03:00:00Z'
          }
        ]
      }

      const bug = adaptBug(dto)
      expect(bug.id).toBe(10)
      expect(bug.title).toBe('Login crash')
      expect(bug.severity).toBe(BugSeverity.CRITICAL)
      expect(bug.priority).toBe(TestCasePriority.URGENT)
      expect(bug.status).toBe(BugStatus.OPEN)
      expect(bug.stepsToReproduce).toEqual(['1. Go to page', '2. Click login'])
      expect(bug.expectedBehavior).toBe('Login succeeds')
      expect(bug.comments).toHaveLength(1)
      expect(bug.comments?.[0]?.content).toBe('I will take a look')
      expect(bug.comments?.[0]?.author.name).toBe('Dev Bob')
    })
  })

  describe('adaptTestStatistics', () => {
    it('should adapt TestStatistics DTO correctly', () => {
      const dto: TestStatisticsDto = {
        test_case_stats: {
          total: 10,
          draft: 2,
          ready: 8,
          passed: 5,
          failed: 2,
          blocked: 1,
          skipped: 0,
          passRate: 50
        },
        bug_stats: {
          total: 5,
          open: 2,
          in_progress: 2,
          resolved: 1,
          closed: 0,
          reopened: 0,
          by_priority: {
            critical: 0,
            high: 2,
            medium: 2,
            low: 1
          },
          by_severity: {
            blocker: 1,
            critical: 1,
            major: 2,
            minor: 1,
            trivial: 0
          }
        },
        execution_stats: {
          total_executions: 12,
          recent_executions: [],
          pass_rate: 60,
          avg_duration: 35.5
        },
        test_plan_stats: {
          total: 3,
          planning: 1,
          in_progress: 1,
          completed: 1,
          cancelled: 0
        }
      }

      const stats = adaptTestStatistics(dto)
      expect(stats.testCaseStats.total).toBe(10)
      expect(stats.bugStats.inProgress).toBe(2)
      expect(stats.bugStats.bySeverity.blocker).toBe(1)
      expect(stats.executionStats.avgDuration).toBe(35.5)
      expect(stats.testPlanStats.completed).toBe(1)
    })
  })

  describe('mapTestCaseFormDataToWire', () => {
    it('should convert TestCaseFormData to wire format', () => {
      const data = {
        projectId: 101,
        title: 'New Case',
        description: 'New Description',
        priority: TestCasePriority.URGENT,
        type: TestCaseType.SECURITY,
        steps: [
          { stepNumber: 1, description: 'Step 1', expectedResult: 'Expected 1' },
          { stepNumber: 2, description: 'Step 2', expectedResult: 'Expected 2' }
        ],
        tags: ['auth', 'security'],
        assigneeId: 2
      }

      const wire = mapTestCaseFormDataToWire(data)
      expect(wire.projectId).toBe(101)
      expect(wire.title).toBe('New Case')
      expect(wire.priority).toBe(4) // URGENT = 4
      expect(wire.tags).toBe('auth,security')
      expect(wire.expectedResult).toBe('Expected 2') // should be last step expected result

      expect(typeof wire.steps).toBe('string')
      const steps = wire.steps
      if (typeof steps !== 'string') throw new Error('steps 应为 JSON 字符串')
      const parsedSteps = JSON.parse(steps)
      expect(parsedSteps).toHaveLength(2)
      expect(parsedSteps[0]?.description).toBe('Step 1')
    })
  })

  describe('mapBugFormDataToWire', () => {
    it('should convert BugFormData to wire format', () => {
      const data = {
        projectId: 101,
        title: 'New Bug',
        description: 'Bug Description',
        severity: BugSeverity.BLOCKER,
        priority: TestCasePriority.HIGH,
        stepsToReproduce: ['1. Click X'],
        tags: ['regression'],
        assigneeId: 2
      }

      const wire = mapBugFormDataToWire(data)
      expect(wire.projectId).toBe(101)
      expect(wire.title).toBe('New Bug')
      expect(wire.severity).toBe(BugSeverity.BLOCKER)
      expect(wire.priority).toBe(TestCasePriority.HIGH)
      expect(wire.stepsToReproduce).toEqual(['1. Click X'])
      expect(wire.tags).toEqual(['regression'])
    })
  })
})

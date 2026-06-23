import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { toast } from 'sonner'
import * as testApi from '@/api/modules/test'
import {
  TestCase,
  TestCaseQueryParams,
  TestCaseFormData,
  TestExecution,
  TestExecutionData,
  TestPlan,
  Bug,
  BugQueryParams,
  BugFormData,
  BugComment,
  TestStatistics,
  TestCasePriority,
  TestCaseType
} from '@/types/test'
import {
  TestCaseDtoSchema,
  TestExecutionDtoSchema,
  TestPlanDtoSchema,
  BugDtoSchema,
  BugCommentDtoSchema,
  TestStatisticsDtoSchema
} from '@/schemas/test'
import {
  adaptTestCase,
  adaptTestExecution,
  adaptTestPlan,
  adaptBug,
  adaptBugComment,
  adaptTestStatistics,
  mapTestCaseFormDataToWire,
  mapBugFormDataToWire
} from '@/lib/test-adapter'
import type { PageResult } from '@/types/global'

// Validation envelope helper
const PageResultSchema = <T extends z.ZodTypeAny>(itemSchema: T) =>
  z.object({
    list: z.array(itemSchema),
    total: z.number(),
    page: z.number().optional().default(1),
    pageSize: z.number().optional().default(10),
    totalPages: z.number().optional().default(1),
  })

interface QueryError {
  message?: string
}

// ── TestCase Hooks ──

export function useTestCases(params: TestCaseQueryParams, enabled = true) {
  return useQuery({
    queryKey: ['test-cases', params],
    queryFn: async (): Promise<PageResult<TestCase>> => {
      const raw = await testApi.getTestCaseList(params)
      const parsed = PageResultSchema(TestCaseDtoSchema).parse(raw)
      return {
        ...parsed,
        list: parsed.list.map(adaptTestCase),
        page: parsed.page,
        pageSize: parsed.pageSize,
        totalPages: parsed.totalPages,
      }
    },
    placeholderData: (prev) => prev,
    enabled,
  })
}

export function useTestCaseDetail(id: number, enabled = true) {
  return useQuery({
    queryKey: ['test-case', id],
    queryFn: async (): Promise<TestCase> => {
      const raw = await testApi.getTestCaseDetail(id)
      const parsed = TestCaseDtoSchema.parse(raw)
      return adaptTestCase(parsed)
    },
    enabled: !!id && enabled,
  })
}

export function useCreateTestCase() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (data: TestCaseFormData) => {
      const wireData = mapTestCaseFormDataToWire(data)
      const raw = await testApi.createTestCase(wireData)
      const parsed = TestCaseDtoSchema.parse(raw)
      return adaptTestCase(parsed)
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['test-cases'] })
      queryClient.invalidateQueries({ queryKey: ['test-statistics', data.projectId] })
      toast.success('测试用例创建成功')
    },
    onError: (err: QueryError) => {
      toast.error(`测试用例创建失败: ${err.message || '未知错误'}`)
    }
  })
}

export function useUpdateTestCase(id: number, projectId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (data: Partial<TestCaseFormData>) => {
      const wireData: Record<string, unknown> = {}
      
      // Transfer basic fields if defined
      if (data.title !== undefined) wireData.title = data.title
      if (data.description !== undefined) wireData.description = data.description
      if (data.moduleId !== undefined) wireData.moduleId = data.moduleId
      if (data.testData !== undefined) wireData.testData = data.testData
      if (data.assigneeId !== undefined) wireData.assigneeId = data.assigneeId
      if (data.type !== undefined) wireData.type = data.type

      if (data.steps || data.priority || data.tags) {
        // Map elements that need adaptation using full structure mockup
        const fullFormMock: TestCaseFormData = {
          title: data.title ?? '',
          description: data.description ?? '',
          priority: data.priority ?? TestCasePriority.MEDIUM,
          type: data.type ?? TestCaseType.FUNCTIONAL,
          projectId: projectId,
          moduleId: data.moduleId,
          preconditions: data.preconditions,
          steps: data.steps ?? [],
          testData: data.testData,
          assigneeId: data.assigneeId,
          tags: data.tags
        }
        const mapped = mapTestCaseFormDataToWire(fullFormMock)
        
        if (data.priority !== undefined) wireData.priority = mapped.priority
        if (data.preconditions !== undefined) wireData.preconditions = mapped.preconditions
        if (data.steps !== undefined) {
          wireData.steps = mapped.steps
          wireData.expectedResult = mapped.expectedResult
        }
        if (data.tags !== undefined) wireData.tags = mapped.tags
      }
      
      const raw = await testApi.updateTestCase(id, wireData)
      const parsed = TestCaseDtoSchema.parse(raw)
      return adaptTestCase(parsed)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['test-cases'] })
      queryClient.invalidateQueries({ queryKey: ['test-case', id] })
      queryClient.invalidateQueries({ queryKey: ['test-statistics', projectId] })
      toast.success('测试用例更新成功')
    },
    onError: (err: QueryError) => {
      toast.error(`测试用例更新失败: ${err.message || '未知错误'}`)
    }
  })
}

export function useDeleteTestCase(projectId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: number) => {
      await testApi.deleteTestCase(id)
      return id
    },
    onSuccess: (id) => {
      queryClient.invalidateQueries({ queryKey: ['test-cases'] })
      queryClient.invalidateQueries({ queryKey: ['test-case', id] })
      queryClient.invalidateQueries({ queryKey: ['test-statistics', projectId] })
      toast.success('测试用例删除成功')
    },
    onError: (err: QueryError) => {
      toast.error(`测试用例删除失败: ${err.message || '未知错误'}`)
    }
  })
}

export function useBatchDeleteTestCase(projectId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (ids: number[]) => {
      await testApi.batchDeleteTestCases(ids)
      return ids
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['test-cases'] })
      queryClient.invalidateQueries({ queryKey: ['test-statistics', projectId] })
      toast.success('批量删除用例成功')
    },
    onError: (err: QueryError) => {
      toast.error(`批量删除用例失败: ${err.message || '未知错误'}`)
    }
  })
}

export function useCopyTestCase(projectId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: number) => {
      const raw = await testApi.copyTestCase(id)
      const parsed = TestCaseDtoSchema.parse(raw)
      return adaptTestCase(parsed)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['test-cases'] })
      queryClient.invalidateQueries({ queryKey: ['test-statistics', projectId] })
      toast.success('复制用例成功')
    },
    onError: (err: QueryError) => {
      toast.error(`复制用例失败: ${err.message || '未知错误'}`)
    }
  })
}

export function useBatchCopyTestCase(projectId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (ids: number[]) => {
      const raw = await testApi.batchCopyTestCases(ids)
      return z.array(TestCaseDtoSchema).parse(raw).map(adaptTestCase)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['test-cases'] })
      queryClient.invalidateQueries({ queryKey: ['test-statistics', projectId] })
      toast.success('批量复制用例成功')
    },
    onError: (err: QueryError) => {
      toast.error(`批量复制用例失败: ${err.message || '未知错误'}`)
    }
  })
}

export function useImportTestCases(projectId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (file: File) => {
      return await testApi.importTestCases(file, projectId)
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['test-cases'] })
      queryClient.invalidateQueries({ queryKey: ['test-statistics', projectId] })
      toast.success(`导入完成：成功 ${res.successCount} 条，失败 ${res.failCount} 条`)
      if (res.errors && res.errors.length > 0) {
        console.error('Import Errors:', res.errors)
      }
    },
    onError: (err: QueryError) => {
      toast.error(`导入测试用例失败: ${err.message || '未知错误'}`)
    }
  })
}

// ── TestExecution Hooks ──

export function useExecuteTestCase(projectId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (data: TestExecutionData) => {
      let createBugWire = undefined
      if (data.createBug) {
        createBugWire = mapBugFormDataToWire(data.createBug)
      }
      const raw = await testApi.executeTestCase({
        ...data,
        createBug: createBugWire
      })
      const parsed = TestExecutionDtoSchema.parse(raw)
      return adaptTestExecution(parsed)
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['test-cases'] })
      queryClient.invalidateQueries({ queryKey: ['test-case', data.testCaseId] })
      queryClient.invalidateQueries({ queryKey: ['test-case-executions', data.testCaseId] })
      queryClient.invalidateQueries({ queryKey: ['test-statistics', projectId] })
      queryClient.invalidateQueries({ queryKey: ['bugs'] })
      if (data.status === 'PASSED') {
        toast.success('测试用例执行完成，结果为通过')
      } else {
        toast.warning(`测试用例执行完成，结果为：${data.status}`)
      }
    },
    onError: (err: QueryError) => {
      toast.error(`用例执行提交失败: ${err.message || '未知错误'}`)
    }
  })
}

export function useTestCaseExecutions(caseId: number, enabled = true) {
  return useQuery({
    queryKey: ['test-case-executions', caseId],
    queryFn: async (): Promise<TestExecution[]> => {
      const raw = await testApi.getTestCaseExecutions(caseId)
      if (raw && typeof raw === 'object' && 'list' in raw && Array.isArray(Object(raw)['list'])) {
        const parsed = PageResultSchema(TestExecutionDtoSchema).parse(raw)
        return parsed.list.map(adaptTestExecution)
      }
      const parsed = z.array(TestExecutionDtoSchema).parse(raw)
      return parsed.map(adaptTestExecution)
    },
    enabled: !!caseId && enabled,
  })
}

// ── TestPlan Hooks ──

export function useTestPlans(projectId: number, enabled = true) {
  return useQuery({
    queryKey: ['test-plans', projectId],
    queryFn: async (): Promise<TestPlan[]> => {
      const raw = await testApi.getTestPlans(projectId)
      const parsed = z.array(TestPlanDtoSchema).parse(raw)
      return parsed.map(adaptTestPlan)
    },
    enabled: !!projectId && enabled,
  })
}

export function useTestPlanDetail(id: number, enabled = true) {
  return useQuery({
    queryKey: ['test-plan', id],
    queryFn: async (): Promise<TestPlan> => {
      const raw = await testApi.getTestPlanDetail(id)
      const parsed = TestPlanDtoSchema.parse(raw)
      return adaptTestPlan(parsed)
    },
    enabled: !!id && enabled,
  })
}

export function useCreateTestPlan(projectId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (data: {
      name: string
      description: string
      projectId: number
      startDate: string
      endDate: string
      testCaseIds: number[]
      memberIds?: number[]
    }) => {
      const raw = await testApi.createTestPlan(data)
      const parsed = TestPlanDtoSchema.parse(raw)
      return adaptTestPlan(parsed)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['test-plans', projectId] })
      toast.success('测试计划创建成功')
    },
    onError: (err: QueryError) => {
      toast.error(`测试计划创建失败: ${err.message || '未知错误'}`)
    }
  })
}

export function useUpdateTestPlan(id: number, projectId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (data: Partial<{
      name: string
      description: string
      startDate: string
      endDate: string
      testCaseIds: number[]
      memberIds?: number[]
      status: string
    }>) => {
      const raw = await testApi.updateTestPlan(id, data)
      const parsed = TestPlanDtoSchema.parse(raw)
      return adaptTestPlan(parsed)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['test-plans', projectId] })
      queryClient.invalidateQueries({ queryKey: ['test-plan', id] })
      toast.success('测试计划更新成功')
    },
    onError: (err: QueryError) => {
      toast.error(`测试计划更新失败: ${err.message || '未知错误'}`)
    }
  })
}

export function useDeleteTestPlan(projectId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: number) => {
      await testApi.deleteTestPlan(id)
      return id
    },
    onSuccess: (id) => {
      queryClient.invalidateQueries({ queryKey: ['test-plans', projectId] })
      queryClient.invalidateQueries({ queryKey: ['test-plan', id] })
      toast.success('测试计划删除成功')
    },
    onError: (err: QueryError) => {
      toast.error(`测试计划删除失败: ${err.message || '未知错误'}`)
    }
  })
}

// ── Bug Hooks ──

export function useBugs(params: BugQueryParams, enabled = true) {
  return useQuery({
    queryKey: ['bugs', params],
    queryFn: async (): Promise<PageResult<Bug>> => {
      const raw = await testApi.getBugList(params)
      const parsed = PageResultSchema(BugDtoSchema).parse(raw)
      return {
        ...parsed,
        list: parsed.list.map(adaptBug),
        page: parsed.page,
        pageSize: parsed.pageSize,
        totalPages: parsed.totalPages,
      }
    },
    enabled,
    placeholderData: (prev) => prev,
  })
}

export function useBugDetail(id: number, enabled = true) {
  return useQuery({
    queryKey: ['bug', id],
    queryFn: async (): Promise<Bug> => {
      const raw = await testApi.getBugDetail(id)
      const parsed = BugDtoSchema.parse(raw)
      return adaptBug(parsed)
    },
    enabled: !!id && enabled,
  })
}

export function useCreateBug(projectId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (data: BugFormData) => {
      const wireData = mapBugFormDataToWire(data)
      const raw = await testApi.createBug(wireData)
      const parsed = BugDtoSchema.parse(raw)
      return adaptBug(parsed)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bugs'] })
      queryClient.invalidateQueries({ queryKey: ['test-statistics', projectId] })
      toast.success('缺陷创建成功')
    },
    onError: (err: QueryError) => {
      toast.error(`缺陷创建失败: ${err.message || '未知错误'}`)
    }
  })
}

export function useUpdateBug(id: number, projectId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (data: Partial<BugFormData>) => {
      let wireData: Record<string, unknown> = {}
      if (data.projectId) {
        const fullBugData: BugFormData = {
          projectId: data.projectId,
          title: data.title ?? '',
          description: data.description ?? '',
          severity: data.severity ?? BugSeverity.MAJOR,
          priority: data.priority ?? TestCasePriority.MEDIUM,
          environment: data.environment,
          stepsToReproduce: data.stepsToReproduce ?? [],
          expectedBehavior: data.expectedBehavior,
          actualBehavior: data.actualBehavior,
          assigneeId: data.assigneeId,
          tags: data.tags,
          linkedTestCases: data.linkedTestCases
        }
        wireData = mapBugFormDataToWire(fullBugData)
      } else {
        // Direct assignment of fields for partial update
        if (data.title !== undefined) wireData.title = data.title
        if (data.description !== undefined) wireData.description = data.description
        if (data.severity !== undefined) wireData.severity = data.severity
        if (data.priority !== undefined) wireData.priority = data.priority
        if (data.environment !== undefined) wireData.environment = data.environment
        if (data.expectedBehavior !== undefined) wireData.expectedBehavior = data.expectedBehavior
        if (data.actualBehavior !== undefined) wireData.actualBehavior = data.actualBehavior
        if (data.assigneeId !== undefined) wireData.assigneeId = data.assigneeId
      }
      const raw = await testApi.updateBug(id, wireData)
      const parsed = BugDtoSchema.parse(raw)
      return adaptBug(parsed)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bugs'] })
      queryClient.invalidateQueries({ queryKey: ['bug', id] })
      queryClient.invalidateQueries({ queryKey: ['test-statistics', projectId] })
      toast.success('缺陷更新成功')
    },
    onError: (err: QueryError) => {
      toast.error(`缺陷更新失败: ${err.message || '未知错误'}`)
    }
  })
}

export function useUpdateBugStatus(id: number, projectId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id: overrideId, status, comment }: { id?: number; status: string; comment?: string }) => {
      const targetId = overrideId ?? id
      const raw = await testApi.updateBugStatus(targetId, status, comment)
      const parsed = BugDtoSchema.parse(raw)
      return adaptBug(parsed)
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['bugs'] })
      queryClient.invalidateQueries({ queryKey: ['bug', data.id] })
      queryClient.invalidateQueries({ queryKey: ['test-statistics', projectId] })
      toast.success('缺陷状态更新成功')
    },
    onError: (err: QueryError) => {
      toast.error(`缺陷状态更新失败: ${err.message || '未知错误'}`)
    }
  })
}

export function useDeleteBug(projectId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: number) => {
      await testApi.deleteBug(id)
      return id
    },
    onSuccess: (id) => {
      queryClient.invalidateQueries({ queryKey: ['bugs'] })
      queryClient.invalidateQueries({ queryKey: ['bug', id] })
      queryClient.invalidateQueries({ queryKey: ['test-statistics', projectId] })
      toast.success('缺陷删除成功')
    },
    onError: (err: QueryError) => {
      toast.error(`缺陷删除失败: ${err.message || '未知错误'}`)
    }
  })
}

export function useBugComments(bugId: number, enabled = true) {
  return useQuery({
    queryKey: ['bug-comments', bugId],
    queryFn: async (): Promise<BugComment[]> => {
      const raw = await testApi.getBugComments(bugId)
      const parsed = z.array(BugCommentDtoSchema).parse(raw)
      return parsed.map(adaptBugComment)
    },
    enabled: !!bugId && enabled,
  })
}

export function useAddBugComment(bugId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (content: string) => {
      const raw = await testApi.addBugComment(bugId, content)
      const parsed = BugCommentDtoSchema.parse(raw)
      return adaptBugComment(parsed)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bug-comments', bugId] })
      queryClient.invalidateQueries({ queryKey: ['bug', bugId] })
      toast.success('评论发表成功')
    },
    onError: (err: QueryError) => {
      toast.error(`评论发表失败: ${err.message || '未知错误'}`)
    }
  })
}

// ── TestStatistics Hooks ──

export function useTestStatistics(projectId: number, enabled = true) {
  return useQuery({
    queryKey: ['test-statistics', projectId],
    queryFn: async (): Promise<TestStatistics> => {
      const raw = await testApi.getTestStatistics(projectId)
      const parsed = TestStatisticsDtoSchema.parse(raw)
      return adaptTestStatistics(parsed)
    },
    enabled: !!projectId && enabled,
  })
}

// ── Shared Tags & Modules Hooks ──

export function useTestTags(projectId?: number) {
  return useQuery({
    queryKey: ['test-tags', projectId],
    queryFn: async (): Promise<string[]> => {
      const raw = await testApi.getTestTags(projectId)
      return z.array(z.string()).parse(raw)
    },
  })
}

export function useTestModules(projectId: number, enabled = true) {
  return useQuery({
    queryKey: ['test-modules', projectId],
    queryFn: async (): Promise<{ id: number; name: string }[]> => {
      const raw = await testApi.getTestModules(projectId)
      return z.array(z.object({ id: z.number(), name: z.string() })).parse(raw)
    },
    enabled: !!projectId && enabled,
  })
}

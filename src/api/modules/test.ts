/**
 * 测试管理 API
 */
import { get, post, put, del } from '../request'
import type {
  TestCase,
  TestCaseQueryParams,
  TestExecution,
  TestExecutionData,
  TestPlan,
  Bug,
  BugQueryParams,
  BugComment,
  TestStatistics,
  TestCaseWirePayload,
  BugWirePayload
} from '@/types/test'
import type { PageResult } from '@/types/global'

/**
 * 获取测试用例列表
 */
export function getTestCaseList(params: TestCaseQueryParams) {
  return get<PageResult<TestCase>>('/api/v1/test-cases', { params })
}

/**
 * 获取测试用例详情
 */
export function getTestCaseDetail(id: number) {
  return get<TestCase>(`/api/v1/test-cases/${id}`)
}

/**
 * 创建测试用例
 */
export function createTestCase(data: TestCaseWirePayload) {
  return post<TestCase>('/api/v1/test-cases', data)
}

/**
 * 更新测试用例
 */
export function updateTestCase(id: number, data: Partial<TestCaseWirePayload>) {
  return put<TestCase>(`/api/v1/test-cases/${id}`, data)
}

/**
 * 删除测试用例
 */
export function deleteTestCase(id: number) {
  return del(`/api/v1/test-cases/${id}`)
}

/**
 * 批量删除测试用例
 */
export function batchDeleteTestCases(ids: number[]) {
  return post('/api/v1/test-cases/batch-delete', { ids })
}

/**
 * 复制测试用例
 */
export function copyTestCase(id: number) {
  return post<TestCase>(`/api/v1/test-cases/${id}/copy`)
}

/**
 * 批量复制测试用例
 */
export function batchCopyTestCases(ids: number[]) {
  return post<TestCase[]>('/api/v1/test-cases/batch-copy', { ids })
}

/**
 * 上传测试步骤截图
 */
export function uploadStepScreenshot(stepId: number, file: File) {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('stepId', String(stepId))
  return post<{
    id: number
    url: string
    thumbnailUrl: string
    fileName: string
    fileSize: number
  }>('/api/v1/test/steps/screenshot/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  })
}

/**
 * 删除测试步骤截图
 */
export function deleteStepScreenshot(screenshotId: number) {
  return del(`/api/v1/test/steps/screenshot/${screenshotId}`)
}

/**
 * 批量删除测试步骤截图
 */
export function batchDeleteStepScreenshots(screenshotIds: number[]) {
  return post('/api/v1/test/steps/screenshot/batch-delete', { ids: screenshotIds })
}

/**
 * 执行测试用例
 */
export function executeTestCase(data: Omit<TestExecutionData, 'createBug'> & { createBug?: BugWirePayload }) {
  return post<TestExecution>('/api/v1/test/executions', data)
}

/**
 * 批量执行测试用例
 */
export function batchExecuteTestCases(testCaseIds: number[], testPlanId?: number) {
  return post('/api/v1/test-cases/batch-execute', { testCaseIds, testPlanId })
}

/**
 * 获取测试用例执行历史
 */
export function getTestCaseExecutions(testCaseId: number) {
  return get<TestExecution[]>(`/api/v1/test-cases/${testCaseId}/executions`)
}

/**
 * 获取测试计划列表
 */
export function getTestPlans(projectId?: number) {
  return get<TestPlan[]>('/api/v1/test/plans', { params: { projectId } })
}

/**
 * 获取测试计划详情
 */
export function getTestPlanDetail(id: number) {
  return get<TestPlan>(`/api/v1/test/plans/${id}`)
}

/**
 * 创建测试计划
 */
export function createTestPlan(data: {
  name: string
  description: string
  projectId: number
  startDate: string
  endDate: string
  testCaseIds: number[]
  memberIds?: number[]
}) {
  return post<TestPlan>('/api/v1/test/plans', data)
}

/**
 * 更新测试计划
 */
export function updateTestPlan(id: number, data: Partial<{
  name: string
  description: string
  startDate: string
  endDate: string
  testCaseIds: number[]
  memberIds?: number[]
  status: string
}>) {
  return put<TestPlan>(`/api/v1/test/plans/${id}`, data)
}

/**
 * 删除测试计划
 */
export function deleteTestPlan(id: number) {
  return del(`/api/v1/test/plans/${id}`)
}

/**
 * 获取缺陷列表
 */
export function getBugList(params: BugQueryParams) {
  return get<PageResult<Bug>>('/api/v1/test/bugs', { params })
}

/**
 * 获取缺陷详情
 */
export function getBugDetail(id: number) {
  return get<Bug>(`/api/v1/test/bugs/${id}`)
}

/**
 * 创建缺陷
 */
export function createBug(data: BugWirePayload) {
  return post<Bug>('/api/v1/test/bugs', data)
}

/**
 * 更新缺陷
 */
export function updateBug(id: number, data: Partial<BugWirePayload>) {
  return put<Bug>(`/api/v1/test/bugs/${id}`, data)
}

/**
 * 更新缺陷状态
 */
export function updateBugStatus(id: number, status: string, comment?: string) {
  return put<Bug>(`/api/v1/test/bugs/${id}/status`, { status, comment })
}

/**
 * 删除缺陷
 */
export function deleteBug(id: number) {
  return del(`/api/v1/test/bugs/${id}`)
}

/**
 * 批量删除缺陷
 */
export function batchDeleteBugs(ids: number[]) {
  return post('/api/v1/test/bugs/batch-delete', { ids })
}

/**
 * 获取缺陷评论
 */
export function getBugComments(bugId: number) {
  return get<BugComment[]>(`/api/v1/test/bugs/${bugId}/comments`)
}

/**
 * 添加缺陷评论
 */
export function addBugComment(bugId: number, content: string) {
  return post<BugComment>(`/api/v1/test/bugs/${bugId}/comments`, { content })
}

/**
 * 删除缺陷评论
 */
export function deleteBugComment(bugId: number, commentId: number) {
  return del(`/api/v1/test/bugs/${bugId}/comments/${commentId}`)
}

/**
 * 获取测试统计信息
 */
export function getTestStatistics(projectId?: number) {
  return get<TestStatistics>('/api/v1/test/statistics', { params: { projectId } })
}

/**
 * 导出测试用例
 */
export function exportTestCases(params: Partial<TestCaseQueryParams>) {
  return get<Blob>('/api/v1/test-cases/export', {
    params,
    responseType: 'blob'
  })
}

/**
 * 导入测试用例
 */
export function importTestCases(file: File, projectId: number) {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('projectId', String(projectId))

  return post<{ successCount: number; failCount: number; errors: string[] }>(
    '/api/v1/test-cases/import',
    formData,
    {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    }
  )
}

/**
 * 上传测试附件
 */
export function uploadTestAttachment(file: File, type: 'testcase' | 'bug' | 'execution') {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('type', type)

  return post<{ id: number; name: string; url: string; size: number }>(
    '/api/v1/test/attachments/upload',
    formData,
    {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    }
  )
}

/**
 * 获取标签列表
 */
export function getTestTags(projectId?: number) {
  return get<string[]>('/api/v1/test/tags', { params: { projectId } })
}

/**
 * 获取模块列表
 */
export function getTestModules(projectId: number) {
  return get<{ id: number; name: string }[]>('/api/v1/test/modules', { params: { projectId } })
}

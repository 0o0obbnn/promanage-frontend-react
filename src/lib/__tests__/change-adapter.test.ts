import { describe, it, expect } from 'vitest'
import {
  mapChangeStatusToDomain,
  mapChangeStatusToWire,
  mapChangePriorityToDomain,
  mapChangePriorityToWire,
  mapApprovalStatusToDomain,
  mapChangeTypeToDomain,
  adaptChangeApproval,
  adaptChangeRequest,
  adaptChangeStatistics,
} from '../change-adapter'
import type { ChangeRequestDto, ChangeApprovalDto, ChangeStatisticsDto } from '@/schemas/change'

describe('change-adapter mappings', () => {
  it('maps status values correctly (int, string, and fallbacks)', () => {
    expect(mapChangeStatusToDomain(0)).toBe('DRAFT')
    expect(mapChangeStatusToDomain(1)).toBe('SUBMITTED')
    expect(mapChangeStatusToDomain(4)).toBe('IMPLEMENTING')
    expect(mapChangeStatusToDomain(8)).toBe('CANCELLED')
    expect(mapChangeStatusToDomain('DRAFT')).toBe('DRAFT')
    expect(mapChangeStatusToDomain('under_review')).toBe('UNDER_REVIEW')
    expect(mapChangeStatusToDomain('99')).toBe('DRAFT') // invalid code fallback
    expect(mapChangeStatusToDomain('INVALID')).toBe('DRAFT') // invalid string fallback
    expect(mapChangeStatusToDomain(null)).toBe('DRAFT')
  })

  it('maps status to wire codes correctly', () => {
    expect(mapChangeStatusToWire('DRAFT')).toBe(0)
    expect(mapChangeStatusToWire('SUBMITTED')).toBe(1)
    expect(mapChangeStatusToWire('IMPLEMENTING')).toBe(4)
    expect(mapChangeStatusToWire('CANCELLED')).toBe(8)
  })

  it('maps priority values correctly (int, string, and fallbacks)', () => {
    expect(mapChangePriorityToDomain(0)).toBe('LOW')
    expect(mapChangePriorityToDomain(1)).toBe('MEDIUM')
    expect(mapChangePriorityToDomain(3)).toBe('CRITICAL')
    expect(mapChangePriorityToDomain('HIGH')).toBe('HIGH')
    expect(mapChangePriorityToDomain('low')).toBe('LOW')
    expect(mapChangePriorityToDomain('99')).toBe('MEDIUM') // fallback
    expect(mapChangePriorityToDomain('INVALID')).toBe('MEDIUM') // fallback
    expect(mapChangePriorityToDomain(undefined)).toBe('MEDIUM')
  })

  it('maps priority to wire codes correctly', () => {
    expect(mapChangePriorityToWire('LOW')).toBe(0)
    expect(mapChangePriorityToWire('MEDIUM')).toBe(1)
    expect(mapChangePriorityToWire('CRITICAL')).toBe(3)
  })

  it('maps approval status values correctly', () => {
    expect(mapApprovalStatusToDomain(0)).toBe('PENDING')
    expect(mapApprovalStatusToDomain(1)).toBe('APPROVED')
    expect(mapApprovalStatusToDomain(2)).toBe('REJECTED')
    expect(mapApprovalStatusToDomain('APPROVED')).toBe('APPROVED')
    expect(mapApprovalStatusToDomain('pending')).toBe('PENDING')
    expect(mapApprovalStatusToDomain('INVALID')).toBe('PENDING') // fallback
  })

  it('maps change type values correctly', () => {
    expect(mapChangeTypeToDomain('FEATURE')).toBe('FEATURE')
    expect(mapChangeTypeToDomain('bugfix')).toBe('BUGFIX')
    expect(mapChangeTypeToDomain('INVALID')).toBe('OTHER') // fallback
  })
})

describe('adaptChangeApproval', () => {
  it('converts camelCase and snake_case DTO fields correctly', () => {
    const camelDto: ChangeApprovalDto = {
      id: 1,
      changeId: 101,
      approverId: 10,
      approverName: 'Alice',
      approverAvatar: 'alice.png',
      status: 'APPROVED',
      comment: 'Looks good',
      approvedAt: '2026-06-12T10:00:00Z',
      createdAt: '2026-06-12T09:00:00Z',
      updatedAt: '2026-06-12T10:00:00Z',
    }

    const snakeDto: ChangeApprovalDto = {
      id: 2,
      change_id: 101,
      approver_id: 11,
      approver_name: 'Bob',
      approver_avatar: 'bob.png',
      approval_status: 2, // REJECTED
      approval_comment: 'Need more detail',
      approved_at: '2026-06-12T11:00:00Z',
      created_at: '2026-06-12T09:30:00Z',
      updated_at: '2026-06-12T11:00:00Z',
    }

    const camelRes = adaptChangeApproval(camelDto)
    expect(camelRes.changeId).toBe(101)
    expect(camelRes.approverId).toBe(10)
    expect(camelRes.status).toBe('APPROVED')
    expect(camelRes.comment).toBe('Looks good')

    const snakeRes = adaptChangeApproval(snakeDto)
    expect(snakeRes.changeId).toBe(101)
    expect(snakeRes.approverId).toBe(11)
    expect(snakeRes.status).toBe('REJECTED')
    expect(snakeRes.comment).toBe('Need more detail')
  })
})

describe('adaptChangeRequest', () => {
  it('adapts a full ChangeRequestDto (camelCase, nested impact) correctly', () => {
    const dto: ChangeRequestDto = {
      id: 10,
      title: 'Fix issue',
      description: 'More description',
      type: 'BUGFIX',
      status: 2, // UNDER_REVIEW
      priority: 2, // HIGH
      reason: 'User reported bug',
      requesterId: 5,
      requesterName: 'Dev User',
      requesterAvatar: 'dev.png',
      reviewerId: 6,
      reviewerName: 'QA User',
      projectId: 1,
      projectName: 'Test Proj',
      impact: {
        impactAnalysis: 'Low risk',
        rollbackPlan: 'Git revert',
        testStrategy: 'Unit tests',
      },
      approvals: [
        {
          id: 1,
          changeId: 10,
          approverId: 6,
          approverName: 'QA User',
          status: 'PENDING',
          createdAt: '2026-06-12T09:00:00Z',
          updatedAt: '2026-06-12T09:00:00Z',
        },
      ],
      createdAt: '2026-06-12T08:00:00Z',
      updatedAt: '2026-06-12T09:00:00Z',
    }

    const res = adaptChangeRequest(dto)
    expect(res.id).toBe(10)
    expect(res.title).toBe('Fix issue')
    expect(res.type).toBe('BUGFIX')
    expect(res.status).toBe('UNDER_REVIEW')
    expect(res.priority).toBe('HIGH')
    expect(res.reason).toBe('User reported bug')
    expect(res.impact.impactAnalysis).toBe('Low risk')
    expect(res.impact.rollbackPlan).toBe('Git revert')
    expect(res.impact.testStrategy).toBe('Unit tests')
    expect(res.approvals).toHaveLength(1)
    expect(res.approvals[0]?.status).toBe('PENDING')
  })

  it('adapts snake_case DTO and handles flat/nested impact resolution', () => {
    const dto: ChangeRequestDto = {
      id: 20,
      title: 'Refactor core',
      change_type: 'REFACTOR',
      status: 'APPROVED',
      priority: 'CRITICAL',
      requester_id: 8,
      requester_name: 'Lead Dev',
      project_id: 2,
      project_name: 'Core Lib',
      impact_analysis: 'Refactoring auth module',
      rollback_plan: 'Restore backup branch',
      test_strategy: 'Integration test suite',
      create_time: '2026-06-12T07:00:00Z',
      update_time: '2026-06-12T08:00:00Z',
    }

    const res = adaptChangeRequest(dto)
    expect(res.type).toBe('REFACTOR')
    expect(res.status).toBe('APPROVED')
    expect(res.priority).toBe('CRITICAL')
    expect(res.requesterId).toBe(8)
    expect(res.requesterName).toBe('Lead Dev')
    expect(res.projectId).toBe(2)
    expect(res.projectName).toBe('Core Lib')
    expect(res.impact.impactAnalysis).toBe('Refactoring auth module')
    expect(res.impact.rollbackPlan).toBe('Restore backup branch')
    expect(res.impact.testStrategy).toBe('Integration test suite')
    expect(res.createdAt).toBe('2026-06-12T07:00:00Z')
  })
})

describe('adaptChangeStatistics', () => {
  it('correctly adapts statistics and handles backend alias mappings', () => {
    const dto: ChangeStatisticsDto = {
      total: 15,
      draft: 2,
      pending: 3, // alias for submitted
      reviewing: 4, // alias for underReview
      approved: 1,
      implementing: 2,
      completed: 3, // alias for implemented
      rejected: 0,
      closed: 0,
      cancelled: 0,
    }

    const res = adaptChangeStatistics(dto)
    expect(res.total).toBe(15)
    expect(res.draft).toBe(2)
    expect(res.submitted).toBe(3)
    expect(res.underReview).toBe(4)
    expect(res.approved).toBe(1)
    expect(res.implementing).toBe(2)
    expect(res.implemented).toBe(3)
    expect(res.rejected).toBe(0)
  })

  it('calculates total if it is not provided', () => {
    const dto: ChangeStatisticsDto = {
      draft: 1,
      submitted: 1,
      underReview: 1,
      approved: 1,
      implementing: 1,
      implemented: 1,
      rejected: 1,
      closed: 1,
      cancelled: 1,
    }

    const res = adaptChangeStatistics(dto)
    expect(res.total).toBe(9)
  })
})

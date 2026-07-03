import { describe, it, expect } from 'vitest';
import { adaptBackendTask, normalizeTaskPayload, STATUS_TO_BACKEND } from '../task-adapter';
import { TaskStatus, TaskPriority } from '@/types/task';
import { taskDtoSchema } from '@/schemas/task';

describe('Task Adapter', () => {
  it('should pass through backend string status/priority (backend emits enums)', () => {
    const rawTask = {
      id: 10,
      title: 'Refactor code',
      status: 'IN_PROGRESS',
      priority: 'HIGH',
      projectId: 202,
      createTime: '2026-06-15T00:00:00Z'
    };
    const parsed = taskDtoSchema.parse(rawTask);
    const adapted = adaptBackendTask(parsed);
    expect(adapted.status).toBe(TaskStatus.IN_PROGRESS);
    expect(adapted.priority).toBe(TaskPriority.HIGH);
  });

  it('should normalize payload status to backend integer (input side still int)', () => {
    const formData = {
      title: 'Fix issue',
      status: TaskStatus.DONE,
      priority: TaskPriority.URGENT,
      projectId: 202
    };
    const normalized = normalizeTaskPayload(formData);
    expect(normalized.status).toBe(3);
    expect(normalized.priority).toBe(4);
  });

  it('STATUS_TO_BACKEND: CLOSED 与 BLOCKED 不应碰撞（CLOSED=6, BLOCKED=5）', () => {
    expect(STATUS_TO_BACKEND[TaskStatus.BLOCKED]).toBe(5)
    expect(STATUS_TO_BACKEND[TaskStatus.CLOSED]).toBe(6)
    expect(STATUS_TO_BACKEND[TaskStatus.CLOSED]).not.toBe(STATUS_TO_BACKEND[TaskStatus.BLOCKED])
  })

  it('STATUS_TO_BACKEND 是确定性双射（无两个枚举映射到同一值）', () => {
    const values = Object.values(STATUS_TO_BACKEND)
    const unique = new Set(values)
    expect(values.length).toBe(unique.size)
  })

  it('normalizeTaskPayload: CLOSED 任务发送正确状态码 6', () => {
    const payload = normalizeTaskPayload({
      title: 't',
      status: TaskStatus.CLOSED,
      priority: TaskPriority.MEDIUM,
      projectId: 1,
    })
    expect(payload.status).toBe(6)
  })
});

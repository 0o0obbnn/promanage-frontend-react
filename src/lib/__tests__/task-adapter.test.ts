import { describe, it, expect } from 'vitest';
import { adaptBackendTask, normalizeTaskPayload } from '../task-adapter';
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
});

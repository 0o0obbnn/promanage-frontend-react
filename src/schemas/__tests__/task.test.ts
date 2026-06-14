import { describe, it, expect } from 'vitest';
import { taskSchema, taskDtoSchema } from '../task';

describe('Task Zod Schema', () => {
  it('should validate a valid domain task object', () => {
    const rawData = {
      id: 1,
      title: 'Test Task',
      status: 'TODO',
      priority: 'MEDIUM',
      projectId: 101,
      createdAt: '2026-06-15T00:00:00Z',
      updatedAt: '2026-06-15T00:00:00Z'
    };
    const result = taskSchema.safeParse(rawData);
    expect(result.success).toBe(true);
  });

  it('should validate a valid backend DTO task object with numbers', () => {
    const rawDtoData = {
      id: 1,
      title: 'Test Task DTO',
      status: 0, // TODO
      priority: 2, // MEDIUM
      projectId: 101,
      createTime: '2026-06-15T00:00:00Z'
    };
    const result = taskDtoSchema.safeParse(rawDtoData);
    expect(result.success).toBe(true);
  });

  it('should fail validation on invalid status or priority', () => {
    const rawData = {
      id: 1,
      title: 'Test Task',
      status: 'INVALID_STATUS',
      priority: 'MEDIUM',
      projectId: 101,
      createdAt: '2026-06-15T00:00:00Z',
      updatedAt: '2026-06-15T00:00:00Z'
    };
    const result = taskSchema.safeParse(rawData);
    expect(result.success).toBe(false);
  });
});

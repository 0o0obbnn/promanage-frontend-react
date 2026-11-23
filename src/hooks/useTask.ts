import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { taskApi } from '@/api/modules/task';
import { adaptBackendTask, adaptSubTask, adaptTaskComment } from '@/lib/task-adapter';
import { taskDtoSchema, subTaskDtoSchema, taskCommentDtoSchema } from '@/schemas/task';
import { PageResultSchema } from '@/lib/pagination';
import type { TaskQueryParams, TaskFormData, TaskStatus, Task, TaskComment, SubTask } from '@/types/task';
import type { PageResult } from '@/types/global';

export function useTasks(projectId?: number, params?: TaskQueryParams) {
  return useQuery({
    queryKey: ['tasks', projectId, params],
    queryFn: async (): Promise<PageResult<Task>> => {
      const raw = projectId
        ? await taskApi.getProjectTasks(projectId, params)
        : await taskApi.getTaskList(params);
      
      const parsed = PageResultSchema(taskDtoSchema).parse(raw);
      return {
        ...parsed,
        list: parsed.list.map(adaptBackendTask)
      };
    },
    enabled: projectId !== undefined || params !== undefined
  });
}

export function useTaskDetail(id?: number) {
  return useQuery({
    queryKey: ['task', id],
    queryFn: async (): Promise<Task> => {
      if (id === undefined) {
        throw new Error('useTaskDetail requires an id')
      }
      const raw = await taskApi.getTaskDetail(id);
      const parsed = taskDtoSchema.parse(raw);
      return adaptBackendTask(parsed);
    },
    enabled: !!id
  });
}

export function useCreateTaskMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: TaskFormData) => {
      const raw = await taskApi.createTask(data);
      const parsed = taskDtoSchema.parse(raw);
      return adaptBackendTask(parsed);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    }
  });
}

export function useUpdateTaskMutation(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: Partial<TaskFormData>) => {
      const raw = await taskApi.updateTask(id, data);
      const parsed = taskDtoSchema.parse(raw);
      return adaptBackendTask(parsed);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task', id] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    }
  });
}

export function useUpdateTaskStatusMutation(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (status: TaskStatus) => {
      const raw = await taskApi.updateTaskStatus(id, status);
      const parsed = taskDtoSchema.parse(raw);
      return adaptBackendTask(parsed);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task', id] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    }
  });
}

export function useUpdateTaskStatusMutationGeneral() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status }: { id: number; status: TaskStatus }) => {
      const raw = await taskApi.updateTaskStatus(id, status);
      const parsed = taskDtoSchema.parse(raw);
      return adaptBackendTask(parsed);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['task', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    }
  });
}

export function useUpdateTaskProgressMutation(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (progress: number) => {
      // 专用进度端点: PUT /api/v1/tasks/{id}/progress?progress=N (TaskActionController)
      await taskApi.updateTaskProgress(id, progress);
      return true;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task', id] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    }
  });
}


export function useDeleteTaskMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => taskApi.deleteTask(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    }
  });
}

export function useTaskComments(taskId: number) {
  return useQuery({
    queryKey: ['task', taskId, 'comments'],
    queryFn: async (): Promise<TaskComment[]> => {
      const raw = await taskApi.getTaskComments(taskId);
      return z.array(taskCommentDtoSchema).parse(raw).map(adaptTaskComment);
    },
    enabled: !!taskId
  });
}

export function useAddCommentMutation(taskId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { content: string; parentId?: number }) => taskApi.addTaskComment(taskId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task', taskId, 'comments'] });
    }
  });
}

export function useSubTasks(taskId: number) {
  return useQuery({
    queryKey: ['task', taskId, 'subtasks'],
    queryFn: async (): Promise<SubTask[]> => {
      const raw = await taskApi.getSubTasks(taskId);
      return z.array(subTaskDtoSchema).parse(raw).map(adaptSubTask);
    },
    enabled: !!taskId
  });
}

export function useCreateSubTaskMutation(taskId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { title: string; assigneeId?: number }) => taskApi.createSubTask(taskId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task', taskId, 'subtasks'] });
    }
  });
}

export function useToggleSubTaskMutation(taskId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, completed }: { id: number; completed: boolean }) => taskApi.toggleSubTaskComplete(id, completed),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task', taskId, 'subtasks'] });
    }
  });
}

export function useDeleteSubTaskMutation(taskId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => taskApi.deleteSubTask(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task', taskId, 'subtasks'] });
    }
  });
}

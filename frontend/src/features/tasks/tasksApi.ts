import { api } from '@/services/api';
import type { Project, Task, User } from '@/types';

const TASK_TAG = 'Task' as const;
const CATEGORY_TAG = 'Category' as const;

interface TasksResponse {
  data: { tasks: Task[] };
}

interface SingleTaskResponse {
  data: { task: Task };
}

interface GetTasksArgs {
  projectId?: string;
}

type TaskMutationPayload = Partial<Omit<Task, 'assignedTo' | 'project'>> & {
  assignedTo?: string | User | null;
  project?: string | Project | null;
  category?: string;
  subtasks?: Array<{ title: string; isCompleted?: boolean; completed?: boolean; _id?: string }>;
};

interface CreateTaskArgs {
  projectId?: string;
  data: TaskMutationPayload;
}

interface UpdateTaskArgs extends TaskMutationPayload {
  id: string;
}

interface UpdateSubtaskArgs {
  taskId: string;
  subtaskId: string;
  completed: boolean;
}

interface SetReminderArgs {
  id: string;
  reminderTime: string;
}

export const tasksApi = api.injectEndpoints({
  endpoints: (builder) => ({

    getTasks: builder.query<TasksResponse, GetTasksArgs | void>({
      query: ({ projectId } = {}) => ({
        url: 'tasks/alltasks',
        params: projectId ? { projectId } : {},
      }),
      providesTags: (result, _error, arg) => {
        const tasks = result?.data?.tasks;
        const projectId = arg && typeof arg === 'object' ? arg.projectId : undefined;
        const listTag = projectId ? `LIST-PROJECT-${projectId}` : 'LIST-PERSONAL';
        const baseTag = [{ type: TASK_TAG, id: listTag }] as const;

        if (Array.isArray(tasks) && tasks.length > 0) {
          return [
            ...baseTag,
            ...tasks.map(({ _id }) => ({ type: TASK_TAG, id: _id })),
          ];
        }
        return [...baseTag];
      },
    }),

    createTask: builder.mutation<SingleTaskResponse, CreateTaskArgs>({
      query: ({ projectId, data }) => ({
        url: projectId ? `tasks/projects/${projectId}/tasks` : 'tasks/',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: (_result, _error, { projectId }) => {
        const listTag = projectId ? `LIST-PROJECT-${projectId}` : 'LIST-PERSONAL';
        return [{ type: TASK_TAG, id: listTag }];
      },
    }),

    updateTask: builder.mutation<SingleTaskResponse, UpdateTaskArgs>({
      query: ({ id, ...data }) => ({
        url: `tasks/${id}`,
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: (result, _error, { id }) => {
        const updatedTask = result?.data?.task;
        const listTag = updatedTask?.project
          ? `LIST-PROJECT-${typeof updatedTask.project === 'string' ? updatedTask.project : updatedTask.project._id}`
          : 'LIST-PERSONAL';
        return [
          { type: TASK_TAG, id },
          { type: TASK_TAG, id: listTag },
          { type: CATEGORY_TAG, id: 'LIST' },
        ];
      },
    }),

    getTask: builder.query<SingleTaskResponse, string>({
      query: (id) => `tasks/${id}`,
      providesTags: (_result, _error, id) => [{ type: TASK_TAG, id }],
    }),

    generateSubtasks: builder.mutation<SingleTaskResponse, string>({
      query: (taskId) => ({
        url: `tasks/generate/${taskId}`,
        method: 'POST',
      }),
      invalidatesTags: (_result, _error, taskId) => [{ type: TASK_TAG, id: taskId }],
    }),

    updateSubtask: builder.mutation<SingleTaskResponse, UpdateSubtaskArgs>({
      query: ({ taskId, subtaskId, completed }) => ({
        url: `tasks/${taskId}/subtasks/${subtaskId}/update`,
        method: 'PUT',
        body: { completed },
      }),
      invalidatesTags: (_result, _error, { taskId }) => [{ type: TASK_TAG, id: taskId }],
    }),

    deleteTask: builder.mutation<unknown, string>({
      query: (id) => ({
        url: `tasks/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: TASK_TAG, id },
        { type: TASK_TAG, id: 'LIST-PERSONAL' },
        { type: CATEGORY_TAG, id: 'LIST' },
      ],
    }),

    getUniquePersonalCategories: builder.query<{ data: { categories: string[] } }, void>({
      query: () => 'tasks/categories',
      providesTags: [{ type: CATEGORY_TAG, id: 'LIST' }],
    }),

    setTaskReminder: builder.mutation<unknown, SetReminderArgs>({
      query: ({ id, reminderTime }) => ({
        url: `tasks/${id}/reminder`,
        method: 'POST',
        body: { reminderTime },
      }),
      invalidatesTags: (_result, _error, { id }) => [{ type: TASK_TAG, id }],
    }),

    cancelTaskReminder: builder.mutation<unknown, string>({
      query: (id) => ({
        url: `tasks/${id}/reminder`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, id) => [{ type: TASK_TAG, id }],
    }),
  }),
});

export const {
  useGetTasksQuery,
  useCreateTaskMutation,
  useUpdateTaskMutation,
  useGetTaskQuery,
  useGenerateSubtasksMutation,
  useUpdateSubtaskMutation,
  useDeleteTaskMutation,
  useGetUniquePersonalCategoriesQuery,
  useSetTaskReminderMutation,
  useCancelTaskReminderMutation,
} = tasksApi;

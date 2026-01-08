import { api } from '../../services/api';


const TASK_TAG = 'Task';
const CATEGORY_TAG = 'Category'

export const tasksApi = api.injectEndpoints({
    endpoints: (builder) => ({

        getTasks: builder.query({
            query: ({ projectId } = {}) => ({
                url: `tasks/alltasks`,
                params: projectId ? { projectId } : {},
            }),
            providesTags: (result, error, { projectId } = {}) => {
                const tasks = result?.data?.tasks;
                
                const listTag = projectId ? `LIST-PROJECT-${projectId}` : 'LIST-PERSONAL';

                let tags = [ { type: TASK_TAG, id: listTag } ];

                if (Array.isArray(tasks) && tasks.length > 0) {
                    tags = [
                        ...tags,
                        ...tasks.map(({ _id }) => ({ type: TASK_TAG, id: _id })),
                    ];
                }
                return tags;
            },
        }),


        createTask: builder.mutation({
            query: ({ projectId, data }) => ({
                url: projectId ? `tasks/projects/${projectId}/tasks` : 'tasks/',
                method: 'POST',
                body: data,
            }),
            invalidatesTags: (result, error, { projectId }) => {
                const listTag = projectId ? `LIST-PROJECT-${projectId}` : 'LIST-PERSONAL';
                return [ { type: TASK_TAG, id: listTag } ];
            },
        }),

        updateTask: builder.mutation({
            query: ({ id, ...data }) => ({
                url: `tasks/${id}`,
                method: 'PATCH',
                body: data,
            }),
            invalidatesTags: (result, error, { id }) => {
                const updatedTask = result?.data?.task; 
                const taskId = id;
                const listTag = updatedTask?.project 
                    ? `LIST-PROJECT-${updatedTask.project}` 
                    : 'LIST-PERSONAL'; 
                return [
                    { type: TASK_TAG, id: taskId },      
                    { type: TASK_TAG, id: listTag },    
                    { type: CATEGORY_TAG, id: 'LIST' }
                ];
            },
        }),

        getTask: builder.query({
            query: (id) => `tasks/${id}`,
            providesTags: (result, error, id) => [{ type: TASK_TAG, id }],
        }),

        generateSubtasks: builder.mutation({
            query: (taskId) => ({
                url: `tasks/generate/${taskId}`,
                method: 'POST',
            }),
            invalidatesTags: (result, error, taskId) => [{ type: TASK_TAG, id: taskId }],
        }),

        updateSubtask: builder.mutation({
            query: ({ taskId, subtaskId, completed }) => ({
                url: `tasks/${taskId}/subtasks/${subtaskId}/update`,
                method: 'PUT',
                body: { completed },
            }),
            invalidatesTags: (result, error, { taskId }) => [{ type: TASK_TAG, id: taskId }],
        }),

       deleteTask: builder.mutation({
            query: (id) => ({
                url: `tasks/${id}`,
                method: 'DELETE',
            }),
            invalidatesTags: (result, error, {id, arg}) => {
                const deletedTaskProjectId = arg?.projectId
                const taskId = id
                const listTag = deletedTaskProjectId ? `LIST-PROJECT-${deletedTaskProjectId}` : 'LIST-PERSONAL';
                return [
                    { type: TASK_TAG, id: taskId },      
                    { type: TASK_TAG, id: listTag },    
                    { type: CATEGORY_TAG, id: 'LIST' }
                ];
            },
        }),


        getUniquePersonalCategories: builder.query({
            query: () => `tasks/categories`,
            providesTags: [{ type: CATEGORY_TAG, id: 'LIST' }],
        }),

        setTaskReminder: builder.mutation({
            query: ({ id, reminderTime }) => ({
                url: `tasks/${id}/reminder`,
                method: 'POST',
                body: { reminderTime },
            }),
            invalidatesTags: (result, error, { id }) => [{ type: TASK_TAG, id }],
        }),

        cancelTaskReminder: builder.mutation({
            query: (id) => ({
                url: `tasks/${id}/reminder`,
                method: 'DELETE',
            }),
            invalidatesTags: (result, error, id) => [{ type: TASK_TAG, id }],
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
    useCancelTaskReminderMutation
} = tasksApi;
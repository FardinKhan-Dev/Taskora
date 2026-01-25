import { api } from "../../services/api";

const PROJECT_TAG = 'Project';

export const projectsApi = api.injectEndpoints({
    endpoints: (builder) => ({

        getProjects: builder.query({
            query: ({ search } = {}) => ({
                url: '/projects',
                params: search ? { search } : {},
            }),
            providesTags: (result) => {
                const projects = result?.data?.projects;
                if (Array.isArray(projects) && projects.length > 0) {
                    return [
                        ...projects.map(({ _id }) => ({ type: PROJECT_TAG, id: _id })),
                        { type: PROJECT_TAG, id: 'LIST' },
                    ];
                }
                return [{ type: PROJECT_TAG, id: 'LIST' }];
            }
        }),

        getProject: builder.query({
            query: (projectId) => `/projects/${projectId}`,
            providesTags: (result, error, projectId) => [{ type: PROJECT_TAG, id: projectId }],
        }),

        createProject: builder.mutation({
            query: (projectData) => ({
                url: '/projects',
                method: 'POST',
                body: projectData,
            }),
            invalidatesTags: [{ type: PROJECT_TAG, id: 'LIST' }],
        }),


        updateProject: builder.mutation({
            query: ({ id, ...data }) => ({
                url: `/projects/${id}`,
                method: 'PATCH',
                body: data,
            }),
            invalidatesTags: (result, error, { id }) => [
                { type: PROJECT_TAG, id },
                { type: PROJECT_TAG, id: 'LIST' },
            ],
        }),

        deleteProject: builder.mutation({
            query: ({ id }) => ({
                url: `/projects/${id}`,
                method: 'DELETE',
            }),
            invalidatesTags: [{ type: PROJECT_TAG, id: 'LIST' }],
        }),

        getProjectMembers: builder.query({
            query: (projectId) => `/projects/${projectId}/members`,
            providesTags: (result, error, projectId) => [{ type: PROJECT_TAG, id: `MEMBERS-${projectId}` }],
        }),


        addMember: builder.mutation({
            query: ({ projectId, memberUserId, role = 'Member' }) => ({
                url: `/projects/${projectId}/members`,
                method: 'POST',
                body: { memberUserId, role },
            }),
            invalidatesTags: (result, error, { projectId }) => [{ type: PROJECT_TAG, id: `MEMBERS-${projectId}` }],
        }),


        updateMemberRole: builder.mutation({
            query: ({ projectId, memberId, role }) => ({
                url: `/projects/${projectId}/members/${memberId}`,
                method: 'PATCH',
                body: { role },
            }),
            invalidatesTags: (result, error, { projectId }) => [{ type: PROJECT_TAG, id: `MEMBERS-${projectId}` }],
        }),


        removeMember: builder.mutation({
            query: ({ projectId, memberId }) => ({
                url: `/projects/${projectId}/members/${memberId}`,
                method: 'DELETE',
            }),
            invalidatesTags: (result, error, { projectId }) => [{ type: PROJECT_TAG, id: `MEMBERS-${projectId}` }],
        }),
    }),
});


export const {
    useGetProjectsQuery,
    useGetProjectQuery,
    useCreateProjectMutation,
    useUpdateProjectMutation,
    useDeleteProjectMutation,
    useGetProjectMembersQuery,
    useAddMemberMutation,
    useUpdateMemberRoleMutation,
    useRemoveMemberMutation
} = projectsApi;
import { api } from '@/services/api';
import type { Project, ProjectMember } from '@/types';

const PROJECT_TAG = 'Project' as const;

interface ProjectsResponse {
  data: { projects: Project[] };
}

interface SingleProjectResponse {
  data: { project: Project };
}

interface ProjectMembersResponse {
  data: { members: ProjectMember[] };
}

interface GetProjectsArgs {
  search?: string;
}

interface CreateProjectArgs {
  name: string;
  description?: string;
  color?: string;
  icon?: string;
}

interface UpdateProjectArgs extends Partial<CreateProjectArgs> {
  id: string;
}

interface DeleteProjectArgs {
  id: string;
}

interface AddMemberArgs {
  projectId: string;
  memberUserId?: string;
  email?: string;
  role?: string;
}

interface UpdateMemberRoleArgs {
  projectId: string;
  memberId: string;
  role: string;
}

interface RemoveMemberArgs {
  projectId: string;
  memberId: string;
}

export const projectsApi = api.injectEndpoints({
  endpoints: (builder) => ({

    getProjects: builder.query<ProjectsResponse, GetProjectsArgs | void>({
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
      },
    }),

    getProject: builder.query<SingleProjectResponse, string>({
      query: (projectId) => `/projects/${projectId}`,
      providesTags: (_result, _error, projectId) => [{ type: PROJECT_TAG, id: projectId }],
    }),

    createProject: builder.mutation<SingleProjectResponse, CreateProjectArgs>({
      query: (projectData) => ({
        url: '/projects',
        method: 'POST',
        body: projectData,
      }),
      invalidatesTags: [{ type: PROJECT_TAG, id: 'LIST' }],
    }),

    updateProject: builder.mutation<SingleProjectResponse, UpdateProjectArgs>({
      query: ({ id, ...data }) => ({
        url: `/projects/${id}`,
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: PROJECT_TAG, id },
        { type: PROJECT_TAG, id: 'LIST' },
      ],
    }),

    deleteProject: builder.mutation<unknown, string | DeleteProjectArgs>({
      query: (arg) => {
        const id = typeof arg === 'string' ? arg : arg.id;
        return {
          url: `/projects/${id}`,
          method: 'DELETE',
        };
      },
      invalidatesTags: [{ type: PROJECT_TAG, id: 'LIST' }],
    }),

    getProjectMembers: builder.query<ProjectMembersResponse, string>({
      query: (projectId) => `/projects/${projectId}/members`,
      providesTags: (_result, _error, projectId) => [
        { type: PROJECT_TAG, id: `MEMBERS-${projectId}` },
      ],
    }),

    addMember: builder.mutation<unknown, AddMemberArgs>({
      query: ({ projectId, memberUserId, email, role = 'Member' }) => ({
        url: `/projects/${projectId}/members`,
        method: 'POST',
        body: { ...(memberUserId ? { memberUserId } : {}), ...(email ? { email } : {}), role },
      }),
      invalidatesTags: (_result, _error, { projectId }) => [
        { type: PROJECT_TAG, id: `MEMBERS-${projectId}` },
      ],
    }),

    updateMemberRole: builder.mutation<unknown, UpdateMemberRoleArgs>({
      query: ({ projectId, memberId, role }) => ({
        url: `/projects/${projectId}/members/${memberId}`,
        method: 'PATCH',
        body: { role },
      }),
      invalidatesTags: (_result, _error, { projectId }) => [
        { type: PROJECT_TAG, id: `MEMBERS-${projectId}` },
      ],
    }),

    removeMember: builder.mutation<unknown, RemoveMemberArgs>({
      query: ({ projectId, memberId }) => ({
        url: `/projects/${projectId}/members/${memberId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, { projectId }) => [
        { type: PROJECT_TAG, id: `MEMBERS-${projectId}` },
        { type: PROJECT_TAG, id: 'LIST' },
      ],
    }),

    leaveProject: builder.mutation<unknown, string>({
      query: (projectId) => ({
        url: `/projects/${projectId}/members/leave`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, projectId) => [
        { type: PROJECT_TAG, id: 'LIST' },
        { type: PROJECT_TAG, id: `MEMBERS-${projectId}` },
      ],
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
  useRemoveMemberMutation,
  useLeaveProjectMutation,
} = projectsApi;

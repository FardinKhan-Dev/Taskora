import { api } from '@/services/api';
import type { User } from '@/types';

const TEAM_TAG = 'Team' as const;
const TEAM_LIST_TAG = { type: TEAM_TAG, id: 'LIST' } as const;

interface TeamMember {
  _id: string;
  user: User;
  role: string;
  joinedAt: string;
}

interface TeamMembersResponse {
  data: { teamMembers: TeamMember[] };
}

interface AddTeamMemberArgs {
  email: string;
}

interface RemoveTeamMemberArgs {
  memberId: string;
}

export const teamApi = api.injectEndpoints({
  endpoints: (builder) => ({

    getTeamMembers: builder.query<TeamMembersResponse, void>({
      query: () => 'team-members',
      providesTags: (result) => {
        const teamMembers = result?.data?.teamMembers;
        if (Array.isArray(teamMembers) && teamMembers.length > 0) {
          return [
            ...teamMembers.map(({ _id }) => ({ type: TEAM_TAG, id: _id })),
            TEAM_LIST_TAG,
          ];
        }
        return [TEAM_LIST_TAG];
      },
    }),

    addTeamMember: builder.mutation<unknown, AddTeamMemberArgs>({
      query: ({ email }) => ({
        url: 'team-members',
        method: 'POST',
        body: { email },
      }),
      invalidatesTags: [{ type: TEAM_TAG, id: 'LIST' }],
    }),

    removeTeamMember: builder.mutation<unknown, RemoveTeamMemberArgs>({
      query: ({ memberId }) => ({
        url: `team-members/${memberId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, { memberId }) => [
        { type: TEAM_TAG, id: 'LIST' },
        { type: TEAM_TAG, id: memberId },
      ],
    }),
  }),
});

export const {
  useGetTeamMembersQuery,
  useAddTeamMemberMutation,
  useRemoveTeamMemberMutation,
} = teamApi;

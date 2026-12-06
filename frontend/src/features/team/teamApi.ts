import { api } from '@/services/api';
import type { User } from '@/types';

const TEAM_TAG = 'Team' as const;
const TEAM_LIST_TAG = { type: TEAM_TAG, id: 'LIST' } as const;
const TEAM_INVITES_TAG = { type: TEAM_TAG, id: 'INVITES' } as const;
const TEAM_JOINED_TAG = { type: TEAM_TAG, id: 'JOINED' } as const;

interface TeamMember {
  _id: string;
  user: User;
  role: string;
  joinedAt: string;
}

export interface JoinedTeam {
  _id: string;
  owner: User;
  joinedAt: string;
}

export interface TeamInvite {
  _id: string;
  owner: User;
  member: User;
  status: 'pending' | 'accepted';
  createdAt: string;
}

interface TeamMembersResponse {
  data: { teamMembers: TeamMember[] };
}

interface TeamInvitesResponse {
  data: {
    receivedInvites: TeamInvite[];
    sentInvites: TeamInvite[];
  };
}

interface JoinedTeamsResponse {
  data: { joinedTeams: JoinedTeam[] };
}

interface AddTeamMemberArgs {
  email: string;
}

interface RemoveTeamMemberArgs {
  memberId: string;
}

interface InviteActionArgs {
  inviteId: string;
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

    getTeamInvites: builder.query<TeamInvitesResponse, void>({
      query: () => 'team-members/invites',
      providesTags: [TEAM_INVITES_TAG],
    }),

    getJoinedTeams: builder.query<JoinedTeamsResponse, void>({
      query: () => 'team-members/joined',
      providesTags: [TEAM_JOINED_TAG],
    }),

    addTeamMember: builder.mutation<unknown, AddTeamMemberArgs>({
      query: ({ email }) => ({
        url: 'team-members',
        method: 'POST',
        body: { email },
      }),
      invalidatesTags: [TEAM_INVITES_TAG],
    }),

    acceptTeamInvite: builder.mutation<unknown, InviteActionArgs>({
      query: ({ inviteId }) => ({
        url: `team-members/invites/${inviteId}/accept`,
        method: 'PATCH',
      }),
      invalidatesTags: [TEAM_LIST_TAG, TEAM_INVITES_TAG, TEAM_JOINED_TAG],
    }),

    declineOrCancelInvite: builder.mutation<unknown, InviteActionArgs>({
      query: ({ inviteId }) => ({
        url: `team-members/invites/${inviteId}`,
        method: 'DELETE',
      }),
      invalidatesTags: [TEAM_INVITES_TAG],
    }),

    leaveTeam: builder.mutation<unknown, { ownerId: string }>({
      query: ({ ownerId }) => ({
        url: `team-members/leave/${ownerId}`,
        method: 'DELETE',
      }),
      invalidatesTags: [TEAM_JOINED_TAG, { type: 'Project' as const, id: 'LIST' }],
    }),

    removeTeamMember: builder.mutation<unknown, RemoveTeamMemberArgs>({
      query: ({ memberId }) => ({
        url: `team-members/${memberId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, { memberId }) => [
        TEAM_LIST_TAG,
        { type: TEAM_TAG, id: memberId },
      ],
    }),
  }),
});

export const {
  useGetTeamMembersQuery,
  useGetTeamInvitesQuery,
  useGetJoinedTeamsQuery,
  useAddTeamMemberMutation,
  useAcceptTeamInviteMutation,
  useDeclineOrCancelInviteMutation,
  useLeaveTeamMutation,
  useRemoveTeamMemberMutation,
} = teamApi;

import { api } from '../../services/api';

const TEAM_TAG = 'Team';
const TEAM_LIST_TAG = { type: TEAM_TAG, id: 'LIST' };

export const teamApi = api.injectEndpoints({
    endpoints: (builder) => ({

        getTeamMembers: builder.query({
            query: () => 'team-members',

            providesTags: (result) => {
                const teamMembers = result?.data?.teamMembers;
                    if (Array.isArray(teamMembers) && teamMembers.length > 0) {
                        return [
                        ...teamMembers.map(({ id }) => ({ type: TEAM_TAG, id })),
                        TEAM_LIST_TAG,
                        ];
                    }
                    return [TEAM_LIST_TAG];
                }
        }),

        addTeamMember: builder.mutation({
            query: ({ email }) => ({
                url: 'team-members',
                method: 'POST',
                body: { email },
            }),
            invalidatesTags: [{ type: TEAM_TAG, id: 'LIST' }],
        }),


        removeTeamMember: builder.mutation({
            query: ({ memberId }) => ({
                url: `team-members/${memberId}`,
                method: 'DELETE',
            }),
            invalidatesTags: (result, error, { memberId }) => [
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
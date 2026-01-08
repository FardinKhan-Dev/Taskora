import { api } from '../../services/api';

const COMMENT_TAG = 'Comment';

export const commentsApi = api.injectEndpoints({
    endpoints: (builder) => ({
        getProjectComments: builder.query({
            query: (projectId) => `/comments/${projectId}/comments`, 
            providesTags: (result, error, projectId) => { 
                const comments = result?.data?.comments
                if (Array.isArray(comments) && comments.length > 0) {
                    return [
                        ...comments.map(({ id }) => ({ type: COMMENT_TAG, id })),
                        { type: COMMENT_TAG, id: `LIST-${projectId}` }, 
                    ];
                }
                return [{ type: COMMENT_TAG, id: `LIST-${projectId}` }] 
            }
        }),

        createComment: builder.mutation({
            query: ({ projectId, content }) => ({ 
                url: `/comments/${projectId}/comment`, 
                method: 'POST',
                body: { content },
            }),
            invalidatesTags: (result, error, { projectId }) => [ 
                { type: COMMENT_TAG, id: `LIST-${projectId}` }
            ],
        }),


        updateComment: builder.mutation({
            query: ({ commentId, content }) => ({
                url: `/comments/${commentId}`,
                method: 'PATCH',
                body: { content },
            }),
            invalidatesTags: (result) => { 
                const projectId = result?.data?.comment?.project;
                if (projectId) {
                    return [{ type: COMMENT_TAG, id: `LIST-${projectId}` }, 
                            { type: COMMENT_TAG, id: result.data.comment.id }];
                }
                return [];
            },
        }),


        deleteComment: builder.mutation({
            query: ({ commentId }) => ({
                url: `/comments/${commentId}`,
                method: 'DELETE',
            }),
            invalidatesTags: (result, error, arg) => {
                const projectId = arg.projectId;
                if (projectId) {
                    return [{ type: COMMENT_TAG, id: `LIST-${projectId}` }]; 
                }
                return [];
            },
        }),
    }),
});

export const {
    useGetProjectCommentsQuery,
    useCreateCommentMutation,
    useUpdateCommentMutation,
    useDeleteCommentMutation,
} = commentsApi;
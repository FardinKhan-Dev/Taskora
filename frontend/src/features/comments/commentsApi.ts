import { api } from '@/services/api';
import type { Comment } from '@/types';

const COMMENT_TAG = 'Comment' as const;

interface CommentsResponse {
  data: { comments: Comment[] };
}

interface SingleCommentResponse {
  data: { comment: Comment };
}

interface CreateCommentArgs {
  projectId: string;
  content: string;
}

interface UpdateCommentArgs {
  commentId: string;
  content: string;
}

interface DeleteCommentArgs {
  commentId: string;
  projectId?: string;
}

export const commentsApi = api.injectEndpoints({
  endpoints: (builder) => ({

    getProjectComments: builder.query<CommentsResponse, string>({
      query: (projectId) => `/comments/${projectId}/comments`,
      providesTags: (result, _error, projectId) => {
        const comments = result?.data?.comments;
        if (Array.isArray(comments) && comments.length > 0) {
          return [
            ...comments.map(({ _id }) => ({ type: COMMENT_TAG, id: _id })),
            { type: COMMENT_TAG, id: `LIST-${projectId}` },
          ];
        }
        return [{ type: COMMENT_TAG, id: `LIST-${projectId}` }];
      },
    }),

    createComment: builder.mutation<SingleCommentResponse, CreateCommentArgs>({
      query: ({ projectId, content }) => ({
        url: `/comments/${projectId}/comment`,
        method: 'POST',
        body: { content },
      }),
      invalidatesTags: (_result, _error, { projectId }) => [
        { type: COMMENT_TAG, id: `LIST-${projectId}` },
      ],
    }),

    updateComment: builder.mutation<SingleCommentResponse, UpdateCommentArgs>({
      query: ({ commentId, content }) => ({
        url: `/comments/${commentId}`,
        method: 'PATCH',
        body: { content },
      }),
      invalidatesTags: (result) => {
        const projectId = result?.data?.comment?.task;
        if (projectId) {
          return [
            { type: COMMENT_TAG, id: `LIST-${projectId}` },
            { type: COMMENT_TAG, id: result.data.comment._id },
          ];
        }
        return [];
      },
    }),

    deleteComment: builder.mutation<unknown, DeleteCommentArgs>({
      query: ({ commentId }) => ({
        url: `/comments/${commentId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, { projectId }) => {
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

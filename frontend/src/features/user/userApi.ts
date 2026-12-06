import { api } from '@/services/api';
import { logout, setCredentials } from '@/features/auth/authSlice';
import type { User } from '@/types';

const USER_PROFILE_TAG = 'UserProfile' as const;

interface UserProfileResponse {
  data: { user: User };
}

interface UpdateUserProfileArgs {
  name?: string;
  email?: string;
  bio?: string;
  [key: string]: unknown;
}

export const userApi = api.injectEndpoints({
  endpoints: (builder) => ({

    getUserProfile: builder.query<UserProfileResponse, void>({
      query: () => ({
        url: 'users/user',
        credentials: 'include',
      }),
      providesTags: [USER_PROFILE_TAG],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          const user = data?.data?.user;
          if (user) {
            // Only pass user — remember defaults to false on page refresh
            dispatch(setCredentials({ user, remember: false }));
          }
        } catch (error) {
          console.error('Failed to fetch user profile', error);
        }
      },
    }),

    updateUserProfile: builder.mutation<UserProfileResponse, UpdateUserProfileArgs>({
      query: (data) => ({
        url: 'users/update-user',
        method: 'PATCH',
        body: data,
        credentials: 'include',
      }),
      invalidatesTags: [USER_PROFILE_TAG],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data: result } = await queryFulfilled;
          const updatedUser = result?.data?.user;
          if (updatedUser) {
            dispatch(setCredentials({ user: updatedUser, remember: false }));
          }
        } catch (error) {
          console.error('Error while updating user profile', error);
        }
      },
    }),

    uploadUserAvatar: builder.mutation<UserProfileResponse, FormData>({
      query: (formData) => ({
        url: 'users/avatar',
        method: 'PATCH',
        body: formData,
        credentials: 'include',
      }),
      invalidatesTags: [USER_PROFILE_TAG],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data: result } = await queryFulfilled;
          const updatedUser = result?.data?.user;
          if (updatedUser) {
            dispatch(setCredentials({ user: updatedUser, remember: false }));
          }
        } catch (error) {
          console.error('Error while uploading avatar', error);
        }
      },
    }),

    deleteAccount: builder.mutation<unknown, void>({
      query: () => ({
        url: 'users/delete-account',
        method: 'DELETE',
        credentials: 'include',
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          dispatch(logout());
        } catch (error) {
          console.error('Failed to delete account', error);
        }
      },
    }),
  }),
});

export const {
  useGetUserProfileQuery,
  useUpdateUserProfileMutation,
  useUploadUserAvatarMutation,
  useDeleteAccountMutation,
} = userApi;

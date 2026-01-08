import { api } from "../../services/api";
import { setCredentials } from "../auth/authSlice";

const USER_PROFILE_TAG = 'UserProfile';

export const userApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getUserProfile: builder.query({
      query: () => ({
        url: 'users/user',
        credentials: 'include',
      }),
      providesTags: [USER_PROFILE_TAG],
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          const user = data?.data?.user;
          
          if (user) {
            dispatch(setCredentials({user}));
          }
        } catch (error) {
          console.error("Failed to fetch user profile", error);
        }
      },
    }),

    updateUserProfile: builder.mutation({
      query: (data) => ({
        url: 'users/update-user',
        method: 'PATCH',
        body: data,
        credentials: 'include',
      }),
      invalidatesTags: [USER_PROFILE_TAG],
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        try {
          const { data: result } = await queryFulfilled;
          const updatedUser = result?.data?.user;
          if (updatedUser) {
            dispatch(setCredentials(updatedUser));
          }
        } catch (error) {
          console.error("Error while updating user profile", error);
        }
      },
    }),

    uploadUserAvatar: builder.mutation({
      query: (formData) => ({
        url: 'users/avatar',
        method: 'PATCH',
        body: formData,
        credentials: 'include',
      }),
      invalidatesTags: [USER_PROFILE_TAG],
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        try {
          const { data: result } = await queryFulfilled;
          const updatedUser = result?.data?.user;
          if (updatedUser) {
            dispatch(setCredentials(updatedUser));
          }
        } catch (error) {
          console.error("Error while uploading avatar", error);
        }
      },
    }),
  }),
});

export const {
  useGetUserProfileQuery,
  useUpdateUserProfileMutation,
  useUploadUserAvatarMutation,
} = userApi;

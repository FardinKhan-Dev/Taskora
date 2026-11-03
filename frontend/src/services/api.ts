import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type {
  BaseQueryFn,
  FetchArgs,
  FetchBaseQueryError,
} from '@reduxjs/toolkit/query/react';
import { logout } from '@/features/auth/authSlice';

const baseQuery = fetchBaseQuery({
  baseUrl: `${import.meta.env.VITE_API_URL}/api/v1`,
  credentials: 'include',
  prepareHeaders: (headers) => {
    return headers;
  },
});

const baseQueryWithReauth: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  let result = await baseQuery(args, api, extraOptions);

  if (result.error && result.error.status === 401) {
    console.log('Token expired. Attempting refresh...');

    const refreshResult = await baseQuery(
      { url: '/auth/refresh', method: 'POST' },
      api,
      extraOptions,
    );

    if (refreshResult.data) {
      console.log('Token refreshed successfully. Retrying original request...');
      result = await baseQuery(args, api, extraOptions);
    } else {
      console.error('Refresh failed. Logging out...');
      api.dispatch(logout());
    }
  }

  return result;
};

// Socket sync registry (keeps track of endpoints synced via socket events)
const socketSyncedEndpoints = new Set<string>();

export const markSocketSynced = (key: string): void => {
  socketSyncedEndpoints.add(key);
  (window as Window & { __socketSyncedEndpoints?: Set<string> }).__socketSyncedEndpoints =
    socketSyncedEndpoints;
};
export const clearSocketSynced = (key: string): void => {
  socketSyncedEndpoints.delete(key);
};

export type ApiTagType =
  | 'Auth'
  | 'UserProfile'
  | 'Project'
  | 'Task'
  | 'Comment'
  | 'Member'
  | 'Analytics'
  | 'Team'
  | 'Category';

export const api = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  tagTypes: ['Auth', 'UserProfile', 'Project', 'Task', 'Comment', 'Member', 'Analytics', 'Team', 'Category'] as ApiTagType[],
  endpoints: () => ({}),
  refetchOnMountOrArgChange: true,
});

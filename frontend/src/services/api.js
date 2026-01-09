import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { logout } from '../features/auth/authSlice';

const baseQuery = fetchBaseQuery({
    baseUrl: `${import.meta.env.VITE_API_URL}/api/v1`,
    credentials: 'include',
    prepareHeaders: (headers) => {
        return headers;
    },
});


const baseQueryWithReauth = async (args, api, extraOptions) => {
    let result = await baseQuery(args, api, extraOptions);

    if (result.error && result.error.status === 401) {
        console.log('Token expired. Attempting refresh...');


        const refreshResult = await baseQuery({
            url: '/auth/refresh',
            method: 'POST',
        }, api, extraOptions);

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

let socketSyncedEndpoints = new Set();

export const markSocketSynced = (key) => {
    socketSyncedEndpoints.add(key);
    window.__socketSyncedEndpoints = socketSyncedEndpoints;
}
export const clearSocketSynced = (key) => socketSyncedEndpoints.delete(key);



export const api = createApi({
    reducerPath: 'api',
    baseQuery: baseQueryWithReauth,
    tagTypes: ['Auth', 'UserProfile', 'Project', 'Task', 'Comment', 'Member'],
    endpoints: () => ({}),
    refetchOnMountOrArgChange: true
});
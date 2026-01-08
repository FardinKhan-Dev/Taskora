import { api } from '../../services/api.js';


const ANALYTICS_TAG = 'Analytics'; 


export const analyticsApi = api.injectEndpoints({
    endpoints: (builder) => ({
        
        getPersonalAnalytics: builder.query({
            query: () => '/analytics/personal',
            providesTags: [{ type: ANALYTICS_TAG, id: 'PERSONAL' }],
        }),


        getProjectAnalytics: builder.query({
            query: (projectId) => `/analytics/project/${projectId}`,
            providesTags: (result, error, projectId) => [{ type: ANALYTICS_TAG, id: projectId }],
        }),
        

        triggerAnalyticsRefresh: builder.mutation({
            query: () => ({
                url: '/analytics/personal/trigger', 
                method: 'POST',
            }),
            invalidatesTags: [{ type: ANALYTICS_TAG, id: 'PERSONAL' }],
        }),

        triggerProjectAnalyticsRefresh: builder.mutation({
            query: (projectId) => ({
                url: `/analytics/project/${projectId}/trigger`,
                method: 'POST',
            }),
            invalidatesTags: (result, error, projectId) => [{ type: ANALYTICS_TAG, id: projectId }],
        }),
    }),
});

export const {
    useGetPersonalAnalyticsQuery,
    useGetProjectAnalyticsQuery,
    useTriggerAnalyticsRefreshMutation,
    useTriggerProjectAnalyticsRefreshMutation
} = analyticsApi;
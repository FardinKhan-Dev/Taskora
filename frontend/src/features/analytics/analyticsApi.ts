import { api } from '@/services/api';
import type { TaskAnalytics } from '@/types';

const ANALYTICS_TAG = 'Analytics' as const;

interface PersonalAnalyticsResponse {
  data: TaskAnalytics;
}

interface ProjectAnalyticsResponse {
  data: TaskAnalytics;
}

export const analyticsApi = api.injectEndpoints({
  endpoints: (builder) => ({

    getPersonalAnalytics: builder.query<PersonalAnalyticsResponse, void>({
      query: () => '/analytics/personal',
      providesTags: [{ type: ANALYTICS_TAG, id: 'PERSONAL' }],
    }),

    getProjectAnalytics: builder.query<ProjectAnalyticsResponse, string>({
      query: (projectId) => `/analytics/project/${projectId}`,
      providesTags: (_result, _error, projectId) => [{ type: ANALYTICS_TAG, id: projectId }],
    }),

    triggerAnalyticsRefresh: builder.mutation<unknown, void>({
      query: () => ({
        url: '/analytics/personal/trigger',
        method: 'POST',
      }),
      invalidatesTags: [{ type: ANALYTICS_TAG, id: 'PERSONAL' }],
    }),

    triggerProjectAnalyticsRefresh: builder.mutation<unknown, string>({
      query: (projectId) => ({
        url: `/analytics/project/${projectId}/trigger`,
        method: 'POST',
      }),
      invalidatesTags: (_result, _error, projectId) => [{ type: ANALYTICS_TAG, id: projectId }],
    }),
  }),
});

export const {
  useGetPersonalAnalyticsQuery,
  useGetProjectAnalyticsQuery,
  useTriggerAnalyticsRefreshMutation,
  useTriggerProjectAnalyticsRefreshMutation,
} = analyticsApi;

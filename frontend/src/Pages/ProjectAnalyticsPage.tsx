import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { ChevronLeft, TrendingUp, Loader2, Info } from 'lucide-react';
import { useGetProjectAnalyticsQuery } from '@/features/analytics/analyticsApi';
import PageMeta from '@/components/common/PageMeta';

const ProjectAnalyticsPage: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>(); 
  
  const { data, isLoading, isError, error } = useGetProjectAnalyticsQuery(projectId!);

  const analytics = (data as any)?.data?.analytics;
  const projectName = analytics?.projectName || `Project ${projectId}`;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-100px)]">
        <Loader2 className="w-8 h-8 animate-spin text-brand-500" />
      </div>
    );
  }

  if (isError || !analytics) {
    const message = (error as any)?.data?.message || 'Could not load detailed project analysis.';
    return (
      <div className="p-6 text-red-500 bg-red-50 dark:bg-red-500/10 rounded-xl flex items-center border border-red-200 dark:border-red-500/30">
        <Info className="w-5 h-5 mr-2" /> Error: {message}
      </div>
    );
  }

  const completionRate = analytics.completionRate ? (analytics.completionRate * 100).toFixed(1) : '0.0';
  const averageTime = analytics.averageCompletionTime || 'N/A';
  const totalTasks = analytics.totalTasks || 0;

  return (
    <>
      <PageMeta title={`${projectName} Analytics | Task Management`} description="Deep-dive insights into project health" />
      <div className="mb-8">
        <Link to={`/projects/${projectId}`} className="inline-flex items-center text-brand-600 dark:text-brand-400 font-semibold hover:underline mb-4 transition-all">
          <ChevronLeft className="w-4 h-4 mr-1" /> Back to Project Hub
        </Link>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white/90 flex items-center gap-3">
          <TrendingUp className="w-8 h-8 text-brand-500" /> 
          {projectName} Analytics
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-2 font-medium">
          Deep-dive insights into project health, performance, and bottlenecks.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white dark:bg-white/[0.03] rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800 p-6">
          <p className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Completion Rate</p>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">{completionRate}%</p>
        </div>
        <div className="bg-white dark:bg-white/[0.03] rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800 p-6">
          <p className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Total Tasks</p>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">{totalTasks}</p>
        </div>
        <div className="bg-white dark:bg-white/[0.03] rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800 p-6">
          <p className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Avg. Time</p>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">{averageTime}</p>
        </div>
      </div>

      <div className="bg-white dark:bg-white/[0.03] p-8 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white/90 mb-6">
          Task Flow Over Time
        </h2>
        <div className="h-64 flex items-center justify-center border-2 border-dashed border-gray-200 dark:border-gray-800 rounded-xl">
           <p className="text-gray-500 font-medium">Chart visualization placeholder</p>
        </div>
      </div>
    </>
  );
};

export default ProjectAnalyticsPage;

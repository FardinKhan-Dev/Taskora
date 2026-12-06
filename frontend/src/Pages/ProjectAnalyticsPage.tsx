import React from "react";
import { useParams, Link } from "react-router-dom";
import { ChevronLeft, TrendingUp, Loader2, Info } from "lucide-react";
import { useGetProjectAnalyticsQuery } from "@/features/analytics/analyticsApi";
import PageMeta from "@/components/common/PageMeta";

const ProjectAnalyticsPage: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();

  const { data, isLoading, isError, error } = useGetProjectAnalyticsQuery(
    projectId!,
  );

  const analytics = (data as any)?.data?.analytics;
  const projectName = analytics?.projectName || `Project ${projectId}`;

  if (isLoading) {
    return (
      <div className="flex h-[calc(100vh-160px)] items-center justify-center">
        <Loader2 className="size-8 animate-spin text-brand-500" />
      </div>
    );
  }

  if (isError || !analytics) {
    const message =
      (error as any)?.data?.message ||
      "Could not load detailed project analysis.";
    return (
      <div className="flex items-center rounded-xl border border-error-200 bg-error-50/70 p-5 text-error-600 dark:border-error-500/20 dark:bg-error-500/10 dark:text-error-400">
        <Info className="mr-3 size-5 shrink-0" />
        <span className="text-theme-sm font-medium">{message}</span>
      </div>
    );
  }

  const completionRate = analytics.completionRate
    ? (analytics.completionRate * 100).toFixed(1)
    : "0.0";
  const averageTime = analytics.averageCompletionTime || "N/A";
  const totalTasks = analytics.totalTasks || 0;

  return (
    <>
      <PageMeta
        title={`${projectName} Analytics | Taskora`}
        description="Deep-dive insights into project health"
      />

      <div className="mb-6 rounded-2xl border border-gray-200 bg-white p-5 shadow-theme-xs sm:p-6 dark:border-gray-800 dark:bg-gray-900">
        <Link
          to={`/projects/${projectId}`}
          className="mb-3 inline-flex items-center text-theme-xs font-semibold text-brand-500 hover:text-brand-600 sm:text-theme-sm"
        >
          <ChevronLeft className="mr-1 size-4" /> Back to Project
        </Link>
        <h1 className="flex items-center gap-2.5 text-xl font-bold text-gray-800 sm:text-2xl dark:text-white/90">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/10">
            <TrendingUp className="size-5" />
          </span>
          {projectName} Analytics
        </h1>
        <p className="mt-1 text-theme-xs text-gray-500 sm:text-theme-sm dark:text-gray-400">
          Deep-dive insights into project health, performance metrics, and bottlenecks.
        </p>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-theme-xs sm:p-6 dark:border-gray-800 dark:bg-gray-900">
          <p className="text-theme-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
            Completion Rate
          </p>
          <p className="mt-1.5 text-2xl font-bold text-gray-800 sm:text-3xl dark:text-white/90">
            {completionRate}%
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-theme-xs sm:p-6 dark:border-gray-800 dark:bg-gray-900">
          <p className="text-theme-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
            Total Tasks
          </p>
          <p className="mt-1.5 text-2xl font-bold text-gray-800 sm:text-3xl dark:text-white/90">
            {totalTasks}
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-theme-xs sm:p-6 dark:border-gray-800 dark:bg-gray-900">
          <p className="text-theme-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
            Average Completion Time
          </p>
          <p className="mt-1.5 text-2xl font-bold text-gray-800 sm:text-3xl dark:text-white/90">
            {averageTime}
          </p>
        </div>
      </div>
    </>
  );
};

export default ProjectAnalyticsPage;

import React, { useState } from "react";
import {
  useGetPersonalAnalyticsQuery,
  useTriggerAnalyticsRefreshMutation,
  useGetProjectAnalyticsQuery,
  useTriggerProjectAnalyticsRefreshMutation,
} from "@/features/analytics/analyticsApi";
import { useGetProjectsQuery } from "@/features/projects/projectsApi";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { motion, AnimatePresence } from "framer-motion";
import {
  RefreshCw,
  Activity,
  FileText,
  CheckCircle,
  TrendingUp,
  AlertCircle,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import PageMeta from "@/components/common/PageMeta";

const tabs = [
  { id: "personal", label: "Personal", icon: Activity },
  { id: "projects", label: "Projects", icon: FileText },
];

const SkeletonStat: React.FC = () => (
  <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-theme-xs animate-pulse sm:p-6 dark:border-gray-800 dark:bg-white/3">
    <div className="flex items-center justify-between">
      <div className="space-y-2">
        <div className="h-3.5 w-24 rounded bg-gray-200 dark:bg-gray-800" />
        <div className="h-7 w-16 rounded bg-gray-200 dark:bg-gray-800" />
      </div>
      <div className="size-11 rounded-xl bg-gray-200 dark:bg-gray-800" />
    </div>
  </div>
);

const SkeletonChart: React.FC = () => (
  <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-theme-xs animate-pulse sm:p-6 dark:border-gray-800 dark:bg-white/3">
    <div className="mb-4 h-5 w-44 rounded bg-gray-200 dark:bg-gray-800" />
    <div className="h-60 rounded-xl bg-gray-100 dark:bg-gray-800/60" />
  </div>
);

const NoData: React.FC<{ icon: React.ElementType; message: string }> = ({
  icon: Icon,
  message,
}) => (
  <div className="py-12 text-center text-gray-500 dark:text-gray-400">
    <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-xl bg-gray-100 dark:bg-gray-800">
      <Icon className="size-6 text-gray-400 dark:text-gray-500" />
    </div>
    <p className="text-theme-sm font-medium">{message}</p>
  </div>
);

const AnalyticsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<string>("personal");
  const [selectedProject, setSelectedProject] = useState<string | null>(null);
  const [lastRefreshed, setLastRefreshed] = useState<{
    personal: string | null;
    project: string | null;
  }>({ personal: null, project: null });

  // QUERIES
  const {
    data: personalData,
    isLoading: loadingPersonal,
    isError: errorPersonal,
    refetch: refetchPersonal,
  } = useGetPersonalAnalyticsQuery();

  const {
    data: projectData,
    isLoading: loadingProject,
    isError: errorProject,
    refetch: refetchProject,
  } = useGetProjectAnalyticsQuery(selectedProject as string, {
    skip: !selectedProject,
  });

  const { data: projectsData } = useGetProjectsQuery();
  const projects = projectsData?.data?.projects || [];

  // MUTATIONS
  const [triggerPersonalRefresh, { isLoading: refreshingPersonal }] =
    useTriggerAnalyticsRefreshMutation();
  const [triggerProjectRefresh] = useTriggerProjectAnalyticsRefreshMutation();

  // DATA
  const personal =
    (personalData?.data as { analytics?: any } | undefined)?.analytics ||
    (personalData?.data as any) ||
    {};
  const project =
    (projectData?.data as { analytics?: any } | undefined)?.analytics ||
    (projectData?.data as any) ||
    {};

  const priorityData = personal.priorityBreakdown
    ? Object.entries(personal.priorityBreakdown).map(([k, v]) => ({
        name: k,
        value: v,
      }))
    : [];

  const productivityTrend = [
    { month: "Jan", tasks: 120 },
    { month: "Feb", tasks: 140 },
    { month: "Mar", tasks: 160 },
    { month: "Apr", tasks: 155 },
    { month: "May", tasks: 180 },
    { month: "Jun", tasks: 195 },
  ];

  // REFRESH HANDLERS
  const handleRefresh = async (type: string) => {
    const isProject = type === "projects";
    const id = isProject ? selectedProject : undefined;

    try {
      const trigger = isProject ? triggerProjectRefresh : triggerPersonalRefresh;
      await (trigger as any)(id).unwrap();
      if (isProject) {
        refetchProject();
        setTimeout(() => refetchProject(), 3500);
      } else {
        refetchPersonal();
        setTimeout(() => refetchPersonal(), 3500);
      }
      setLastRefreshed((prev) => ({
        ...prev,
        [type]: new Date().toLocaleTimeString(),
      }));
    } catch {
      console.error("Failed to refresh.");
    }
  };

  if (loadingPersonal && activeTab === "personal") {
    return (
      <div className="flex h-[calc(100vh-160px)] items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="size-10 rounded-full border-3 border-brand-500 border-t-transparent"
        />
      </div>
    );
  }

  return (
    <>
      <PageMeta
        title="Analytics | Taskora"
        description="View detailed productivity analytics"
      />
      <PageBreadcrumb pageTitle="Analytics" />

      {/* HEADER CARD */}
      <div className="mb-6 rounded-2xl border border-gray-200 bg-white p-4 sm:p-5 dark:border-gray-800 dark:bg-white/3">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h2 className="flex items-center gap-2.5 text-xl font-semibold text-gray-800 dark:text-white/90">
              Productivity Analytics
            </h2>
            <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">
              {activeTab === "personal"
                ? "Your productivity insights, completion rate, and priority breakdown."
                : `Project analytics for: ${
                    projects.find((p: any) => p._id === selectedProject)?.name ||
                    "Select a project below"
                  }`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 sm:flex-col sm:items-end sm:gap-1.5">
            <button
              onClick={() => handleRefresh(activeTab)}
              disabled={
                refreshingPersonal || (activeTab === "projects" && !selectedProject)
              }
              className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2 text-theme-sm font-medium text-white shadow-theme-xs transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw
                className={`size-4 ${
                  refreshingPersonal || loadingProject ? "animate-spin" : ""
                }`}
              />
              Refresh Data
            </button>
            {lastRefreshed[activeTab as keyof typeof lastRefreshed] && (
              <p className="text-theme-xs text-gray-500 dark:text-gray-400">
                Last updated: {lastRefreshed[activeTab as keyof typeof lastRefreshed]}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* TABS */}
      <div className="mb-6 inline-flex rounded-xl border border-gray-200 bg-gray-100 p-1 dark:border-gray-800 dark:bg-gray-800/80">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-theme-sm font-medium transition ${
                isActive
                  ? "bg-white text-brand-500 shadow-theme-xs dark:bg-gray-900 dark:text-brand-400"
                  : "text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
              }`}
            >
              <Icon className="size-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        {/* PERSONAL TAB */}
        {activeTab === "personal" && (
          <motion.div
            key="personal"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.15 }}
          >
            {errorPersonal ? (
              <NoData
                icon={AlertCircle}
                message="Failed to load personal analytics. Please click Refresh."
              />
            ) : !personal.totalTasks && !loadingPersonal ? (
              <NoData
                icon={Activity}
                message="No personal tasks found. Create and complete tasks to see insights!"
              />
            ) : (
              <>
                {/* METRICS */}
                <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-6 lg:grid-cols-3">
                  {loadingPersonal
                    ? [...Array(3)].map((_, i) => <SkeletonStat key={i} />)
                    : [
                        {
                          label: "Total Tasks",
                          value: personal.totalTasks,
                          icon: FileText,
                          badgeBg: "bg-blue-50 dark:bg-blue-500/10",
                          iconColor: "text-blue-500",
                        },
                        {
                          label: "Completed Tasks",
                          value: personal.completedTasks,
                          icon: CheckCircle,
                          badgeBg: "bg-success-50 dark:bg-success-500/10",
                          iconColor: "text-success-500",
                        },
                        {
                          label: "Avg. Daily Tasks",
                          value: personal.avgDailyTasks,
                          icon: TrendingUp,
                          badgeBg: "bg-brand-50 dark:bg-brand-500/10",
                          iconColor: "text-brand-500",
                        },
                      ].map((stat, i) => {
                        const Icon = stat.icon;
                        return (
                          <motion.div
                            key={stat.label}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.05 }}
                            className="rounded-2xl border border-gray-200 bg-white p-5 shadow-theme-xs sm:p-6 dark:border-gray-800 dark:bg-white/3"
                          >
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="text-theme-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
                                  {stat.label}
                                </p>
                                <p className="mt-1.5 text-2xl font-bold text-gray-800 sm:text-3xl dark:text-white/90">
                                  {stat.value ?? 0}
                                </p>
                              </div>
                              <div
                                className={`flex size-12 items-center justify-center rounded-xl ${stat.badgeBg}`}
                              >
                                <Icon className={`size-6 ${stat.iconColor}`} />
                              </div>
                            </div>
                          </motion.div>
                        );
                      })}
                </div>

                {/* AI SUMMARY & PRIORITY BREAKDOWN */}
                <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
                  <div className="flex flex-col rounded-2xl border border-gray-200 bg-white p-5 shadow-theme-xs sm:p-6 dark:border-gray-800 dark:bg-white/3">
                    <div className="mb-4 flex items-center gap-2">
                      <span className="flex size-7 items-center justify-center rounded-lg bg-brand-50 text-brand-500 dark:bg-brand-500/10">
                        <Sparkles className="size-4" />
                      </span>
                      <h3 className="text-base font-semibold text-gray-800 dark:text-white/90">
                        AI Productivity Summary
                      </h3>
                    </div>

                    <div className="flex flex-1 items-center justify-center rounded-xl border border-gray-100 bg-gray-50/70 p-4 dark:border-gray-800 dark:bg-gray-800/40">
                      {loadingPersonal ? (
                        <SkeletonChart />
                      ) : (
                        <p className="text-center text-theme-sm leading-relaxed text-gray-600 italic dark:text-gray-300">
                          {personal.summary ||
                            "No insights available right now. Keep updating your tasks to receive AI feedback."}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-theme-xs sm:p-6 dark:border-gray-800 dark:bg-white/3">
                    <h3 className="mb-4 text-base font-semibold text-gray-800 dark:text-white/90">
                      Priority Breakdown
                    </h3>
                    {loadingPersonal ? (
                      <SkeletonChart />
                    ) : priorityData.length === 0 ? (
                      <div className="flex h-60 items-center justify-center text-theme-xs text-gray-400">
                        No priority data available
                      </div>
                    ) : (
                      <ResponsiveContainer width="100%" height={240}>
                        <BarChart data={priorityData}>
                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke="#e5e7eb"
                            vertical={false}
                          />
                          <XAxis
                            dataKey="name"
                            axisLine={false}
                            tickLine={false}
                            stroke="#9ca3af"
                            fontSize={12}
                          />
                          <YAxis
                            axisLine={false}
                            tickLine={false}
                            stroke="#9ca3af"
                            fontSize={12}
                          />
                          <Tooltip
                            contentStyle={{
                              borderRadius: "10px",
                              border: "1px solid #374151",
                              backgroundColor: "#111827",
                              color: "#fff",
                              fontSize: "12px",
                            }}
                          />
                          <Bar
                            dataKey="value"
                            fill="#465fff"
                            radius={[6, 6, 0, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </div>

                {/* 6-MONTH TREND */}
                <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-theme-xs sm:p-6 dark:border-gray-800 dark:bg-white/3">
                  <h3 className="mb-4 text-base font-semibold text-gray-800 dark:text-white/90">
                    Task Activity Trend
                  </h3>
                  {loadingPersonal ? (
                    <SkeletonChart />
                  ) : (
                    <ResponsiveContainer width="100%" height={260}>
                      <LineChart data={productivityTrend}>
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="#e5e7eb"
                          vertical={false}
                        />
                        <XAxis
                          dataKey="month"
                          stroke="#9ca3af"
                          axisLine={false}
                          tickLine={false}
                          fontSize={12}
                        />
                        <YAxis
                          stroke="#9ca3af"
                          axisLine={false}
                          tickLine={false}
                          fontSize={12}
                        />
                        <Tooltip
                          contentStyle={{
                            borderRadius: "10px",
                            border: "1px solid #374151",
                            backgroundColor: "#111827",
                            color: "#fff",
                            fontSize: "12px",
                          }}
                        />
                        <Line
                          type="monotone"
                          dataKey="tasks"
                          stroke="#465fff"
                          strokeWidth={3}
                          dot={{ strokeWidth: 2, r: 4 }}
                          activeDot={{ r: 6 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </>
            )}
          </motion.div>
        )}

        {/* PROJECTS TAB */}
        {activeTab === "projects" && (
          <motion.div
            key="projects"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.15 }}
          >
            {/* PROJECT SELECTOR */}
            <div className="mb-6 rounded-2xl border border-gray-200 bg-white p-5 shadow-theme-xs sm:p-6 dark:border-gray-800 dark:bg-white/3">
              <h3 className="mb-4 text-base font-semibold text-gray-800 dark:text-white/90">
                Select a Project to Inspect
              </h3>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
                {projects.length === 0 ? (
                  <div className="col-span-full">
                    <NoData icon={FileText} message="No projects found." />
                  </div>
                ) : (
                  projects.map((proj: any) => {
                    const isSelected = selectedProject === proj._id;
                    return (
                      <button
                        key={proj._id}
                        onClick={() => setSelectedProject(proj._id)}
                        className={`flex items-center justify-between rounded-xl border p-3.5 text-left transition ${
                          isSelected
                            ? "border-brand-500 bg-brand-50/60 shadow-theme-xs dark:bg-brand-500/10"
                            : "border-gray-200 bg-white hover:border-brand-300 dark:border-gray-800 dark:bg-gray-800/40 dark:hover:border-brand-500/50"
                        }`}
                      >
                        <span
                          className={`truncate text-sm font-semibold ${
                            isSelected
                              ? "text-brand-600 dark:text-brand-400"
                              : "text-gray-800 dark:text-gray-200"
                          }`}
                        >
                          {proj.name}
                        </span>
                        <ChevronRight
                          className={`size-4 shrink-0 transition-transform ${
                            isSelected
                              ? "rotate-90 text-brand-500"
                              : "text-gray-400"
                          }`}
                        />
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* PROJECT ANALYTICS METRICS */}
            {selectedProject && (
              <>
                {errorProject ? (
                  <NoData
                    icon={AlertCircle}
                    message="Failed to load project analytics. Try refreshing."
                  />
                ) : !project.healthSummary && !loadingProject ? (
                  <NoData
                    icon={FileText}
                    message="No analytics data calculated for this project yet."
                  />
                ) : (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-6"
                  >
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-6 lg:grid-cols-4">
                      {loadingProject
                        ? [...Array(4)].map((_, i) => <SkeletonStat key={i} />)
                        : [
                            {
                              label: "Total Tasks",
                              value: project.totalTasks ?? 0,
                              icon: FileText,
                              badgeBg: "bg-blue-50 dark:bg-blue-500/10",
                              iconColor: "text-blue-500",
                            },
                            {
                              label: "Completed",
                              value: project.completedTasks ?? 0,
                              icon: CheckCircle,
                              badgeBg: "bg-success-50 dark:bg-success-500/10",
                              iconColor: "text-success-500",
                            },
                            {
                              label: "Avg. Daily Tasks",
                              value: project.avgDailyTasks ?? 0,
                              icon: TrendingUp,
                              badgeBg: "bg-brand-50 dark:bg-brand-500/10",
                              iconColor: "text-brand-500",
                            },
                            {
                              label: "Urgent Bottlenecks",
                              value: project.bottlenecks?.length ?? 0,
                              icon: AlertCircle,
                              badgeBg: "bg-error-50 dark:bg-error-500/10",
                              iconColor: "text-error-500",
                            },
                          ].map((stat, i) => {
                            const Icon = stat.icon;
                            return (
                              <motion.div
                                key={stat.label}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: i * 0.05 }}
                                className="rounded-2xl border border-gray-200 bg-white p-5 shadow-theme-xs sm:p-6 dark:border-gray-800 dark:bg-white/3"
                              >
                                <div className="flex items-center justify-between">
                                  <div>
                                    <p className="text-theme-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
                                      {stat.label}
                                    </p>
                                    <p className="mt-1.5 text-2xl font-bold text-gray-800 sm:text-3xl dark:text-white/90">
                                      {stat.value}
                                    </p>
                                  </div>
                                  <div
                                    className={`flex size-12 items-center justify-center rounded-xl ${stat.badgeBg}`}
                                  >
                                    <Icon className={`size-6 ${stat.iconColor}`} />
                                  </div>
                                </div>
                              </motion.div>
                            );
                          })}
                    </div>

                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                      {/* HEALTH SUMMARY */}
                      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-theme-xs sm:p-6 lg:col-span-2 dark:border-gray-800 dark:bg-white/3">
                        <h3 className="mb-3 flex items-center gap-2 text-base font-semibold text-gray-800 dark:text-white/90">
                          <Activity className="size-4 text-brand-500" />
                          AI Health Summary
                        </h3>
                        <p className="text-theme-sm leading-relaxed text-gray-600 sm:text-base dark:text-gray-300">
                          {loadingProject ? (
                            <SkeletonChart />
                          ) : (
                            project.healthSummary || "No health summary available."
                          )}
                        </p>
                      </div>

                      {/* BOTTLENECKS */}
                      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-theme-xs sm:p-6 dark:border-gray-800 dark:bg-white/3">
                        <h3 className="mb-4 flex items-center gap-2 text-base font-semibold text-gray-800 dark:text-white/90">
                          <AlertCircle className="size-4 text-error-500" />
                          Bottlenecks ({project.bottlenecks?.length ?? 0})
                        </h3>
                        {project.bottlenecks?.length > 0 ? (
                          <div className="space-y-3">
                            {project.bottlenecks.map((b: any, i: number) => (
                              <div
                                key={i}
                                className="rounded-xl border border-error-200 bg-error-50/70 p-3.5 dark:border-error-500/20 dark:bg-error-500/10"
                              >
                                <p className="text-theme-xs font-semibold text-error-700 dark:text-error-400">
                                  {b.issue}
                                </p>
                                <p className="mt-1 text-theme-xs text-error-600 dark:text-error-300/80">
                                  {b.details}
                                </p>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="flex h-36 items-center justify-center text-theme-xs text-gray-400">
                            No bottlenecks identified. Project is running smoothly!
                          </div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                )}
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default AnalyticsPage;

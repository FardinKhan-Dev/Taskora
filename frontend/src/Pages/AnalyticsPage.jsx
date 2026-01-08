import React, { useState } from "react";
import {
  useGetPersonalAnalyticsQuery,
  useTriggerAnalyticsRefreshMutation,
  useGetProjectAnalyticsQuery,
  useTriggerProjectAnalyticsRefreshMutation,
} from "../features/analytics/analyticsApi";
import { useGetProjectsQuery } from "../features/projects/projectsApi";
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { motion, AnimatePresence } from "framer-motion";
import { RefreshCw, Activity, FileText, CheckCircle, TrendingUp, Target, AlertCircle, ChevronRight } from "lucide-react";
import { Button } from "../components/ui/reusableComponents/index";
import MainLayout from "../components/layout/MainLayout";
import toast from "react-hot-toast";

const tabs = [
  { id: "personal", label: "Personal", icon: Activity },
  { id: "projects", label: "Projects", icon: FileText },
];

// SKELETONS
const SkeletonStat = () => (
  <div className="bg-white dark:bg-[#18181b] rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6 animate-pulse">
    <div className="flex justify-between items-center">
      <div className="space-y-2">
        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-24"></div>
        <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-16"></div>
      </div>
      <div className="w-12 h-12 bg-gray-200 dark:bg-gray-700 rounded-lg"></div>
    </div>
  </div>
);

const SkeletonChart = () => (
  <div className="bg-white dark:bg-[#18181b] p-6 rounded-xl border border-gray-200 dark:border-gray-700 shadow animate-pulse">
    <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-48 mb-4"></div>
    <div className="h-64 bg-gray-100 dark:bg-gray-700 rounded"></div>
  </div>
);

const NoData = ({ icon: Icon, message }) => (
  <div className="text-center py-12 text-gray-500 dark:text-gray-400">
    <Icon className="w-12 h-12 mx-auto mb-3 text-gray-300 dark:text-gray-600" />
    <p>{message}</p>
  </div>
);

const AnalyticsPage = () => {
  const [activeTab, setActiveTab] = useState("personal");

  const [selectedProject, setSelectedProject] = useState(null);

  const [lastRefreshed, setLastRefreshed] = useState({ personal: null, project: null });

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
  } = useGetProjectAnalyticsQuery(selectedProject, { skip: !selectedProject });

  const { data: projectsData } = useGetProjectsQuery();
  const projects = projectsData?.data?.projects || [];

  // MUTATIONS
  const [triggerPersonalRefresh, { isLoading: refreshingPersonal }] = useTriggerAnalyticsRefreshMutation();
  const [triggerProjectRefresh] = useTriggerProjectAnalyticsRefreshMutation();

  // DATA
  const personal = personalData?.data?.analytics || {};
  const project = projectData?.data?.analytics || {};

  const priorityData = personal.priorityBreakdown
    ? Object.entries(personal.priorityBreakdown).map(([k, v]) => ({ name: k, value: v }))
    : [];

  const productivityTrend = [
    { month: "Jan", tasks: 120 }, { month: "Feb", tasks: 140 }, { month: "Mar", tasks: 160 },
    { month: "Apr", tasks: 155 }, { month: "May", tasks: 180 }, { month: "Jun", tasks: 195 },
  ];

  // REFRESH HANDLERS
  const handleRefresh = async (type) => {
    const isProject = type === "projects";
    const id = isProject ? selectedProject : undefined;
    const toastId = toast.loading(`Refreshing ${isProject ? "project" : "personal"} analytics...`);
    console.log(isProject);

    try {
      const trigger = isProject ? triggerProjectRefresh : triggerPersonalRefresh;
      await trigger(id).unwrap();
      toast.success("Refreshed!", { id: toastId });
      (isProject ? refetchProject : refetchPersonal)();
      setLastRefreshed(prev => ({ ...prev, [type]: new Date().toLocaleTimeString() }));
    } catch {
      toast.error("Failed to refresh.", { id: toastId });
    }
  };

  // LOADING SCREEN
  if (loadingPersonal && activeTab === "personal") {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50 dark:bg-[#050612]">
        <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  return (
    <MainLayout>
      {/* HEADER */}
      <div className="mb-8 p-6 md:p-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
              <Activity className="w-8 h-8 md:w-10 md:h-10 text-blue-400" />
              Analytics
            </h1>
            <p className="mt-1 text-gray-600 dark:text-gray-400">
              {activeTab === "personal"
                ? "Your productivity insights"
                : `Project: ${projects.find(p => p._id === selectedProject)?.name || "—"}`}
            </p>
          </div>
          <div className="flex flex-col items-end">
            <Button
              onClick={() => handleRefresh(activeTab)}
              disabled={refreshingPersonal || (activeTab === "projects" && !selectedProject)}
              loading={refreshingPersonal || loadingProject}
              className="px-4"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </Button>
            {lastRefreshed[activeTab] && (
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Last: {lastRefreshed[activeTab]}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* TABS */}
      <div className="flex space-x-1 mb-6 bg-gray-100 dark:bg-gray-800 p-1 rounded-lg w-fit">
        {tabs.map(tab => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition ${activeTab === tab.id
                  ? "bg-white dark:bg-[#18181b] text-blue-600 dark:text-blue-400 shadow-sm"
                  : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        {/* PERSONAL TAB */}
        {activeTab === "personal" && (
          <motion.div key="personal" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}>
            {errorPersonal ? (
              <NoData icon={AlertCircle} message="Failed to load analytics. Try refreshing." />
            ) : !personal.totalTasks && !loadingPersonal ? (
              <NoData icon={Activity} message="No analytics yet. Complete tasks to see insights!" />
            ) : (
              <>
                {/* STATS */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
                  {loadingPersonal
                    ? [...Array(4)].map((_, i) => <SkeletonStat key={i} />)
                    : [
                      { label: "Total Tasks", value: personal.totalTasks, icon: FileText, color: "text-blue-600" },
                      { label: "Completed Tasks", value: personal.completedTasks, icon: CheckCircle, color: "text-green-600" },
                      { label: "Avg. Daily", value: personal.avgDailyTasks, icon: TrendingUp, color: "text-orange-600" },
                    ].map((stat, i) => {
                      const Icon = stat.icon;
                      return (
                        <motion.div
                          key={stat.label}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: i * 0.1 }}
                          className="bg-white dark:bg-[#18181b] rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6"
                        >
                          <div className="flex justify-between items-center">
                            <div>
                              <p className="text-sm text-gray-600 dark:text-gray-400">{stat.label}</p>
                              <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">{stat.value ?? 0}</p>
                            </div>
                            <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-700">
                              <Icon className={`w-6 h-6 ${stat.color}`} />
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                </div>

                {/* CHARTS */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                  <div className="bg-white dark:bg-[#18181b] p-6 rounded-xl border border-gray-200 dark:border-gray-700 shadow">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">AI Summary</h3>
                    <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                      {loadingPersonal ? <SkeletonChart /> : (personal.summary || "No summary available.")}
                    </p>
                  </div>

                  <div className="bg-white dark:bg-[#18181b] p-6 rounded-xl border border-gray-200 dark:border-gray-700 shadow">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">Priority Breakdown</h3>
                    {loadingPersonal ? <SkeletonChart /> : (
                      <ResponsiveContainer width="100%" height={250}>
                        <BarChart data={priorityData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                          <XAxis dataKey="name" />
                          <YAxis />
                          <Tooltip />
                          <Bar dataKey="value" fill="#3B82F6" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </div>

                {/* TREND */}
                <div className="bg-white dark:bg-[#18181b] rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">6-Month Trend</h3>
                  {loadingPersonal ? <SkeletonChart /> : (
                    <ResponsiveContainer width="100%" height={300}>
                      <LineChart data={productivityTrend}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                        <XAxis dataKey="month" stroke="#9CA3AF" />
                        <YAxis stroke="#9CA3AF" />
                        <Tooltip />
                        <Line type="monotone" dataKey="tasks" stroke="#3B82F6" strokeWidth={3} />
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
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            {/* PROJECT SELECTOR */}
            <div className="bg-white dark:bg-[#18181b] p-6 rounded-xl border border-gray-200 dark:border-gray-700 mb-8">
              <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">
                Select Project
              </h3>

              <div className="space-y-2">
                {projects.length === 0 ? (
                  <NoData icon={FileText} message="No projects found." />
                ) : (
                  projects.map((proj) => (
                    <button
                      key={proj._id}
                      onClick={() => setSelectedProject(proj._id)}
                      className={`w-full text-left p-4 rounded-lg border transition ${selectedProject === proj._id
                          ? "border-blue-500 bg-blue-50 dark:bg-blue-900/30"
                          : "border-gray-200 dark:border-gray-700 hover:border-blue-300"
                        }`}
                    >
                      <div className="flex justify-between items-center">
                        <p className="font-medium text-gray-900 dark:text-white">
                          {proj.name}
                        </p>
                        <ChevronRight
                          className={`w-5 h-5 text-gray-400 transition ${selectedProject === proj._id ? "rotate-90" : ""
                            }`}
                        />
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>

            {/* PROJECT ANALYTICS */}
            {selectedProject && (
              <>
                {errorProject ? (
                  <NoData
                    icon={AlertCircle}
                    message="Failed to load project analytics. Try refreshing."
                  />
                ) : !project.healthSummary && !loadingProject ? (
                  <NoData icon={FileText} message="No project analytics yet." />
                ) : (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25 }}
                    className="space-y-8"
                  >
                    {/* TOP ANALYTICS STATS */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                      {loadingProject
                        ? [...Array(3)].map((_, i) => <SkeletonStat key={i} />)
                        : [
                          {
                            label: "Total Tasks",
                            value: project.totalTasks ?? 0,
                            icon: FileText,
                            color: "text-blue-600",
                          },
                          {
                            label: "Completed Task",
                            value: project.completedTasks ?? 0,
                            icon: CheckCircle,
                            color: "text-green-600",
                          },
                          {
                            label: "Avg. Daily",
                            value: project.avgDailyTasks ?? 0,
                            icon: TrendingUp,
                            color: "text-green-600",
                          },
                          {
                            label: "Urgent Issues",
                            value: project.bottlenecks?.length ?? 0,
                            icon: AlertCircle,
                            color: "text-red-600",
                          },
                        ].map((stat, i) => {
                          const Icon = stat.icon;
                          return (
                            <motion.div
                              key={i}
                              initial={{ opacity: 0, y: 20 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: i * 0.1 }}
                              className="bg-white dark:bg-[#18181b] rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6"
                            >
                              <div className="flex justify-between items-center">
                                <div>
                                  <p className="text-sm text-gray-600 dark:text-gray-400">
                                    {stat.label}
                                  </p>
                                  <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
                                    {stat.value}
                                  </p>
                                </div>

                                <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-700">
                                  <Icon className={`w-6 h-6 ${stat.color}`} />
                                </div>
                              </div>
                            </motion.div>
                          );
                        })}
                    </div>

                    {/* PROJECT SUMMARY */}
                    <div className="bg-white dark:bg-[#18181b] p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
                        AI Project Summary
                      </h3>
                      <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                        {loadingProject ? <SkeletonChart /> : project.healthSummary}
                      </p>
                    </div>

                    {/* BOTTLENECKS */}
                    {project.bottlenecks?.length > 0 && (
                      <div className="bg-white dark:bg-[#18181b] p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
                        <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">
                          Bottlenecks
                        </h3>

                        <div className="space-y-4">
                          {project.bottlenecks.map((b, i) => (
                            <div
                              key={i}
                              className="p-4 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700"
                            >
                              <div className="flex items-start gap-3">
                                <AlertCircle className="w-5 h-5 text-red-500 mt-1 flex-shrink-0" />
                                <div>
                                  <p className="font-semibold text-red-700 dark:text-red-400">
                                    {b.issue}
                                  </p>
                                  <p className="text-gray-700 dark:text-gray-300 mt-1 leading-relaxed">
                                    {b.details}
                                  </p>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </motion.div>
                )}
              </>
            )}
          </motion.div>

        )}
      </AnimatePresence>
    </MainLayout>
  );
};

export default AnalyticsPage;
import React, { useState } from "react";
import {
  useGetPersonalAnalyticsQuery,
  useTriggerAnalyticsRefreshMutation,
  useGetProjectAnalyticsQuery,
  useTriggerProjectAnalyticsRefreshMutation,
} from "@/features/analytics/analyticsApi";
import { useGetProjectsQuery } from "@/features/projects/projectsApi";
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { motion, AnimatePresence } from "framer-motion";
import { RefreshCw, Activity, FileText, CheckCircle, TrendingUp, AlertCircle, ChevronRight } from "lucide-react";
import PageMeta from "@/components/common/PageMeta";

const tabs = [
  { id: "personal", label: "Personal", icon: Activity },
  { id: "projects", label: "Projects", icon: FileText },
];

// SKELETONS
const SkeletonStat: React.FC = () => (
  <div className="bg-white dark:bg-white/[0.03] rounded-xl shadow-sm border border-gray-200 dark:border-gray-800 p-6 animate-pulse">
    <div className="flex justify-between items-center">
      <div className="space-y-2">
        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-24"></div>
        <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-16"></div>
      </div>
      <div className="w-12 h-12 bg-gray-200 dark:bg-gray-700 rounded-lg"></div>
    </div>
  </div>
);

const SkeletonChart: React.FC = () => (
  <div className="bg-white dark:bg-white/[0.03] p-6 rounded-xl border border-gray-200 dark:border-gray-800 shadow animate-pulse">
    <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-48 mb-4"></div>
    <div className="h-64 bg-gray-100 dark:bg-gray-700 rounded"></div>
  </div>
);

const NoData: React.FC<{ icon: React.ElementType, message: string }> = ({ icon: Icon, message }) => (
  <div className="text-center py-12 text-gray-500 dark:text-gray-400">
    <Icon className="w-12 h-12 mx-auto mb-3 text-gray-300 dark:text-gray-600" />
    <p>{message}</p>
  </div>
);

const AnalyticsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<string>("personal");
  const [selectedProject, setSelectedProject] = useState<string | null>(null);
  const [lastRefreshed, setLastRefreshed] = useState<{ personal: string | null; project: string | null }>({ personal: null, project: null });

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
  } = useGetProjectAnalyticsQuery(selectedProject as string, { skip: !selectedProject });

  const { data: projectsData } = useGetProjectsQuery();
  const projects = projectsData?.data?.projects || [];

  // MUTATIONS
  const [triggerPersonalRefresh, { isLoading: refreshingPersonal }] = useTriggerAnalyticsRefreshMutation();
  const [triggerProjectRefresh] = useTriggerProjectAnalyticsRefreshMutation();

  // DATA
  const personal = personalData?.data || ({} as any);
  const project = projectData?.data || ({} as any);

  const priorityData = personal.priorityBreakdown
    ? Object.entries(personal.priorityBreakdown).map(([k, v]) => ({ name: k, value: v }))
    : [];

  const productivityTrend = [
    { month: "Jan", tasks: 120 }, { month: "Feb", tasks: 140 }, { month: "Mar", tasks: 160 },
    { month: "Apr", tasks: 155 }, { month: "May", tasks: 180 }, { month: "Jun", tasks: 195 },
  ];

  // REFRESH HANDLERS
  const handleRefresh = async (type: string) => {
    const isProject = type === "projects";
    const id = isProject ? selectedProject : undefined;
    
    // In a real app we'd use a toast context or hook here. For simplicity, we just trigger.
    try {
      const trigger = isProject ? triggerProjectRefresh : triggerPersonalRefresh;
      await (trigger as any)(id).unwrap();
      if (isProject) refetchProject();
      else refetchPersonal();
      setLastRefreshed(prev => ({ ...prev, [type]: new Date().toLocaleTimeString() }));
    } catch {
      console.error("Failed to refresh.");
    }
  };

  // LOADING SCREEN
  if (loadingPersonal && activeTab === "personal") {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-100px)]">
        <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="w-12 h-12 border-4 border-brand-500 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  return (
    <>
      <PageMeta title="Analytics | Task Management" description="View detailed productivity analytics" />
      
      {/* HEADER */}
      <div className="mb-8 p-6 md:p-8 bg-white dark:bg-white/[0.03] rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white/90 flex items-center gap-3">
              <Activity className="w-8 h-8 md:w-10 md:h-10 text-brand-500" />
              Analytics
            </h1>
            <p className="mt-2 text-gray-600 dark:text-gray-400">
              {activeTab === "personal"
                ? "Your productivity insights"
                : `Project: ${projects.find((p: any) => p._id === selectedProject)?.name || "—"}`}
            </p>
          </div>
          <div className="flex flex-col items-end">
            <button
              onClick={() => handleRefresh(activeTab)}
              disabled={refreshingPersonal || (activeTab === "projects" && !selectedProject)}
              className="px-4 py-2 bg-brand-500 hover:bg-brand-600 text-white flex items-center gap-2 rounded-xl transition-all shadow-md disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${(refreshingPersonal || loadingProject) ? "animate-spin" : ""}`} />
              Refresh
            </button>
            {lastRefreshed[activeTab as keyof typeof lastRefreshed] && (
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-2 font-medium">
                Last: {lastRefreshed[activeTab as keyof typeof lastRefreshed]}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* TABS */}
      <div className="flex space-x-2 mb-8 bg-gray-100 dark:bg-white/[0.05] p-1.5 rounded-xl w-fit border border-gray-200 dark:border-gray-800">
        {tabs.map(tab => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                  activeTab === tab.id
                  ? "bg-white dark:bg-gray-800 text-brand-500 shadow-sm"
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
                    ? [...Array(3)].map((_, i) => <SkeletonStat key={i} />)
                    : [
                      { label: "Total Tasks", value: personal.totalTasks, icon: FileText, color: "text-blue-500" },
                      { label: "Completed Tasks", value: personal.completedTasks, icon: CheckCircle, color: "text-green-500" },
                      { label: "Avg. Daily", value: personal.avgDailyTasks, icon: TrendingUp, color: "text-brand-500" },
                    ].map((stat, i) => {
                      const Icon = stat.icon;
                      return (
                        <motion.div
                          key={stat.label}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: i * 0.1 }}
                          className="bg-white dark:bg-white/[0.03] rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800 p-6"
                        >
                          <div className="flex justify-between items-center">
                            <div>
                              <p className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">{stat.label}</p>
                              <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">{stat.value ?? 0}</p>
                            </div>
                            <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-white/[0.05]">
                              <Icon className={`w-7 h-7 ${stat.color}`} />
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                </div>

                {/* CHARTS */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                  <div className="bg-white dark:bg-white/[0.03] p-6 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm flex flex-col">
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white/90 mb-4">AI Summary</h3>
                    <div className="flex-1 flex items-center justify-center">
                       {loadingPersonal ? <SkeletonChart /> : (
                         <p className="text-gray-700 dark:text-gray-300 leading-relaxed text-center italic">
                           {personal.summary || "No insights available right now."}
                         </p>
                       )}
                    </div>
                  </div>

                  <div className="bg-white dark:bg-white/[0.03] p-6 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm">
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white/90 mb-4">Priority Breakdown</h3>
                    {loadingPersonal ? <SkeletonChart /> : (
                      <ResponsiveContainer width="100%" height={250}>
                        <BarChart data={priorityData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#374151" vertical={false} />
                          <XAxis dataKey="name" axisLine={false} tickLine={false} stroke="#9ca3af" />
                          <YAxis axisLine={false} tickLine={false} stroke="#9ca3af" />
                          <Tooltip cursor={{ fill: '#374151', opacity: 0.2 }} contentStyle={{ borderRadius: '12px', border: 'none', backgroundColor: '#1f2937', color: '#fff' }} />
                          <Bar dataKey="value" fill="#3B82F6" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </div>

                {/* TREND */}
                <div className="bg-white dark:bg-white/[0.03] rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800 p-6 mb-8">
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white/90 mb-6">6-Month Trend</h3>
                  {loadingPersonal ? <SkeletonChart /> : (
                    <ResponsiveContainer width="100%" height={300}>
                      <LineChart data={productivityTrend}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#374151" vertical={false} />
                        <XAxis dataKey="month" stroke="#9CA3AF" axisLine={false} tickLine={false} />
                        <YAxis stroke="#9CA3AF" axisLine={false} tickLine={false} />
                        <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', backgroundColor: '#1f2937', color: '#fff' }} />
                        <Line type="monotone" dataKey="tasks" stroke="#3B82F6" strokeWidth={4} dot={{ strokeWidth: 2, r: 4 }} activeDot={{ r: 8 }} />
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
            <div className="bg-white dark:bg-white/[0.03] p-6 rounded-2xl border border-gray-200 dark:border-gray-800 mb-8 shadow-sm">
              <h3 className="text-lg font-bold mb-6 text-gray-900 dark:text-white/90">
                Select Project
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {projects.length === 0 ? (
                  <div className="col-span-full">
                    <NoData icon={FileText} message="No projects found." />
                  </div>
                ) : (
                  projects.map((proj: any) => (
                    <button
                      key={proj._id}
                      onClick={() => setSelectedProject(proj._id)}
                      className={`text-left p-4 rounded-xl border transition-all ${selectedProject === proj._id
                          ? "border-brand-500 bg-brand-50 dark:bg-brand-500/10 shadow-md"
                          : "border-gray-200 dark:border-gray-700/50 hover:border-brand-300 dark:hover:border-brand-500/50"
                        }`}
                    >
                      <div className="flex justify-between items-center">
                        <p className={`font-semibold ${selectedProject === proj._id ? "text-brand-700 dark:text-brand-300" : "text-gray-900 dark:text-gray-200"}`}>
                          {proj.name}
                        </p>
                        <ChevronRight
                          className={`w-5 h-5 transition-transform ${selectedProject === proj._id ? "text-brand-500 rotate-90" : "text-gray-400"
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
                    className="space-y-8 pb-8"
                  >
                    {/* TOP ANALYTICS STATS */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                      {loadingProject
                        ? [...Array(4)].map((_, i) => <SkeletonStat key={i} />)
                        : [
                          { label: "Total Tasks", value: project.totalTasks ?? 0, icon: FileText, color: "text-blue-500" },
                          { label: "Completed", value: project.completedTasks ?? 0, icon: CheckCircle, color: "text-green-500" },
                          { label: "Avg. Daily", value: project.avgDailyTasks ?? 0, icon: TrendingUp, color: "text-brand-500" },
                          { label: "Urgent Issues", value: project.bottlenecks?.length ?? 0, icon: AlertCircle, color: "text-red-500" },
                        ].map((stat, i) => {
                          const Icon = stat.icon;
                          return (
                            <motion.div
                              key={i}
                              initial={{ opacity: 0, y: 20 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: i * 0.1 }}
                              className="bg-white dark:bg-white/[0.03] rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800 p-6"
                            >
                              <div className="flex justify-between items-center">
                                <div>
                                  <p className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                    {stat.label}
                                  </p>
                                  <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
                                    {stat.value}
                                  </p>
                                </div>
                                <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-white/[0.05]">
                                  <Icon className={`w-7 h-7 ${stat.color}`} />
                                </div>
                              </div>
                            </motion.div>
                          );
                        })}
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                       {/* PROJECT SUMMARY */}
                      <div className="lg:col-span-2 bg-white dark:bg-white/[0.03] p-8 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white/90 mb-4 flex items-center gap-2">
                           <Activity className="w-5 h-5 text-brand-500" />
                           AI Health Summary
                        </h3>
                        <p className="text-gray-700 dark:text-gray-300 leading-relaxed text-lg">
                          {loadingProject ? <SkeletonChart /> : project.healthSummary}
                        </p>
                      </div>

                      {/* BOTTLENECKS */}
                      <div className="bg-white dark:bg-white/[0.03] p-8 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800">
                         <h3 className="text-lg font-bold mb-6 text-gray-900 dark:text-white/90 flex items-center gap-2">
                           <AlertCircle className="w-5 h-5 text-red-500" />
                           Bottlenecks
                         </h3>
                         {project.bottlenecks?.length > 0 ? (
                           <div className="space-y-4">
                             {project.bottlenecks.map((b: any, i: number) => (
                               <div
                                 key={i}
                                 className="p-4 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30"
                               >
                                 <p className="font-bold text-red-700 dark:text-red-400 mb-1">
                                   {b.issue}
                                 </p>
                                 <p className="text-sm text-red-600/80 dark:text-red-300/80 leading-relaxed">
                                   {b.details}
                                 </p>
                               </div>
                             ))}
                           </div>
                         ) : (
                           <div className="h-full flex items-center justify-center text-gray-500 py-10">
                              No bottlenecks found!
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

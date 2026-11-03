import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  Star,
  ClipboardList,
  CheckCircle,
  Clock,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Calendar as CalendarIcon,
  ArrowRightCircle,
  Users,
} from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { DayPicker } from "react-day-picker";
import "react-day-picker/dist/style.css";
import { useGetPersonalAnalyticsQuery } from "@/features/analytics/analyticsApi";
import { useGetProjectsQuery } from "@/features/projects/projectsApi";
import { useGetTasksQuery } from "@/features/tasks/tasksApi";
import ProjectCommentSection from '@/components/projects/ProjectCommentSection';
import PageMeta from "@/components/common/PageMeta";

/* ---------------------------
  Small UI helpers/skeletons
   --------------------------*/

const ChartSkeleton = () => (
  <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700 animate-pulse h-72" />
);

const TaskSkeleton = () => (
  <div className="bg-white dark:bg-gray-800 rounded-xl p-4 mb-4 border border-gray-200 dark:border-gray-700 animate-pulse h-16" />
);

const ProjectSkeleton = () => (
  <div className="bg-white dark:bg-gray-800 rounded-xl p-4 mb-4 border border-gray-200 dark:border-gray-700 animate-pulse h-16" />
);

const STATUS_CONFIG: Record<string, { icon: React.ElementType, color: string }> = {
  'todo': { icon: Clock, color: 'gray' },
  'in_progress': { icon: AlertCircle, color: 'yellow' },
  'completed': { icon: CheckCircle2, color: 'green' },
  'cancelled': { icon: XCircle, color: 'red' },
};

const DashboardPage: React.FC = () => {
  const { data: personalData, isLoading: loadingPersonal } = useGetPersonalAnalyticsQuery();
  const { data: projectsData, isLoading: loadingProjects } = useGetProjectsQuery();
  const { data: tasksData, isLoading: loadingTasks } = useGetTasksQuery();

  const personal = personalData?.data || ({} as any);
  const projects = projectsData?.data?.projects || [];
  const tasks = tasksData?.data?.tasks || [];

  const navigate = useNavigate();
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [selectedDay, setSelectedDay] = useState<Date | undefined>(new Date());

  const sortedProjects = [...projects].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  const activeProjectId = selectedProjectId || (sortedProjects[0]?._id ?? "");

  const chartData = useMemo(() => {
    if (personal.monthlyTrend && Array.isArray(personal.monthlyTrend)) {
      return personal.monthlyTrend.map((m: any) => ({
        month: m.month,
        completed: m.completed || 0,
        created: m.created || 0,
      }));
    }
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const byMonth = months.map((m) => ({ month: m, completed: 0, created: 0 }));
    tasks.forEach((t) => {
      const d = t.dueDate ? new Date(t.dueDate) : null;
      if (!d) return;
      const idx = d.getMonth();
      if (t.status === "completed") byMonth[idx].completed += 1;
      byMonth[idx].created += 1;
    });
    return byMonth;
  }, [personal, tasks]);

  const tasksDueOnSelectedDay = useMemo(() => {
    if (!selectedDay) return [];
    const s = new Date(selectedDay).setHours(0, 0, 0, 0);
    return tasks.filter((t) => {
      if (!t.dueDate) return false;
      const d = new Date(t.dueDate).setHours(0, 0, 0, 0);
      return d === s;
    });
  }, [selectedDay, tasks]);

  return (
    <>
      <PageMeta title="Dashboard | Task Management" description="Your personal dashboard" />
      
      {/* MAIN GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* LEFT COLUMN */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* STAT CARDS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
            {[
              { label: "Total Tasks", value: tasks.length, color: "from-blue-600 to-indigo-600", icon: Star },
              { label: "Active Projects", value: projects.length, color: "from-cyan-500 to-blue-400", icon: ClipboardList },
              { label: "Completed", value: tasks.filter(t => t.status === "completed").length, color: "from-orange-400 to-pink-500", icon: CheckCircle }
            ].map((card, idx) => {
              const Icon = card.icon;
              return (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white dark:bg-white/[0.03] text-gray-900 dark:text-white p-6 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-sm text-gray-500 font-semibold dark:text-gray-400">{card.label}</p>
                      <p className="text-3xl font-semibold mt-1">{card.value}</p>
                    </div>
                    <div className={`p-3 rounded-xl bg-gradient-to-br ${card.color}`}>
                      <Icon className="w-6 h-6 text-white" />
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* CHART CARD */}
          <div className="bg-white dark:bg-white/[0.03] p-6 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold text-gray-800 dark:text-white/90">Task Trend</h2>
            </div>
            {loadingPersonal && chartData.length === 0 ? (
              <ChartSkeleton />
            ) : (
              <ResponsiveContainer width="100%" height={340}>
                <LineChart data={chartData}>
                  <CartesianGrid stroke="#374151" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="month" stroke="#6b7280" axisLine={false} tickLine={false} />
                  <YAxis stroke="#6b7280" axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#1f2937', borderColor: '#374151', color: '#f9fafb' }}
                    itemStyle={{ color: '#e5e7eb' }}
                  />
                  <Line type="monotone" dataKey="completed" stroke="#3b82f6" strokeWidth={3} dot={{ r: 4, strokeWidth: 2 }} />
                  <Line type="monotone" dataKey="created" stroke="#8b5cf6" strokeWidth={3} dot={{ r: 4, strokeWidth: 2 }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* TASK & PROJECT LISTS ROW */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-white/[0.03] p-6 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm">
              <h3 className="text-lg font-semibold mb-4 text-gray-800 dark:text-white/90">Recent Tasks</h3>
              {loadingTasks ? (
                <><TaskSkeleton /><TaskSkeleton /></>
              ) : tasks.length === 0 ? (
                <div className="text-gray-500 text-sm py-4">No tasks yet.</div>
              ) : (
                tasks.slice(0, 4).map((t) => {
                  const status = STATUS_CONFIG[t.status || 'todo'] || STATUS_CONFIG['todo'];
                  const Icon = status.icon;
                  return (
                    <div key={t._id} className="flex items-center gap-3 p-3 mb-3 rounded-xl bg-gray-50 dark:bg-white/[0.02] border border-gray-100 dark:border-gray-800/50">
                      <Icon className={`w-5 h-5 text-${status.color}-500`} />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-gray-800 dark:text-gray-200 truncate">{t.title}</p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="bg-white dark:bg-white/[0.03] p-6 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm">
              <h3 className="text-lg font-semibold mb-4 text-gray-800 dark:text-white/90">Recent Projects</h3>
              {loadingProjects ? (
                <><ProjectSkeleton /><ProjectSkeleton /></>
              ) : projects.length === 0 ? (
                <div className="text-gray-500 text-sm py-4">No projects yet.</div>
              ) : (
                projects.slice(0, 4).map((p) => (
                  <div 
                    key={p._id} 
                    onClick={() => navigate(`/projects/${p._id}`)}
                    className="flex items-center justify-between p-3 mb-3 rounded-xl bg-gray-50 dark:bg-white/[0.02] border border-gray-100 dark:border-gray-800/50 cursor-pointer hover:bg-gray-100 dark:hover:bg-white/[0.04] transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-800 dark:text-gray-200 truncate">{p.name}</p>
                      <div className="flex items-center gap-1 text-xs text-gray-500 mt-1">
                        <Users className="w-3 h-3" /> {p.members?.length || 0}
                      </div>
                    </div>
                    <ArrowRightCircle className="w-4 h-4 text-gray-400" />
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* RIGHT SIDEBAR */}
        <aside className="space-y-6">
          {/* CALENDAR */}
          <div className="bg-white dark:bg-white/[0.03] p-6 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-semibold flex items-center gap-2 text-gray-800 dark:text-white/90">
                <CalendarIcon className="w-4 h-4" /> Calendar
              </h3>
            </div>
            <div className="flex justify-center">
              <DayPicker
                mode="single"
                selected={selectedDay}
                onSelect={setSelectedDay}
                modifiersClassNames={{
                  selected: "bg-brand-500 text-white rounded-full",
                  today: "text-brand-500 font-bold",
                }}
                className="text-sm"
              />
            </div>
            <div className="mt-6">
              <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
                Due on {selectedDay?.toLocaleDateString() || "Selected Day"}
              </h4>
              {tasksDueOnSelectedDay.length === 0 ? (
                <p className="text-sm text-gray-400">No tasks due today.</p>
              ) : (
                <div className="space-y-2">
                  {tasksDueOnSelectedDay.map((t) => (
                    <div key={t._id} className="p-3 rounded-lg bg-gray-50 dark:bg-white/[0.02] border border-gray-100 dark:border-gray-800/50">
                      <p className="text-sm font-medium text-gray-800 dark:text-gray-200 truncate">{t.title}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* PROJECT MESSAGES SHORTCUT */}
          <div className="bg-white dark:bg-white/[0.03] p-6 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm flex flex-col h-[400px]">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-semibold text-gray-800 dark:text-white/90">Discussions</h3>
              <select
                value={activeProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                className="text-xs bg-gray-50 dark:bg-white/[0.02] border border-gray-200 dark:border-gray-700 rounded-lg px-2 py-1 text-gray-800 dark:text-gray-200 outline-none"
              >
                {projects.map((p) => (
                  <option key={p._id} value={p._id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div className="flex-1 overflow-hidden">
               {activeProjectId ? (
                  <ProjectCommentSection projectId={activeProjectId} disableAutoScroll={true} />
               ) : (
                 <div className="h-full flex items-center justify-center text-gray-400 text-sm">Select a project</div>
               )}
            </div>
          </div>
        </aside>
      </div>
    </>
  );
};

export default DashboardPage;

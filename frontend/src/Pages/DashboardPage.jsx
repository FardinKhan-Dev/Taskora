import React, { useMemo, useState } from "react";
import MainLayout from "../components/layout/MainLayout";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  Star,
  ClipboardList,
  CheckCircle,
  Users,
  Clock,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Send,
  Calendar as CalendarIcon,
  ArrowRightCircle,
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
import {
  useGetPersonalAnalyticsQuery,
} from "../features/analytics/analyticsApi";
import { useGetProjectsQuery } from "../features/projects/projectsApi";
import { useGetTasksQuery } from "../features/tasks/tasksApi";
import ProjectCommentSection from '../components/projects/ProjectCommentSection';
import { Button, Input, Textarea } from "../components/ui/reusableComponents/index";

/* ---------------------------
  Small UI helpers/skeletons
   --------------------------*/
const StatCardSkeleton = () => (
  <div className="bg-[#F9FAFB] rounded-2xl p-6 border border-gray-300 animate-pulse">
    <div className="h-4 w-32 bg-gray-300 rounded mb-4" />
    <div className="h-8 w-20 bg-gray-300 rounded" />
  </div>
);

const ChartSkeleton = () => (
  <div className="bg-[#F9FAFB] rounded-2xl p-6 border border-gray-300 animate-pulse h-72" />
);

const TaskSkeleton = () => (
  <div className="bg-[#F9FAFB] rounded-xl p-4 mb-4 border border-gray-300 animate-pulse" />
);

const ProjectSkeleton = () => (
  <div className="bg-[#F9FAFB] rounded-xl p-4 mb-4 border border-gray-300 animate-pulse" />
);

const STATUS_CONFIG = {
  'To Do': { icon: Clock, color: 'gray' },
  'In Progress': { icon: AlertCircle, color: 'yellow' },
  'Done': { icon: CheckCircle2, color: 'green' },
  'Blocked': { icon: XCircle, color: 'red' },
};

const DashboardPage = () => {
  const { data: personalData, isLoading: loadingPersonal } = useGetPersonalAnalyticsQuery();
  const { data: projectsData, isLoading: loadingProjects } = useGetProjectsQuery();
  const { data: tasksData, isLoading: loadingTasks, refetch: refetchTasks } = useGetTasksQuery();

  const personal = personalData?.data?.analytics || {};
  const projects = projectsData?.data?.projects || [];
  const tasks = tasksData?.data?.tasks || [];

  const navigate = useNavigate()

  const [selectedProjectId, setSelectedProjectId] = useState(null);

  const sortedProjects = [...projects].sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  );
  const activeProjectId = selectedProjectId || sortedProjects[0]?._id;

  const chartData = useMemo(() => {
    if (personal.monthlyTrend && Array.isArray(personal.monthlyTrend)) {
      return personal.monthlyTrend.map((m) => ({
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
      if (t.status === "Done" || t.completed) byMonth[idx].completed += 1;
      byMonth[idx].created += 1;
    });
    return byMonth;
  }, [personal, tasks]);

  const [selectedDay, setSelectedDay] = useState(new Date());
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
    <MainLayout>

      {/* MAIN GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* LEFT COLUMN (stat cards + chart + tasks) */}
        <div className="lg:col-span-2 space-y-8">

          {/* STAT CARDS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
            {[
              {
                label: "Total Tasks",
                value: tasks.length ?? 0,
                color: "from-blue-600 to-indigo-600",
                icon: Star
              },
              {
                label: "Active Projects",
                value: projects.length,
                color: "from-cyan-500 to-blue-400",
                icon: ClipboardList
              },
              {
                label: "Completed",
                value: tasks.filter(t => t.status === "Done").length,
                color: "from-orange-400 to-pink-500",
                icon: CheckCircle
              }
            ].map((card, idx) => {
              const Icon = card.icon;
              return (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-[#F9FAFB] dark:bg-[#18181b] text-gray-900 dark:text-white 
                  p-6 rounded-2xl border border-gray-300 dark:border-gray-700 shadow-sm"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-sm text-black font-semibold dark:text-gray-400">{card.label}</p>
                      <p className="text-3xl font-semibold mt-1">{card.value}</p>
                      <p className="text-xs text-gray-600 mt-2">this month</p>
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
          <div className="bg-[#F9FAFB] dark:bg-[#18181b] p-6 rounded-2xl border border-gray-300 dark:border-gray-800">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold">Task Done</h2>
              <div className="flex gap-4 text-sm">
                <button className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">Daily</button>
                <button className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">Weekly</button>
                <button className="text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-400 pb-1">Monthly</button>
              </div>
            </div>

            {loadingPersonal && chartData.length === 0 ? (
              <ChartSkeleton />
            ) : (
              <ResponsiveContainer width="100%" height={340}>
                <LineChart data={chartData}>
                  <CartesianGrid stroke="#374151" strokeDasharray="3 3" />
                  <XAxis dataKey="month" stroke="#6b7280" />
                  <YAxis stroke="#6b7280" />
                  <Tooltip />
                  <Line type="monotone" dataKey="completed" stroke="#3b82f6" strokeWidth={3} dot={{ r: 2 }} />
                  <Line type="monotone" dataKey="created" stroke="#8b5cf6" strokeWidth={3} dot={{ r: 2 }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* TASK LIST */}
          <div className="bg-[#F9FAFB] dark:bg-[#18181b] p-6 rounded-2xl border border-gray-300 dark:border-gray-800">
            <h3 className="text-lg font-semibold mb-4">Recent Personal Tasks</h3>

            {loadingTasks ? (
              <>
                <TaskSkeleton />
                <TaskSkeleton />
              </>
            ) : tasks.length === 0 ? (
              <div className="text-gray-500 p-6">No tasks yet.</div>
            ) : (
              tasks.slice(0, 3).map((t) => {
                const status = STATUS_CONFIG[t.status] || STATUS_CONFIG['To Do'];
                const Icon = status.icon;
                const progress = t.progress ?? (t.status === "In Progress" ? 50 : (t.status === "Done" ? 100 : 0));
                return (
                  <div key={t._id} className="flex justify-between items-center bg-[#F9FAFB] dark:bg-[#10121b] p-4 rounded-xl mb-4 border border-gray-300 dark:border-gray-700">
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="flex-shrink-0">
                        <Icon className={`w-5 h-5 text-${status.color}-600`} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{t.title}</p>
                      </div>
                    </div>

                    <div className="flex flex-col items-end">
                      <p className="text-xs text-gray-500 dark:text-gray-400">{progress}% complete</p>
                      <div className="w-28 h-2 bg-gray-300 dark:bg-gray-700 rounded-full overflow-hidden mt-1">
                        <div className="h-full bg-blue-500 rounded-full" style={{ width: `${progress}%` }} />
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
          {/* PROJECT LIST */}
          <div className="bg-[#F9FAFB] dark:bg-[#18181b] p-6 rounded-2xl border border-gray-300 dark:border-gray-800">
            <h3 className="text-lg font-semibold mb-4">Recent Projects</h3>

            {loadingProjects ? (
              <>
                <ProjectSkeleton />
                <ProjectSkeleton />
              </>
            ) : projects.length === 0 ? (
              <div className="text-gray-500 p-6">No Projects yet.</div>
            ) : (
              projects.slice(0, 3).map((p) => {
                return (
                  <div key={p._id} className="flex justify-between items-center cursor-pointer bg-[#F9FAFB] dark:bg-[#10121b] p-4 rounded-xl mb-4 border border-gray-300 dark:border-gray-700"
                    onClick={() => navigate(`/projects/${p._id}`)}
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="min-w-0">
                        <h3 className="text-md font-medium truncate">{p.name}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2">
                          {p.description || 'No description'}
                        </p>
                        <div className="flex items-center gap-1">
                          <Users className="w-4 h-4" />
                          <span className="text-[14px]">{p.membersCount || 0}</span>
                        </div>
                      </div>
                    </div>
                    <div>
                      <ArrowRightCircle />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* RIGHT SIDEBAR */}
        <aside className="space-y-6">

          {/* CALENDAR */}
          <div className="bg-[#F9FAFB] dark:bg-[#18181b] p-6 rounded-2xl border border-gray-300 dark:border-gray-800">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-semibold flex items-center gap-2">
                <CalendarIcon className="w-4 h-4" /> Calendar
              </h3>
              <p className="text-xs text-gray-500">{tasksDueOnSelectedDay.length} tasks</p>
            </div>

            <DayPicker
              mode="single"
              selected={selectedDay}
              onSelect={setSelectedDay}
              modifiersClassNames={{
                selected: "bg-blue-600 text-white rounded-full",
              }}
              className="rounded-lg bg-transparent p-2"
            />
            <div className="mt-4">
                <h4 className="text-sm text-gray-200 mb-2">Tasks on {selectedDay.toLocaleDateString()}</h4>
                {tasksDueOnSelectedDay.length === 0 ? (
                  <p className="text-xs text-gray-400">No tasks due on this day.</p>
                ) : (
                  tasksDueOnSelectedDay.map((t) => (
                    <div key={t._id} className="flex items-center justify-between dark:bg-[#0f1116] p-3 rounded-lg mb-2 border border-gray-700">
                      <div className="min-w-0">
                        <p className="text-sm font-medium darktext-white truncate">{t.title || t.name}</p>
                        <p className="text-xs text-gray-400">{t.status || "To Do"}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
          </div>

          {/* MESSAGES */}
          <div className="bg-[#F9FAFB] dark:bg-[#18181b] flex flex-col h-[580px] p-6 rounded-2xl border border-gray-300 dark:border-gray-800">
 
            <div className="flex justify-end items-center mb-4">
              <select
                value={activeProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                className="text-xs bg-[#F9FAFB] dark:bg-[#10121b] border border-gray-300 dark:border-gray-700 px-2 py-2 rounded-lg"
              >
                {projects.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex-1 min-h-0 overflow-hidden">
              <ProjectCommentSection projectId={activeProjectId} disableAutoScroll={true} />
            </div>
          </div>

          {/* NEW TASK */}
          <div className="bg-[#F9FAFB] dark:bg-[#18181b] p-6 rounded-2xl border border-gray-300 dark:border-gray-800">
            <h3 className="font-semibold mb-3">Create New Task</h3>
            <Button
              className="px-3 py-1 text-xs bg-blue-600 hover:bg-blue-700 text-white"
              onClick={() => { }}
            >
              <Send className="w-3 h-3 mr-1" /> Create
            </Button>
          </div>
        </aside>
      </div>
    </MainLayout>
  );

};

export default DashboardPage;

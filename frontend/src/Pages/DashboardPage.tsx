import React, { useMemo, useState } from "react";
import type { ApexOptions } from "apexcharts";
import Chart from "react-apexcharts";
import { DayPicker } from "react-day-picker";
import "react-day-picker/dist/style.css";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Calendar as CalendarIcon,
  CheckCircle2,
  ClipboardList,
  FolderKanban,
  MessageSquare,
  Users,
} from "lucide-react";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import PageMeta from "@/components/common/PageMeta";
import ProjectCommentSection from "@/components/projects/ProjectCommentSection";
import Badge from "@/components/ui/badge/Badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useGetPersonalAnalyticsQuery } from "@/features/analytics/analyticsApi";
import { useGetProjectsQuery } from "@/features/projects/projectsApi";
import { useGetTasksQuery } from "@/features/tasks/tasksApi";
import type { Task, TaskPriority, TaskStatus } from "@/types";

type BadgeColor =
  | "primary"
  | "success"
  | "error"
  | "warning"
  | "info"
  | "light"
  | "dark";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const STATUS_BADGE_MAP: Record<TaskStatus, { label: string; color: BadgeColor }> = {
  todo: { label: "To Do", color: "light" },
  "To Do": { label: "To Do", color: "light" },
  in_progress: { label: "In Progress", color: "warning" },
  "In Progress": { label: "In Progress", color: "warning" },
  Review: { label: "Review", color: "info" },
  completed: { label: "Completed", color: "success" },
  Done: { label: "Done", color: "success" },
  cancelled: { label: "Cancelled", color: "error" },
  Blocked: { label: "Blocked", color: "error" },
};

const PRIORITY_BADGE_MAP: Record<
  TaskPriority,
  { label: string; color: BadgeColor }
> = {
  low: { label: "Low", color: "light" },
  Low: { label: "Low", color: "light" },
  medium: { label: "Medium", color: "info" },
  Medium: { label: "Medium", color: "info" },
  high: { label: "High", color: "warning" },
  High: { label: "High", color: "warning" },
  urgent: { label: "Urgent", color: "error" },
  Urgent: { label: "Urgent", color: "error" },
};

const isCompletedStatus = (status?: TaskStatus): boolean =>
  status === "completed" || status === "Done";

const isInProgressStatus = (status?: TaskStatus): boolean =>
  status === "in_progress" || status === "In Progress" || status === "Review";

const SkeletonBlock = ({ className }: { className: string }) => (
  <div
    className={`animate-pulse rounded-xl bg-gray-100 dark:bg-white/5 ${className}`}
  />
);

const formatShortDate = (iso?: string): string => {
  if (!iso) return "No due date";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "No due date";
  return parsed.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
};

const DashboardPage: React.FC = () => {
  const { data: personalData, isLoading: loadingPersonal } =
    useGetPersonalAnalyticsQuery();
  const { data: projectsData, isLoading: loadingProjects } =
    useGetProjectsQuery();
  const { data: tasksData, isLoading: loadingTasks } = useGetTasksQuery();

  const navigate = useNavigate();
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(
    null,
  );
  const [selectedDay, setSelectedDay] = useState<Date | undefined>(new Date());

  const personal = ((personalData?.data as { analytics?: unknown } | undefined)
    ?.analytics ??
    personalData?.data ??
    {}) as {
    monthlyTrend?: Array<{
      month?: string;
      completed?: number;
      created?: number;
    }>;
    trends?: Array<{ period?: string; completed?: number; created?: number }>;
  };
  const projects = projectsData?.data?.projects ?? [];
  const tasks: Task[] = tasksData?.data?.tasks ?? [];

  const sortedProjects = useMemo(
    () =>
      [...projects].sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      ),
    [projects],
  );

  const activeProjectId = selectedProjectId || (sortedProjects[0]?._id ?? "");

  const taskStats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((t) => isCompletedStatus(t.status)).length;
    const inProgress = tasks.filter((t) => isInProgressStatus(t.status)).length;
    const todo = Math.max(total - completed - inProgress, 0);
    const completionRate =
      total > 0 ? Math.round((completed / total) * 100) : 0;

    return { total, completed, inProgress, todo, completionRate };
  }, [tasks]);

  const chartData = useMemo(() => {
    if (Array.isArray(personal.monthlyTrend) && personal.monthlyTrend.length) {
      return personal.monthlyTrend.map((m) => ({
        month: m.month ?? "",
        completed: m.completed ?? 0,
        created: m.created ?? 0,
      }));
    }

    if (Array.isArray(personal.trends) && personal.trends.length) {
      return personal.trends.map((m) => ({
        month: m.period ?? "",
        completed: m.completed ?? 0,
        created: m.created ?? 0,
      }));
    }

    const byMonth = MONTHS.map((month) => ({
      month,
      completed: 0,
      created: 0,
    }));

    tasks.forEach((task) => {
      const dateStr = task.dueDate || task.createdAt;
      if (!dateStr) return;
      const d = new Date(dateStr);
      if (Number.isNaN(d.getTime())) return;
      const idx = d.getMonth();
      if (isCompletedStatus(task.status)) byMonth[idx].completed += 1;
      byMonth[idx].created += 1;
    });

    return byMonth;
  }, [personal.monthlyTrend, personal.trends, tasks]);

  const tasksDueOnSelectedDay = useMemo(() => {
    if (!selectedDay) return [];
    const targetDay = new Date(selectedDay).setHours(0, 0, 0, 0);
    return tasks.filter((t) => {
      if (!t.dueDate) return false;
      return new Date(t.dueDate).setHours(0, 0, 0, 0) === targetDay;
    });
  }, [selectedDay, tasks]);

  const barChartOptions: ApexOptions = useMemo(
    () => ({
      colors: ["#465fff", "#9cb9ff"],
      chart: {
        fontFamily: "Outfit, sans-serif",
        type: "bar",
        height: 230,
        toolbar: { show: false },
      },
      plotOptions: {
        bar: {
          horizontal: false,
          columnWidth: "45%",
          borderRadius: 5,
          borderRadiusApplication: "end",
        },
      },
      dataLabels: { enabled: false },
      stroke: { show: true, width: 3, colors: ["transparent"] },
      xaxis: {
        categories: chartData.map((item) => item.month),
        axisBorder: { show: false },
        axisTicks: { show: false },
        labels: { style: { colors: "#6B7280", fontSize: "12px" } },
      },
      yaxis: {
        labels: { style: { colors: "#6B7280", fontSize: "12px" } },
      },
      legend: {
        show: true,
        position: "top",
        horizontalAlign: "left",
        fontFamily: "Outfit, sans-serif",
        labels: { colors: "#6B7280" },
      },
      grid: {
        borderColor: "rgba(156, 163, 175, 0.2)",
        yaxis: { lines: { show: true } },
      },
      fill: { opacity: 1 },
      tooltip: {
        y: { formatter: (val: number) => `${val} tasks` },
      },
    }),
    [chartData],
  );

  const barChartSeries = useMemo(
    () => [
      { name: "Created", data: chartData.map((d) => d.created) },
      { name: "Completed", data: chartData.map((d) => d.completed) },
    ],
    [chartData],
  );

  const radialOptions: ApexOptions = useMemo(
    () => ({
      colors: ["#465FFF"],
      chart: {
        fontFamily: "Outfit, sans-serif",
        type: "radialBar",
        height: 300,
        sparkline: { enabled: true },
      },
      plotOptions: {
        radialBar: {
          startAngle: -90,
          endAngle: 90,
          hollow: { size: "78%" },
          track: {
            background: "rgba(156, 163, 175, 0.2)",
            strokeWidth: "100%",
            margin: 5,
          },
          dataLabels: {
            name: { show: false },
            value: {
              fontSize: "34px",
              fontWeight: "600",
              offsetY: -30,
              color: "#465FFF",
              formatter: (val: number) => `${val}%`,
            },
          },
        },
      },
      fill: { type: "solid", colors: ["#465FFF"] },
      stroke: { lineCap: "round" },
      labels: ["Completion"],
    }),
    [],
  );

  const metrics = [
    {
      label: "Total Tasks",
      value: taskStats.total,
      badge: `${taskStats.todo} pending`,
      badgeColor: "primary" as BadgeColor,
      icon: ClipboardList,
    },
    {
      label: "Active Projects",
      value: projects.length,
      badge: `${sortedProjects.reduce((sum, p) => sum + (p.members?.length || 0), 0)} members`,
      badgeColor: "info" as BadgeColor,
      icon: FolderKanban,
    },
    {
      label: "Completed",
      value: taskStats.completed,
      badge: `${taskStats.completionRate}% rate`,
      badgeColor: "success" as BadgeColor,
      icon: CheckCircle2,
    },
  ];

  return (
    <>
      <PageMeta
        title="Dashboard | Taskora"
        description="Your personal task and project workspace overview"
      />
      <PageBreadcrumb pageTitle="Dashboard" />

      <div className="grid grid-cols-12 gap-4 md:gap-6">
        {/* TOP ROW: KPI METRIC CARDS (FLEX) */}
        <div className="col-span-12 flex flex-wrap gap-4 md:gap-6">
          {metrics.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className="flex min-w-0 basis-full grow items-center justify-between gap-3 rounded-2xl border border-gray-200 bg-white px-4 py-3 sm:basis-[calc(50%-0.5rem)] md:basis-0 md:flex-1 dark:border-gray-800 dark:bg-white/3"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gray-100 dark:bg-gray-800">
                    <Icon className="size-4 text-gray-800 dark:text-white/90" />
                  </div>
                  <span className="truncate text-sm font-medium text-gray-600 dark:text-gray-300">
                    {card.label}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <h4 className="text-lg font-bold text-gray-800 dark:text-white/90">
                    {card.value}
                  </h4>
                  <Badge size="sm" color={card.badgeColor}>
                    {card.badge}
                  </Badge>
                </div>
              </div>
            );
          })}
        </div>

        {/* SECOND ROW LEFT: COMPLETION PROGRESS */}
        <div className="col-span-12 min-w-0 xl:col-span-5">
          <div className="flex h-full flex-col justify-between rounded-2xl border border-gray-200 bg-gray-100 dark:border-gray-800 dark:bg-white/3">
            <div className="rounded-2xl bg-white px-4 pt-5 pb-6 shadow-default sm:px-6 sm:pt-6 dark:bg-gray-900">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">
                    Completion Progress
                  </h3>
                  <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">
                    Overall completion across your workspace
                  </p>
                </div>
                <Badge size="sm" color="primary">
                  {taskStats.total} tasks
                </Badge>
              </div>

              <div className="relative mt-2">
                <div className="max-h-48 overflow-hidden">
                  <Chart
                    options={radialOptions}
                    series={[taskStats.completionRate]}
                    type="radialBar"
                    height={300}
                  />
                </div>
                <span className="absolute bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-success-50 px-3 py-1 text-xs font-medium text-success-600 dark:bg-success-500/15 dark:text-success-500">
                  {taskStats.completed} of {taskStats.total} done
                </span>
              </div>

              <p className="mx-auto mt-4 max-w-xs text-center text-sm text-gray-500 dark:text-gray-400">
                {taskStats.inProgress > 0
                  ? `${taskStats.inProgress} task(s) currently in progress across your projects.`
                  : "All caught up. Create a new task or review project boards."}
              </p>
            </div>

            <div className="flex items-center justify-center gap-4 px-4 py-4 sm:gap-8 sm:px-6 sm:py-5">
              <div>
                <p className="mb-1 text-center text-theme-xs text-gray-500 sm:text-sm dark:text-gray-400">
                  To Do
                </p>
                <p className="text-center text-base font-semibold text-gray-800 sm:text-lg dark:text-white/90">
                  {taskStats.todo}
                </p>
              </div>

              <div className="h-7 w-px bg-gray-200 dark:bg-gray-800" />

              <div>
                <p className="mb-1 text-center text-theme-xs text-gray-500 sm:text-sm dark:text-gray-400">
                  In Progress
                </p>
                <p className="text-center text-base font-semibold text-gray-800 sm:text-lg dark:text-white/90">
                  {taskStats.inProgress}
                </p>
              </div>

              <div className="h-7 w-px bg-gray-200 dark:bg-gray-800" />

              <div>
                <p className="mb-1 text-center text-theme-xs text-gray-500 sm:text-sm dark:text-gray-400">
                  Completed
                </p>
                <p className="text-center text-base font-semibold text-gray-800 sm:text-lg dark:text-white/90">
                  {taskStats.completed}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* SECOND ROW RIGHT: TODAY'S SCHEDULE & CALENDAR */}
        <div className="col-span-12 min-w-0 xl:col-span-7">
          <div className="flex h-full flex-col rounded-2xl border border-gray-200 bg-white p-4 sm:p-6 dark:border-gray-800 dark:bg-white/3">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <CalendarIcon className="size-5 shrink-0 text-brand-500" />
                <h3 className="truncate text-lg font-semibold text-gray-800 dark:text-white/90">
                  Schedule
                </h3>
              </div>
              <Badge size="sm" color={tasksDueOnSelectedDay.length > 0 ? "primary" : "light"}>
                {tasksDueOnSelectedDay.length} due
              </Badge>
            </div>

            <div className="grid flex-1 grid-cols-1 gap-5 md:grid-cols-2">
              <div className="flex min-w-0 flex-col">
                <h4 className="mb-3 text-xs font-semibold tracking-wider text-gray-500 uppercase dark:text-gray-400">
                  {selectedDay?.toDateString() === new Date().toDateString()
                    ? "Due Today"
                    : `Due on ${selectedDay?.toLocaleDateString() || "Selected Day"}`}
                </h4>
                {tasksDueOnSelectedDay.length === 0 ? (
                  <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-gray-200 p-4 text-center text-sm text-gray-500 dark:border-gray-800 dark:text-gray-400">
                    No tasks due on this day.
                  </div>
                ) : (
                  <div className="max-h-72 flex-1 space-y-2 overflow-y-auto pr-1">
                    {tasksDueOnSelectedDay.map((task) => {
                      const statusMeta = STATUS_BADGE_MAP[task.status] ?? {
                        label: task.status,
                        color: "light" as BadgeColor,
                      };
                      return (
                        <button
                          key={task._id}
                          type="button"
                          onClick={() =>
                            navigate(
                              task.project
                                ? `/projects/${typeof task.project === "string" ? task.project : task.project._id}`
                                : "/tasks",
                            )
                          }
                          className="flex w-full items-center justify-between gap-2 rounded-xl border border-gray-100 bg-gray-50 px-3 py-2.5 text-left transition hover:border-brand-300 dark:border-gray-800 dark:bg-white/[0.02] dark:hover:border-brand-500/50"
                        >
                          <p className="min-w-0 flex-1 truncate text-sm font-medium text-gray-800 dark:text-gray-200">
                            {task.title}
                          </p>
                          <span className="shrink-0">
                            <Badge size="sm" color={statusMeta.color}>
                              {statusMeta.label}
                            </Badge>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="no-scrollbar flex items-center justify-center overflow-x-auto rounded-xl border border-gray-100 bg-gray-50/50 px-2 py-2 dark:border-gray-800 dark:bg-white/[0.02]">
                <DayPicker
                  mode="single"
                  selected={selectedDay}
                  onSelect={setSelectedDay}
                  modifiersClassNames={{
                    selected: "bg-brand-500 text-white rounded-full",
                    today: "text-brand-500 font-bold",
                  }}
                  className="text-sm text-gray-800 dark:text-gray-200"
                />
              </div>
            </div>
          </div>
        </div>

        {/* THIRD ROW LEFT: RECENT TASKS TABLE */}
        <div className="col-span-12 min-w-0 xl:col-span-7">
          <div className="h-full overflow-hidden rounded-2xl border border-gray-200 bg-white px-4 pt-4 pb-3 sm:px-6 dark:border-gray-800 dark:bg-white/3">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">
                  Recent Tasks
                </h3>
                <p className="text-theme-xs text-gray-500 dark:text-gray-400">
                  Latest tasks assigned or created in your workspace
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate("/tasks")}
                className="inline-flex w-fit shrink-0 items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-theme-sm font-medium text-gray-700 shadow-theme-xs hover:bg-gray-50 hover:text-gray-800 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-white/5"
              >
                See all
                <ArrowRight className="size-4" />
              </button>
            </div>

            {loadingTasks ? (
              <div className="space-y-3 py-2">
                <SkeletonBlock className="h-12 w-full" />
                <SkeletonBlock className="h-12 w-full" />
                <SkeletonBlock className="h-12 w-full" />
              </div>
            ) : tasks.length === 0 ? (
              <div className="py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                No tasks yet.
              </div>
            ) : (
              <div className="no-scrollbar max-w-full overflow-x-auto">
                <Table>
                  <TableHeader className="border-y border-gray-100 dark:border-gray-800">
                    <TableRow>
                      <TableCell
                        isHeader
                        className="py-3 pr-3 text-start text-theme-xs font-medium whitespace-nowrap text-gray-500 dark:text-gray-400"
                      >
                        Task
                      </TableCell>
                      <TableCell
                        isHeader
                        className="py-3 pr-3 text-start text-theme-xs font-medium whitespace-nowrap text-gray-500 dark:text-gray-400"
                      >
                        Priority
                      </TableCell>
                      <TableCell
                        isHeader
                        className="py-3 pr-3 text-start text-theme-xs font-medium whitespace-nowrap text-gray-500 dark:text-gray-400"
                      >
                        Due Date
                      </TableCell>
                      <TableCell
                        isHeader
                        className="py-3 text-start text-theme-xs font-medium whitespace-nowrap text-gray-500 dark:text-gray-400"
                      >
                        Status
                      </TableCell>
                    </TableRow>
                  </TableHeader>
                  <TableBody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {tasks.slice(0, 5).map((task) => {
                      const statusMeta = STATUS_BADGE_MAP[task.status] ?? {
                        label: task.status,
                        color: "light" as BadgeColor,
                      };
                      const priorityMeta = PRIORITY_BADGE_MAP[
                        task.priority
                      ] ?? {
                        label: task.priority,
                        color: "light" as BadgeColor,
                      };

                      return (
                        <TableRow
                          key={task._id}
                          className="transition-colors hover:bg-gray-50 dark:hover:bg-white/[0.02]"
                        >
                          <TableCell className="min-w-[170px] py-3.5 pr-3">
                            <p className="max-w-[240px] truncate text-theme-sm font-medium text-gray-800 dark:text-white/90">
                              {task.title}
                            </p>
                            {task.project?.name && (
                              <span className="text-theme-xs text-gray-500 dark:text-gray-400">
                                {task.project.name}
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="py-3.5 pr-3 whitespace-nowrap">
                            <Badge size="sm" color={priorityMeta.color}>
                              {priorityMeta.label}
                            </Badge>
                          </TableCell>
                          <TableCell className="py-3.5 pr-3 text-theme-sm whitespace-nowrap text-gray-500 dark:text-gray-400">
                            {formatShortDate(task.dueDate)}
                          </TableCell>
                          <TableCell className="py-3.5 whitespace-nowrap">
                            <Badge size="sm" color={statusMeta.color}>
                              {statusMeta.label}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
        </div>

        {/* THIRD ROW RIGHT: RECENT PROJECTS */}
        <div className="col-span-12 min-w-0 xl:col-span-5">
          <div className="h-full rounded-2xl border border-gray-200 bg-white p-5 sm:p-6 dark:border-gray-800 dark:bg-white/3">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">
                  Recent Projects
                </h3>
                <p className="text-theme-xs text-gray-500 dark:text-gray-400">
                  Jump directly into an active project board
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate("/projects")}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-theme-sm font-medium text-gray-700 shadow-theme-xs hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-white/5"
              >
                See all
              </button>
            </div>

            {loadingProjects ? (
              <div className="space-y-3">
                <SkeletonBlock className="h-14 w-full" />
                <SkeletonBlock className="h-14 w-full" />
                <SkeletonBlock className="h-14 w-full" />
              </div>
            ) : sortedProjects.length === 0 ? (
              <div className="py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                No projects yet.
              </div>
            ) : (
              <div className="divide-y divide-gray-100 dark:divide-gray-800">
                {sortedProjects.slice(0, 5).map((project) => (
                  <button
                    key={project._id}
                    type="button"
                    onClick={() => navigate(`/projects/${project._id}`)}
                    className="flex w-full items-center justify-between gap-3 rounded-lg px-2 py-3 text-left transition-colors hover:bg-gray-50 dark:hover:bg-white/[0.02]"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/15 dark:text-brand-400">
                        <FolderKanban className="size-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-theme-sm font-medium text-gray-800 dark:text-white/90">
                          {project.name}
                        </p>
                        <div className="mt-0.5 flex items-center gap-1 text-theme-xs text-gray-500 dark:text-gray-400">
                          <Users className="size-3.5 shrink-0" />
                          <span>
                            {project.membersCount ?? project.members?.length ?? 0}{" "}
                            members
                          </span>
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="size-4 shrink-0 text-gray-400" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* BOTTOM LEFT: MONTHLY TASK ACTIVITY */}
        <div className="col-span-12 min-w-0 xl:col-span-7">
          <div className="flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-gray-200 bg-white px-4 pt-5 pb-3 sm:px-6 sm:pt-6 dark:border-gray-800 dark:bg-white/3">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">
                  Task Activity
                </h3>
                <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">
                  Monthly created vs completed tasks
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate("/analytics")}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-theme-sm font-medium text-gray-700 shadow-theme-xs hover:bg-gray-50 hover:text-gray-800 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-white/5"
              >
                Analytics
                <ArrowRight className="size-4" />
              </button>
            </div>

            {loadingPersonal && chartData.length === 0 ? (
              <SkeletonBlock className="my-4 h-60 w-full" />
            ) : (
              <div className="no-scrollbar max-w-full overflow-x-auto">
                <div className="min-w-[460px] sm:min-w-[520px] xl:min-w-full">
                  <Chart
                    options={barChartOptions}
                    series={barChartSeries}
                    type="bar"
                    height={300}
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* BOTTOM RIGHT: DISCUSSIONS */}
        <div className="col-span-12 min-w-0 xl:col-span-5">
          <div className="flex h-[420px] flex-col rounded-2xl border border-gray-200 bg-white p-4 sm:h-[480px] sm:p-6 dark:border-gray-800 dark:bg-white/3">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2">
                <MessageSquare className="size-5 shrink-0 text-brand-500" />
                <h3 className="truncate text-lg font-semibold text-gray-800 dark:text-white/90">
                  Project Discussions
                </h3>
              </div>
              <select
                value={activeProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs font-medium text-gray-800 outline-none focus:border-brand-400 sm:w-auto sm:max-w-[220px] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
              >
                {sortedProjects.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex-1 overflow-hidden">
              {activeProjectId ? (
                <ProjectCommentSection
                  projectId={activeProjectId}
                  disableAutoScroll={true}
                />
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-gray-500 dark:text-gray-400">
                  Select a project to view discussions.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default DashboardPage;

import React, { useState, useEffect, useMemo } from "react";
import { useGetProjectsQuery } from "@/features/projects/projectsApi";
import ProjectCommentSection from "@/components/projects/ProjectCommentSection";
import { Loader2, Users, ChevronLeft, MessageSquare } from "lucide-react";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import PageMeta from "@/components/common/PageMeta";

const MessagePage: React.FC = () => {
  const { data: projectsData, isLoading, isError } = useGetProjectsQuery();

  const projects = projectsData?.data?.projects || [];

  const sortedProjects = useMemo(() => {
    return [...projects].sort(
      (a: any, b: any) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }, [projects]);

  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [mobileView, setMobileView] = useState<"list" | "chat">("list");

  useEffect(() => {
    if (sortedProjects.length > 0 && !selectedProjectId) {
      setSelectedProjectId(sortedProjects[0]._id);
    }
  }, [sortedProjects, selectedProjectId]);

  const activeProject = sortedProjects.find((p: any) => p._id === selectedProjectId);

  const handleSelectProject = (id: string) => {
    setSelectedProjectId(id);
    setMobileView("chat");
  };

  return (
    <>
      <PageMeta
        title="Messages | Taskora"
        description="Team discussions and project messages"
      />
      <PageBreadcrumb pageTitle="Messages" />

      <div className="flex h-[calc(100vh-200px)] min-h-[480px] w-full overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/3">
        {/* LEFT SIDEBAR: Projects List */}
        <aside
          className={`${
            mobileView === "chat" ? "hidden md:flex" : "flex"
          } w-full md:w-80 shrink-0 flex-col border-r border-gray-200 bg-gray-50/50 p-4 sm:p-5 md:flex dark:border-gray-800 dark:bg-white/[0.02]`}
        >
          <div className="mb-4 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-base font-bold text-gray-800 dark:text-white/90">
              <MessageSquare className="size-4.5 text-brand-500" />
              Discussions
            </h3>
            <span className="rounded-full bg-brand-50 px-2 py-0.5 text-theme-xs font-semibold text-brand-500 dark:bg-brand-500/10">
              {sortedProjects.length}
            </span>
          </div>

          {isLoading && (
            <div className="flex items-center justify-center py-10 text-brand-500">
              <Loader2 className="size-5 animate-spin" />
            </div>
          )}

          {isError && (
            <p className="rounded-xl border border-error-200 bg-error-50 p-3 text-theme-xs text-error-600 dark:border-error-500/20 dark:bg-error-500/10 dark:text-error-400">
              Failed to load projects.
            </p>
          )}

          <div className="flex-1 space-y-1.5 overflow-y-auto pr-1">
            {sortedProjects.map((p: any) => {
              const active = p._id === selectedProjectId;
              return (
                <button
                  key={p._id}
                  type="button"
                  onClick={() => handleSelectProject(p._id)}
                  className={`flex w-full items-center gap-3 rounded-xl p-3 text-left transition ${
                    active
                      ? "bg-brand-500 text-white shadow-theme-xs"
                      : "text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/5"
                  }`}
                >
                  <div
                    className={`flex size-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-brand-100 text-brand-600 dark:bg-brand-500/20 dark:text-brand-400"
                    }`}
                  >
                    {p.name?.[0]?.toUpperCase() || "P"}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-theme-sm font-semibold">
                      {p.name}
                    </p>
                    <div
                      className={`flex items-center gap-1 text-[11px] font-medium ${
                        active
                          ? "text-white/80"
                          : "text-gray-400 dark:text-gray-500"
                      }`}
                    >
                      <Users className="size-3" />
                      <span>{p.members?.length || p.membersCount || 1} members</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* RIGHT AREA: Chat / Discussions */}
        <div
          className={`${
            mobileView === "list" ? "hidden md:flex" : "flex"
          } min-w-0 flex-1 flex-col overflow-hidden p-4 sm:p-5 md:flex`}
        >
          {/* Mobile Back Header */}
          <div className="mb-2 flex items-center justify-between border-b border-gray-100 pb-2 md:hidden dark:border-gray-800">
            <button
              type="button"
              onClick={() => setMobileView("list")}
              className="inline-flex items-center text-theme-xs font-semibold text-brand-500"
            >
              <ChevronLeft className="mr-0.5 size-4" /> All Projects
            </button>
            <span className="truncate text-xs font-semibold text-gray-700 dark:text-gray-200">
              {activeProject?.name || "Discussions"}
            </span>
          </div>

          <div className="flex-1 overflow-hidden">
            {selectedProjectId ? (
              <ProjectCommentSection
                projectId={selectedProjectId}
                disableAutoScroll={false}
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center text-gray-400">
                <div className="mb-3 flex size-14 items-center justify-center rounded-2xl bg-gray-50 dark:bg-gray-800">
                  <MessageSquare className="size-7 text-gray-300 dark:text-gray-600" />
                </div>
                <p className="text-theme-sm font-medium">
                  Select a project from the left to join discussions.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

export default MessagePage;

import React, { useState, useEffect, useMemo } from "react";
import { useGetProjectsQuery } from "@/features/projects/projectsApi";
import ProjectCommentSection from "@/components/projects/ProjectCommentSection";
import { Loader2, Users } from "lucide-react";
import PageMeta from "@/components/common/PageMeta";

const MessagePage: React.FC = () => {
  const {
    data: projectsData,
    isLoading,
    isError,
  } = useGetProjectsQuery();

  const projects = projectsData?.data?.projects || [];

  const sortedProjects = useMemo(() => {
    return [...projects].sort(
      (a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [projects]);

  // Default: latest project
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);

  useEffect(() => {
    if (sortedProjects.length > 0 && !selectedProjectId) {
      setSelectedProjectId(sortedProjects[0]._id);
    }
  }, [sortedProjects, selectedProjectId]);

  return (
    <>
      <PageMeta title="Messages | Task Management" description="Team discussions and messages" />
      
      <div className="flex h-[calc(100vh-140px)] w-full overflow-hidden bg-white dark:bg-white/[0.02] rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm">
        {/* LEFT SIDEBAR (ALWAYS VISIBLE) */}
        <aside className="w-80 md:w-96 border-r border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-transparent overflow-y-auto p-4 md:p-6 flex flex-col">
          <h3 className="text-gray-900 dark:text-white/90 font-bold mb-6 text-xl md:text-2xl">
            Projects ({sortedProjects.length})
          </h3>

          {isLoading && (
            <div className="flex items-center justify-center py-10 text-brand-500">
              <Loader2 className="w-6 h-6 animate-spin" />
            </div>
          )}

          {isError && <p className="text-red-500 text-sm font-medium p-4 bg-red-50 dark:bg-red-500/10 rounded-xl">Failed to load projects.</p>}

          <div className="space-y-2 flex-1 overflow-y-auto scrollbar-hide">
            {sortedProjects.map((p: any) => {
              const active = p._id === selectedProjectId;
              return (
                <button
                  key={p._id}
                  className={`w-full flex items-center gap-4 p-3 rounded-xl transition-all
                    ${active
                      ? "bg-brand-500 text-white shadow-md"
                      : "bg-transparent text-gray-700 dark:text-gray-300 hover:bg-gray-200/50 dark:hover:bg-white/[0.05]"
                    }
                  `}
                  onClick={() => setSelectedProjectId(p._id)}
                >
                  <div className={`w-11 h-11 rounded-xl flex items-center justify-center font-bold shadow-inner ${active ? 'bg-white/20 text-white' : 'bg-brand-500 text-white'}`}>
                    {p.name?.[0]?.toUpperCase()}
                  </div>
                  <div className="flex flex-col items-start min-w-0">
                    <span className="text-sm font-bold truncate w-full text-left">{p.name}</span>
                    <div className={`flex items-center gap-1.5 mt-0.5 text-xs font-semibold ${active ? 'text-blue-100' : 'text-gray-500 dark:text-gray-400'}`}>
                      <Users className="w-3.5 h-3.5" />
                      <span>{p.membersCount || 0} members</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* RIGHT SIDE (YOUR EXISTING COMMENT SECTION) */}
        <div className="w-full flex-1 overflow-hidden min-h-0 bg-white dark:bg-transparent">
            {selectedProjectId ? (
              <ProjectCommentSection projectId={selectedProjectId} disableAutoScroll={false} />
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-gray-500 dark:text-gray-400">
                <div className="w-16 h-16 mb-4 rounded-full bg-gray-100 dark:bg-white/[0.02] flex items-center justify-center">
                  <Users className="w-8 h-8 text-gray-300 dark:text-gray-600" />
                </div>
                <p className="font-medium">Select a project to view messages.</p>
              </div>
            )}
        </div>
      </div>
    </>
  );
};

export default MessagePage;

// src/pages/MessagePage.jsx
import React, { useState, useEffect, useMemo } from "react";
import MainLayout from "../components/layout/MainLayout";
import { useGetProjectsQuery } from "../features/projects/projectsApi";
import ProjectCommentSection from "../components/projects/ProjectCommentSection";
import { Loader2, Users } from "lucide-react";

const MessagePage = () => {
  /* ---------------------
      Load projects
     --------------------- */
  const {
    data: projectsData,
    isLoading,
    isError,
  } = useGetProjectsQuery();

  const projects = projectsData?.data?.projects || [];


  /* ---------------------
      Determine active project  
     --------------------- */
  const sortedProjects = useMemo(() => {
    return [...projects].sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );
  }, [projects]);

  // Default: latest project
  const [selectedProjectId, setSelectedProjectId] = useState(null);

  useEffect(() => {
    if (sortedProjects.length > 0 && !selectedProjectId) {
      setSelectedProjectId(sortedProjects[0]._id);
    }
  }, [sortedProjects]);

  /* ---------------------
           UI
     --------------------- */
  return (
    <MainLayout>
      <div className="flex min-h-0 w-full h-[calc(100vh-128px)] overflow-hidden">
        {/* LEFT SIDEBAR (ALWAYS VISIBLE) */}
        <aside className="w-92 border-r mr-4 pr-4 border-gray-800  overflow-y-auto">
          <h3 className="text-gray-200 font-semibold mb-4 text-3xl">{`Projects (${sortedProjects.length})`}</h3>

          {isLoading && (
            <div className="flex items-center gap-2 text-gray-400">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading…
            </div>
          )}

          {isError && <p className="text-red-400">Failed to load projects.</p>}

          <div className="space-y-2">
            {sortedProjects.map((p) => {
              const active = p._id === selectedProjectId;
              return (
                <button
                  key={p._id}
                  className={`w-full flex items-center gap-3 p-3 rounded-lg transition
                    ${active
                      ? "bg-blue-600 text-white"
                      : "bg-[#141417] text-gray-300 hover:bg-[#1a1a1e]"
                    }
                  `}
                  onClick={() => setSelectedProjectId(p._id)}
                >
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center font-bold text-white">
                    {p.name?.[0]?.toUpperCase()}
                  </div>
                  <div className="flex flex-col items-start">
                    <span className="text-sm font-medium truncate">{p.name}</span>
                    <div className="flex items-center gap-1">
                          <Users className="w-4 h-4" />
                          <span className="text-[14px]">{p.membersCount || 0}</span>
                        </div>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* RIGHT SIDE (YOUR EXISTING COMMENT SECTION) */}
        <div className="w-full flex-1 overflow-hidden min-h-0">
            {selectedProjectId ? (
              <ProjectCommentSection projectId={selectedProjectId} disableAutoScroll={false} />
            ) : (
              <p className="text-gray-400 text-center mt-20">Select a project to view messages.</p>
            )}
        </div>
      </div>
    </MainLayout>
  );
};

export default MessagePage;

import React, { useState, lazy, Suspense, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { Edit3, Loader2, BarChart2 } from "lucide-react";
import { motion } from "framer-motion";
import { useAppDispatch } from "@/hooks/useAppStore";
import { toast } from "react-hot-toast";
import { Modal } from "../ui/reusableComponents/index";
import {
  projectsApi,
  useGetProjectQuery,
} from "../../features/projects/projectsApi";
import ProjectCommentSection from "./ProjectCommentSection";
import ProjectMembersList from "./ProjectMembersList";
import ProjectTaskList from "./ProjectTaskList";
import { useAuth } from "../../hooks/useAuth";
import useSocketEvents from "../../hooks/useSocketEvents";
import useSocketSync from "../../hooks/useSocketSync";

const LazyEditProjectForm = lazy(() => import("./EditProjectForm"));

export interface ProjectDetailsProps {
  projectId: string;
}

const ProjectDetails: React.FC<ProjectDetailsProps> = ({ projectId }) => {
  const { data: project, isLoading: loadingProject, refetch } =
    useGetProjectQuery(projectId);
  const [isEditProjectModalOpen, setIsEditProjectModalOpen] = useState(false);

  const projectData = (project as any)?.data?.project;
  const { on, emit, isConnected } = useSocketEvents();
  const dispatch = useAppDispatch();
  const { markSynced, shouldRefetch } = useSocketSync("getTasks");

  const { user } = useAuth();
  const currentUserId = user?._id;

  const handleUpdateProject = useCallback(
    (updatedProject: any) => {
      if (updatedProject._id !== projectId?.toString()) return;
      if (updatedProject.owner === currentUserId?.toString()) return;

      markSynced();

      dispatch(
        projectsApi.util.updateQueryData(
          "getProject" as any,
          projectId as any,
          (draft: any) => {
            if (draft?.data?.project?._id === updatedProject._id) {
              draft.data.project = { ...draft.data.project, ...updatedProject };
            }
          },
        ),
      );
      toast.success("The Project has been updated.");
    },
    [projectId, dispatch, markSynced, currentUserId],
  );

  useEffect(() => {
    if (!projectId || !on || !emit) return;

    const joinAndListen = () => {
      emit("joinProjects", [projectId]);
      on("projectUpdated", handleUpdateProject);
    };

    if (isConnected) {
      joinAndListen();
    }

    const cleanupConnect = on("connect", () => {
      joinAndListen();
    });

    return () => {
      cleanupConnect();
      emit("leaveProject", projectId);
    };
  }, [projectId, on, emit, isConnected, handleUpdateProject]);

  useEffect(() => {
    if (shouldRefetch()) {
      refetch();
    }
  }, [projectId, shouldRefetch, refetch]);

  if (loadingProject) {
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

  if (!projectData) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white p-12 text-center shadow-theme-xs dark:border-gray-800 dark:bg-gray-900">
        <p className="text-theme-sm font-semibold text-error-600 dark:text-error-400">
          Project not found or you do not have permission to view it.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* LEFT COLUMN: Project Header & Task List */}
        <div className="space-y-6 xl:col-span-8">
          {/* PROJECT INFO CARD */}
          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-theme-xs sm:p-6 dark:border-gray-800 dark:bg-gray-900">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <h1 className="text-xl font-bold text-gray-800 sm:text-2xl dark:text-white/90">
                  {projectData.name}
                </h1>
                <p className="mt-1.5 text-theme-xs text-gray-500 sm:text-theme-sm dark:text-gray-400">
                  {projectData.description || "No description provided."}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Link
                  to={`/projects/${projectId}/analytics`}
                  className="inline-flex size-9 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-500 transition hover:bg-gray-50 hover:text-brand-500 dark:border-gray-800 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-white/5 dark:hover:text-brand-400"
                  title="Project Analytics"
                >
                  <BarChart2 className="size-4" />
                </Link>
                <button
                  type="button"
                  onClick={() => setIsEditProjectModalOpen(true)}
                  aria-label="Edit project"
                  className="inline-flex size-9 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-500 transition hover:bg-gray-50 hover:text-brand-500 dark:border-gray-800 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-white/5 dark:hover:text-brand-400"
                >
                  <Edit3 className="size-4" />
                </button>
              </div>
            </div>
          </div>

          {/* PROJECT TASKS SECTION */}
          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-theme-xs sm:p-6 dark:border-gray-800 dark:bg-gray-900">
            <ProjectTaskList projectId={projectId} />
          </div>
        </div>

        {/* RIGHT COLUMN: Members & Discussion */}
        <div className="space-y-6 xl:col-span-4">
          {/* MEMBERS CARD */}
          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-theme-xs sm:p-6 dark:border-gray-800 dark:bg-gray-900">
            <ProjectMembersList projectId={projectId} />
          </div>

          {/* COMMENTS / DISCUSSION CARD */}
          <div className="h-[520px] rounded-2xl border border-gray-200 bg-white p-5 shadow-theme-xs sm:p-6 dark:border-gray-800 dark:bg-gray-900">
            <ProjectCommentSection projectId={projectId} />
          </div>
        </div>
      </div>

      <Modal
        isOpen={isEditProjectModalOpen}
        onClose={() => setIsEditProjectModalOpen(false)}
        title="Edit Project"
        size="md"
      >
        <Suspense
          fallback={
            <div className="p-6 text-center">
              <Loader2 className="mx-auto size-6 animate-spin text-brand-500" />
            </div>
          }
        >
          <LazyEditProjectForm
            project={projectData}
            onClose={() => setIsEditProjectModalOpen(false)}
          />
        </Suspense>
      </Modal>
    </div>
  );
};

export default ProjectDetails;

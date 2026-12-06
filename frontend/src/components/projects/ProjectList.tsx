import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { ArrowRight, FolderKanban, Loader2, Trash2, Users } from "lucide-react";
import Badge from "@/components/ui/badge/Badge";
import { Modal } from "@/components/ui/reusableComponents";
import {
  projectsApi,
  useDeleteProjectMutation,
  useGetProjectsQuery,
} from "@/features/projects/projectsApi";
import { useAppDispatch } from "@/hooks/useAppStore";
import { useAuth } from "@/hooks/useAuth";
import useSocketEvents from "@/hooks/useSocketEvents";
import useSocketSync from "@/hooks/useSocketSync";

type StatusBadgeColor = "success" | "info" | "warning" | "light";

const STATUS_BADGE_MAP: Record<string, StatusBadgeColor> = {
  Active: "success",
  "In Progress": "info",
  Planning: "warning",
};

interface ProjectItem {
  _id: string;
  name: string;
  description?: string;
  status?: string;
  membersCount?: number;
  members?: unknown[];
}

export interface ProjectListProps {
  searchQuery?: string;
}

const ProjectList: React.FC<ProjectListProps> = ({ searchQuery = "" }) => {
  const navigate = useNavigate();
  const { data, refetch, isLoading, isError } = useGetProjectsQuery();
  const [deleteProject, { isLoading: isDeleting }] = useDeleteProjectMutation();
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(
    null,
  );

  const projects: ProjectItem[] = useMemo(
    () => ((data as { data?: { projects?: ProjectItem[] } })?.data?.projects ?? []),
    [data],
  );

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (project) =>
        project.name.toLowerCase().includes(q) ||
        (project.description ?? "").toLowerCase().includes(q),
    );
  }, [projects, searchQuery]);

  const { on, emit, isConnected } = useSocketEvents();
  const { markSynced, shouldRefetch } = useSocketSync("getProjects");
  const dispatch = useAppDispatch();
  const { user } = useAuth();
  const currentUserId = user?._id;

  useEffect(() => {
    if (projects.length === 0 || !emit) return;

    const projectIds = projects.map((p) => p._id);
    const joinRooms = () => {
      emit("joinProjects", projectIds);
    };

    if (isConnected) {
      joinRooms();
    }

    const cleanupConnect = on("connect", joinRooms);
    return () => cleanupConnect();
  }, [projects, emit, on, isConnected]);

  const handleDeletedProject = useCallback(
    (rawProject: unknown) => {
      const deletedProject = rawProject as
        | { _id: string; name: string; owner?: string }
        | undefined;
      if (!deletedProject?._id) return;
      if (deletedProject.owner === currentUserId?.toString()) return;
      markSynced();
      dispatch(
        projectsApi.util.updateQueryData("getProjects", undefined, (draft) => {
          if (draft?.data?.projects) {
            const index = draft.data.projects.findIndex(
              (p) => p._id === deletedProject._id,
            );
            if (index !== -1) draft.data.projects.splice(index, 1);
          }
        }),
      );
      toast.success(`${deletedProject.name} has been deleted.`);
    },
    [markSynced, dispatch, currentUserId],
  );

  useEffect(() => {
    if (!on) return;

    let cleanupDeleted: (() => void) | undefined;
    const registerListeners = () => {
      cleanupDeleted?.();
      cleanupDeleted = on("projectDeleted", handleDeletedProject);
    };

    if (isConnected) {
      registerListeners();
    }

    const cleanupConnect = on("connect", registerListeners);
    return () => {
      cleanupDeleted?.();
      cleanupConnect();
    };
  }, [on, isConnected, handleDeletedProject]);

  useEffect(() => {
    if (shouldRefetch()) refetch();
  }, [shouldRefetch, refetch]);

  const handleDeleteProject = async (id: string) => {
    try {
      await deleteProject(id).unwrap();
      toast.success("Project deleted");
      setSelectedProject(null);
    } catch {
      toast.error("Failed to delete project");
    }
  };

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 md:gap-6">
        {[1, 2, 3, 4].map((item) => (
          <div
            key={item}
            className="h-48 animate-pulse rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/3"
          />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-2xl border border-error-500/30 bg-error-50 p-6 text-center text-error-600 dark:bg-error-500/10 dark:text-error-500">
        <FolderKanban className="mx-auto mb-2 size-7" />
        Failed to load projects. Please try again.
      </div>
    );
  }

  if (filteredProjects.length === 0) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white px-6 py-16 text-center dark:border-gray-800 dark:bg-white/3">
        <div className="mx-auto mb-4 flex size-16 items-center justify-center rounded-2xl border border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-white/[0.03]">
          <FolderKanban className="size-8 text-gray-400 dark:text-gray-500" />
        </div>
        <h3 className="text-base font-semibold text-gray-800 dark:text-white/90">
          {projects.length === 0 ? "No Projects Yet" : "No matching projects"}
        </h3>
        <p className="mx-auto mt-1.5 max-w-sm text-sm text-gray-500 dark:text-gray-400">
          {projects.length === 0
            ? "Get started by creating your first project workspace."
            : "Try searching with a different project name."}
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 md:gap-6">
        {filteredProjects.map((project) => {
          const statusLabel = project.status || "Active";
          const badgeColor = STATUS_BADGE_MAP[statusLabel] ?? "light";
          const memberCount =
            project.membersCount ?? project.members?.length ?? 0;

          return (
            <div
              key={project._id}
              onClick={() => navigate(`/projects/${project._id}`)}
              className="group flex cursor-pointer flex-col justify-between rounded-2xl border border-gray-200 bg-white p-5 transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-theme-sm dark:border-gray-800 dark:bg-white/3 dark:hover:border-brand-500/60"
            >
              <div>
                <div className="mb-4 flex items-center justify-between gap-2">
                  <div className="flex size-11 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/15 dark:text-brand-400">
                    <FolderKanban className="size-5" />
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Badge size="sm" color={badgeColor}>
                      {statusLabel}
                    </Badge>
                    <button
                      type="button"
                      title="Delete project"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedProject(project);
                      }}
                      className="rounded-lg p-1.5 text-gray-400 opacity-100 transition hover:bg-error-50 hover:text-error-600 md:opacity-0 md:group-hover:opacity-100 dark:hover:bg-error-500/15 dark:hover:text-error-500"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </div>

                <h4 className="line-clamp-1 text-base font-semibold text-gray-800 dark:text-white/90">
                  {project.name}
                </h4>
                <p className="mt-1.5 line-clamp-2 min-h-[2.5rem] text-theme-xs text-gray-500 dark:text-gray-400">
                  {project.description || "No description"}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-gray-100 pt-3.5 text-theme-xs dark:border-gray-800">
                <span className="inline-flex items-center gap-1.5 text-gray-500 dark:text-gray-400">
                  <Users className="size-4" />
                  {memberCount} {memberCount === 1 ? "member" : "members"}
                </span>

                <span className="inline-flex items-center gap-1 font-medium text-brand-500 dark:text-brand-400">
                  Open
                  <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* DELETE CONFIRM MODAL */}
      <Modal
        isOpen={Boolean(selectedProject)}
        onClose={() => setSelectedProject(null)}
        title="Delete Project"
        size="sm"
      >
        <div className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Delete Project
          </h3>
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
            Delete{" "}
            <strong className="text-gray-900 dark:text-white">
              {selectedProject?.name}
            </strong>
            ? This action cannot be undone.
          </p>
          <div className="mt-6 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setSelectedProject(null)}
              className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-white/5"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() =>
                selectedProject && void handleDeleteProject(selectedProject._id)
              }
              disabled={isDeleting}
              className="inline-flex items-center gap-2 rounded-lg bg-error-600 px-4 py-2 text-sm font-medium text-white hover:bg-error-500 disabled:opacity-60"
            >
              {isDeleting && <Loader2 className="size-4 animate-spin" />}
              Delete
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
};

export default ProjectList;

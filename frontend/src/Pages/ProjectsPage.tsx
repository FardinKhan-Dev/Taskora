import React, { Suspense, lazy, useState } from "react";
import { Loader2, Plus, Search } from "lucide-react";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import PageMeta from "@/components/common/PageMeta";
import ProjectList from "@/components/projects/ProjectList";
import { Modal } from "@/components/ui/reusableComponents";

const LazyCreateProjectForm = lazy(
  () => import("@/components/projects/CreateProjectForm"),
);

const ProjectsPage: React.FC = () => {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  return (
    <>
      <PageMeta
        title="Projects | Taskora"
        description="Manage and track your team projects"
      />
      <PageBreadcrumb pageTitle="Projects" />

      {/* HEADER TOOLBAR */}
      <div className="mb-6 rounded-2xl border border-gray-200 bg-white p-4 sm:p-5 dark:border-gray-800 dark:bg-white/3">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <h2 className="text-xl font-semibold text-gray-800 dark:text-white/90">
              All Projects
            </h2>
            <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">
              Open a project board to manage tasks, members, and analytics
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative min-w-0 flex-1 sm:w-64">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search projects..."
                className="h-10 w-full rounded-lg border border-gray-200 bg-gray-50 pr-3 pl-9 text-theme-sm text-gray-800 outline-none placeholder:text-gray-400 focus:border-brand-400 focus:bg-white dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"
              />
            </div>

            <button
              type="button"
              onClick={() => setIsCreateModalOpen(true)}
              className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-theme-sm font-medium text-white shadow-theme-xs transition hover:bg-brand-600 sm:w-auto"
            >
              <Plus className="size-4" />
              Create Project
            </button>
          </div>
        </div>
      </div>

      {/* PROJECT GRID */}
      <ProjectList searchQuery={searchQuery} />

      {/* CREATE PROJECT MODAL */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Create New Project"
        size="lg"
      >
        <Suspense
          fallback={
            <div className="p-8 text-center">
              <Loader2 className="mx-auto size-6 animate-spin text-brand-500" />
              <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">
                Loading form...
              </p>
            </div>
          }
        >
          <LazyCreateProjectForm
            onClose={() => setIsCreateModalOpen(false)}
          />
        </Suspense>
      </Modal>
    </>
  );
};

export default ProjectsPage;

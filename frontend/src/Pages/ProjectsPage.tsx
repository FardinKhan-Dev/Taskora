import React, { useState, lazy, Suspense } from 'react';
import { Plus, FolderOpen } from 'lucide-react';
import { Modal } from '@/components/ui/reusableComponents';
import ProjectList from '@/components/projects/ProjectList';
import { motion } from 'framer-motion';
import PageMeta from '@/components/common/PageMeta';

const LazyCreateProjectForm = lazy(() => import('@/components/projects/CreateProjectForm'));

const ProjectsPage: React.FC = () => {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  return (
    <>
      <PageMeta title="Projects | Task Management" description="Manage your team's projects" />

      {/* HEADER */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-10"
      >
        <div>
          <h1 className="text-3xl font-bold text-gray-800 dark:text-white/90 flex items-center gap-3">
            <FolderOpen className="w-8 h-8 text-brand-500" />
            All Projects
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
            Manage and track your team's work in one place
          </p>
        </div>

        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => setIsCreateModalOpen(true)}
          className="flex items-center gap-2.5 px-5 py-2.5 bg-brand-500 hover:bg-brand-600 text-white rounded-xl font-medium shadow-md transition-all text-sm"
        >
          <Plus className="w-4 h-4" />
          Create Project
        </motion.button>
      </motion.div>

      {/* PROJECT LIST */}
      <Suspense
        fallback={
          <div className="flex items-center justify-center p-16">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
              className="w-10 h-10 border-3 border-brand-500 border-t-transparent rounded-full"
            />
          </div>
        }
      >
        <ProjectList />
      </Suspense>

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
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                className="w-10 h-10 border-3 border-brand-500 border-t-transparent rounded-full mx-auto"
              />
              <p className="mt-4 text-sm text-gray-600 dark:text-gray-400">Loading form...</p>
            </div>
          }
        >
          <LazyCreateProjectForm onClose={() => setIsCreateModalOpen(false)} />
        </Suspense>
      </Modal>
    </>
  );
};

export default ProjectsPage;

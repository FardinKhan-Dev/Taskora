// src/pages/ProjectsPage.jsx
import React, { useState, lazy, Suspense } from 'react';
import { Plus, FolderOpen } from 'lucide-react';
import MainLayout from '../components/layout/MainLayout';
import { Modal } from '../components/ui/reusableComponents/index';
import ProjectList from '../components/projects/ProjectList';
import { motion } from 'framer-motion';

const LazyCreateProjectForm = lazy(() => import('../components/projects/CreateProjectForm'));

const ProjectsPage = () => {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  return (
    <MainLayout>
        {/* HEADER */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-10"
        >
          <div>
            <h1 className="text-4xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
              <FolderOpen className="w-9 h-9 text-blue-600 dark:text-blue-400" />
              All Projects
            </h1>
            <p className="text-gray-600 dark:text-gray-400 mt-2">
              Manage and track your team’s work in one place
            </p>
          </div>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setIsCreateModalOpen(true)}
            className="flex items-center gap-2.5 px-6 py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all"
          >
            <Plus className="w-5 h-5" />
            Create Project
          </motion.button>
        </motion.div>

        {/* PROJECT LIST */}
        <Suspense fallback={
          <div className="flex items-center justify-center p-16">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
              className="w-10 h-10 border-3 border-blue-600 border-t-transparent rounded-full"
            />
          </div>
        }>
          <ProjectList />
        </Suspense>

        {/* CREATE PROJECT MODAL */}
        <Modal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          title="Create New Project"
          size="lg"
        >
          <Suspense fallback={
            <div className="p-8 text-center">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                className="w-10 h-10 border-3 border-blue-600 border-t-transparent rounded-full mx-auto"
              />
              <p className="mt-4 text-gray-600 dark:text-gray-400">Loading form...</p>
            </div>
          }>
            <LazyCreateProjectForm onClose={() => setIsCreateModalOpen(false)} />
          </Suspense>
        </Modal>
    </MainLayout>
  );
};

export default ProjectsPage;
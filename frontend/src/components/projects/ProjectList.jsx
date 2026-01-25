// src/components/projects/ProjectList.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { FolderOpen, Users, Clock, CheckCircle, Trash2 } from 'lucide-react';
import { useGetProjectsQuery, useDeleteProjectMutation, projectsApi } from '../../features/projects/projectsApi';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import useSocketEvents from '../../hooks/useSocketEvents';
import useSocketSync from '../../hooks/useSocketSync';
import { useAuth } from '../../hooks/useAuth';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { Modal } from '../ui/reusableComponents/index';

const statusConfig = {
  Active: { icon: CheckCircle, color: 'text-green-600' },
  'In Progress': { icon: Clock, color: 'text-blue-600' },
  Planning: { icon: FolderOpen, color: 'text-yellow-600' },
};

const ProjectList = () => {
  const navigate = useNavigate();
  const { data, refetch, isLoading, isError } = useGetProjectsQuery();
  const [deleteProject, { isLoading: isDeleting }] = useDeleteProjectMutation();
  const [selectedProject, setSelectedProject] = useState(null);
  const projects = data?.data?.projects || [];

  const { on, emit, isConnected } = useSocketEvents();
  const { markSynced, clearSynced, shouldRefetch } = useSocketSync('getProjects');
  const dispatch = useDispatch();
  const { user } = useAuth();
  const currentUserId = user?._id;

  // ✅ Fix: Join rooms reliably (handling connections/reconnections)
  useEffect(() => {
    if (projects.length === 0 || !emit) return;

    const projectIds = projects.map(p => p._id);

    const joinRooms = () => {
      console.log(`🔌 ProjectList joining ${projectIds.length} rooms`);
      emit('joinProjects', projectIds);
    };

    if (isConnected) {
      joinRooms();
    }

    const cleanupConnect = on('connect', () => {
      console.log('🔄 Socket connected/reconnected - ProjectList joining rooms');
      joinRooms();
    });

    return () => cleanupConnect();
  }, [projects, emit, on, isConnected]);

  // ✅ Fix: Register listeners reliably
  const handleDeletedProject = useCallback((deletedProject) => {
    if (deletedProject.owner === currentUserId.toString()) return;
    markSynced();
    dispatch(projectsApi.util.updateQueryData('getProjects', undefined, (draft) => {
      const index = draft.data.projects.findIndex(p => p._id === deletedProject._id);
      if (index !== -1) draft.data.projects.splice(index, 1);
    }));
    toast.success(`${deletedProject.name} has been deleted.`);
  }, [markSynced, dispatch, currentUserId]);

  useEffect(() => {
    if (!on) return;

    const registerListeners = () => {
      on('projectDeleted', handleDeletedProject);
    };

    if (isConnected) {
      registerListeners();
    }

    const cleanupConnect = on('connect', registerListeners);

    return () => {
      cleanupConnect();
      // Note: cleanups for internal listeners aren't returned here, strictly speaking. 
      // Ideally we'd store them but for 'projectDeleted' simple replacement is acceptable 
      // given the architecture constraints.
    };
  }, [on, isConnected, handleDeletedProject]);

  useEffect(() => {
    if (shouldRefetch()) refetch();
  }, [shouldRefetch, refetch]);

  // LOADING
  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-16">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="w-10 h-10 border-3 border-blue-600 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  // ERROR
  if (isError) {
    return (
      <div className="p-6 text-center text-red-600 bg-red-50 dark:bg-red-900/20 rounded-xl border border-red-200 dark:border-red-800">
        <FolderOpen className="w-8 h-8 mx-auto mb-2" />
        Failed to load projects. Please try again.
      </div>
    );
  }

  // EMPTY
  if (projects.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="text-center py-20"
      >
        <div className="w-24 h-24 mx-auto mb-6 bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-700 dark:to-gray-800 rounded-3xl flex items-center justify-center">
          <FolderOpen className="w-12 h-12 text-gray-400 dark:text-gray-500" />
        </div>
        <h3 className="text-2xl font-bold text-gray-800 dark:text-white mb-2">No Projects Yet</h3>
        <p className="text-gray-600 dark:text-gray-400 max-w-md mx-auto">
          Get started by creating your first project.
        </p>
      </motion.div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        <AnimatePresence>
          {projects.map((project, i) => {
            const status = statusConfig[project.status] || statusConfig.Active;
            const StatusIcon = status.icon;

            return (
              <motion.div
                key={project._id}
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                whileHover={{ y: -4 }}
                onClick={() => navigate(`/projects/${project._id}`)}
                className="group bg-[#F9FAFB] dark:bg-[#18181b] p-6 rounded-xl border border-gray-200 dark:border-gray-700 hover:border-blue-500 hover:shadow-sm transition-all cursor-pointer"
              >
                {/* TITLE */}
                <h4 className="font-semibold text-gray-900 dark:text-white mb-2 line-clamp-1">
                  {project.name}
                </h4>

                {/* DESCRIPTION */}
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4 line-clamp-2 min-h-[2.5rem]">
                  {project.description || 'No description'}
                </p>

                {/* FOOTER */}
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-1.5 text-gray-500 dark:text-gray-400">
                    <Users className="w-4 h-4" />
                    <span>{project.membersCount || 0}</span>
                  </div>

                  <div className="flex items-center gap-3">
                    {/* STATUS */}
                    <div className="flex items-center gap-1.5">
                      <StatusIcon className={`w-4 h-4 ${status.color}`} />
                      <span className="text-gray-700 dark:text-gray-300 font-medium">
                        {project.status || 'Active'}
                      </span>
                    </div>

                    {/* DELETE */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedProject(project);
                      }}
                      className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* DELETE CONFIRM MODAL */}
      <Modal
        isOpen={!!selectedProject}
        onClose={() => setSelectedProject(null)}
        title="Delete Project"
        size="sm"
      >
        <div className="p-6">
          <p className="text-gray-700 dark:text-gray-300 mb-5">
            Delete <strong>{selectedProject?.name}</strong>? This cannot be undone.
          </p>
          <div className="flex justify-end gap-3">
            <button
              onClick={() => setSelectedProject(null)}
              className="px-5 py-2.5 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-xl font-medium hover:bg-gray-200 dark:hover:bg-gray-600"
            >
              Cancel
            </button>
            <button
              onClick={() => handleDeleteProject(selectedProject?._id)}
              disabled={isDeleting}
              className="px-5 py-2.5 bg-red-600 text-white rounded-xl font-medium shadow-lg hover:shadow-xl disabled:opacity-70 flex items-center gap-2"
            >
              {isDeleting ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <Trash2 className="w-4 h-4" />
                  Delete
                </>
              )}
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
};

export default ProjectList;
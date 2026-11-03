import React, { useState, lazy, Suspense, useEffect, useCallback } from 'react';
import { Edit3, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAppDispatch } from '@/hooks/useAppStore';
import { toast } from 'react-hot-toast';
import { Modal } from '../ui/reusableComponents/index';
import { projectsApi, useGetProjectQuery } from '../../features/projects/projectsApi';
import ProjectCommentSection from './ProjectCommentSection';
import ProjectMembersList from './ProjectMembersList';
import ProjectTaskList from './ProjectTaskList';
import { useAuth } from '../../hooks/useAuth';
import useSocketEvents from '../../hooks/useSocketEvents';
import useSocketSync from '../../hooks/useSocketSync';

const LazyEditProjectForm = lazy(() => import('./EditProjectForm'));

export interface ProjectDetailsProps {
  projectId: string;
}

const ProjectDetails: React.FC<ProjectDetailsProps> = ({ projectId }) => {
  const { data: project, isLoading: loadingProject, refetch } = useGetProjectQuery(projectId);
  const [isEditProjectModalOpen, setIsEditProjectModalOpen] = useState(false);

  const projectData = (project as any)?.data?.project;
  const { on, emit, isConnected } = useSocketEvents();
  const dispatch = useAppDispatch();
  const { markSynced, shouldRefetch } = useSocketSync('getTasks');

  const { user } = useAuth();
  const currentUserId = user?._id;

  const handleUpdateProject = useCallback(
    (updatedProject: any) => {
      if (updatedProject._id !== projectId?.toString()) return;
      if (updatedProject.owner === currentUserId?.toString()) return;

      markSynced();

      dispatch(
        projectsApi.util.updateQueryData('getProject' as any, projectId as any, (draft: any) => {
          if (draft?.data?.project?._id === updatedProject._id) {
            draft.data.project = { ...draft.data.project, ...updatedProject };
          }
        })
      );
      toast.success('The Project has been updated.');
    },
    [projectId, dispatch, markSynced, currentUserId]
  );

  useEffect(() => {
    if (!projectId || !on || !emit) return;

    const joinAndListen = () => {
      emit('joinProjects', [projectId]);
      on('projectUpdated', handleUpdateProject);
    };

    if (isConnected) {
      joinAndListen();
    }

    const cleanupConnect = on('connect', () => {
      joinAndListen();
    });

    return () => {
      cleanupConnect();
      emit('leaveProject', projectId);
    };
  }, [projectId, on, emit, isConnected, handleUpdateProject]);

  useEffect(() => {
    if (shouldRefetch()) {
      refetch();
    }
  }, [projectId, shouldRefetch, refetch]);

  if (loadingProject) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity }}
          className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  if (!projectData) {
    return <div className="text-center py-20 text-red-500">Project not found.</div>;
  }

  return (
    <>
      <div>
        <div className="grid grid-cols-1 lg:grid-cols-10 gap-8">
          {/* LEFT COLUMN: Project Info + Tasks */}
          <div className="lg:col-span-7 space-y-8">
            {/* TOP: Project Info */}
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-[#F9FAFB] dark:bg-[#18181b] rounded-2xl shadow-lg p-4"
            >
              <div className="flex items-start justify-between mb-2">
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                  {projectData.name}
                </h1>
                <button
                  onClick={() => setIsEditProjectModalOpen(true)}
                  className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition"
                >
                  <Edit3 className="w-5 h-5 text-blue-600" />
                </button>
              </div>
              <p className="text-gray-600 dark:text-gray-300 mb-2">
                {projectData.description || 'No description.'}
              </p>
            </motion.section>

            {/* BOTTOM: Project Tasks */}
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-[#F9FAFB] dark:bg-[#18181b] rounded-2xl shadow-lg p-6"
            >
              <ProjectTaskList projectId={projectId} />
            </motion.section>
          </div>

          {/* RIGHT COLUMN: Members + Comments */}
          <div className="lg:col-span-3 space-y-8">
            {/* TOP: Team Members */}
            <motion.section
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-[#F9FAFB] dark:bg-[#18181b] rounded-2xl shadow-lg p-6 overflow-hidden"
            >
              <ProjectMembersList projectId={projectId} />
            </motion.section>
            {/* BOTTOM: Comments */}
            <motion.section
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-[#F9FAFB] dark:bg-[#18181b] max-h-[400px] rounded-2xl shadow-lg p-5 flex flex-col"
            >
              <ProjectCommentSection projectId={projectId} disableAutoScroll={true} />
            </motion.section>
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
                <Loader2 className="w-6 h-6 animate-spin mx-auto dark:text-white" />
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
    </>
  );
};

export default ProjectDetails;

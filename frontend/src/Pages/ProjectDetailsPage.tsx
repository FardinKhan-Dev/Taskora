import React from 'react';
import { useParams } from 'react-router-dom';
import ProjectDetails from '@/components/projects/ProjectDetails';
import PageMeta from '@/components/common/PageMeta';

const ProjectDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();

  return (
    <>
      <PageMeta title="Project Details | Taskora" description="View project tasks and progress" />
      <ProjectDetails projectId={id!} />
    </>
  );
};

export default ProjectDetailsPage;

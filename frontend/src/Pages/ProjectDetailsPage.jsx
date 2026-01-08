import React from 'react';
import { useParams } from 'react-router-dom';
import ProjectDetails from '../components/projects/ProjectDetails';
import MainLayout from '../components/layout/MainLayout';

const ProjectDetailsPage = () => {
    const { id } = useParams();

    return (
        <MainLayout>
                <ProjectDetails projectId={id} />
        </MainLayout>
    );
};

export default ProjectDetailsPage;

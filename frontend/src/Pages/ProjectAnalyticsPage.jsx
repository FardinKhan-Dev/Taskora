import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { ChevronLeft, TrendingUp, Loader2, Info } from 'lucide-react';
import MainLayout from '../components/layout/MainLayout';
import { AnalyticCard } from '../components/ui/reusableComponents';
import { useGetProjectAnalyticsQuery } from '../features/analytics/analyticsApi';


const ProjectAnalyticsPage = () => {
    const { projectId } = useParams(); 
    
    const { data: analytics, isLoading, isError, error } = useGetProjectAnalyticsQuery(projectId);

    const projectName = analytics?.projectName || `Project ${projectId}`;

    if (isLoading) {
        return (
            <MainLayout>
                <div className="flex items-center justify-center min-h-[50vh]">
                    <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
                    <p className="ml-3 text-lg text-gray-600 dark:text-gray-300">Loading comprehensive analysis...</p>
                </div>
            </MainLayout>
        );
    }

    if (isError || !analytics) {
        const message = error?.data?.message || 'Could not load detailed project analysis.';
        return (
            <MainLayout>
                <div className="p-6 text-red-500 bg-red-50 dark:bg-red-900/20 rounded-xl flex items-center">
                    <Info className="w-5 h-5 mr-2" /> Error: {message}
                </div>
            </MainLayout>
        );
    }

    const completionRate = (analytics.completionRate * 100).toFixed(1);
    const averageTime = analytics.averageCompletionTime || 'N/A';
    const totalTasks = analytics.totalTasks || 0;

    return (
        <MainLayout>
            <div className="mb-6">
                <Link to={`/projects/${projectId}`} className="flex items-center text-blue-600 dark:text-blue-400 hover:underline mb-4">
                    <ChevronLeft className="w-4 h-4 mr-1" /> Back to Project Hub
                </Link>
                <h1 className="text-4xl font-extrabold text-gray-900 dark:text-white flex items-center gap-4">
                    <TrendingUp className="w-8 h-8 text-purple-600" /> 
                    {projectName} Analytics
                </h1>
                <p className="text-gray-600 dark:text-gray-400 mt-2">
                    Deep-dive insights into project health, performance, and bottlenecks.
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
                <AnalyticCard title="Completion Rate" value={`${completionRate}%`} />
                <AnalyticCard title="Total Tasks" value={totalTasks} />
                <AnalyticCard title="Avg. Completion Time" value={averageTime} />
            </div>
            <div className="bg-white dark:bg-gray-800 p-8 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
                    Task Flow Over Time
                </h2>
                <div className="h-64 flex items-center justify-center text-gray-500">
                    [Placeholder for chart visualization (e.g., Line Chart of tasks completed vs. tasks created)]
                </div>
            </div>
            
        </MainLayout>
    );
};


export default ProjectAnalyticsPage;
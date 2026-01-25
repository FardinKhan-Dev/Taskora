import React from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useGetProjectsQuery } from '../features/projects/projectsApi';
import { useGetTasksQuery } from '../features/tasks/tasksApi';
import { LayoutDashboard, CheckSquare, Loader2, ArrowRight, Folder } from 'lucide-react';
import { motion } from 'framer-motion';

const SearchResultsPage = () => {
    const [searchParams] = useSearchParams();
    const query = searchParams.get('q') || '';

    // Fetch filtered projects
    const {
        data: projectsData,
        isLoading: isProjectsLoading
    } = useGetProjectsQuery({ search: query }, { skip: !query });

    // Fetch filtered tasks
    const {
        data: tasksData,
        isLoading: isTasksLoading
    } = useGetTasksQuery({ search: query }, { skip: !query });

    const projects = projectsData?.projects || [];
    const tasks = tasksData?.tasks || [];

    const isLoading = isProjectsLoading || isTasksLoading;
    const hasResults = projects.length > 0 || tasks.length > 0;

    if (!query) {
        return (
            <div className="flex flex-col items-center justify-center h-[calc(100vh-4rem)] text-gray-400">
                <SearchIcon className="w-16 h-16 mb-4 opacity-20" />
                <p className="text-lg font-medium">Type something to search...</p>
            </div>
        );
    }

    return (
        <div className="p-6 max-w-7xl mx-auto space-y-8">
            <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100 flex items-center">
                Search Results for
                <span className="ml-2 text-blue-600 dark:text-blue-400">"{query}"</span>
            </h1>

            {isLoading ? (
                <div className="flex items-center justify-center py-20">
                    <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
                </div>
            ) : !hasResults ? (
                <div className="text-center py-20 bg-gray-50 dark:bg-gray-800/50 rounded-2xl border border-dashed border-gray-300 dark:border-gray-700">
                    <p className="text-gray-500 dark:text-gray-400">No results found matching your query.</p>
                </div>
            ) : (
                <div className="space-y-10">
                    {/* Projects Section */}
                    {projects.length > 0 && (
                        <section className="space-y-4">
                            <h2 className="text-lg font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-2">
                                <Folder className="w-5 h-5" />
                                Projects ({projects.length})
                            </h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {projects.map(project => (
                                    <Link
                                        key={project?._id || project?.id}
                                        to={`/projects/${project?._id || project?.id}`}
                                        className="group p-5 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 hover:shadow-lg hover:border-blue-500/30 transition-all duration-200"
                                    >
                                        <div className="flex justify-between items-start mb-2">
                                            <h3 className="font-semibold text-gray-900 dark:text-gray-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                                                {project.name}
                                            </h3>
                                            <ArrowRight className="w-4 h-4 text-gray-400 opacity-0 group-hover:opacity-100 transition-all -translate-x-2 group-hover:translate-x-0" />
                                        </div>
                                        <p className="text-sm text-gray-500 dark:text-gray-400 line-clamp-2">
                                            {project.description || 'No description provided.'}
                                        </p>
                                    </Link>
                                ))}
                            </div>
                        </section>
                    )}

                    {/* Tasks Section */}
                    {tasks.length > 0 && (
                        <section className="space-y-4">
                            <h2 className="text-lg font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-2">
                                <CheckSquare className="w-5 h-5" />
                                Tasks ({tasks.length})
                            </h2>
                            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
                                {tasks.map((task, index) => (
                                    <div
                                        key={task?._id || task?.id}
                                        className={`p-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors flex items-center justify-between group ${index !== tasks.length - 1 ? 'border-b border-gray-100 dark:border-gray-700' : ''
                                            }`}
                                    >
                                        <div className="flex items-center gap-4 flex-1">
                                            <div className={`w-2 h-2 rounded-full ${task.priority === 'Urgent' ? 'bg-red-500' :
                                                    task.priority === 'High' ? 'bg-orange-500' :
                                                        task.priority === 'Medium' ? 'bg-blue-500' : 'bg-gray-400'
                                                }`} />
                                            <div>
                                                <h4 className="font-medium text-gray-900 dark:text-gray-100">{task.title}</h4>
                                                <div className="flex items-center gap-2 text-xs text-gray-500 mt-0.5">
                                                    <span className={`px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-700 ${task.status === 'Done' ? 'text-green-600 bg-green-50 dark:bg-green-900/20' : ''
                                                        }`}>
                                                        {task.status}
                                                    </span>
                                                    {task.project && <span>in Project</span>}
                                                </div>
                                            </div>
                                        </div>

                                        <Link
                                            to={task.project ? `/projects/${task.project}` : '/tasks'}
                                            className="text-sm text-blue-600 hover:underline opacity-0 group-hover:opacity-100 transition-opacity"
                                        >
                                            View
                                        </Link>
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}
                </div>
            )}
        </div>
    );
};

const SearchIcon = ({ className }) => (
    <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
    >
        <circle cx="11" cy="11" r="8" />
        <path d="m21 21-4.3-4.3" />
    </svg>
);

export default SearchResultsPage;

import React from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useGetProjectsQuery } from '@/features/projects/projectsApi';
import { useGetTasksQuery } from '@/features/tasks/tasksApi';
import { CheckSquare, Loader2, ArrowRight, Folder } from 'lucide-react';
import PageMeta from '@/components/common/PageMeta';

const SearchResultsPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const query = searchParams.get('q') || '';

  // Fetch filtered projects
  const {
    data: projectsData,
    isLoading: isProjectsLoading
  } = useGetProjectsQuery({ search: query }, { skip: !query });

  const {
    data: tasksData,
    isLoading: isTasksLoading
  } = useGetTasksQuery({ search: query } as any, { skip: !query });

  const projects = (projectsData as any)?.projects || [];
  const tasks = (tasksData as any)?.tasks || [];

  const isLoading = isProjectsLoading || isTasksLoading;
  const hasResults = projects.length > 0 || tasks.length > 0;

  if (!query) {
    return (
      <div className="flex flex-col items-center justify-center h-[calc(100vh-4rem)] text-gray-400 dark:text-gray-500">
        <SearchIcon className="w-16 h-16 mb-4 opacity-20" />
        <p className="text-lg font-medium">Type something to search...</p>
      </div>
    );
  }

  return (
    <>
      <PageMeta title={`Search: ${query} | Task Management`} description={`Search results for ${query}`} />
      <div className="p-8 max-w-7xl mx-auto space-y-8 bg-white dark:bg-white/[0.02] min-h-[calc(100vh-120px)] rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white/90 flex items-center">
          Search Results for
          <span className="ml-2 text-brand-500">"{query}"</span>
        </h1>

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-brand-500" />
          </div>
        ) : !hasResults ? (
          <div className="text-center py-20 bg-gray-50 dark:bg-white/[0.03] rounded-2xl border border-dashed border-gray-200 dark:border-gray-800">
            <p className="text-gray-500 dark:text-gray-400 font-medium">No results found matching your query.</p>
          </div>
        ) : (
          <div className="space-y-10">
            {/* Projects Section */}
            {projects.length > 0 && (
              <section className="space-y-5">
                <h2 className="text-lg font-bold text-gray-800 dark:text-gray-200 flex items-center gap-2">
                  <Folder className="w-5 h-5 text-brand-500" />
                  Projects ({projects.length})
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {projects.map((project: any) => (
                    <Link
                      key={project?._id || project?.id}
                      to={`/projects/${project?._id || project?.id}`}
                      className="group p-6 bg-gray-50 dark:bg-white/[0.02] rounded-xl border border-gray-200 dark:border-gray-800 hover:border-brand-500/50 hover:shadow-md transition-all duration-200"
                    >
                      <div className="flex justify-between items-start mb-3">
                        <h3 className="font-bold text-gray-900 dark:text-white/90 group-hover:text-brand-500 transition-colors">
                          {project.name}
                        </h3>
                        <ArrowRight className="w-4 h-4 text-gray-400 opacity-0 group-hover:opacity-100 transition-all -translate-x-2 group-hover:translate-x-0" />
                      </div>
                      <p className="text-sm text-gray-500 dark:text-gray-400 line-clamp-2 font-medium leading-relaxed">
                        {project.description || 'No description provided.'}
                      </p>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* Tasks Section */}
            {tasks.length > 0 && (
              <section className="space-y-5">
                <h2 className="text-lg font-bold text-gray-800 dark:text-gray-200 flex items-center gap-2">
                  <CheckSquare className="w-5 h-5 text-brand-500" />
                  Tasks ({tasks.length})
                </h2>
                <div className="bg-gray-50 dark:bg-white/[0.02] rounded-2xl border border-gray-200 dark:border-gray-800 overflow-hidden">
                  {tasks.map((task: any, index: number) => (
                    <div
                      key={task?._id || task?.id}
                      className={`p-5 hover:bg-white dark:hover:bg-white/[0.05] transition-colors flex items-center justify-between group ${index !== tasks.length - 1 ? 'border-b border-gray-200 dark:border-gray-800' : ''
                        }`}
                    >
                      <div className="flex items-center gap-4 flex-1">
                        <div className={`w-3 h-3 rounded-full ${task.priority === 'Urgent' ? 'bg-red-500' :
                            task.priority === 'High' ? 'bg-orange-500' :
                              task.priority === 'Medium' ? 'bg-blue-500' : 'bg-gray-400'
                          }`} />
                        <div>
                          <h4 className="font-bold text-gray-900 dark:text-white/90">{task.title}</h4>
                          <div className="flex items-center gap-2 text-xs font-semibold text-gray-500 mt-1">
                            <span className={`px-2 py-0.5 rounded-full bg-gray-200 dark:bg-gray-700 ${task.status === 'completed' ? 'text-green-600 bg-green-100 dark:bg-green-500/20' : ''
                              }`}>
                              {task.status}
                            </span>
                            {task.project && <span>in Project</span>}
                          </div>
                        </div>
                      </div>

                      <Link
                        to={task.project ? `/projects/${task.project}` : '/tasks'}
                        className="text-sm font-semibold text-brand-500 hover:underline opacity-0 group-hover:opacity-100 transition-opacity"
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
    </>
  );
};

const SearchIcon: React.FC<{ className?: string }> = ({ className }) => (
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

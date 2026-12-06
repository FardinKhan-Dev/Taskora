import React from "react";
import { useSearchParams, Link } from "react-router-dom";
import { useGetProjectsQuery } from "@/features/projects/projectsApi";
import { useGetTasksQuery } from "@/features/tasks/tasksApi";
import { CheckSquare, Loader2, ArrowRight, Folder, Search } from "lucide-react";
import PageMeta from "@/components/common/PageMeta";

const SearchResultsPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const query = searchParams.get("q") || "";

  // Fetch filtered projects
  const { data: projectsData, isLoading: isProjectsLoading } =
    useGetProjectsQuery({ search: query }, { skip: !query });

  const { data: tasksData, isLoading: isTasksLoading } = useGetTasksQuery(
    { search: query } as any,
    { skip: !query },
  );

  const projects =
    (projectsData as any)?.data?.projects ||
    (projectsData as any)?.projects ||
    [];
  const tasks =
    (tasksData as any)?.data?.tasks || (tasksData as any)?.tasks || [];

  const isLoading = isProjectsLoading || isTasksLoading;
  const hasResults = projects.length > 0 || tasks.length > 0;

  if (!query) {
    return (
      <div className="flex h-[calc(100vh-160px)] flex-col items-center justify-center text-gray-400">
        <div className="mb-3 flex size-14 items-center justify-center rounded-2xl bg-gray-50 dark:bg-gray-800">
          <Search className="size-7 text-gray-300 dark:text-gray-600" />
        </div>
        <p className="text-theme-sm font-medium">Type a keyword above to search tasks and projects.</p>
      </div>
    );
  }

  return (
    <>
      <PageMeta
        title={`Search: ${query} | Taskora`}
        description={`Search results for ${query}`}
      />

      <div className="space-y-6">
        {/* Header Card */}
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-theme-xs sm:p-6 dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center gap-2.5">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/10">
              <Search className="size-5" />
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-xl font-bold text-gray-800 sm:text-2xl dark:text-white/90">
                Search Results for <span className="text-brand-500">"{query}"</span>
              </h1>
              <p className="text-theme-xs text-gray-500 dark:text-gray-400">
                Found {projects.length} project{projects.length === 1 ? "" : "s"} and {tasks.length} task{tasks.length === 1 ? "" : "s"}.
              </p>
            </div>
          </div>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="size-8 animate-spin text-brand-500" />
          </div>
        ) : !hasResults ? (
          <div className="rounded-2xl border border-dashed border-gray-200 bg-white p-12 text-center shadow-theme-xs dark:border-gray-800 dark:bg-gray-900">
            <Search className="mx-auto mb-3 size-10 text-gray-300 dark:text-gray-600" />
            <p className="text-theme-sm font-semibold text-gray-700 dark:text-gray-300">
              No results found matching "{query}".
            </p>
            <p className="mt-1 text-theme-xs text-gray-500 dark:text-gray-400">
              Try searching with another keyword or check for typos.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Projects Section */}
            {projects.length > 0 && (
              <section className="space-y-3">
                <h2 className="flex items-center gap-2 text-base font-bold text-gray-800 dark:text-white/90">
                  <Folder className="size-4.5 text-brand-500" />
                  Projects ({projects.length})
                </h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {projects.map((project: any) => (
                    <Link
                      key={project?._id || project?.id}
                      to={`/projects/${project?._id || project?.id}`}
                      className="group flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-5 shadow-theme-xs transition hover:border-brand-300 hover:shadow-theme-sm dark:border-gray-800 dark:bg-gray-900 dark:hover:border-brand-500/50"
                    >
                      <div>
                        <div className="mb-2 flex items-start justify-between gap-2">
                          <h3 className="truncate text-theme-sm font-bold text-gray-800 transition group-hover:text-brand-500 dark:text-white/90">
                            {project.name}
                          </h3>
                          <ArrowRight className="size-4 shrink-0 text-gray-400 transition-transform group-hover:translate-x-1 group-hover:text-brand-500" />
                        </div>
                        <p className="line-clamp-2 text-theme-xs text-gray-500 dark:text-gray-400">
                          {project.description || "No description provided."}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* Tasks Section */}
            {tasks.length > 0 && (
              <section className="space-y-3">
                <h2 className="flex items-center gap-2 text-base font-bold text-gray-800 dark:text-white/90">
                  <CheckSquare className="size-4.5 text-brand-500" />
                  Tasks ({tasks.length})
                </h2>
                <div className="space-y-2.5">
                  {tasks.map((task: any) => (
                    <div
                      key={task?._id || task?.id}
                      className="group flex items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white p-3.5 shadow-theme-xs transition hover:border-brand-300 dark:border-gray-800 dark:bg-gray-900 dark:hover:border-brand-500/50"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <span
                          className={`size-2.5 shrink-0 rounded-full ${
                            task.priority === "Urgent"
                              ? "bg-error-500"
                              : task.priority === "High"
                                ? "bg-warning-500"
                                : task.priority === "Medium"
                                  ? "bg-brand-500"
                                  : "bg-gray-400"
                          }`}
                        />
                        <div className="min-w-0">
                          <h4 className="truncate text-theme-sm font-semibold text-gray-800 dark:text-white/90">
                            {task.title}
                          </h4>
                          <div className="mt-0.5 flex items-center gap-2 text-[11px] text-gray-500 dark:text-gray-400">
                            <span className="rounded-full bg-gray-100 px-2 py-0.5 font-medium dark:bg-gray-800">
                              {task.status || "To Do"}
                            </span>
                            {task.project && (
                              <span className="truncate">In Project</span>
                            )}
                          </div>
                        </div>
                      </div>

                      <Link
                        to={
                          task.project
                            ? `/projects/${
                                typeof task.project === "string"
                                  ? task.project
                                  : task.project._id
                              }`
                            : "/tasks"
                        }
                        className="inline-flex shrink-0 items-center gap-1 text-theme-xs font-semibold text-brand-500 hover:text-brand-600 hover:underline"
                      >
                        View
                        <ArrowRight className="size-3.5" />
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

export default SearchResultsPage;

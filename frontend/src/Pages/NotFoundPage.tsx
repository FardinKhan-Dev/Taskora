import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Home, Search, ArrowLeft, Moon, Sun, Monitor } from "lucide-react";
import PageMeta from "@/components/common/PageMeta";

const NotFoundPage: React.FC = () => {
  const navigate = useNavigate();
  const [theme, setTheme] = useState("system");
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const applyTheme = () => {
      if (theme === "system") {
        const systemPrefersDark = window.matchMedia(
          "(prefers-color-scheme: dark)",
        ).matches;
        setIsDark(systemPrefersDark);
      } else {
        setIsDark(theme === "dark");
      }
    };

    applyTheme();

    if (theme === "system") {
      const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
      const handler = () => applyTheme();
      mediaQuery.addEventListener("change", handler);
      return () => mediaQuery.removeEventListener("change", handler);
    }
  }, [theme]);

  return (
    <>
      <PageMeta
        title="404 Not Found | Taskora"
        description="Page not found"
      />
      <div
        className={`flex min-h-screen items-center justify-center p-4 transition-colors duration-300 ${
          isDark ? "bg-gray-950 text-white/90" : "bg-gray-50 text-gray-800"
        }`}
      >
        <div className="relative z-10 mx-auto w-full max-w-2xl text-center">
          {/* Big 404 Heading */}
          <div className="mb-4">
            <h1 className="text-8xl font-black tracking-tight text-brand-500 sm:text-9xl">
              404
            </h1>
          </div>

          {/* Message */}
          <div className="mb-8 space-y-2">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Oops! Page Not Found
            </h2>
            <p className="mx-auto max-w-md text-theme-sm text-gray-500 dark:text-gray-400">
              The page you are looking for might have been removed, had its name
              changed, or is temporarily unavailable.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="mb-10 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-gray-200 bg-white px-5 py-2.5 text-theme-sm font-medium text-gray-700 shadow-theme-xs transition hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-white/5"
            >
              <ArrowLeft className="size-4" />
              <span>Go Back</span>
            </button>

            <button
              type="button"
              onClick={() => navigate("/")}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-brand-500 px-5 py-2.5 text-theme-sm font-medium text-white shadow-theme-xs transition hover:bg-brand-600"
            >
              <Home className="size-4" />
              <span>Go to Home</span>
            </button>
          </div>

          {/* Popular Links Card */}
          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-theme-xs sm:p-6 dark:border-gray-800 dark:bg-gray-900">
            <div className="mb-4 flex items-center justify-center gap-2 text-theme-sm font-semibold text-gray-700 dark:text-gray-300">
              <Search className="size-4 text-brand-500" />
              <span>Looking for something specific?</span>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              {[
                { label: "Dashboard", path: "/dashboard" },
                { label: "Tasks", path: "/tasks" },
                { label: "Kanban", path: "/tasks/kanban" },
                { label: "Projects", path: "/projects" },
                { label: "Analytics", path: "/analytics" },
                { label: "Team", path: "/team" },
              ].map((link) => (
                <button
                  key={link.path}
                  type="button"
                  onClick={() => navigate(link.path)}
                  className="cursor-pointer rounded-lg border border-gray-200 bg-gray-50 px-3.5 py-1.5 text-theme-xs font-medium text-gray-600 transition hover:border-brand-300 hover:bg-white hover:text-brand-500 dark:border-gray-800 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-white"
                >
                  {link.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Theme Toggle in 404 */}
        <div className="fixed bottom-6 right-6 z-50">
          <div className="flex items-center gap-1 rounded-full border border-gray-200 bg-white/90 p-1 shadow-theme-md backdrop-blur-md dark:border-gray-800 dark:bg-gray-900/90">
            <button
              type="button"
              onClick={() => setTheme("light")}
              className={`rounded-full p-2 transition ${
                theme === "light"
                  ? "bg-brand-500 text-white"
                  : "text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-white"
              }`}
              title="Light Mode"
            >
              <Sun className="size-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setTheme("dark")}
              className={`rounded-full p-2 transition ${
                theme === "dark"
                  ? "bg-brand-500 text-white"
                  : "text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-white"
              }`}
              title="Dark Mode"
            >
              <Moon className="size-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setTheme("system")}
              className={`rounded-full p-2 transition ${
                theme === "system"
                  ? "bg-brand-500 text-white"
                  : "text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-white"
              }`}
              title="System Default"
            >
              <Monitor className="size-3.5" />
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default NotFoundPage;

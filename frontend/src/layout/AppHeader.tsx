"use client";

import { ThemeToggleButton } from "@/components/common/ThemeToggleButton";
import NotificationDropdown from "@/components/header/NotificationDropdown";
import UserDropdown from "@/components/header/UserDropdown";
import { useSidebar } from "@/context/SidebarContext";
import { cn } from "@/utils";
import { Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router";

const AppHeader: React.FC = () => {
  const { t } = useTranslation("header");
  const inputRef = useRef<HTMLInputElement>(null);
  const mobileInputRef = useRef<HTMLInputElement>(null);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const navigate = useNavigate();

  const handleSearchSubmit = (e: React.FormEvent, isMobile = false) => {
    e.preventDefault();
    const ref = isMobile ? mobileInputRef : inputRef;
    const val = ref.current?.value.trim();
    if (val) {
      navigate(`/search?q=${encodeURIComponent(val)}`);
      if (isMobile) {
        setIsMobileSearchOpen(false);
      }
    }
  };

  const { isMobileOpen, toggleSidebar, toggleMobileSidebar } = useSidebar();

  const handleToggle = () => {
    if (window.innerWidth >= 1280) {
      toggleSidebar();
    } else {
      toggleMobileSidebar();
    }
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key === "k") {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  return (
    <header className="sticky top-0 z-40 flex w-full flex-col border-b border-gray-200 bg-white/95 backdrop-blur-xs dark:border-white/[0.07] dark:bg-[#0e0e12]/80 dark:backdrop-blur-xl">
      {/* Main Navbar Row */}
      <div className="flex w-full items-center justify-between px-3 py-2.5 sm:px-6 sm:py-3">
        {/* Left Side: Sidebar Toggle + Logo (mobile/tablet) + Search Bar (tablet/desktop) */}
        <div className="flex items-center gap-2 sm:gap-4 min-w-0">
          <button
            type="button"
            className={cn(
              "flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-gray-200 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700 dark:border-gray-800 dark:text-gray-400 dark:hover:bg-white/5 dark:hover:text-white",
              isMobileOpen && "bg-gray-100 dark:bg-white/5",
            )}
            onClick={handleToggle}
            aria-label={t("toggleSidebar")}
          >
            {isMobileOpen ? (
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  fillRule="evenodd"
                  clipRule="evenodd"
                  d="M6.21967 7.28131C5.92678 6.98841 5.92678 6.51354 6.21967 6.22065C6.51256 5.92775 6.98744 5.92775 7.28033 6.22065L11.999 10.9393L16.7176 6.22078C17.0105 5.92789 17.4854 5.92788 17.7782 6.22078C18.0711 6.51367 18.0711 6.98855 17.7782 7.28144L13.0597 12L17.7782 16.7186C18.0711 17.0115 18.0711 17.4863 17.7782 17.7792C17.4854 18.0721 17.0105 18.0721 16.7176 17.7792L11.999 13.0607L7.28033 17.7794C6.98744 18.0722 6.51256 18.0722 6.21967 17.7794C5.92678 17.4865 5.92678 17.0116 6.21967 16.7187L10.9384 12L6.21967 7.28131Z"
                  fill="currentColor"
                />
              </svg>
            ) : (
              <svg
                className="rtl:-scale-x-100"
                width="16"
                height="12"
                viewBox="0 0 16 12"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  fillRule="evenodd"
                  clipRule="evenodd"
                  d="M0.583252 1C0.583252 0.585788 0.919038 0.25 1.33325 0.25H14.6666C15.0808 0.25 15.4166 0.585786 15.4166 1C15.4166 1.41421 15.0808 1.75 14.6666 1.75L1.33325 1.75C0.919038 1.75 0.583252 1.41422 0.583252 1ZM0.583252 11C0.583252 10.5858 0.919038 10.25 1.33325 10.25L14.6666 10.25C15.0808 10.25 15.4166 10.5858 15.4166 11C15.4166 11.4142 15.0808 11.75 14.6666 11.75L1.33325 11.75C0.919038 11.75 0.583252 11.4142 0.583252 11ZM1.33325 5.25C0.919038 5.25 0.583252 5.58579 0.583252 6C0.583252 6.41421 0.919038 6.75 1.33325 6.75L7.99992 6.75C8.41413 6.75 8.74992 6.41421 8.74992 6C8.74992 5.58579 8.41413 5.25 7.99992 5.25L1.33325 5.25Z"
                  fill="currentColor"
                />
              </svg>
            )}
          </button>

          {/* Logo visible on mobile & tablet (below xl) */}
          <Link to="/" className="flex items-center gap-1.5 sm:gap-2 shrink-0 xl:hidden">
            <img
              className="h-6 w-6 sm:h-7 sm:w-7 object-contain"
              src="/Taskora_logo.png"
              alt="Taskora Logo"
            />
            <span className="text-base sm:text-lg font-bold tracking-tight text-gray-900 dark:text-white">
              Taskora
            </span>
          </Link>

          {/* Search bar visible on tablet & desktop (sm and above) */}
          <div className="hidden sm:block">
            <form onSubmit={(e) => handleSearchSubmit(e, false)}>
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5">
                  <Search className="size-4 text-gray-400 dark:text-gray-500" />
                </span>
                <input
                  ref={inputRef}
                  type="text"
                  placeholder={t("searchPlaceholder")}
                  className="h-10 w-44 rounded-lg border border-gray-200 bg-gray-50/70 py-2 ps-10 pe-14 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 transition-all focus:border-brand-500 focus:bg-white focus:outline-none md:w-60 lg:w-72 xl:w-96 dark:border-gray-800 dark:bg-white/3 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-500 dark:focus:bg-transparent"
                />
                <button
                  type="submit"
                  aria-label="Submit search"
                  className="absolute inset-y-1.5 right-1.5 hidden cursor-pointer items-center gap-0.5 rounded-md border border-gray-200 bg-white px-2 text-[11px] font-medium text-gray-500 shadow-xs hover:bg-gray-50 xl:inline-flex dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700"
                >
                  <span>⌘</span>
                  <span>K</span>
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Right Side: Options (Mobile Search Button + Theme + Notifications + User) */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 md:gap-3 shrink-0">
          {/* Mobile Search Toggle Button (visible only on < sm) */}
          <button
            type="button"
            onClick={() => setIsMobileSearchOpen((prev) => !prev)}
            aria-label="Toggle mobile search"
            className={cn(
              "flex h-9 w-9 sm:hidden cursor-pointer items-center justify-center rounded-full border border-gray-200 bg-white text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white",
              isMobileSearchOpen && "bg-gray-100 text-brand-500 dark:bg-gray-800 dark:text-brand-400",
            )}
          >
            <Search className="size-4" />
          </button>

          {/* Dark Mode Toggle */}
          <ThemeToggleButton />

          {/* Notifications Dropdown */}
          <NotificationDropdown />

          {/* User Profile Dropdown */}
          <UserDropdown />
        </div>
      </div>

      {/* Expandable Mobile Search Bar (visible on < sm when toggled) */}
      {isMobileSearchOpen && (
        <div className="border-t border-gray-200 bg-gray-50/80 px-3 py-2.5 sm:hidden dark:border-gray-800 dark:bg-gray-950">
          <form onSubmit={(e) => handleSearchSubmit(e, true)}>
            <div className="relative">
              <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                <Search className="size-4 text-gray-400 dark:text-gray-500" />
              </span>
              <input
                ref={mobileInputRef}
                type="text"
                placeholder={t("searchPlaceholder")}
                autoFocus
                className="h-10 w-full rounded-lg border border-gray-200 bg-white py-2 ps-9 pe-20 text-sm text-gray-800 outline-none focus:border-brand-500 dark:border-gray-800 dark:bg-gray-900 dark:text-white/90"
              />
              <button
                type="submit"
                className="absolute inset-y-1.5 right-1.5 cursor-pointer rounded-md bg-brand-500 px-3 text-xs font-medium text-white transition-colors hover:bg-brand-600"
              >
                Search
              </button>
            </div>
          </form>
        </div>
      )}
    </header>
  );
};

export default AppHeader;
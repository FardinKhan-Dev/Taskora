import React, { useEffect, useState, lazy, Suspense } from "react";
import {
  AlertTriangle,
  Calendar,
  Settings,
  Bell,
  Shield,
  Palette,
  Key,
  Clock,
  Check,
  Home,
  ListChecks,
  Moon,
  Sun,
  Loader2,
  CheckCircle,
  LogOut,
  Trash2,
  X,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import {
  useDeleteAccountMutation,
  useGetUserProfileQuery,
  useUpdateUserProfileMutation,
} from "@/features/user/userApi";
import { useLogoutMutation } from "@/features/auth/authApi";
import { useTheme } from "@/context/ThemeContext";
import toast from "react-hot-toast";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import PageMeta from "@/components/common/PageMeta";
import { Modal } from "@/components/ui/reusableComponents";
import {
  FormModalHeader,
  MODAL_CARD_CLASS,
  MODAL_INPUT_CLASS,
  MODAL_LABEL_CLASS,
} from "@/components/common/FormModalShell";

const LazyChangePasswordForm = lazy(
  () => import("@/components/user/ChangePasswordForm"),
);

const tabs = [
  { id: "general", label: "General", icon: Settings },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "security", label: "Security", icon: Shield },
  { id: "appearance", label: "Appearance", icon: Palette },
];

const COMMON_TIMEZONES = [
  "UTC",
  "Asia/Kolkata",
  "America/New_York",
  "America/Los_Angeles",
  "America/Chicago",
  "Europe/London",
  "Europe/Berlin",
  "Asia/Dubai",
  "Asia/Tokyo",
  "Australia/Sydney",
];

interface SettingsPageProps {
  onClose?: () => void;
}

const SettingsPage: React.FC<SettingsPageProps> = ({ onClose }) => {
  const { data, isLoading, isError } = useGetUserProfileQuery();
  const [updateSettings, { isLoading: isSaving }] =
    useUpdateUserProfileMutation();
  const [deleteAccount, { isLoading: isDeletingAccount }] =
    useDeleteAccountMutation();
  const [logoutMutation, { isLoading: isLoggingOut }] = useLogoutMutation();
  const { theme, toggleTheme } = useTheme();

  const [activeTab, setActiveTab] = useState("general");
  const [isPasswordChange, setIsPasswordChange] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");

  const user = (data?.data as any)?.user;
  const settings = user?.settings || {};

  // Local state initialized from API
  const [selectedTimezone, setSelectedTimezone] = useState(
    settings.timezone ||
      Intl.DateTimeFormat().resolvedOptions().timeZone ||
      "UTC",
  );
  const [timeFormat, setTimeFormat] = useState<"12h" | "24h">(
    settings.timeFormat || "12h",
  );
  const [weekStartsOn, setWeekStartsOn] = useState<"monday" | "sunday">(
    settings.weekStartsOn || "monday",
  );
  const [defaultTaskView, setDefaultTaskView] = useState<"list" | "kanban">(
    settings.defaultTaskView || "list",
  );
  const [defaultTaskPriority, setDefaultTaskPriority] = useState<
    "Low" | "Medium" | "High"
  >(settings.defaultTaskPriority || "Medium");
  const [defaultLandingPage, setDefaultLandingPage] = useState<string>(
    settings.defaultLandingPage || "/dashboard",
  );
  const [emailNotifications, setEmailNotifications] = useState(
    settings.emailNotifications ?? true,
  );
  const [pushNotifications, setPushNotifications] = useState(
    settings.pushNotifications ?? true,
  );
  const [taskReminders, setTaskReminders] = useState(
    settings.taskReminders ?? true,
  );
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(
    settings.twoFactorEnabled ?? false,
  );

  // Sync local state when profile settings load from API
  useEffect(() => {
    if (!user?.settings) return;
    const s = user.settings;
    if (s.timezone) setSelectedTimezone(s.timezone);
    if (s.timeFormat) setTimeFormat(s.timeFormat);
    if (s.weekStartsOn) setWeekStartsOn(s.weekStartsOn);
    if (s.defaultTaskView) setDefaultTaskView(s.defaultTaskView);
    if (s.defaultTaskPriority) setDefaultTaskPriority(s.defaultTaskPriority);
    if (s.defaultLandingPage) setDefaultLandingPage(s.defaultLandingPage);
    if (typeof s.emailNotifications === "boolean") {
      setEmailNotifications(s.emailNotifications);
    }
    if (typeof s.pushNotifications === "boolean") {
      setPushNotifications(s.pushNotifications);
    }
    if (typeof s.taskReminders === "boolean") {
      setTaskReminders(s.taskReminders);
    }
    if (typeof s.twoFactorEnabled === "boolean") {
      setTwoFactorEnabled(s.twoFactorEnabled);
    }
  }, [user]);

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (deleteConfirmText.trim().toUpperCase() !== "DELETE") return;
    try {
      await deleteAccount().unwrap();
      toast.success("Your account has been permanently deleted.");
    } catch {
      toast.error("Failed to delete account.");
    }
  };

  // Toggle helper
  const handleToggle = async (
    key: string,
    currentValue: boolean,
    setter: (val: boolean) => void,
  ) => {
    const nextVal = !currentValue;
    setter(nextVal);
    try {
      await updateSettings({
        settings: {
          ...settings,
          [key]: nextVal,
        },
      }).unwrap();
      toast.success("Preferences updated!");
    } catch {
      setter(currentValue); // Revert on failure
      toast.error("Failed to update setting.");
    }
  };

  // Shared preference update helper
  const handleSelectSetting = async <T extends string>(
    key: string,
    nextValue: T,
    prevValue: T,
    setter: (val: T) => void,
    successMessage = "Preference saved!",
  ) => {
    setter(nextValue);
    try {
      await updateSettings({
        settings: {
          ...settings,
          [key]: nextValue,
        },
      }).unwrap();
      toast.success(successMessage);
    } catch {
      setter(prevValue);
      toast.error("Failed to save preference.");
    }
  };

  // Theme switch handler
  const handleThemeChange = async (targetTheme: "light" | "dark") => {
    if (theme !== targetTheme) {
      toggleTheme();
    }
    try {
      await updateSettings({
        settings: {
          ...settings,
          theme: targetTheme,
        },
      }).unwrap();
      toast.success(`${targetTheme === "dark" ? "Dark" : "Light"} theme applied!`);
    } catch {
      toast.error("Failed to save theme.");
    }
  };

  const handleSignOut = async () => {
    try {
      await logoutMutation().unwrap();
      toast.success("Signed out successfully");
    } catch {
      toast.error("Failed to sign out.");
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center rounded-2xl border border-gray-200 bg-white p-6 shadow-theme-lg dark:border-gray-800 dark:bg-gray-900">
        <Loader2 className="size-8 animate-spin text-brand-500" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-theme-lg dark:border-gray-800 dark:bg-gray-900">
        <div className="rounded-xl border border-error-200 bg-error-50 p-6 text-center text-theme-sm text-error-600 dark:border-error-500/20 dark:bg-error-500/10 dark:text-error-400">
          Failed to load settings. Please try again.
        </div>
      </div>
    );
  }

  return (
    <>
      {!onClose && (
        <>
          <PageMeta
            title="Settings | Taskora"
            description="Manage your Taskora account preferences, notifications, security, and appearance"
          />
          <PageBreadcrumb pageTitle="Settings" />
        </>
      )}
      <div
        className={`w-full rounded-2xl border border-gray-200 bg-white p-5 sm:p-6 dark:border-gray-800 dark:bg-gray-900 ${
          onClose ? "shadow-theme-lg" : "shadow-theme-xs"
        }`}
      >
        {/* HEADER */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-gray-100 pb-5 dark:border-gray-800">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/10">
              <Settings className="size-5" />
            </span>
            <div>
              <h2 className="text-xl font-bold text-gray-800 dark:text-white/90">
                Account Settings
              </h2>
              <p className="text-theme-xs text-gray-500 dark:text-gray-400">
                Manage your preferences, security settings, and notifications.
              </p>
            </div>
          </div>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close settings"
              className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-white/5 dark:hover:text-gray-200"
            >
              <X className="size-5" />
            </button>
          )}
        </div>

      {/* TABS & PANELS */}
      <div className="mt-5 flex flex-col gap-6 sm:flex-row">
        {/* TABS NAVIGATION */}
        <div className="w-full shrink-0 sm:w-52">
          <div className="flex flex-row gap-1 overflow-x-auto pb-1 sm:flex-col sm:overflow-visible sm:pb-0">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-theme-sm font-medium transition ${
                    isActive
                      ? "bg-brand-50 text-brand-600 shadow-theme-xs dark:bg-brand-500/10 dark:text-brand-400"
                      : "text-gray-600 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-white/5 dark:hover:text-white"
                  }`}
                >
                  <Icon className="size-4 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* TAB PANELS */}
        <div className="min-w-0 flex-1">
          <AnimatePresence mode="wait">
            {/* GENERAL TAB */}
            {activeTab === "general" && (
              <motion.div
                key="general"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="space-y-5"
              >
                <div>
                  <h3 className="text-base font-bold text-gray-800 dark:text-white/90">
                    General Preferences
                  </h3>
                  <p className="mt-0.5 text-theme-xs text-gray-500 dark:text-gray-400">
                    Customize your timezone, date format, task defaults, and start page.
                  </p>
                </div>

                {/* Timezone & Landing Page */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-gray-100 bg-gray-50/60 p-4 dark:border-gray-800 dark:bg-gray-800/40">
                    <label className={MODAL_LABEL_CLASS}>
                      <Clock className="mr-1.5 inline size-4 text-brand-500" />
                      Timezone
                    </label>
                    <select
                      value={selectedTimezone}
                      onChange={(e) =>
                        void handleSelectSetting(
                          "timezone",
                          e.target.value,
                          selectedTimezone,
                          setSelectedTimezone,
                          "Timezone updated!",
                        )
                      }
                      className={MODAL_INPUT_CLASS}
                    >
                      {COMMON_TIMEZONES.map((tz) => (
                        <option key={tz} value={tz}>
                          {tz}
                        </option>
                      ))}
                    </select>
                    <p className="mt-1.5 text-[11px] text-gray-500 dark:text-gray-400">
                      Used for scheduling reminders and task due dates.
                    </p>
                  </div>

                  <div className="rounded-xl border border-gray-100 bg-gray-50/60 p-4 dark:border-gray-800 dark:bg-gray-800/40">
                    <label className={MODAL_LABEL_CLASS}>
                      <Home className="mr-1.5 inline size-4 text-brand-500" />
                      Default Landing Page
                    </label>
                    <select
                      value={defaultLandingPage}
                      onChange={(e) =>
                        void handleSelectSetting(
                          "defaultLandingPage",
                          e.target.value,
                          defaultLandingPage,
                          setDefaultLandingPage,
                          "Default landing page saved!",
                        )
                      }
                      className={MODAL_INPUT_CLASS}
                    >
                      <option value="/dashboard">Dashboard</option>
                      <option value="/tasks">Tasks (List)</option>
                      <option value="/tasks/kanban">Tasks (Kanban)</option>
                      <option value="/projects">Projects</option>
                    </select>
                    <p className="mt-1.5 text-[11px] text-gray-500 dark:text-gray-400">
                      Page opened automatically after signing in.
                    </p>
                  </div>
                </div>

                {/* Date & Time Format */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-gray-100 bg-gray-50/60 p-4 dark:border-gray-800 dark:bg-gray-800/40">
                    <label className={MODAL_LABEL_CLASS}>
                      <Clock className="mr-1.5 inline size-4 text-brand-500" />
                      Time Format
                    </label>
                    <select
                      value={timeFormat}
                      onChange={(e) =>
                        void handleSelectSetting(
                          "timeFormat",
                          e.target.value as "12h" | "24h",
                          timeFormat,
                          setTimeFormat,
                          "Time format saved!",
                        )
                      }
                      className={MODAL_INPUT_CLASS}
                    >
                      <option value="12h">12-hour (e.g., 2:30 PM)</option>
                      <option value="24h">24-hour (e.g., 14:30)</option>
                    </select>
                  </div>

                  <div className="rounded-xl border border-gray-100 bg-gray-50/60 p-4 dark:border-gray-800 dark:bg-gray-800/40">
                    <label className={MODAL_LABEL_CLASS}>
                      <Calendar className="mr-1.5 inline size-4 text-brand-500" />
                      Week Starts On
                    </label>
                    <select
                      value={weekStartsOn}
                      onChange={(e) =>
                        void handleSelectSetting(
                          "weekStartsOn",
                          e.target.value as "monday" | "sunday",
                          weekStartsOn,
                          setWeekStartsOn,
                          "Week start preference saved!",
                        )
                      }
                      className={MODAL_INPUT_CLASS}
                    >
                      <option value="monday">Monday</option>
                      <option value="sunday">Sunday</option>
                    </select>
                  </div>
                </div>

                {/* Default Task Preferences */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-gray-100 bg-gray-50/60 p-4 dark:border-gray-800 dark:bg-gray-800/40">
                    <label className={MODAL_LABEL_CLASS}>
                      <ListChecks className="mr-1.5 inline size-4 text-brand-500" />
                      Default Task View
                    </label>
                    <select
                      value={defaultTaskView}
                      onChange={(e) =>
                        void handleSelectSetting(
                          "defaultTaskView",
                          e.target.value as "list" | "kanban",
                          defaultTaskView,
                          setDefaultTaskView,
                          "Default task view saved!",
                        )
                      }
                      className={MODAL_INPUT_CLASS}
                    >
                      <option value="list">List View</option>
                      <option value="kanban">Kanban Board</option>
                    </select>
                  </div>

                  <div className="rounded-xl border border-gray-100 bg-gray-50/60 p-4 dark:border-gray-800 dark:bg-gray-800/40">
                    <label className={MODAL_LABEL_CLASS}>
                      <ListChecks className="mr-1.5 inline size-4 text-brand-500" />
                      Default Task Priority
                    </label>
                    <select
                      value={defaultTaskPriority}
                      onChange={(e) =>
                        void handleSelectSetting(
                          "defaultTaskPriority",
                          e.target.value as "Low" | "Medium" | "High",
                          defaultTaskPriority,
                          setDefaultTaskPriority,
                          "Default priority saved!",
                        )
                      }
                      className={MODAL_INPUT_CLASS}
                    >
                      <option value="Low">Low</option>
                      <option value="Medium">Medium</option>
                      <option value="High">High</option>
                    </select>
                  </div>
                </div>
              </motion.div>
            )}

            {/* NOTIFICATIONS TAB */}
            {activeTab === "notifications" && (
              <motion.div
                key="notifications"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="space-y-4"
              >
                <div>
                  <h3 className="text-base font-bold text-gray-800 dark:text-white/90">
                    Notification Preferences
                  </h3>
                  <p className="mt-0.5 text-theme-xs text-gray-500 dark:text-gray-400">
                    Choose how and when you want to receive alerts.
                  </p>
                </div>

                {/* Email Notifications */}
                <div className="flex items-center justify-between rounded-xl border border-gray-100 bg-gray-50/60 p-4 dark:border-gray-800 dark:bg-gray-800/40">
                  <div>
                    <p className="text-theme-sm font-semibold text-gray-800 dark:text-white/90">
                      Email Notifications
                    </p>
                    <p className="text-theme-xs text-gray-500 dark:text-gray-400">
                      Receive project task updates and comments in your inbox.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handleToggle(
                        "emailNotifications",
                        emailNotifications,
                        setEmailNotifications,
                      )
                    }
                    disabled={isSaving}
                    aria-label="Toggle email notifications"
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                      emailNotifications
                        ? "bg-brand-500"
                        : "bg-gray-200 dark:bg-gray-700"
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block size-5 transform rounded-full bg-white shadow-theme-xs transition duration-200 ease-in-out ${
                        emailNotifications ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>

                {/* In-app Push Notifications */}
                <div className="flex items-center justify-between rounded-xl border border-gray-100 bg-gray-50/60 p-4 dark:border-gray-800 dark:bg-gray-800/40">
                  <div>
                    <p className="text-theme-sm font-semibold text-gray-800 dark:text-white/90">
                      In-app Push Alerts
                    </p>
                    <p className="text-theme-xs text-gray-500 dark:text-gray-400">
                      Show popup alerts when teammates assign or update tasks.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handleToggle(
                        "pushNotifications",
                        pushNotifications,
                        setPushNotifications,
                      )
                    }
                    disabled={isSaving}
                    aria-label="Toggle push notifications"
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                      pushNotifications
                        ? "bg-brand-500"
                        : "bg-gray-200 dark:bg-gray-700"
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block size-5 transform rounded-full bg-white shadow-theme-xs transition duration-200 ease-in-out ${
                        pushNotifications ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>

                {/* Task Due Reminders */}
                <div className="flex items-center justify-between rounded-xl border border-gray-100 bg-gray-50/60 p-4 dark:border-gray-800 dark:bg-gray-800/40">
                  <div>
                    <p className="text-theme-sm font-semibold text-gray-800 dark:text-white/90">
                      Task Reminders
                    </p>
                    <p className="text-theme-xs text-gray-500 dark:text-gray-400">
                      Get reminders before tasks reach their scheduled deadline.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handleToggle(
                        "taskReminders",
                        taskReminders,
                        setTaskReminders,
                      )
                    }
                    disabled={isSaving}
                    aria-label="Toggle task reminders"
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                      taskReminders
                        ? "bg-brand-500"
                        : "bg-gray-200 dark:bg-gray-700"
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block size-5 transform rounded-full bg-white shadow-theme-xs transition duration-200 ease-in-out ${
                        taskReminders ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>
              </motion.div>
            )}

            {/* SECURITY TAB */}
            {activeTab === "security" && (
              <motion.div
                key="security"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="space-y-5"
              >
                <div>
                  <h3 className="text-base font-bold text-gray-800 dark:text-white/90">
                    Security & Credentials
                  </h3>
                  <p className="mt-0.5 text-theme-xs text-gray-500 dark:text-gray-400">
                    Protect your account with passwords and two-factor authentication.
                  </p>
                </div>

                {/* Change Password Card */}
                <div className="flex flex-col gap-3 rounded-xl border border-gray-100 bg-gray-50/60 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-gray-800 dark:bg-gray-800/40">
                  <div>
                    <p className="text-theme-sm font-semibold text-gray-800 dark:text-white/90">
                      Account Password
                    </p>
                    <p className="text-theme-xs text-gray-500 dark:text-gray-400">
                      Change your current password to keep your account secure.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsPasswordChange(true)}
                    className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-gray-200 bg-white px-4 py-2 text-theme-sm font-medium text-gray-700 shadow-theme-xs transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-white/5"
                  >
                    <Key className="size-4 text-brand-500" />
                    Change Password
                  </button>
                </div>

                {/* Two-Factor Authentication */}
                <div className="flex items-center justify-between rounded-xl border border-gray-100 bg-gray-50/60 p-4 dark:border-gray-800 dark:bg-gray-800/40">
                  <div>
                    <p className="text-theme-sm font-semibold text-gray-800 dark:text-white/90">
                      Two-Factor Authentication
                    </p>
                    <p className="text-theme-xs text-gray-500 dark:text-gray-400">
                      Require an extra authentication check on new sign-ins.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handleToggle(
                        "twoFactorEnabled",
                        twoFactorEnabled,
                        setTwoFactorEnabled,
                      )
                    }
                    disabled={isSaving}
                    aria-label="Toggle two-factor authentication"
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                      twoFactorEnabled
                        ? "bg-brand-500"
                        : "bg-gray-200 dark:bg-gray-700"
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block size-5 transform rounded-full bg-white shadow-theme-xs transition duration-200 ease-in-out ${
                        twoFactorEnabled ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>

                {/* Session info */}
                <div className="flex flex-col gap-3 rounded-xl border border-gray-100 bg-gray-50/60 p-4 text-theme-xs text-gray-600 sm:flex-row sm:items-center sm:justify-between dark:border-gray-800 dark:bg-gray-800/40 dark:text-gray-400">
                  <div>
                    <div className="flex items-center gap-2 font-medium text-gray-800 dark:text-white/90">
                      <CheckCircle className="size-4 text-success-500" />
                      Current Session Active
                    </div>
                    <p className="mt-1">
                      Signed in as <strong>{user?.email}</strong>.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    disabled={isLoggingOut}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-error-200 bg-error-50 px-3.5 py-2 text-theme-xs font-medium text-error-600 transition hover:bg-error-100 disabled:opacity-50 dark:border-error-500/30 dark:bg-error-500/10 dark:text-error-400 dark:hover:bg-error-500/20"
                  >
                    {isLoggingOut ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <LogOut className="size-3.5" />
                    )}
                    Sign Out
                  </button>
                </div>

                {/* Danger Zone: Delete Account */}
                <div className="flex flex-col gap-3 rounded-xl border border-error-200 bg-error-50/60 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-error-500/30 dark:bg-error-500/5">
                  <div>
                    <div className="flex items-center gap-2 text-theme-sm font-semibold text-error-700 dark:text-error-400">
                      <AlertTriangle className="size-4" />
                      Danger Zone
                    </div>
                    <p className="mt-0.5 text-theme-xs text-error-600/80 dark:text-error-400/80">
                      Permanently delete your account and personal tasks. This cannot be undone.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsDeleteModalOpen(true)}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-error-600 px-4 py-2 text-theme-xs font-medium text-white shadow-theme-xs transition hover:bg-error-500"
                  >
                    <Trash2 className="size-3.5" />
                    Delete Account
                  </button>
                </div>
              </motion.div>
            )}

            {/* APPEARANCE TAB */}
            {activeTab === "appearance" && (
              <motion.div
                key="appearance"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="space-y-5"
              >
                <div>
                  <h3 className="text-base font-bold text-gray-800 dark:text-white/90">
                    Appearance & Theme
                  </h3>
                  <p className="mt-0.5 text-theme-xs text-gray-500 dark:text-gray-400">
                    Select your preferred interface color mode.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {/* Light Theme Card */}
                  <button
                    type="button"
                    onClick={() => handleThemeChange("light")}
                    className={`flex cursor-pointer items-center justify-between rounded-xl border p-4 text-left transition ${
                      theme === "light"
                        ? "border-brand-500 bg-brand-50/60 shadow-theme-xs dark:bg-brand-500/10"
                        : "border-gray-200 bg-white hover:border-gray-300 dark:border-gray-800 dark:bg-gray-800/40 dark:hover:border-gray-700"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex size-10 items-center justify-center rounded-xl bg-warning-50 text-warning-500 dark:bg-warning-500/10">
                        <Sun className="size-5" />
                      </div>
                      <div>
                        <p className="text-theme-sm font-semibold text-gray-800 dark:text-white/90">
                          Light Mode
                        </p>
                        <p className="text-[11px] text-gray-500 dark:text-gray-400">
                          Crisp white layout
                        </p>
                      </div>
                    </div>
                    {theme === "light" && (
                      <Check className="size-5 text-brand-500" />
                    )}
                  </button>

                  {/* Dark Theme Card */}
                  <button
                    type="button"
                    onClick={() => handleThemeChange("dark")}
                    className={`flex cursor-pointer items-center justify-between rounded-xl border p-4 text-left transition ${
                      theme === "dark"
                        ? "border-brand-500 bg-brand-50/60 shadow-theme-xs dark:bg-brand-500/10"
                        : "border-gray-200 bg-white hover:border-gray-300 dark:border-gray-800 dark:bg-gray-800/40 dark:hover:border-gray-700"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex size-10 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/10">
                        <Moon className="size-5" />
                      </div>
                      <div>
                        <p className="text-theme-sm font-semibold text-gray-800 dark:text-white/90">
                          Dark Mode
                        </p>
                        <p className="text-[11px] text-gray-500 dark:text-gray-400">
                          Easy on the eyes
                        </p>
                      </div>
                    </div>
                    {theme === "dark" && (
                      <Check className="size-5 text-brand-500" />
                    )}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* CHANGE PASSWORD MODAL */}
      <Modal
        isOpen={isPasswordChange}
        onClose={() => setIsPasswordChange(false)}
        title="Change Password"
        size="md"
      >
        <Suspense
          fallback={
            <div className="flex items-center justify-center p-8">
              <Loader2 className="size-6 animate-spin text-brand-500" />
            </div>
          }
        >
          <LazyChangePasswordForm onClose={() => setIsPasswordChange(false)} />
        </Suspense>
      </Modal>

      {/* DELETE ACCOUNT CONFIRM MODAL */}
      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => {
          setIsDeleteModalOpen(false);
          setDeleteConfirmText("");
        }}
        size="sm"
      >
        <div className={MODAL_CARD_CLASS}>
          <FormModalHeader
            title="Delete Account"
            subtitle="This action is permanent and irreversible."
            onClose={() => {
              setIsDeleteModalOpen(false);
              setDeleteConfirmText("");
            }}
          />
          <form onSubmit={(e) => void handleDeleteAccount(e)} className="p-5 sm:p-6">
            <p className="text-sm leading-relaxed text-gray-600 dark:text-gray-400">
              All your personal tasks, team memberships, and profile data will be removed. Type{" "}
              <strong className="text-error-600 dark:text-error-400">DELETE</strong> below to confirm.
            </p>
            <input
              type="text"
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder="Type DELETE to confirm"
              className={`${MODAL_INPUT_CLASS} mt-4`}
              required
            />
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setIsDeleteModalOpen(false);
                  setDeleteConfirmText("");
                }}
                className="rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-white/5"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={
                  isDeletingAccount ||
                  deleteConfirmText.trim().toUpperCase() !== "DELETE"
                }
                className="inline-flex items-center gap-2 rounded-lg bg-error-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-error-500 disabled:opacity-50"
              >
                {isDeletingAccount && <Loader2 className="size-4 animate-spin" />}
                Delete Permanently
              </button>
            </div>
          </form>
        </div>
      </Modal>
      </div>
    </>
  );
};

export default SettingsPage;

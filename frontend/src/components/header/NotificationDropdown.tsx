import { cn } from "@/utils";
import { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router";
import { Dropdown } from "../ui/dropdown/Dropdown";
import { DropdownItem } from "../ui/dropdown/DropdownItem";
import { useGetTasksQuery } from "@/features/tasks/tasksApi";
import { useGetTeamInvitesQuery } from "@/features/team/teamApi";
import { useAuth } from "@/hooks/useAuth";
import useSocketEvents from "@/hooks/useSocketEvents";
import {
  Bell,
  CheckCircle2,
  AlertCircle,
  Clock,
  MessageSquare,
  UserPlus,
  X,
} from "lucide-react";

interface LiveNotification {
  id: string;
  title: string;
  description: string;
  type: "task" | "comment" | "member" | "alert";
  time: string;
  link?: string;
  isRead: boolean;
}

export default function NotificationDropdown() {
  const [isOpen, setIsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [liveNotifications, setLiveNotifications] = useState<LiveNotification[]>(
    [],
  );

  const { user } = useAuth();
  const { data: tasksData } = useGetTasksQuery();
  const { data: invitesData, refetch: refetchInvites } =
    useGetTeamInvitesQuery();
  const { on, isConnected } = useSocketEvents();
  const navigate = useNavigate();

  const tasks = (tasksData as any)?.data?.tasks || [];
  const receivedInvites = invitesData?.data?.receivedInvites ?? [];

  // Generate notifications from real tasks (e.g., due soon, blocked, urgent)
  useEffect(() => {
    if (!Array.isArray(tasks) || tasks.length === 0) return;

    const taskNotifications: LiveNotification[] = [];

    tasks.forEach((t: any) => {
      if (t.status === "Blocked") {
        taskNotifications.push({
          id: `blocked-${t._id}`,
          title: `Task Blocked: ${t.title}`,
          description: "This task was marked as Blocked and requires attention.",
          type: "alert",
          time: t.updatedAt
            ? new Date(t.updatedAt).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })
            : "Recently",
          link: t.project ? `/projects/${t.project}` : "/tasks",
          isRead: false,
        });
      } else if (t.priority === "Urgent" && t.status !== "Done") {
        taskNotifications.push({
          id: `urgent-${t._id}`,
          title: `Urgent Priority: ${t.title}`,
          description: `Due: ${
            t.dueDate ? new Date(t.dueDate).toLocaleDateString() : "No date set"
          }`,
          type: "task",
          time: "Urgent",
          link: t.project ? `/projects/${t.project}` : "/tasks",
          isRead: false,
        });
      }
    });

    setLiveNotifications((prev) => {
      // Merge task notifications with existing realtime socket notifications
      const existingIds = new Set(prev.map((n) => n.id));
      const newItems = taskNotifications.filter((n) => !existingIds.has(n.id));
      const combined = [...newItems, ...prev].slice(0, 15);
      return combined;
    });
  }, [tasks]);

  // Update unread count
  useEffect(() => {
    const unread =
      liveNotifications.filter((n) => !n.isRead).length +
      receivedInvites.length;
    setUnreadCount(unread);
  }, [liveNotifications, receivedInvites.length]);

  // Listen for real-time socket events
  const handleTaskCreated = useCallback((newTask: any) => {
    setLiveNotifications((prev) => [
      {
        id: `created-${newTask._id || Date.now()}`,
        title: `New Task Created`,
        description: `"${newTask.title}" was added.`,
        type: "task",
        time: "Just now",
        link: newTask.project ? `/projects/${newTask.project}` : "/tasks",
        isRead: false,
      },
      ...prev,
    ]);
  }, []);

  const handleCommentCreated = useCallback((newComment: any) => {
    setLiveNotifications((prev) => [
      {
        id: `comment-${newComment._id || Date.now()}`,
        title: `New Message`,
        description: `${newComment.user?.name || "Teammate"}: "${
          newComment.content?.slice(0, 45) || ""
        }..."`,
        type: "comment",
        time: "Just now",
        link: newComment.project ? `/projects/${newComment.project}` : "/messages",
        isRead: false,
      },
      ...prev,
    ]);
  }, []);

  const handleMemberJoined = useCallback((data: any) => {
    setLiveNotifications((prev) => [
      {
        id: `member-${Date.now()}`,
        title: `New Team Member`,
        description: `${
          data.member?.user?.name || "A user"
        } joined the project.`,
        type: "member",
        time: "Just now",
        link: data.projectId ? `/projects/${data.projectId}` : "/team",
        isRead: false,
      },
      ...prev,
    ]);
  }, []);

  const handleTeamInvited = useCallback(
    (payload: any) => {
      void refetchInvites();
      const isReceived = payload?.role === "received";
      const inviterName = payload?.inviter?.name || "A teammate";
      const inviteeName =
        payload?.invitee?.name || payload?.invitee?.email || "a user";

      setLiveNotifications((prev) => [
        {
          id: `team-invited-${payload?.inviteId || Date.now()}`,
          title: isReceived ? "Team Invitation" : "Invitation Sent",
          description: isReceived
            ? `${inviterName} invited you to join their team.`
            : `Invitation sent to ${inviteeName}.`,
          type: "member",
          time: "Just now",
          link: "/team",
          isRead: false,
        },
        ...prev,
      ]);
    },
    [refetchInvites],
  );

  const handleTeamInviteAccepted = useCallback(
    (payload: any) => {
      void refetchInvites();
      const ownerId = payload?.owner?._id;
      const currentUserId = user?._id || (user as { id?: string } | null)?.id;
      const isOwner = Boolean(ownerId && currentUserId && ownerId === currentUserId);
      const memberName = payload?.member?.name || "A teammate";
      const ownerName = payload?.owner?.name || "Team owner";

      setLiveNotifications((prev) => [
        {
          id: `team-accepted-${payload?.inviteId || Date.now()}`,
          title: "Team Invite Accepted",
          description: isOwner
            ? `${memberName} accepted your invitation and joined your team.`
            : `You joined ${ownerName}'s team.`,
          type: "member",
          time: "Just now",
          link: "/team",
          isRead: false,
        },
        ...prev,
      ]);
    },
    [refetchInvites, user],
  );

  const handleTeamInviteDeclined = useCallback(
    (payload: any) => {
      void refetchInvites();
      const memberName = payload?.member?.name || "A user";
      setLiveNotifications((prev) => [
        {
          id: `team-declined-${payload?.inviteId || Date.now()}`,
          title: "Invitation Declined",
          description: `${memberName} declined your team invitation.`,
          type: "alert",
          time: "Just now",
          link: "/team",
          isRead: false,
        },
        ...prev,
      ]);
    },
    [refetchInvites],
  );

  const handleTeamInviteCancelled = useCallback(() => {
    void refetchInvites();
  }, [refetchInvites]);

  const handleProjectInvitation = useCallback((payload: any) => {
    const project = payload?.project;
    if (!project?._id) return;
    const notifId = `project-invite-${project._id}`;
    setLiveNotifications((prev) => {
      if (prev.some((n) => n.id === notifId)) return prev;
      return [
        {
          id: notifId,
          title: "Added to Project",
          description: project.name
            ? `You were added to "${project.name}".`
            : "You were added to a new project.",
          type: "member",
          time: "Just now",
          link: `/projects/${project._id}`,
          isRead: false,
        },
        ...prev,
      ];
    });
  }, []);

  const handleMemberRemoved = useCallback((payload: any) => {
    const projectName = payload?.member?.project?.name || payload?.project?.name;
    setLiveNotifications((prev) => [
      {
        id: `project-removed-${payload?.project?._id || Date.now()}`,
        title: "Removed from Project",
        description: projectName
          ? `You were removed from "${projectName}".`
          : "You were removed from a project.",
        type: "alert",
        time: "Just now",
        link: "/projects",
        isRead: false,
      },
      ...prev,
    ]);
  }, []);

  const handleTeamMemberRemoved = useCallback((payload: any) => {
    const ownerName = payload?.owner?.name || "Team owner";
    setLiveNotifications((prev) => [
      {
        id: `team-removed-${Date.now()}`,
        title: "Removed from Team",
        description: `You were removed from ${ownerName}'s team.`,
        type: "alert",
        time: "Just now",
        link: "/team",
        isRead: false,
      },
      ...prev,
    ]);
  }, []);

  const handleTeamMemberLeft = useCallback(
    (payload: any) => {
      const currentUserId = user?._id || (user as { id?: string } | null)?.id;
      const isOwner = payload?.ownerId && currentUserId === payload.ownerId;
      if (!isOwner) return;

      const memberName = payload?.member?.name || "A member";
      setLiveNotifications((prev) => [
        {
          id: `team-left-${Date.now()}`,
          title: "Member Left Team",
          description: `${memberName} left your team.`,
          type: "alert",
          time: "Just now",
          link: "/team",
          isRead: false,
        },
        ...prev,
      ]);
    },
    [user],
  );

  useEffect(() => {
    if (!isConnected || !on) return;

    const unsub1 = on("task:created", handleTaskCreated);
    const unsub2 = on("comment:created", handleCommentCreated);
    const unsub3 = on("memberJoined", handleMemberJoined);
    const unsub4 = on("team:invited", handleTeamInvited);
    const unsub5 = on("team:inviteAccepted", handleTeamInviteAccepted);
    const unsub6 = on("team:inviteDeclined", handleTeamInviteDeclined);
    const unsub7 = on("team:inviteCancelled", handleTeamInviteCancelled);
    const unsub8 = on("projectInvitation", handleProjectInvitation);
    const unsub9 = on("memberRemoved", handleMemberRemoved);
    const unsub10 = on("team:memberRemoved", handleTeamMemberRemoved);
    const unsub11 = on("team:memberLeft", handleTeamMemberLeft);

    return () => {
      unsub1();
      unsub2();
      unsub3();
      unsub4();
      unsub5();
      unsub6();
      unsub7();
      unsub8();
      unsub9();
      unsub10();
      unsub11();
    };
  }, [
    isConnected,
    on,
    handleTaskCreated,
    handleCommentCreated,
    handleMemberJoined,
    handleTeamInvited,
    handleTeamInviteAccepted,
    handleTeamInviteDeclined,
    handleTeamInviteCancelled,
    handleProjectInvitation,
    handleMemberRemoved,
    handleTeamMemberRemoved,
    handleTeamMemberLeft,
  ]);

  const toggleDropdown = useCallback(() => {
    setIsOpen((prev) => !prev);
  }, []);

  const closeDropdown = useCallback(() => {
    setIsOpen(false);
  }, []);

  const handleNotificationClick = (item: LiveNotification) => {
    setLiveNotifications((prev) =>
      prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n)),
    );
    closeDropdown();
    if (item.link) {
      navigate(item.link);
    }
  };

  const handleMarkAllRead = () => {
    setLiveNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  const getNotificationIcon = (type: LiveNotification["type"]) => {
    switch (type) {
      case "alert":
        return <AlertCircle className="size-5 text-error-500" />;
      case "comment":
        return <MessageSquare className="size-5 text-brand-500" />;
      case "member":
        return <UserPlus className="size-5 text-success-500" />;
      case "task":
      default:
        return <Clock className="size-5 text-warning-500" />;
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        className="dropdown-toggle relative flex h-9 w-9 sm:h-11 sm:w-11 cursor-pointer items-center justify-center rounded-full border border-gray-200 bg-white text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white"
        onClick={toggleDropdown}
        aria-label="Notifications"
      >
        <span
          className={cn(
            "absolute right-0.5 top-0.5 z-10 h-2 w-2 rounded-full bg-brand-500",
            unreadCount === 0 ? "hidden" : "flex",
          )}
        >
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-500 opacity-75"></span>
        </span>
        <Bell className="size-4 sm:size-5" />
      </button>

      <Dropdown
        isOpen={isOpen}
        onClose={closeDropdown}
        className="fixed inset-x-3 top-16 mt-1 flex max-h-[calc(100vh-5.5rem)] w-auto flex-col rounded-2xl border border-gray-200 bg-white p-3 shadow-theme-lg sm:absolute sm:inset-x-auto sm:top-auto sm:right-0 sm:mt-3 sm:max-h-[460px] sm:w-96 dark:border-gray-800 dark:bg-gray-900"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-100 pb-3 dark:border-gray-800">
          <div className="flex items-center gap-2">
            <h5 className="text-base font-bold text-gray-800 dark:text-white/90">
              Notifications
            </h5>
            {unreadCount > 0 && (
              <span className="rounded-full bg-brand-50 px-2 py-0.5 text-theme-xs font-semibold text-brand-500 dark:bg-brand-500/10">
                {unreadCount} new
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="text-theme-xs font-medium text-brand-500 hover:text-brand-600 dark:text-brand-400"
              >
                Mark all read
              </button>
            )}
            <button
              type="button"
              onClick={closeDropdown}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              aria-label="Close notifications"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        {/* Notifications List */}
        <ul className="custom-scrollbar flex flex-1 flex-col overflow-y-auto divide-y divide-gray-100 dark:divide-gray-800">
          {receivedInvites.map((invite) => {
            const inviterName = invite.owner?.name || "Someone";
            return (
              <li key={`invite-${invite._id}`}>
                <DropdownItem
                  onItemClick={() => {
                    closeDropdown();
                    navigate("/team");
                  }}
                  className="flex cursor-pointer items-start gap-3 bg-brand-50/40 p-3 text-left transition hover:bg-brand-50/70 dark:bg-brand-500/10 dark:hover:bg-brand-500/15"
                >
                  <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-100 dark:bg-brand-500/20">
                    <UserPlus className="size-5 text-brand-600 dark:text-brand-400" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <h6 className="truncate text-theme-xs font-semibold text-gray-900 dark:text-white">
                        Team Invitation
                      </h6>
                      <span className="shrink-0 text-[10px] font-medium text-brand-500">
                        Pending
                      </span>
                    </span>
                    <p className="line-clamp-2 text-theme-xs text-gray-600 dark:text-gray-300">
                      {inviterName} invited you to join their team. Click to respond.
                    </p>
                  </span>
                  <span className="mt-2 size-2 shrink-0 rounded-full bg-brand-500" />
                </DropdownItem>
              </li>
            );
          })}

          {receivedInvites.length === 0 && liveNotifications.length === 0 ? (
            <div className="py-10 text-center text-gray-400">
              <CheckCircle2 className="mx-auto mb-2 size-8 text-gray-300 dark:text-gray-600" />
              <p className="text-theme-sm font-semibold text-gray-700 dark:text-gray-300">
                All caught up!
              </p>
              <p className="text-theme-xs text-gray-500 dark:text-gray-400">
                No pending alerts or notifications.
              </p>
            </div>
          ) : (
            liveNotifications.map((n) => (
              <li key={n.id}>
                <DropdownItem
                  onItemClick={() => handleNotificationClick(n)}
                  className={`flex cursor-pointer items-start gap-3 p-3 text-left transition hover:bg-gray-50 dark:hover:bg-white/5 ${
                    !n.isRead
                      ? "bg-brand-50/30 dark:bg-brand-500/5"
                      : "bg-transparent"
                  }`}
                >
                  <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-gray-100 dark:bg-gray-800">
                    {getNotificationIcon(n.type)}
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <h6
                        className={`truncate text-theme-xs font-semibold ${
                          !n.isRead
                            ? "text-gray-900 dark:text-white"
                            : "text-gray-700 dark:text-gray-300"
                        }`}
                      >
                        {n.title}
                      </h6>
                      <span className="shrink-0 text-[10px] text-gray-400">
                        {n.time}
                      </span>
                    </span>

                    <p className="line-clamp-2 text-theme-xs text-gray-500 dark:text-gray-400">
                      {n.description}
                    </p>
                  </span>

                  {!n.isRead && (
                    <span className="mt-2 size-2 shrink-0 rounded-full bg-brand-500" />
                  )}
                </DropdownItem>
              </li>
            ))
          )}
        </ul>

        {/* Footer */}
        <div className="border-t border-gray-100 pt-2 text-center dark:border-gray-800">
          <Link
            to="/tasks"
            onClick={closeDropdown}
            className="block rounded-lg py-1.5 text-center text-theme-xs font-medium text-brand-500 transition hover:text-brand-600 dark:text-brand-400"
          >
            View All Tasks & Activity →
          </Link>
        </div>
      </Dropdown>
    </div>
  );
}

import { useEffect, useCallback } from "react";
import { useDispatch } from "react-redux";
import toast from "react-hot-toast";
import { useNavigate, useLocation } from "react-router-dom";
import useSocketEvents from "../hooks/useSocketEvents";
import { useAuth } from "../hooks/useAuth";
import { useGetProjectsQuery } from "../features/projects/projectsApi";
import { projectsApi } from "../features/projects/projectsApi";

export default function SocketToastsListener() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const currentUserId = user?.id;
  const { on, emit, isConnected } = useSocketEvents();

  // ✅ 1. Fetch all projects so we can join their rooms
  const { data } = useGetProjectsQuery();

  // Extract IDs from the user's projects
  const projectIds = data?.data?.projects?.map((p) => p._id) || [];

  // ✅ 2. Join project rooms on mount and on reconnect
  useEffect(() => {
    if (!projectIds.length || !emit) return;

    const joinAll = () => {
      console.log(`🔌 SocketToastsListener joining ${projectIds.length} project rooms`);
      emit("joinProjects", projectIds);
    };

    // Join on connect/reconnect
    const offReconnect = on("connect", () => {
      console.log("🔄 Socket reconnected — rejoining all projects...");
      joinAll();
    });

    return () => offReconnect();
  }, [emit, on, projectIds.join(",")]);

  // ✅ 3. Handle user added to project
  const handleProjectInvitation = useCallback((payload) => {
    console.log('🔔 RECEIVED PROJECT INVITATION:', payload); // DEBUG
    const { project, member } = payload;
    if (!member?.user) {
      console.warn('❌ Invalid invitation payload:', payload);
      return;
    }

    dispatch(projectsApi.util.updateQueryData('getProjects', undefined, (draft) => {
      if (!draft?.data?.projects) return;

      if (!draft.data.projects.some((p) => p._id === project._id)) {
        draft.data.projects.push(project);

      }
    }));
    toast.success(
      member.project.name
        ? `🎉 You were added to "${member.project.name}"`
        : `🎉 You were added to a new project!`
    );
  },
    []
  );

  // ✅ 4. Handle user removed from project
  const handleMemberRemoved = useCallback(({ project, member }) => {

    if (!member?.user) return;
    dispatch(projectsApi.util.updateQueryData('getProjects', undefined, (draft) => {
      if (!draft?.data?.projects) return;
      const index = draft.data.projects.findIndex(p => p._id === project._id);
      if (index !== -1) draft.data.projects.splice(index, 1);
    }));

    toast.error(
      member.project.name
        ? `❌ You were removed from "${member.project.name}"`
        : `❌ You were removed from a project`
    );

    // Redirect if currently viewing the project
    // Use window.location.pathname to avoid stale closure issues
    const currentPath = window.location.pathname;
    if (currentPath === `/projects/${project._id}` || currentPath.startsWith(`/projects/${project._id}/`)) {
      navigate('/projects');
    }

  },
    [navigate]
  );

  // ✅ 5. Handle member joined
  const handleMemberJoined = useCallback(
    ({ projectId, member, addedBy }) => {

      console.log('🔔 RECEIVED MEMBER JOINED:', { projectId, member, addedBy });
      if (!member?.user) return;

      if (addedBy?.toString() === currentUserId?.toString()) {
        return;
      } else {
        toast(`${member.user.name} joined ${member.project.name ? ` "${member.project.name}"` : ""} 👋`);
      }
    },
    [currentUserId]
  );

  // ✅ 6. Handle member left
  const handleMemberLeft = useCallback(({ projectId, userId, removedBy, member }) => {
    if (!member) return;

    if (removedBy?.toString() === currentUserId?.toString()) {
      return;
    } else {
      toast(`👋 A member left from ${member.project.name ? ` "${member.project.name}"` : ""}`);
    }


  },
    [currentUserId]
  );

  // ✅ 7. Handle role changes
  const handleRoleChanged = useCallback(
    ({ projectId, member, changedBy, projectName }) => {
      if (member.user._id === currentUserId) {
        toast.success(
          `⚙️ Your role in "${member.project.name || "a project"}" is now "${member.role}"`
        );
      } else if (changedBy === currentUserId) {
        return;
      } else {
        toast(`🔄 ${member.user.name}'s role changed to ${member.role}`);
      }
    },
    [currentUserId]
  );

  // ✅ 8. Register all socket listeners
  useEffect(() => {
    if (!on) return;

    console.log('✅ SocketToastsListener mounted');

    // Store cleanup functions
    const unsubs = [];

    // Function to register all listeners
    const registerListeners = () => {
      console.log('🔌 Registering Toast listeners NOW');

      unsubs.push(on("projectInvitation", handleProjectInvitation));
      unsubs.push(on("memberRemoved", handleMemberRemoved));
      unsubs.push(on("memberJoined", handleMemberJoined));
      unsubs.push(on("memberLeft", handleMemberLeft));
      unsubs.push(on("memberRoleChanged", handleRoleChanged));
    };

    // 1. If already connected, register immediately!
    if (isConnected) {
      console.log('⚡ Socket already connected - Registering immediately');
      registerListeners();
    }

    // 2. Also listen for future connect events (reconnections)
    const cleanupConnect = on("connect", () => {
      console.log('🔄 Socket connected/reconnected - Registering listeners');
      // Clear previous listeners to avoid duplicates on reconnect if any
      unsubs.forEach(unsub => unsub());
      unsubs.length = 0;
      registerListeners();
    });

    unsubs.push(cleanupConnect);

    return () => {
      unsubs.forEach(unsub => unsub());
    };
  }, [on, isConnected, handleProjectInvitation, handleMemberRemoved, handleMemberJoined, handleMemberLeft, handleRoleChanged]);

  return null;
}

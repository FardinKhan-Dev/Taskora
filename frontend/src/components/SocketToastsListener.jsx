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

  // ... (lines 15-64 remain unchanged)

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
    if (location.pathname === `/projects/${project._id}`) {
      navigate('/projects');
    }

  },
    [location.pathname, navigate]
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

    // Function to register all listeners
    const registerListeners = () => {
      console.log('🔌 Registering Toast listeners NOW');

      on("projectInvitation", handleProjectInvitation);
      on("memberRemoved", handleMemberRemoved);
      on("memberJoined", handleMemberJoined);
      on("memberLeft", handleMemberLeft);
      on("memberRoleChanged", handleRoleChanged);
    };

    // 1. If already connected, register immediately!
    if (isConnected) {
      console.log('⚡ Socket already connected - Registering immediately');
      registerListeners();
    }

    // 2. Also listen for future connect events (reconnections)
    const cleanupConnect = on("connect", () => {
      console.log('🔄 Socket connected/reconnected - Registering listeners');
      registerListeners();
    });

    return () => {
      cleanupConnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on, isConnected]); // added isConnected

  return null;
}

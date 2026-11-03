import { useEffect, useCallback } from 'react';
import { useAppDispatch } from '@/hooks/useAppStore';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import useSocketEvents from '@/hooks/useSocketEvents';
import { useAuth } from '@/hooks/useAuth';
import { useGetProjectsQuery, projectsApi } from '@/features/projects/projectsApi';
import type { Project, ProjectMember, User } from '@/types';

// --- Socket event payload types ---
interface ProjectInvitationPayload {
  project: Project;
  member: {
    user: User;
    project: { name: string };
  };
}

interface MemberRemovedPayload {
  project: Project;
  member: {
    user: User;
    project: { name: string };
  };
}

interface MemberJoinedPayload {
  projectId: string;
  member: {
    user: User;
    project: { name: string };
  };
  addedBy?: string;
}

interface MemberLeftPayload {
  projectId: string;
  userId: string;
  removedBy?: string;
  member: {
    user: User;
    project: { name: string };
  };
}

interface RoleChangedPayload {
  projectId: string;
  member: ProjectMember & { project: { name: string } };
  changedBy?: string;
  projectName?: string;
}

export default function SocketToastsListener(): null {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { user } = useAuth();
  const currentUserId = user?._id;
  const { on, emit, isConnected } = useSocketEvents();

  // Fetch all projects so we can join their rooms
  const { data } = useGetProjectsQuery();
  const projectIds = data?.data?.projects?.map((p) => p._id) ?? [];

  // Join project rooms on mount and on reconnect
  useEffect(() => {
    if (!projectIds.length || !emit) return;

    const joinAll = () => {
      console.log(`🔌 SocketToastsListener joining ${projectIds.length} project rooms`);
      emit('joinProjects', projectIds);
    };

    const offReconnect = on('connect', () => {
      console.log('🔄 Socket reconnected — rejoining all projects...');
      joinAll();
    });

    return () => offReconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [emit, on, projectIds.join(',')]);

  // Handle user added to project
  const handleProjectInvitation = useCallback((payload: unknown) => {
    const { project, member } = payload as ProjectInvitationPayload;
    if (!member?.user) return;

    dispatch(
      projectsApi.util.updateQueryData('getProjects', undefined, (draft) => {
        if (!draft?.data?.projects) return;
        if (!draft.data.projects.some((p) => p._id === project._id)) {
          draft.data.projects.push(project);
        }
      }),
    );
    toast.success(
      member.project.name
        ? `🎉 You were added to "${member.project.name}"`
        : `🎉 You were added to a new project!`,
    );
  }, [dispatch]);

  // Handle user removed from project
  const handleMemberRemoved = useCallback((payload: unknown) => {
    const { project, member } = payload as MemberRemovedPayload;
    if (!member?.user) return;

    dispatch(
      projectsApi.util.updateQueryData('getProjects', undefined, (draft) => {
        if (!draft?.data?.projects) return;
        const index = draft.data.projects.findIndex((p) => p._id === project._id);
        if (index !== -1) draft.data.projects.splice(index, 1);
      }),
    );

    toast.error(
      member.project.name
        ? `❌ You were removed from "${member.project.name}"`
        : `❌ You were removed from a project`,
    );

    const currentPath = window.location.pathname;
    if (
      currentPath === `/projects/${project._id}` ||
      currentPath.startsWith(`/projects/${project._id}/`)
    ) {
      void navigate('/projects');
    }
  }, [dispatch, navigate]);

  // Handle member joined
  const handleMemberJoined = useCallback((payload: unknown) => {
    const { member, addedBy } = payload as MemberJoinedPayload;
    if (!member?.user) return;
    if (addedBy?.toString() === currentUserId?.toString()) return;
    toast(`${member.user.name} joined${member.project.name ? ` "${member.project.name}"` : ''} 👋`);
  }, [currentUserId]);

  // Handle member left
  const handleMemberLeft = useCallback((payload: unknown) => {
    const { removedBy, member } = payload as MemberLeftPayload;
    if (!member) return;
    if (removedBy?.toString() === currentUserId?.toString()) return;
    toast(`👋 A member left from${member.project.name ? ` "${member.project.name}"` : ''}`);
  }, [currentUserId]);

  // Handle role changes
  const handleRoleChanged = useCallback((payload: unknown) => {
    const { member, changedBy } = payload as RoleChangedPayload;
    if (member.user._id === currentUserId) {
      toast.success(
        `⚙️ Your role in "${member.project.name ?? 'a project'}" is now "${member.role}"`,
      );
    } else if (changedBy === currentUserId) {
      return;
    } else {
      toast(`🔄 ${member.user.name}'s role changed to ${member.role}`);
    }
  }, [currentUserId]);

  // Register all socket listeners
  useEffect(() => {
    if (!on) return;
    const unsubs: Array<() => void> = [];

    const registerListeners = () => {
      unsubs.push(on('projectInvitation', handleProjectInvitation));
      unsubs.push(on('memberRemoved', handleMemberRemoved));
      unsubs.push(on('memberJoined', handleMemberJoined));
      unsubs.push(on('memberLeft', handleMemberLeft));
      unsubs.push(on('memberRoleChanged', handleRoleChanged));
    };

    if (isConnected) registerListeners();

    const cleanupConnect = on('connect', () => {
      unsubs.forEach((unsub) => unsub());
      unsubs.length = 0;
      registerListeners();
    });
    unsubs.push(cleanupConnect);

    return () => unsubs.forEach((unsub) => unsub());
  }, [
    on,
    isConnected,
    handleProjectInvitation,
    handleMemberRemoved,
    handleMemberJoined,
    handleMemberLeft,
    handleRoleChanged,
  ]);

  return null;
}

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
  membersCount?: number;
  addedBy?: string;
}

interface MemberLeftPayload {
  projectId: string;
  userId?: string;
  membersCount?: number;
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
    if (!member?.user || !project?._id) return;

    dispatch(
      projectsApi.util.updateQueryData('getProjects', undefined, (draft) => {
        if (!draft?.data?.projects) return;
        const existingIndex = draft.data.projects.findIndex(
          (p) => p._id === project._id,
        );
        if (existingIndex === -1) {
          draft.data.projects.push({
            ...project,
            membersCount: project.membersCount ?? 1,
          } as Project & { membersCount?: number });
        } else if (project.membersCount !== undefined) {
          (draft.data.projects[existingIndex] as Project & { membersCount?: number }).membersCount =
            project.membersCount;
        }
      }),
    );
    toast.success(
      member.project?.name || project.name
        ? `🎉 You were added to "${member.project?.name || project.name}"`
        : `🎉 You were added to a new project!`,
      { id: `project-invite-${project._id}` },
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
    const { projectId, member, membersCount, addedBy } =
      payload as MemberJoinedPayload;
    if (!member?.user) return;

    if (projectId && membersCount !== undefined) {
      dispatch(
        projectsApi.util.updateQueryData('getProjects', undefined, (draft) => {
          const target = draft?.data?.projects?.find((p) => p._id === projectId);
          if (target) {
            (target as Project & { membersCount?: number }).membersCount =
              membersCount;
          }
        }),
      );
    }

    if (addedBy?.toString() === currentUserId?.toString()) return;
    toast(`${member.user.name} joined${member.project?.name ? ` "${member.project.name}"` : ''} 👋`, {
      id: `member-joined-${projectId}-${member.user._id}`,
    });
  }, [currentUserId, dispatch]);

  // Handle member left
  const handleMemberLeft = useCallback((payload: unknown) => {
    const { projectId, membersCount, removedBy, member } =
      payload as MemberLeftPayload;
    if (!member) return;

    if (projectId && membersCount !== undefined) {
      dispatch(
        projectsApi.util.updateQueryData('getProjects', undefined, (draft) => {
          const target = draft?.data?.projects?.find((p) => p._id === projectId);
          if (target) {
            target.membersCount = membersCount;
          }
        }),
      );
    }

    if (removedBy?.toString() === currentUserId?.toString()) return;
    toast(`👋 A member left from${member.project?.name ? ` "${member.project.name}"` : ''}`, {
      id: `member-left-${projectId}-${member.user?._id || 'user'}`,
    });
  }, [currentUserId, dispatch]);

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
    if (!isConnected || !on) return;

    const unsubs = [
      on('projectInvitation', handleProjectInvitation),
      on('memberRemoved', handleMemberRemoved),
      on('memberJoined', handleMemberJoined),
      on('memberLeft', handleMemberLeft),
      on('memberRoleChanged', handleRoleChanged),
    ];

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

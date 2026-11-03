import React, { useState, useEffect, useCallback } from 'react';
import { Loader2, Users, X, Trash2, Info, UserPlus, UserMinus, Search, Plus } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppDispatch } from '@/hooks/useAppStore';
import {
  useGetProjectMembersQuery,
  useAddMemberMutation,
  useRemoveMemberMutation,
  projectsApi,
} from '../../features/projects/projectsApi';
import { useGetTeamMembersQuery } from '../../features/team/teamApi';
import { tasksApi } from '../../features/tasks/tasksApi';
import useSocketEvents from '../../hooks/useSocketEvents';
import useSocketSync from '../../hooks/useSocketSync';
import toast from 'react-hot-toast';

export interface ProjectMembersListProps {
  projectId: string;
}

const ProjectMembersList: React.FC<ProjectMembersListProps> = ({ projectId }) => {
  const { data: members, refetch, isLoading, isError } = useGetProjectMembersQuery(projectId);
  const { data: globalTeamData } = useGetTeamMembersQuery();
  const [addMember, { isLoading: isAddingMember }] = useAddMemberMutation();
  const [removeMember, { isLoading: isRemoving }] = useRemoveMemberMutation();
  const [showMembersDropdown, setShowMembersDropdown] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);

  const globalTeam = (globalTeamData as any)?.data?.teamMembers || [];
  const activeMembers = (members as any)?.data?.members || [];

  const availableMembers = globalTeam.filter(
    (gm: any) => !activeMembers.some((pm: any) => pm.user._id === gm._id)
  );

  const { on, emit, isConnected } = useSocketEvents();
  const dispatch = useAppDispatch();
  const { markSynced, clearSynced, shouldRefetch } = useSocketSync('getProjectMembers');

  const handleAddMember = async (memberId: string) => {
    try {
      setSelectedMemberId(memberId);
      await addMember({ projectId, memberUserId: memberId, role: 'Member' }).unwrap();
      clearSynced();
      toast.success('Member added!');
      setSelectedMemberId(null);
      setShowMembersDropdown(false);
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to Add Member.');
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    try {
      setSelectedMemberId(memberId);
      await removeMember({ projectId, memberId }).unwrap();
      clearSynced();
      toast.success('Member Removed!');
      setSelectedMemberId(null);
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to Removed Member.');
    }
  };

  const handleMemberJoined = useCallback(
    (addedMember: any) => {
      if (addedMember.projectId !== projectId?.toString()) return;

      markSynced();

      dispatch(
        projectsApi.util.updateQueryData('getProjectMembers' as any, projectId as any, (draft: any) => {
          if (!draft?.data?.members?.some((m: any) => m._id === addedMember.member._id)) {
            draft?.data?.members?.push(addedMember.member);
          }
        })
      );

      dispatch(
        projectsApi.util.updateQueryData('getProjects' as any, undefined as any, (draft: any) => {
          if (!draft?.data?.projects) return;
          const existingProject = draft.data.projects.find(
            (p: any) => p._id === addedMember.projectId
          );
          if (existingProject) {
            existingProject.membersCount = (existingProject.membersCount || 0) + 1;
          }
        })
      );
    },
    [projectId, dispatch, markSynced]
  );

  const handleMemberLeft = useCallback(
    (leftMember: any) => {
      if (leftMember.projectId !== projectId?.toString()) return;

      markSynced();

      dispatch(
        projectsApi.util.updateQueryData('getProjectMembers' as any, projectId as any, (draft: any) => {
          if (draft?.data?.members) {
            draft.data.members = draft.data.members.filter(
              (m: any) => m.id !== leftMember.memberId && m._id !== leftMember.memberId
            );
          }
        })
      );

      dispatch(
        projectsApi.util.updateQueryData('getProjects' as any, undefined as any, (draft: any) => {
          const existing = draft?.data?.projects?.find((p: any) => p._id === leftMember.projectId);
          if (existing && existing.memberCount > 0) {
            existing.memberCount -= 1;
          }
        })
      );

      dispatch(
        tasksApi.util.updateQueryData('getTasks' as any, projectId as any, (draft: any) => {
          if (!draft?.data?.tasks) return;
          draft.data.tasks.forEach((task: any) => {
            if (task.assignedTo && task.assignedTo._id === leftMember.user?._id) {
              task.assignedTo = null;
            }
          });
        })
      );

      dispatch(tasksApi.util.invalidateTags([{ type: 'Task', id: `LIST-PROJECT-${projectId}` }]));
    },
    [projectId, dispatch, markSynced]
  );

  const handleMemberRoleChanged = useCallback(
    (changedRoleMember: any) => {
      if (changedRoleMember.projectId !== projectId) return;

      markSynced();

      dispatch(
        projectsApi.util.updateQueryData('getProjectMembers' as any, projectId as any, (draft: any) => {
          if (!draft?.data?.members) return;
          const target = draft.data.members.find(
            (m: any) => m._id === changedRoleMember.memberId || m.id === changedRoleMember.memberId
          );
          if (target) target.role = changedRoleMember.role;
        })
      );
    },
    [projectId, dispatch, markSynced]
  );

  useEffect(() => {
    if (!projectId || !on || !emit) return;

    const joinAndListen = () => {
      emit('joinProjects', [projectId]);
      on('memberJoined', handleMemberJoined);
      on('memberLeft', handleMemberLeft);
      on('memberRoleChanged', handleMemberRoleChanged);
    };

    if (isConnected) {
      joinAndListen();
    }

    const cleanupConnect = on('connect', () => {
      joinAndListen();
    });

    return () => {
      cleanupConnect();
      emit('leaveProject', projectId);
    };
  }, [projectId, on, emit, isConnected, handleMemberJoined, handleMemberLeft, handleMemberRoleChanged]);

  useEffect(() => {
    if (shouldRefetch()) {
      refetch();
    }
  }, [projectId, shouldRefetch, refetch]);

  if (isLoading) {
    return (
      <div className="p-4 text-center">
        <Loader2 className="w-5 h-5 animate-spin mx-auto" /> Loading members...
      </div>
    );
  }
  if (isError) {
    return (
      <div className="p-4 text-red-500 flex items-center">
        <Info className="w-5 h-5 mr-2" /> Error loading member list.
      </div>
    );
  }

  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <Users className="w-5 h-5 text-blue-600" />
          Team ({activeMembers.length})
        </h2>
        <button
          onClick={() => setShowMembersDropdown(!showMembersDropdown)}
          className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
        >
          {showMembersDropdown ? (
            <UserMinus className="w-5 h-5 dark:text-white" />
          ) : (
            <UserPlus className="w-5 h-5 dark:text-white" />
          )}
        </button>
      </div>

      <div className="space-y-3 mb-6">
        {activeMembers.map((member: any, i: number) => (
          <motion.div
            key={member.user._id}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.05 }}
            className="flex items-center justify-between p-3 bg-gray-50 dark:bg-[#18181b] shadow-md hover:shadow-lg rounded-xl border border-gray-200 dark:border-gray-700"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-bold">
                {member.user.avatar ? (
                  <img
                    src={member.user.avatar}
                    alt={`${member.user.name}'s avatar`}
                    className="rounded-full"
                  />
                ) : (
                  member?.user?.name?.[0]?.toUpperCase() || 'U'
                )}
              </div>
              <div className="flex flex-col">
                <span className="font-medium text-black dark:text-white">
                  {member?.user?.name}
                </span>
                {member.role && (
                  <span className="text-xs text-gray-500 dark:text-gray-400">{member.role}</span>
                )}
              </div>
            </div>
            <div>
              <button
                onClick={() => handleRemoveMember(member.id || member._id)}
                className="p-1.5 text-red-500 hover:bg-red-50 rounded-full"
              >
                {selectedMemberId === (member.id || member._id) && isRemoving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
              </button>
            </div>
          </motion.div>
        ))}
      </div>

      <AnimatePresence>
        {showMembersDropdown && availableMembers.length > 0 && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="space-y-3"
          >
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search users..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-10 py-2.5 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2"
                >
                  <X className="w-4 h-4 text-gray-400" />
                </button>
              )}
            </div>
            <div className="max-h-48 overflow-y-auto space-y-1">
              {availableMembers.map((user: any) => (
                <button
                  key={user._id}
                  onClick={() => {
                    handleAddMember(user._id);
                  }}
                  className="w-full flex items-center gap-3 p-3 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-xl transition"
                >
                  <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center text-white text-xs font-bold">
                    {user?.avatar ? (
                      <img
                        src={user.avatar}
                        alt={`${user.name}'s avatar`}
                        className="rounded-full"
                      />
                    ) : (
                      user.name[0].toUpperCase()
                    )}
                  </div>
                  <span className="flex-1 text-left text-sm">{user.name}</span>
                  {selectedMemberId === user._id && isAddingMember ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Plus className="w-4 h-4 text-blue-600" />
                  )}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {activeMembers.length === 0 && (
        <p className="text-center text-gray-500 dark:text-gray-400 py-6">
          No team members yet. Click + to add.
        </p>
      )}
    </>
  );
};

export default ProjectMembersList;

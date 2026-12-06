import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Loader2,
  LogOut,
  Users,
  X,
  Trash2,
  Info,
  UserPlus,
  UserMinus,
  Search,
  Plus,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useAppDispatch } from "@/hooks/useAppStore";
import { useAuth } from "@/hooks/useAuth";
import {
  useGetProjectMembersQuery,
  useAddMemberMutation,
  useRemoveMemberMutation,
  useLeaveProjectMutation,
  projectsApi,
} from "../../features/projects/projectsApi";
import { useGetTeamMembersQuery } from "../../features/team/teamApi";
import useSocketEvents from "../../hooks/useSocketEvents";
import useSocketSync from "../../hooks/useSocketSync";
import { hasValidAvatar } from "@/utils";
import toast from "react-hot-toast";

export interface ProjectMembersListProps {
  projectId: string;
}

const ProjectMembersList: React.FC<ProjectMembersListProps> = ({ projectId }) => {
  const {
    data: members,
    refetch,
    isLoading,
    isError,
  } = useGetProjectMembersQuery(projectId);
  const navigate = useNavigate();
  const { user } = useAuth();
  const currentUserId = user?._id || (user as { id?: string } | null)?.id;

  const { data: globalTeamData } = useGetTeamMembersQuery();
  const [addMember, { isLoading: isAddingMember }] = useAddMemberMutation();
  const [removeMember, { isLoading: isRemoving }] = useRemoveMemberMutation();
  const [leaveProject, { isLoading: isLeaving }] = useLeaveProjectMutation();
  const [showMembersDropdown, setShowMembersDropdown] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);

  const globalTeam = (globalTeamData as any)?.data?.teamMembers || [];
  const activeMembers = (members as any)?.data?.members || [];
  const currentMembership = activeMembers.find(
    (m: any) => m.user?._id === currentUserId,
  );
  const isCurrentUserAdmin =
    currentMembership?.role === "Owner" || currentMembership?.role === "Admin";

  const availableMembers = globalTeam.filter((gm: any) => {
    const memberUserId = gm.user?._id || gm._id;
    const memberName = gm.user?.name || gm.name || "";
    const memberEmail = gm.user?.email || gm.email || "";

    const isAlreadyMember = activeMembers.some(
      (pm: any) => (pm.user?._id || pm.user) === memberUserId
    );

    const q = searchTerm.trim().toLowerCase();
    const matchesSearch =
      q === "" ||
      memberName.toLowerCase().includes(q) ||
      memberEmail.toLowerCase().includes(q);

    return !isAlreadyMember && matchesSearch;
  });

  const { on, emit, isConnected } = useSocketEvents();
  const dispatch = useAppDispatch();
  const { markSynced, clearSynced, shouldRefetch } =
    useSocketSync("getProjectMembers");

  const handleAddMember = async (memberId: string) => {
    try {
      setSelectedMemberId(memberId);
      await addMember({
        projectId,
        memberUserId: memberId,
        role: "Member",
      }).unwrap();
      clearSynced();
      toast.success("Member added to project!");
      setSelectedMemberId(null);
      setShowMembersDropdown(false);
    } catch (err: any) {
      toast.error(err?.data?.message || "Failed to add member.");
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    try {
      setSelectedMemberId(memberId);
      await removeMember({ projectId, memberId }).unwrap();
      clearSynced();
      toast.success("Member removed!");
      setSelectedMemberId(null);
    } catch (err: any) {
      toast.error(err?.data?.message || "Failed to remove member.");
    }
  };

  const handleLeaveProject = async () => {
    try {
      await leaveProject(projectId).unwrap();
      clearSynced();
      toast.success("You left the project.");
      navigate("/projects");
    } catch (err: any) {
      toast.error(err?.data?.message || "Failed to leave project.");
    }
  };

  const handleMemberJoined = useCallback(
    (addedMember: any) => {
      if (addedMember.projectId !== projectId?.toString()) return;

      markSynced();
      dispatch(
        projectsApi.util.updateQueryData(
          "getProjectMembers" as any,
          projectId as any,
          (draft: any) => {
            if (
              !draft?.data?.members?.some(
                (m: any) => m._id === addedMember.member._id,
              )
            ) {
              draft?.data?.members?.push(addedMember.member);
            }
          },
        ),
      );
    },
    [projectId, dispatch, markSynced],
  );

  const handleMemberLeft = useCallback(
    (removedMember: any) => {
      if (removedMember.projectId !== projectId?.toString()) return;

      markSynced();
      dispatch(
        projectsApi.util.updateQueryData(
          "getProjectMembers" as any,
          projectId as any,
          (draft: any) => {
            if (!draft?.data?.members) return;
            draft.data.members = draft.data.members.filter(
              (m: any) => m._id !== removedMember.memberId,
            );
          },
        ),
      );
    },
    [projectId, dispatch, markSynced],
  );

  const handleMemberRoleChanged = useCallback(
    (updatedMember: any) => {
      if (updatedMember.projectId !== projectId?.toString()) return;

      markSynced();
      dispatch(
        projectsApi.util.updateQueryData(
          "getProjectMembers" as any,
          projectId as any,
          (draft: any) => {
            if (!draft?.data?.members) return;
            const idx = draft.data.members.findIndex(
              (m: any) => m._id === updatedMember.memberId,
            );
            if (idx !== -1) {
              draft.data.members[idx].role = updatedMember.role;
            }
          },
        ),
      );
    },
    [projectId, dispatch, markSynced],
  );

  useEffect(() => {
    if (!projectId || !on || !emit) return;

    const joinAndListen = () => {
      emit("joinProjects", [projectId]);
      on("memberJoined", handleMemberJoined);
      on("memberLeft", handleMemberLeft);
      on("memberRoleChanged", handleMemberRoleChanged);
    };

    if (isConnected) {
      joinAndListen();
    }

    const cleanupConnect = on("connect", () => {
      joinAndListen();
    });

    return () => {
      cleanupConnect();
      emit("leaveProject", projectId);
    };
  }, [
    projectId,
    on,
    emit,
    isConnected,
    handleMemberJoined,
    handleMemberLeft,
    handleMemberRoleChanged,
  ]);

  useEffect(() => {
    if (shouldRefetch()) {
      refetch();
    }
  }, [projectId, shouldRefetch, refetch]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8 text-gray-500">
        <Loader2 className="mr-2 size-5 animate-spin text-brand-500" />
        <span className="text-theme-sm">Loading team members...</span>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex items-center rounded-xl border border-error-200 bg-error-50 p-4 text-error-600 dark:border-error-500/20 dark:bg-error-500/10 dark:text-error-400">
        <Info className="mr-2 size-5 shrink-0" />
        <span className="text-theme-sm">Error loading member list.</span>
      </div>
    );
  }

  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-base font-bold text-gray-800 dark:text-white/90">
          <Users className="size-4.5 text-brand-500" />
          Project Team
          <span className="rounded-full bg-brand-50 px-2 py-0.5 text-theme-xs font-semibold text-brand-500 dark:bg-brand-500/10">
            {activeMembers.length}
          </span>
        </h2>
        <button
          type="button"
          onClick={() => setShowMembersDropdown(!showMembersDropdown)}
          aria-label={showMembersDropdown ? "Close add members" : "Add member"}
          className="inline-flex size-8 items-center justify-center rounded-lg border border-gray-200 text-gray-500 transition hover:bg-gray-100 hover:text-brand-500 dark:border-gray-800 dark:text-gray-400 dark:hover:bg-white/5 dark:hover:text-brand-400"
        >
          {showMembersDropdown ? (
            <UserMinus className="size-4" />
          ) : (
            <UserPlus className="size-4" />
          )}
        </button>
      </div>

      {/* MEMBER LIST */}
      <div className="space-y-2 mb-4">
        {activeMembers.map((member: any, i: number) => (
          <motion.div
            key={member.user._id}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.03 }}
            className="flex items-center justify-between rounded-xl border border-gray-100 bg-gray-50/60 p-2.5 transition hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-800/40 dark:hover:bg-gray-800/70"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-500 text-xs font-bold text-white shadow-theme-xs">
                {hasValidAvatar(member.user?.avatar) ? (
                  <img
                    src={member.user.avatar}
                    alt={`${member.user.name}'s avatar`}
                    className="size-full rounded-full object-cover"
                  />
                ) : (
                  member?.user?.name?.[0]?.toUpperCase() || "U"
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate text-theme-xs font-semibold text-gray-800 dark:text-white/90">
                  {member?.user?.name}
                </p>
                {member.role && (
                  <span className="text-[10px] font-medium text-gray-400">
                    {member.role}
                  </span>
                )}
              </div>
            </div>

            {member.user?._id === currentUserId && member.role !== "Owner" ? (
              <button
                type="button"
                onClick={() => void handleLeaveProject()}
                disabled={isLeaving}
                title="Leave project"
                aria-label="Leave project"
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-error-600 transition hover:bg-error-50 disabled:opacity-50 dark:text-error-400 dark:hover:bg-error-500/10"
              >
                {isLeaving ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <LogOut className="size-3.5" />
                )}
                Leave
              </button>
            ) : isCurrentUserAdmin && member.role !== "Owner" ? (
              <button
                type="button"
                onClick={() => handleRemoveMember(member.id || member._id)}
                disabled={
                  selectedMemberId === (member.id || member._id) && isRemoving
                }
                aria-label="Remove member"
                className="rounded-lg p-1.5 text-gray-400 transition hover:bg-error-50 hover:text-error-500 dark:hover:bg-error-500/10 dark:hover:text-error-400"
              >
                {selectedMemberId === (member.id || member._id) && isRemoving ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Trash2 className="size-3.5" />
                )}
              </button>
            ) : null}
          </motion.div>
        ))}
      </div>

      {activeMembers.length === 0 && (
        <p className="py-4 text-center text-theme-xs text-gray-400">
          No team members assigned yet. Click + to add.
        </p>
      )}

      {/* ADD MEMBER DROPDOWN */}
      <AnimatePresence>
        {showMembersDropdown && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="space-y-2 border-t border-gray-100 pt-3 dark:border-gray-800"
          >
            <div className="relative">
              <Search className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search team members..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full rounded-lg border border-gray-200 bg-gray-50 py-2 pl-9 pr-8 text-xs text-gray-800 outline-none focus:border-brand-500 focus:bg-white dark:border-gray-700 dark:bg-gray-800 dark:text-white/90 dark:focus:border-brand-500"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>

            <div className="max-h-48 space-y-1 overflow-y-auto">
              {availableMembers.length === 0 ? (
                <p className="py-2 text-center text-theme-xs text-gray-400">
                  No eligible team members found.
                </p>
              ) : (
                availableMembers.map((u: any) => {
                  const memberUserId = u.user?._id || u._id;
                  const memberName = u.user?.name || u.name || "Member";
                  const memberAvatar = u.user?.avatar || u.avatar;

                  return (
                    <button
                      key={memberUserId}
                      type="button"
                      onClick={() => handleAddMember(memberUserId)}
                      disabled={selectedMemberId === memberUserId && isAddingMember}
                      className="flex w-full items-center justify-between rounded-lg p-2 text-left transition hover:bg-gray-100 dark:hover:bg-white/5"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-100 text-[11px] font-bold text-brand-600 dark:bg-brand-500/20 dark:text-brand-400">
                          {hasValidAvatar(memberAvatar) ? (
                            <img
                              src={memberAvatar}
                              alt=""
                              className="size-full rounded-full object-cover"
                            />
                          ) : (
                            memberName[0]?.toUpperCase() || "U"
                          )}
                        </div>
                        <span className="truncate text-xs font-medium text-gray-800 dark:text-white/90">
                          {memberName}
                        </span>
                      </div>

                      {selectedMemberId === memberUserId && isAddingMember ? (
                        <Loader2 className="size-3.5 animate-spin text-brand-500" />
                      ) : (
                        <Plus className="size-3.5 text-brand-500" />
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default ProjectMembersList;

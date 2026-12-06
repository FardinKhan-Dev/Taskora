import React, { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  AlertCircle,
  Check,
  Clock,
  Loader2,
  LogOut,
  Mail,
  Search,
  Send,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import PageMeta from "@/components/common/PageMeta";
import {
  FormModalHeader,
  MODAL_CARD_CLASS,
  MODAL_INPUT_CLASS,
  MODAL_LABEL_CLASS,
} from "@/components/common/FormModalShell";
import Badge from "@/components/ui/badge/Badge";
import { Modal } from "@/components/ui/reusableComponents";
import {
  useAcceptTeamInviteMutation,
  useAddTeamMemberMutation,
  useDeclineOrCancelInviteMutation,
  useGetJoinedTeamsQuery,
  useGetTeamInvitesQuery,
  useGetTeamMembersQuery,
  useLeaveTeamMutation,
  useRemoveTeamMemberMutation,
  type JoinedTeam,
  type TeamInvite,
} from "@/features/team/teamApi";
import useSocketEvents from "@/hooks/useSocketEvents";
import { getAvatarUrl } from "@/utils";

interface MemberRecord {
  _id: string;
  name?: string;
  email?: string;
  avatar?: string;
  role?: string;
  user?: {
    _id?: string;
    name?: string;
    email?: string;
    avatar?: string;
  };
}

const getMemberFields = (member: MemberRecord) => {
  const name = member.name || member.user?.name || "Team Member";
  const email = member.email || member.user?.email || "";
  const avatar = getAvatarUrl(member.avatar || member.user?.avatar, name);
  const handle = email ? `@${email.split("@")[0]}` : "";
  return { name, email, avatar, handle };
};

const TeamPage: React.FC = () => {
  const { data, isLoading, isError, error, refetch } =
    useGetTeamMembersQuery();
  const { data: invitesData, refetch: refetchInvites } =
    useGetTeamInvitesQuery();
  const { data: joinedData, refetch: refetchJoined } =
    useGetJoinedTeamsQuery();

  const [addMember, { isLoading: isAdding }] = useAddTeamMemberMutation();
  const [acceptInvite] = useAcceptTeamInviteMutation();
  const [declineOrCancelInvite] = useDeclineOrCancelInviteMutation();
  const [leaveTeam, { isLoading: isLeaving }] = useLeaveTeamMutation();
  const [removeMember, { isLoading: isRemoving }] =
    useRemoveTeamMemberMutation();

  const { on, isConnected } = useSocketEvents();

  const [selectedMember, setSelectedMember] = useState<MemberRecord | null>(
    null,
  );
  const [teamToLeave, setTeamToLeave] = useState<JoinedTeam | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [processingInviteId, setProcessingInviteId] = useState<string | null>(
    null,
  );

  const teamMembers: MemberRecord[] = useMemo(
    () =>
      ((data as { data?: { teamMembers?: MemberRecord[] } })?.data
        ?.teamMembers ?? []),
    [data],
  );

  const receivedInvites: TeamInvite[] = useMemo(
    () => invitesData?.data?.receivedInvites ?? [],
    [invitesData],
  );

  const sentInvites: TeamInvite[] = useMemo(
    () => invitesData?.data?.sentInvites ?? [],
    [invitesData],
  );

  const joinedTeams: JoinedTeam[] = useMemo(
    () => joinedData?.data?.joinedTeams ?? [],
    [joinedData],
  );

  useEffect(() => {
    if (!isConnected || !on) return;

    const handleSync = () => {
      void refetch();
      void refetchInvites();
      void refetchJoined();
    };

    const unsubInvited = on("team:invited", handleSync);
    const unsubAccepted = on("team:inviteAccepted", handleSync);
    const unsubDeclined = on("team:inviteDeclined", handleSync);
    const unsubCancelled = on("team:inviteCancelled", handleSync);
    const unsubRemoved = on("team:memberRemoved", handleSync);
    const unsubLeft = on("team:memberLeft", handleSync);

    return () => {
      unsubInvited();
      unsubAccepted();
      unsubDeclined();
      unsubCancelled();
      unsubRemoved();
      unsubLeft();
    };
  }, [isConnected, on, refetch, refetchInvites, refetchJoined]);

  const filteredMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return teamMembers;
    return teamMembers.filter((member) => {
      const { name, email: memberEmail } = getMemberFields(member);
      return (
        name.toLowerCase().includes(q) ||
        memberEmail.toLowerCase().includes(q)
      );
    });
  }, [teamMembers, searchQuery]);

  const handleAddMember = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!email.trim()) return;
    try {
      await addMember({ email: email.trim() }).unwrap();
      toast.success(`Invitation sent to ${email.trim()}!`);
      setEmail("");
      setIsAddModalOpen(false);
      void refetchInvites();
    } catch (err: unknown) {
      const msg =
        (err as { data?: { message?: string } })?.data?.message ||
        "Failed to send invitation.";
      toast.error(msg);
    }
  };

  const handleAcceptInvite = async (inviteId: string) => {
    setProcessingInviteId(inviteId);
    try {
      await acceptInvite({ inviteId }).unwrap();
      toast.success("Invitation accepted! You joined the team.");
      void refetch();
      void refetchInvites();
    } catch (err: unknown) {
      const msg =
        (err as { data?: { message?: string } })?.data?.message ||
        "Failed to accept invitation.";
      toast.error(msg);
    } finally {
      setProcessingInviteId(null);
    }
  };

  const handleDeclineOrCancel = async (
    inviteId: string,
    mode: "decline" | "cancel",
  ) => {
    setProcessingInviteId(inviteId);
    try {
      await declineOrCancelInvite({ inviteId }).unwrap();
      toast.success(
        mode === "decline" ? "Invitation declined." : "Invitation cancelled.",
      );
      void refetchInvites();
    } catch (err: unknown) {
      const msg =
        (err as { data?: { message?: string } })?.data?.message ||
        "Action failed.";
      toast.error(msg);
    } finally {
      setProcessingInviteId(null);
    }
  };

  const handleRemove = async () => {
    if (!selectedMember) return;
    const { name } = getMemberFields(selectedMember);
    try {
      await removeMember({ memberId: selectedMember._id }).unwrap();
      toast.success(`${name} removed.`);
      setSelectedMember(null);
      void refetch();
    } catch {
      toast.error("Failed to remove.");
    }
  };

  const handleLeaveTeam = async () => {
    if (!teamToLeave?.owner?._id) return;
    const ownerName = teamToLeave.owner.name || "this team";
    try {
      await leaveTeam({ ownerId: teamToLeave.owner._id }).unwrap();
      toast.success(`You left ${ownerName}'s team.`);
      setTeamToLeave(null);
      void refetchJoined();
    } catch {
      toast.error("Failed to leave team.");
    }
  };

  return (
    <>
      <PageMeta
        title="Team | Taskora"
        description="Manage your workspace team members and invitations"
      />
      <PageBreadcrumb pageTitle="Team" />

      {/* HEADER TOOLBAR */}
      <div className="mb-6 rounded-2xl border border-gray-200 bg-white p-4 sm:p-5 dark:border-gray-800 dark:bg-white/3">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-xl font-semibold text-gray-800 dark:text-white/90">
                My Team
              </h2>
              <Badge size="sm" color="primary">
                {teamMembers.length}{" "}
                {teamMembers.length === 1 ? "member" : "members"}
              </Badge>
            </div>
            <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">
              Invite teammates and manage access across your workspace
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative min-w-0 flex-1 sm:w-64">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search members..."
                className="h-10 w-full rounded-lg border border-gray-200 bg-gray-50 pr-3 pl-9 text-theme-sm text-gray-800 outline-none placeholder:text-gray-400 focus:border-brand-400 focus:bg-white dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"
              />
            </div>

            <button
              type="button"
              onClick={() => setIsAddModalOpen(true)}
              className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-theme-sm font-medium text-white shadow-theme-xs transition hover:bg-brand-600 sm:w-auto"
            >
              <UserPlus className="size-4" />
              Invite Member
            </button>
          </div>
        </div>
      </div>

      {/* PENDING INVITATIONS */}
      {(receivedInvites.length > 0 || sentInvites.length > 0) && (
        <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
          {receivedInvites.length > 0 && (
            <div className="rounded-2xl border border-brand-200 bg-brand-50/40 p-4 sm:p-5 dark:border-brand-500/30 dark:bg-brand-500/5">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Mail className="size-4 text-brand-500" />
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                    Team Invitations Received
                  </h3>
                </div>
                <Badge size="sm" color="primary">
                  {receivedInvites.length}
                </Badge>
              </div>
              <div className="space-y-2.5">
                {receivedInvites.map((invite) => {
                  const inviter = invite.owner;
                  const inviterName = inviter?.name || "Workspace Owner";
                  const inviterAvatar = getAvatarUrl(inviter?.avatar, inviterName);
                  const isBusy = processingInviteId === invite._id;

                  return (
                    <div
                      key={invite._id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <img
                          src={inviterAvatar}
                          alt={inviterName}
                          className="size-10 shrink-0 rounded-full object-cover"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-gray-900 dark:text-white">
                            {inviterName}
                          </p>
                          <p className="truncate text-xs text-gray-500 dark:text-gray-400">
                            {inviter?.email} invited you to join their team
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleAcceptInvite(invite._id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-success-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-success-500 disabled:opacity-50"
                        >
                          {isBusy ? (
                            <Loader2 className="size-3.5 animate-spin" />
                          ) : (
                            <Check className="size-3.5" />
                          )}
                          Accept
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            void handleDeclineOrCancel(invite._id, "decline")
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-gray-100 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-white/5"
                        >
                          <X className="size-3.5" />
                          Decline
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {sentInvites.length > 0 && (
            <div className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-5 dark:border-gray-800 dark:bg-white/3">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Send className="size-4 text-warning-500" />
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                    Pending Sent Invitations
                  </h3>
                </div>
                <Badge size="sm" color="warning">
                  {sentInvites.length}
                </Badge>
              </div>
              <div className="space-y-2.5">
                {sentInvites.map((invite) => {
                  const invitee = invite.member;
                  const inviteeName = invitee?.name || "Invited User";
                  const inviteeAvatar = getAvatarUrl(invitee?.avatar, inviteeName);
                  const isBusy = processingInviteId === invite._id;

                  return (
                    <div
                      key={invite._id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-100 bg-gray-50/70 p-3 dark:border-gray-800 dark:bg-gray-900/60"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <img
                          src={inviteeAvatar}
                          alt={inviteeName}
                          className="size-10 shrink-0 rounded-full object-cover"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-gray-900 dark:text-white">
                            {inviteeName}
                          </p>
                          <p className="truncate text-xs text-gray-500 dark:text-gray-400">
                            {invitee?.email}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-warning-50 px-2.5 py-1 text-[11px] font-medium text-warning-700 dark:bg-warning-500/15 dark:text-warning-400">
                          <Clock className="size-3" />
                          Pending
                        </span>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            void handleDeclineOrCancel(invite._id, "cancel")
                          }
                          title="Cancel invitation"
                          className="rounded-lg p-1.5 text-gray-400 transition hover:bg-error-50 hover:text-error-600 disabled:opacity-50 dark:hover:bg-error-500/15 dark:hover:text-error-500"
                        >
                          {isBusy ? (
                            <Loader2 className="size-4 animate-spin" />
                          ) : (
                            <X className="size-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TEAM CONTENT */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 md:gap-6">
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="h-56 animate-pulse rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/3"
            />
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-2xl border border-error-500/30 bg-error-50 p-6 text-center text-error-600 dark:bg-error-500/10 dark:text-error-500">
          <AlertCircle className="mx-auto mb-2 size-5" />
          {(error as { data?: { message?: string } })?.data?.message ||
            "Failed to load team"}
        </div>
      ) : filteredMembers.length === 0 ? (
        <div className="rounded-2xl border border-gray-200 bg-white px-6 py-16 text-center dark:border-gray-800 dark:bg-white/3">
          <div className="mx-auto mb-4 flex size-16 items-center justify-center rounded-2xl border border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-white/[0.03]">
            <Users className="size-8 text-gray-400 dark:text-gray-500" />
          </div>
          <p className="text-base font-semibold text-gray-800 dark:text-white/90">
            {teamMembers.length === 0
              ? "Your team is empty"
              : "No matching members"}
          </p>
          <p className="mt-1.5 text-sm text-gray-500 dark:text-gray-400">
            {teamMembers.length === 0
              ? 'Click "Invite Member" to send your first team invitation'
              : "Try searching with a different name or email."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 md:gap-6">
          {filteredMembers.map((member) => {
            const { name, email: memberEmail, avatar, handle } =
              getMemberFields(member);

            return (
              <div
                key={member._id}
                className="group rounded-2xl border border-gray-200 bg-white p-5 text-center transition hover:border-brand-300 hover:shadow-theme-sm sm:p-6 dark:border-gray-800 dark:bg-white/3 dark:hover:border-brand-500/60"
              >
                <div className="mx-auto mb-4 w-fit">
                  <img
                    src={avatar}
                    alt={name}
                    className="mx-auto size-20 rounded-full object-cover ring-4 ring-gray-100 dark:ring-gray-800"
                  />
                </div>

                <h3 className="truncate px-2 text-base font-semibold text-gray-800 dark:text-white/90">
                  {name}
                </h3>
                {handle && (
                  <p className="mt-1 truncate px-2 text-theme-xs font-medium text-brand-500 dark:text-brand-400">
                    {handle}
                  </p>
                )}
                {member.role && (
                  <div className="mt-2">
                    <Badge size="sm" color="light">
                      {member.role}
                    </Badge>
                  </div>
                )}

                <div className="mt-5 flex items-center justify-center gap-2.5 border-t border-gray-100 pt-4 dark:border-gray-800">
                  {memberEmail ? (
                    <a
                      href={`mailto:${memberEmail}`}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-brand-50 px-3.5 py-1.5 text-theme-xs font-medium text-brand-600 transition hover:bg-brand-100 dark:bg-brand-500/15 dark:text-brand-400 dark:hover:bg-brand-500/25"
                    >
                      <Mail className="size-3.5" />
                      Contact
                    </a>
                  ) : (
                    <span className="text-theme-xs text-gray-400">No email</span>
                  )}

                  <button
                    type="button"
                    onClick={() => setSelectedMember(member)}
                    title="Remove Member"
                    className="rounded-lg p-1.5 text-gray-400 opacity-100 transition hover:bg-error-50 hover:text-error-600 focus:opacity-100 md:opacity-0 md:group-hover:opacity-100 dark:hover:bg-error-500/15 dark:hover:text-error-500"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* INVITE MEMBER MODAL */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => {
          setIsAddModalOpen(false);
          setEmail("");
        }}
        size="md"
      >
        <div className={MODAL_CARD_CLASS}>
          <FormModalHeader
            title="Invite Team Member"
            subtitle="Send an invitation. They will join once they accept."
            onClose={() => {
              setIsAddModalOpen(false);
              setEmail("");
            }}
          />
          <form
            onSubmit={(e) => void handleAddMember(e)}
            className="p-5 sm:p-6"
          >
            <div>
              <label className={MODAL_LABEL_CLASS}>
                Email Address <span className="text-error-500">*</span>
              </label>
              <input
                type="email"
                placeholder="teammate@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={MODAL_INPUT_CLASS}
                required
              />
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setIsAddModalOpen(false);
                  setEmail("");
                }}
                className="rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-white/5"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isAdding || !email.trim()}
                className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-medium text-white shadow-theme-xs hover:bg-brand-600 disabled:opacity-50"
              >
                {isAdding && <Loader2 className="size-4 animate-spin" />}
                Send Invite
              </button>
            </div>
          </form>
        </div>
      </Modal>

      {/* REMOVE CONFIRM MODAL */}
      <Modal
        isOpen={Boolean(selectedMember)}
        onClose={() => setSelectedMember(null)}
        size="sm"
      >
        <div className={MODAL_CARD_CLASS}>
          <FormModalHeader
            title="Remove Member"
            subtitle="Revoke member workspace access."
            onClose={() => setSelectedMember(null)}
          />
          <div className="p-5 sm:p-6">
            <p className="text-sm leading-relaxed text-gray-600 dark:text-gray-400">
              Are you sure you want to remove{" "}
              <strong className="text-gray-900 dark:text-white">
                {selectedMember ? getMemberFields(selectedMember).name : ""}
              </strong>{" "}
              from your team? They will lose access to team projects.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setSelectedMember(null)}
                className="rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-white/5"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleRemove()}
                disabled={isRemoving}
                className="inline-flex items-center gap-2 rounded-lg bg-error-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-error-500 disabled:opacity-60"
              >
                {isRemoving && <Loader2 className="size-4 animate-spin" />}
                Remove
              </button>
            </div>
          </div>
        </div>
      </Modal>

      {/* TEAMS YOU'VE JOINED */}
      {joinedTeams.length > 0 && (
        <div className="mt-8">
          <div className="mb-4 flex items-center gap-2.5">
            <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">
              Teams You&apos;ve Joined
            </h3>
            <Badge size="sm" color="light">
              {joinedTeams.length}
            </Badge>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 md:gap-6">
            {joinedTeams.map((team) => {
              const ownerName = team.owner?.name || "Team Owner";
              const ownerEmail = team.owner?.email || "";
              const ownerAvatar = getAvatarUrl(team.owner?.avatar, ownerName);

              return (
                <div
                  key={team._id}
                  className="flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-5 transition hover:border-brand-300 dark:border-gray-800 dark:bg-white/3"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={ownerAvatar}
                      alt={ownerName}
                      className="size-12 shrink-0 rounded-full object-cover ring-2 ring-gray-100 dark:ring-gray-800"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-gray-900 dark:text-white">
                        {ownerName}&apos;s Team
                      </p>
                      {ownerEmail && (
                        <p className="truncate text-xs text-gray-500 dark:text-gray-400">
                          {ownerEmail}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 flex justify-end border-t border-gray-100 pt-3 dark:border-gray-800">
                    <button
                      type="button"
                      onClick={() => setTeamToLeave(team)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-error-200 bg-error-50 px-3 py-1.5 text-xs font-medium text-error-600 transition hover:bg-error-100 dark:border-error-500/30 dark:bg-error-500/10 dark:text-error-400 dark:hover:bg-error-500/20"
                    >
                      <LogOut className="size-3.5" />
                      Leave Team
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* LEAVE TEAM CONFIRM MODAL */}
      <Modal
        isOpen={Boolean(teamToLeave)}
        onClose={() => setTeamToLeave(null)}
        size="sm"
      >
        <div className={MODAL_CARD_CLASS}>
          <FormModalHeader
            title="Leave Team"
            subtitle="You will lose access to this team's projects."
            onClose={() => setTeamToLeave(null)}
          />
          <div className="p-5 sm:p-6">
            <p className="text-sm leading-relaxed text-gray-600 dark:text-gray-400">
              Are you sure you want to leave{" "}
              <strong className="text-gray-900 dark:text-white">
                {teamToLeave?.owner?.name || "this"}&apos;s team
              </strong>
              ? You will be removed from any shared projects owned by them.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setTeamToLeave(null)}
                className="rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-white/5"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleLeaveTeam()}
                disabled={isLeaving}
                className="inline-flex items-center gap-2 rounded-lg bg-error-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-error-500 disabled:opacity-60"
              >
                {isLeaving && <Loader2 className="size-4 animate-spin" />}
                Leave Team
              </button>
            </div>
          </div>
        </div>
      </Modal>
    </>
  );
};

export default TeamPage;

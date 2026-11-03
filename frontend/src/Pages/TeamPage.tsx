import React, { useState } from 'react';
import {
  useGetTeamMembersQuery,
  useAddTeamMemberMutation,
  useRemoveTeamMemberMutation
} from '@/features/team/teamApi';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import {
  UserPlus, Trash2, Mail, Users, AlertCircle, Building2
} from 'lucide-react';
import { Modal } from '@/components/ui/reusableComponents';
import PageMeta from '@/components/common/PageMeta';

const TeamPage: React.FC = () => {
  const { data, isLoading, isError, error, refetch } = useGetTeamMembersQuery();
  const [addMember, { isLoading: isAdding }] = useAddTeamMemberMutation();
  const [removeMember, { isLoading: isRemoving }] = useRemoveTeamMemberMutation();
  const [selectedMember, setSelectedMember] = useState<any | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [email, setEmail] = useState('');

  const teamMembers = (data?.data as any)?.teamMembers || [];

  const handleAddMember = async () => {
    if (!email.trim()) return;
    try {
      await addMember({ email }).unwrap();
      toast.success(`${email} invited!`);
      setEmail('');
      setIsAddModalOpen(false);
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to invite.');
    }
  };

  const handleRemove = async () => {
    if (!selectedMember) return;
    try {
      await removeMember(selectedMember._id).unwrap();
      toast.success(`${selectedMember.name} removed.`);
      setSelectedMember(null);
      refetch();
    } catch {
      toast.error('Failed to remove.');
    }
  };

  // LOADING
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-100px)]">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  // ERROR
  if (isError) {
    return (
      <div className="p-6 text-center text-red-600 bg-red-50 dark:bg-red-500/10 rounded-xl border border-red-200 dark:border-red-500/30">
        <AlertCircle className="w-5 h-5 mx-auto mb-2" />
        {(error as any)?.data?.message || 'Failed to load team'}
      </div>
    );
  }

  return (
    <>
      <PageMeta title="My Team | Task Management" description="Manage your team members" />

      {/* HEADER */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-10"
      >
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white/90 flex items-center gap-3">
            <Building2 className="w-8 h-8 text-brand-500" />
            My Team
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-2 font-medium">
            {teamMembers.length} Active {teamMembers.length === 1 ? 'Member' : 'Members'}
          </p>
        </div>

        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => setIsAddModalOpen(true)}
          className="px-5 py-2.5 bg-brand-500 text-white rounded-xl font-semibold shadow-md hover:bg-brand-600 flex items-center gap-2 text-sm transition-all"
        >
          <UserPlus className="w-4 h-4" />
          Add Member
        </motion.button>
      </motion.div>

      {/* TEAM GRID — VERTICAL CARDS */}
      {teamMembers.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center py-20 bg-white dark:bg-white/[0.03] rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm"
        >
          <div className="w-20 h-20 mx-auto mb-5 bg-gray-50 dark:bg-white/[0.05] rounded-2xl flex items-center justify-center border border-gray-100 dark:border-gray-800">
            <Users className="w-10 h-10 text-gray-400 dark:text-gray-500" />
          </div>
          <p className="text-lg font-bold text-gray-800 dark:text-gray-200">Your team is empty</p>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">Click "Add Member" to invite your first teammate</p>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          <AnimatePresence>
            {teamMembers.map((member: any) => (
              <motion.div
                key={member._id}
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="group"
              >
                <div className="bg-white dark:bg-white/[0.03] p-6 rounded-2xl border border-gray-200 dark:border-gray-800 hover:border-brand-500/50 hover:shadow-md transition-all text-center">
                  {/* AVATAR — CIRCULAR */}
                  <div className="mx-auto mb-4">
                    <img
                      src={member.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(member.name)}&background=e0e7ff&color=3b82f6&size=128&rounded=true`}
                      alt={member.name}
                      className="w-20 h-20 rounded-full object-cover mx-auto ring-4 ring-gray-50 dark:ring-gray-800"
                    />
                  </div>

                  {/* NAME & USERNAME */}
                  <h3 className="font-bold text-gray-900 dark:text-white/90 truncate px-2">{member.name}</h3>
                  <p className="text-xs font-medium text-brand-500 mt-1 truncate px-2">@{member.email.split('@')[0]}</p>

                  {/* CONTACT + REMOVE */}
                  <div className="flex items-center justify-center gap-3 mt-4">
                    <a
                      href={`mailto:${member.email}`}
                      className="flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-blue-50 dark:bg-blue-500/10 text-brand-600 dark:text-brand-400 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-500/20 transition-all"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      Contact
                    </a>
                    <button
                      onClick={() => setSelectedMember(member)}
                      className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/20 rounded-lg opacity-0 group-hover:opacity-100 transition-all focus:opacity-100"
                      title="Remove Member"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* ADD MEMBER MODAL */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Add Team Member"
        size="md"
      >
        <div className="p-6 pt-8 space-y-5">
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
              Email Address
            </label>
            <input
              type="email"
              placeholder="teammate@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 bg-white dark:bg-[#18181b] border border-gray-300 dark:border-gray-700 rounded-xl focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 text-gray-900 dark:text-white placeholder-gray-400 transition-all"
              autoFocus
            />
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <button
              onClick={() => setIsAddModalOpen(false)}
              className="px-5 py-2.5 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 rounded-xl font-semibold hover:bg-gray-50 dark:hover:bg-white/[0.05] transition-all text-sm"
            >
              Cancel
            </button>
            <button
              onClick={handleAddMember}
              disabled={isAdding || !email.trim()}
              className="px-6 py-2.5 bg-brand-500 text-white rounded-xl font-semibold shadow-md hover:bg-brand-600 disabled:opacity-50 flex items-center gap-2 text-sm transition-all"
            >
              {isAdding ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                'Send Invite'
              )}
            </button>
          </div>
        </div>
      </Modal>

      {/* REMOVE CONFIRM MODAL */}
      <Modal
        isOpen={!!selectedMember}
        onClose={() => setSelectedMember(null)}
        title="Remove Member"
        size="sm"
      >
        <div className="p-6">
          <p className="text-gray-700 dark:text-gray-300 mb-6 leading-relaxed">
            Are you sure you want to remove <strong className="text-gray-900 dark:text-white">{selectedMember?.name}</strong> from your team? They will lose access to team projects.
          </p>
          <div className="flex justify-end gap-3">
            <button
              onClick={() => setSelectedMember(null)}
              className="px-5 py-2.5 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 rounded-xl font-semibold hover:bg-gray-50 dark:hover:bg-white/[0.05] transition-all text-sm"
            >
              Cancel
            </button>
            <button
              onClick={handleRemove}
              disabled={isRemoving}
              className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl font-semibold shadow-md disabled:opacity-50 flex items-center gap-2 text-sm transition-all"
            >
              {isRemoving ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <Trash2 className="w-4 h-4" />
                  Remove
                </>
              )}
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
};

export default TeamPage;

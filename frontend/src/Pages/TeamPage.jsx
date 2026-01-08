// src/pages/TeamPage.jsx
import React, { useState } from 'react';
import {
    useGetTeamMembersQuery,
    useAddTeamMemberMutation,
    useRemoveTeamMemberMutation
} from '../features/team/teamApi';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import {
    UserPlus, Trash2, Mail, Users, AlertCircle, Search, Building2, X
} from 'lucide-react';
import MainLayout from '../components/layout/MainLayout';
import { Modal } from '../components/ui/reusableComponents/index';

const TeamPage = () => {
    const { data, isLoading, isError, error, refetch } = useGetTeamMembersQuery();
    const [addMember, { isLoading: isAdding }] = useAddTeamMemberMutation();
    const [removeMember, { isLoading: isRemoving }] = useRemoveTeamMemberMutation();
    const [selectedMember, setSelectedMember] = useState(null);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [email, setEmail] = useState('');

    const teamMembers = data?.data?.teamMembers || [];

    const handleAddMember = async () => {
        if (!email.trim()) return;
        try {
            await addMember({ email }).unwrap();
            toast.success(`${email} invited!`);
            setEmail('');
            setIsAddModalOpen(false);
            refetch();
        } catch (err) {
            toast.error(err?.data?.message || 'Failed to invite.');
        }
    };

    const handleRemove = async () => {
        if (!selectedMember) return;
        try {
            await removeMember({ memberId: selectedMember._id }).unwrap();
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
            <div className="flex items-center justify-center p-16">
                <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                    className="w-10 h-10 border-3 border-blue-600 border-t-transparent rounded-full"
                />
            </div>
        );
    }

    // ERROR
    if (isError) {
        return (
            <div className="p-6 text-center text-red-600 bg-red-50 dark:bg-red-900/20 rounded-xl border border-red-200 dark:border-red-800">
                <AlertCircle className="w-5 h-5 mx-auto mb-2" />
                {error?.data?.message || 'Failed to load team'}
            </div>
        );
    }

    return (
        <MainLayout>
                {/* HEADER */}
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-10"
                >
                    <div>
                        <h1 className="text-4xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
                            <Building2 className="w-9 h-9 text-blue-600 dark:text-blue-400" />
                            My Team
                        </h1>
                        <p className="text-gray-600 dark:text-gray-400 mt-2">
                            {teamMembers.length} Active {teamMembers.length === 1 ? 'Member' : 'Members'}
                        </p>
                    </div>

                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => setIsAddModalOpen(true)}
                        className="px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl flex items-center gap-2"
                    >
                        <UserPlus className="w-5 h-5" />
                        Add Member
                    </motion.button>
                </motion.div>

                {/* TEAM GRID — VERTICAL CARDS */}
                {teamMembers.length === 0 ? (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="text-center py-20"
                    >
                        <div className="w-24 h-24 mx-auto mb-6 bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-700 dark:to-gray-800 rounded-3xl flex items-center justify-center">
                            <Users className="w-12 h-12 text-gray-400 dark:text-gray-500" />
                        </div>
                        <p className="text-xl font-medium text-gray-500 dark:text-gray-400">Your team is empty</p>
                        <p className="text-sm text-gray-400 dark:text-gray-500 mt-2">Click "Add Member" to invite your first teammate</p>
                    </motion.div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                        <AnimatePresence>
                            {teamMembers.map((member) => (
                                <motion.div
                                    key={member._id}
                                    layout
                                    initial={{ opacity: 0, scale: 0.95 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 0.95 }}
                                    className="group"
                                >
                                    <div className="bg-white dark:bg-[#18181b] p-6 rounded-xl border border-gray-200 dark:border-gray-700 hover:border-blue-500 hover:shadow-sm transition-all text-center">
                                        {/* AVATAR — CIRCULAR */}
                                        <div className="mx-auto mb-4">
                                            <img
                                                src={member.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(member.name)}&background=c9d1ff&color=6366f1&size=128&rounded=true`}
                                                alt={member.name}
                                                className="w-20 h-20 rounded-full object-cover mx-auto ring-4 ring-white dark:ring-gray-800"
                                            />
                                        </div>

                                        {/* NAME & USERNAME */}
                                        <h3 className="font-semibold text-gray-900 dark:text-white">{member.name}</h3>
                                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">@{member.email.split('@')[0]}</p>

                                        {/* CONTACT + REMOVE */}
                                        <div className="flex items-center justify-center gap-3 mt-3 ml-8">
                                                <a
                                                    href={`mailto:${member.email}`}
                                                    className="flex items-center justify-center gap-1.5 text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline"
                                                >
                                                    <Mail className="w-4 h-4" />
                                                    Contact
                                                </a>
                                            <motion.button
                                                whileHover={{ scale: 1.1 }}
                                                whileTap={{ scale: 0.9 }}
                                                onClick={() => setSelectedMember(member)}
                                                className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </motion.button>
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
                    <div className="p-6 pt-8 space-y-5 bg-white dark:bg-[#18181b] rounded-xl">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                Email Address
                            </label>
                            <input
                                type="email"
                                placeholder="teammate@company.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full px-4 py-3 bg-white dark:bg-[#18181b] border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:border-blue-500 text-gray-900 dark:text-white placeholder-gray-500"
                            />
                        </div>

                        <div className="flex justify-end gap-3 pt-4">
                            <button
                                onClick={() => setIsAddModalOpen(false)}
                                className="px-5 py-2.5 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-xl font-medium hover:bg-gray-200 dark:hover:bg-gray-600"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleAddMember}
                                disabled={isAdding || !email.trim()}
                                className="px-5 py-2.5 bg-blue-600 text-white rounded-xl font-medium shadow-lg hover:shadow-xl disabled:opacity-60 flex items-center gap-2"
                            >
                                {isAdding ? (
                                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                ) : (
                                    'Add Member'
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
                        <p className="text-gray-700 dark:text-gray-300 mb-5">
                            Remove <strong>{selectedMember?.name}</strong> from your team?
                        </p>
                        <div className="flex justify-end gap-3">
                            <button
                                onClick={() => setSelectedMember(null)}
                                className="px-5 py-2.5 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-xl font-medium hover:bg-gray-200 dark:hover:bg-gray-600"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleRemove}
                                disabled={isRemoving}
                                className="px-5 py-2.5 bg-red-600 text-white rounded-xl font-medium shadow-lg hover:shadow-xl disabled:opacity-70 flex items-center gap-2"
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
        </MainLayout>
    );
};

export default TeamPage
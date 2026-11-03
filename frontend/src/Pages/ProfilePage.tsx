import React, { useState, useEffect, lazy, Suspense } from 'react';
import {
  useGetUserProfileQuery,
  useUpdateUserProfileMutation,
  useUploadUserAvatarMutation
} from '@/features/user/userApi';
import toast from 'react-hot-toast';
import {
  Loader2, Upload, Mail, Calendar, CheckCircle, Settings, Book
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useDispatch } from 'react-redux';
import { Modal } from '@/components/ui/reusableComponents';
import { setCredentials } from '@/features/auth/authSlice';
import PageMeta from '@/components/common/PageMeta';

const LazySettingsPage = lazy(() => import('@/Pages/SettingsPage'));

const ProfilePage: React.FC = () => {
  const { data, isLoading, isError } = useGetUserProfileQuery();
  const [updateProfile, { isLoading: isUpdating }] = useUpdateUserProfileMutation();
  const [uploadAvatar, { isLoading: isUploading }] = useUploadUserAvatarMutation();

  const user = (data?.data as any)?.user;
  
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const dispatch = useDispatch();

  const [formData, setFormData] = useState({
    name: '',
    bio: '',
  });

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');

  // Load user data
  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || '',
        bio: user.bio || '',
      });
      setPreviewUrl(user.avatar || '');
    }
  }, [user]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      const reader = new FileReader();
      reader.onloadend = () => setPreviewUrl(reader.result as string);
      reader.readAsDataURL(selectedFile);
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    const uploadData = new FormData();
    uploadData.append('avatar', file);
    try {
      await uploadAvatar(uploadData).unwrap();
      toast.success('Avatar updated!');
      setFile(null);
      const input = document.getElementById('avatar-upload') as HTMLInputElement;
      if (input) input.value = '';
    } catch {
      toast.error('Upload failed');
    }
  };

  const handleSave = async () => {
    try {
      const response = await updateProfile(formData).unwrap();
      const updatedUser = (response.data as any).user;
      dispatch(setCredentials({ user: updatedUser, remember: true }));
      toast.success('Profile updated!');
      setIsEditing(false);
    } catch {
      toast.error('Save failed');
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
    setFile(null);
    setPreviewUrl(user.avatar || '');
    setFormData({
      name: user.name || '',
      bio: user.bio || '',
    });
  };

  const hasChanges = JSON.stringify(formData) !== JSON.stringify({
    name: user?.name || '',
    bio: user?.bio || '',
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-100px)]">
        <Loader2 className="w-8 h-8 animate-spin text-brand-500" />
      </div>
    );
  }

  if (isError || !user) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-100px)] text-red-600 dark:text-red-400">
        Failed to load profile.
      </div>
    );
  }

  return (
    <>
      <PageMeta title="Profile | Task Management" description="Manage your profile and settings" />

      {/* HEADER */}
      <div className="p-8 border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-white/[0.03] shadow-sm rounded-t-2xl">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
            {/* Avatar */}
            <div className="relative group">
              <img
                src={ previewUrl || user.avatar || "https://ui-avatars.com/api/?name=" + user.name }
                alt="Profile"
                className="w-28 h-28 rounded-full object-cover border-4 border-gray-50 dark:border-gray-800 shadow-xl"
              />
              {isEditing && (
                <label
                  htmlFor="avatar-upload"
                  className="absolute inset-0 rounded-full bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer"
                >
                  <Upload className="w-6 h-6 text-white" />
                </label>
              )}
              <input
                id="avatar-upload"
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
                disabled={!isEditing}
              />
            </div>

            {/* User Info */}
            <div className="flex-1 min-w-0">
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white/90">
                {isEditing ? (
                  <input
                    value={formData.name}
                    onChange={(e: any) => setFormData({ ...formData, name: e.target.value })}
                    className="text-2xl font-bold bg-transparent border-b-2 border-brand-500 focus:outline-none w-auto max-w-xs"
                    autoFocus
                  />
                ) : (
                  user.name
                )}
              </h1>
              <div className="flex items-center gap-2 mt-2 text-sm font-medium text-gray-500 dark:text-gray-400">
                <Mail className="w-4 h-4 text-brand-500" />
                <span>{user.email}</span>
                {user.isVerified && (
                  <span className="flex items-center gap-1 text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-500/10 px-2 py-0.5 rounded-full ml-2">
                    <CheckCircle className="w-4 h-4" />
                    Verified
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3">
            {isEditing ? (
              <>
                <button
                  onClick={handleCancel}
                  className="px-5 py-2.5 border-2 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 rounded-xl hover:bg-gray-50 dark:hover:bg-white/[0.05] transition-all text-sm font-semibold"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  disabled={!hasChanges || isUpdating}
                  className="flex items-center justify-center px-6 py-2.5 bg-brand-500 hover:bg-brand-600 text-white rounded-xl transition-all shadow-md disabled:opacity-50 text-sm font-semibold min-w-[100px]"
                >
                  {isUpdating ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save'}
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => setIsSettingsModalOpen(true)}
                  className="p-2.5 text-gray-500 hover:text-brand-500 hover:bg-brand-50 dark:hover:bg-brand-500/10 rounded-xl transition-all"
                  title="Settings"
                >
                  <Settings className="w-5 h-5" />
                </button>
                <button
                  onClick={() => setIsEditing(true)}
                  className="px-6 py-2.5 bg-brand-500 hover:bg-brand-600 text-white rounded-xl transition-all shadow-md text-sm font-semibold"
                >
                  Edit Profile
                </button>
              </>
            )}
          </div>
        </div>

        {/* Upload Status */}
        {file && isEditing && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center justify-end px-8 py-4 bg-gray-50 dark:bg-white/[0.02]"
          >
            <span className="text-sm font-medium text-gray-600 dark:text-gray-400 mr-4 truncate max-w-xs">{file.name}</span>
            <button
              onClick={handleUpload}
              disabled={isUploading}
              className="px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg transition shadow-sm text-sm font-semibold flex items-center gap-2 disabled:opacity-50"
            >
              {isUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
              Upload Avatar
            </button>
          </motion.div>
        )}
      </div>

      {/* BODY */}
      <div className="p-8 space-y-8 bg-white dark:bg-white/[0.02] border border-t-0 border-gray-200 dark:border-gray-800 shadow-sm rounded-b-2xl">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white/90">
          Personal Information
        </h2>

        {/* Bio */}
        <div className="max-w-3xl">
          <label className="flex items-center text-sm font-bold text-gray-700 dark:text-gray-300 mb-3">
            <Book className="w-4 h-4 mr-2 text-brand-500" />
            Bio
          </label>
          {isEditing ? (
            <textarea
              value={formData.bio}
              onChange={(e: any) => setFormData({ ...formData, bio: e.target.value })}
              rows={4}
              placeholder="Tell us about yourself..."
              className="w-full px-5 py-4 rounded-xl border-2 border-gray-200 dark:border-gray-700 bg-white dark:bg-[#18181b] focus:border-brand-500 focus:ring-0 outline-none transition-all resize-none"
            />
          ) : (
            <div className="p-5 rounded-xl bg-gray-50 dark:bg-white/[0.03] border border-gray-100 dark:border-gray-800">
              <p className="text-gray-700 dark:text-gray-300 min-h-[3rem] whitespace-pre-wrap leading-relaxed">
                {user.bio || (
                  <span className="text-gray-400 dark:text-gray-500 italic">
                    No bio added yet.
                  </span>
                )}
              </p>
            </div>
          )}
        </div>

        {/* Member Since */}
        <div>
          <label className="flex items-center text-sm font-bold text-gray-700 dark:text-gray-300 mb-3">
            <Calendar className="w-4 h-4 mr-2 text-brand-500" />
            Member Since
          </label>
          <div className="px-5 py-3 rounded-xl bg-gray-50 dark:bg-white/[0.03] border border-gray-100 dark:border-gray-800 text-sm font-medium text-gray-700 dark:text-gray-300 inline-block">
            {new Date(user.createdAt).toLocaleDateString('en', {
              year: 'numeric', month: 'long', day: 'numeric'
            })}
          </div>
        </div>
      </div>

      <Modal isOpen={isSettingsModalOpen} onClose={() => setIsSettingsModalOpen(false)} title="Settings" size="lg">
        <Suspense fallback={<div className="p-8 flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-brand-500" /></div>}>
          <LazySettingsPage />
        </Suspense>
      </Modal>
    </>
  );
};

export default ProfilePage;

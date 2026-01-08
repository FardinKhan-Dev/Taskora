import React, { useState, useEffect, lazy, Suspense } from 'react';
import {
  useGetUserProfileQuery,
  useUpdateUserProfileMutation,
  useUploadUserAvatarMutation
} from '../features/user/userApi';
import toast from 'react-hot-toast';
import {
  Loader2, Upload, Mail, Calendar, CheckCircle, Edit3, Settings, X, Book
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useDispatch } from 'react-redux';
import MainLayout from '../components/layout/MainLayout'
import { Input, Textarea, Button, Modal } from '../components/ui/reusableComponents/index';
import { setCredentials } from '../features/auth/authSlice';

const LazySettingsPage = lazy(() => import('../Pages/SettingsPage'));


const ProfilePage = () => {
  const { data, isLoading, isError } = useGetUserProfileQuery();
  const [updateProfile, { isLoading: isUpdating }] = useUpdateUserProfileMutation();
  const [uploadAvatar, { isLoading: isUploading }] = useUploadUserAvatarMutation();

  const user = data?.data?.user;
  
  
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const dispatch = useDispatch()

  const [formData, setFormData] = useState({
    name: '',
    bio: '',
  });

  const [file, setFile] = useState(null);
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

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      const reader = new FileReader();
      reader.onloadend = () => setPreviewUrl(reader.result);
      reader.readAsDataURL(selectedFile);
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    const formData = new FormData();
    formData.append('avatar', file);
    const toastId = toast.loading('Uploading...');
    try {
      await uploadAvatar(formData).unwrap();
      toast.success('Avatar updated!', { id: toastId });
      setFile(null);
      document.getElementById('avatar-upload').value = '';
    } catch {
      toast.error('Upload failed', { id: toastId });
    }
  };

  const handleSave = async () => {
    const toastId = toast.loading('Saving...');
    try {
      const response = await updateProfile(formData).unwrap();
      const updatedUser = response.data.user
      dispatch(setCredentials(updatedUser))
      toast.success('Profile updated!', { id: toastId });
      setIsEditing(false);
    } catch {
      toast.error('Save failed', { id: toastId });
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
    setFile(null);
    setPreviewUrl(user.avatarUrl || '');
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
      <div className="flex items-center justify-center h-screen bg-gray-50 dark:bg-[#050612]">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="w-10 h-10 border-3 border-blue-600 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  if (isError || !user) {
    return (
      <div className="flex items-center justify-center h-screen text-red-600 dark:text-red-400">
        Failed to load profile.
      </div>
    );
  }

  return (
    <MainLayout>
      {/* HEADER */}
      <div className="p-8 border-b border-gray-200 dark:border-gray-700">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
            {/* Avatar */}
            <div className="relative group">
              <img
                src={ previewUrl || user.avatar }
                alt="Profile"
                className="w-28 h-28 rounded-full object-cover border-4 border-white dark:border-[#18181b] shadow-xl"
              />
              {isEditing && (
                <label
                  htmlFor="avatar-upload"
                  className="absolute inset-0 rounded-full bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer"
                >
                  <Upload className="w-6 h-6 text-white" />
                </label>
              )}
              <Input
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
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                {isEditing ? (
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="text-2xl font-bold bg-transparent border-b-2 border-blue-500 focus:outline-none"
                    autoFocus
                  />
                ) : (
                  user.name
                )}
              </h1>
              <div className="flex items-center gap-2 mt-1 text-sm text-gray-600 dark:text-gray-400">
                <Mail className="w-4 h-4" />
                <span>{user.email}</span>
                {user.isVerified && (
                  <span className="flex items-center gap-1 text-green-600 dark:text-green-400">
                    <CheckCircle className="w-4 h-4" />
                    Verified
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-4">
            {isEditing ? (
              <>
                <Button
                  onClick={handleCancel}
                  variant="outline"
                  size="sm"
                  className="text-gray-600 dark:text-gray-400 border-gray-300 dark:border-gray-600"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleSave}
                  disabled={!hasChanges || isUpdating}
                  loading={isUpdating}
                  size="sm"
                  className="bg-blue-600 hover:bg-blue-700 px-4"
                >
                  Save
                </Button>
              </>
            ) : (
              <>
                <Button
                  onClick={() => setIsSettingsModalOpen(true)}
                  variant="ghost"
                  size="sm"
                  className="text-gray-600 dark:text-gray-400 cursor-pointer"
                >
                  <Settings className="w-5 h-5" />
                </Button>
                <Button
                  onClick={() => setIsEditing(true)}
                  className=" px-6 py-1 whitespace-nowrap cursor-pointer"
                >
                  Edit Profile
                </Button>
              </>
            )}
          </div>
        </div>

        {/* Upload Status */}
        {file && isEditing && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-3 mt-4"
          >
            <span className="text-sm text-gray-600 dark:text-gray-400">{file.name}</span>
            <Button
              onClick={handleUpload}
              disabled={isUploading}
              loading={isUploading}
              size="sm"
              className="bg-green-600 hover:bg-green-700 text-xs"
            >
              Upload
            </Button>
          </motion.div>
        )}
      </div>

      {/* BODY */}
      <div className="p-8 space-y-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
          Personal Information
        </h2>

        {/* Bio */}
        <div>
          <label className="flex items-center text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            <Book className="w-4 h-4 inline mr-1" />
            Bio
          </label>
          {isEditing ? (
            <Textarea
              value={formData.bio}
              onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
              rows={4}
              placeholder="Tell us about yourself..."
              className="w-full px-4 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-[#1f1f23] focus:ring-2 focus:ring-blue-500"
            />
          ) : (
            <p className="text-gray-700 dark:text-gray-300 min-h-[3rem] whitespace-pre-wrap">
              {user.bio || (
                <span className="px-4 py-2.5 text-gray-500 dark:text-gray-500 italic">
                  No bio added yet.
                </span>
              )}
            </p>
          )}
        </div>

        {/* Member Since */}
        <div>
          <label className="flex items-center text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            <Calendar className="w-4 h-4 inline mr-1" />
            Member Since
          </label>
          <div className="px-4 py-2.5 text-sm text-gray-600 dark:text-gray-400">
            {new Date(user.createdAt).toLocaleDateString('en', {
              year: 'numeric', month: 'long', day: 'numeric'
            })}
          </div>
        </div>
      </div>
      <Modal isOpen={isSettingsModalOpen} onClose={() => setIsSettingsModalOpen(false)} size="lg">
                <Suspense fallback={<div className="p-6 text-center"><Loader2 className="w-5 h-5 animate-spin mx-auto" /> Loading...</div>}>
                  <LazySettingsPage onClose={() => setIsEditModalOpen(false)} />
                </Suspense>
            </Modal>
    </MainLayout>
  );
};

export default ProfilePage;
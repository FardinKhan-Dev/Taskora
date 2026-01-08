import React, { useState, lazy, Suspense } from 'react';
import {
  Settings, Bell, Shield, Palette, Key, Globe, Save, X, Loader2
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useGetUserProfileQuery, useUpdateUserProfileMutation } from '../features/user/userApi';
import { Button } from '../components/ui/reusableComponents/index';
import toast from 'react-hot-toast';
import { Modal } from '../components/ui/reusableComponents/index';

const LazyChangePasswordForm = lazy(() => import('../components/user/ChangePasswordForm'));

const tabs = [
  { id: 'general', label: 'General', icon: Settings },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'security', label: 'Security', icon: Shield },
  { id: 'appearance', label: 'Appearance', icon: Palette },
];

const SettingsPage = () => {
  const { data, isLoading, isError, refetch } = useGetUserProfileQuery();
  const [updateSettings, { isLoading: isSaving }] = useUpdateUserProfileMutation();
  const [activeTab, setActiveTab] = useState('general');
  const [isEditing, setIsEditing] = useState(false);
  const [isPasswordChange, setIsPasswordChange] = useState(false);

  const settings = data?.data?.settings || {};

  const [formData, setFormData] = useState({
    language: 'English',
    theme: 'dark',
  });



  // TOGGLE HANDLERS — API CALLS
  const toggle = async (key, value) => {
    const toastId = toast.loading('Updating...');
    try {
      await updateSettings({ [key]: value }).unwrap();
      toast.success('Updated!', { id: toastId });
    } catch {
      toast.error('Failed', { id: toastId });
    }
  };

  const handleSave = async () => {
    const toastId = toast.loading('Saving...');
    try {
      await updateSettings(formData).unwrap();
      toast.success('Settings saved!', { id: toastId });
      setIsEditing(false);
    } catch {
      toast.error('Save failed', { id: toastId });
    }
  };

  const handleCancel = () => {
    setFormData({
      language: settings.language || 'English',
      theme: settings.theme || 'dark',
    });
    setIsEditing(false);
  };

  const hasChanges = JSON.stringify(formData) !== JSON.stringify({
    language: settings.language || 'English',
    theme: settings.theme || 'dark',
  });

  const handleChangePassword = async () => {
  
  if (newPassword.length < 8) {
    toast.error('Password must be at least 8 characters');
    return;
  }

  const toastId = toast.loading('Changing password...');
  try {
    await changePassword({ currentPassword, newPassword, confirmPassword }).unwrap();
    toast.success('Password changed!', { id: toastId });
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
  } catch (error) {
    toast.error(error.data?.message || 'Failed to change password', { id: toastId });
  }
};

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50 dark:bg-[#050612]">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex items-center justify-center h-screen text-red-600 dark:text-red-400">
        Failed to load settings.
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-4xl"
    >
      <div className="bg-white dark:bg-[#18181b] rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 overflow-hidden">

        {/* HEADER */}
        <div className="p-8 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Settings className="w-7 h-7 text-blue-600 dark:text-blue-400" />
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                Settings
              </h1>
            </div>

            {isEditing && (
              <div className="flex gap-2">
                <Button
                  onClick={handleCancel}
                  variant="outline"
                  size="sm"
                  disabled={isSaving}
                >
                  <X className="w-4 h-4 mr-1" />
                  Cancel
                </Button>
                <Button
                  onClick={handleSave}
                  disabled={!hasChanges || isSaving}
                  loading={isSaving}
                  size="sm"
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  <Save className="w-4 h-4 mr-1" />
                  Save
                </Button>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col lg:flex-row">
          {/* TABS */}
          <div className="lg:w-64 border-b lg:border-b-0 lg:border-r border-gray-200 dark:border-gray-700">
            <nav className="p-4 space-y-1">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all ${activeTab === tab.id
                      ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400'
                      : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                      }`}
                  >
                    <Icon className="w-5 h-5" />
                    {tab.label}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* CONTENT */}
          <div className="flex-1 p-8">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
            >
              {/* GENERAL */}
              {activeTab === 'general' && (
                <div className="space-y-6">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                    General Settings
                  </h3>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Language
                    </label>
                    {isEditing ? (
                      <select
                        value={formData.language}
                        onChange={(e) => setFormData({ ...formData, language: e.target.value })}
                        className="w-full px-4 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-[#1f1f23] text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                      >
                        <option>English</option>
                        <option>Spanish</option>
                        <option>French</option>
                      </select>
                    ) : (
                      <p className="text-gray-700 dark:text-gray-300">{settings.language}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Timezone
                    </label>
                    <p className="px-4 py-2.5 bg-gray-50 dark:bg-[#1f1f23] border border-gray-300 dark:border-gray-600 rounded-lg text-sm text-gray-600 dark:text-gray-400">
                      {settings.timezone}
                    </p>
                  </div>

                  {!isEditing && (
                    <Button
                      onClick={() => setIsEditing(true)}
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      Edit Language
                    </Button>
                  )}
                </div>
              )}

              {/* NOTIFICATIONS — LIVE TOGGLES */}
              {activeTab === 'notifications' && (
                <div className="space-y-6">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                    Notification Preferences
                  </h3>

                  <label className="flex items-center justify-between cursor-pointer p-4 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50 transition">
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">Email Notifications</p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Receive updates via email</p>
                    </div>
                    <button
                      onClick={() => toggle('emailNotifications', !settings.emailNotifications)}
                      disabled={isSaving}
                      className={`relative w-12 h-6 rounded-full px-1 flex items-center transition-all ${settings.emailNotifications ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-600'
                        }`}
                    >
                      <span className={`w-5 h-5 bg-white rounded-full shadow transform transition-transform ${settings.emailNotifications ? 'translate-x-6' : ''
                        }`} />
                    </button>
                  </label>

                  <label className="flex items-center justify-between cursor-pointer p-4 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50 transition">
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">Push Notifications</p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Get alerts in-app</p>
                    </div>
                    <button
                      onClick={() => toggle('pushNotifications', !settings.pushNotifications)}
                      disabled={isSaving}
                      className={`relative w-12 h-6 rounded-full px-1 flex items-center transition-all ${settings.pushNotifications ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-600'
                        }`}
                    >
                      <span className={`w-5 h-5 bg-white rounded-full shadow transform transition-transform ${settings.pushNotifications ? 'translate-x-6' : ''
                        }`} />
                    </button>
                  </label>
                </div>
              )}

              {/* SECURITY — 2FA LIVE */}
              {activeTab === 'security' && (
                <div className="space-y-6">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                    Security
                  </h3>

                  <Button variant="outline" onClick={() => setIsPasswordChange(true)} className="w-full justify-center border border-gray-300 dark:border-gray-600 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/50 transition">
                    <Key className="w-4 h-4 mr-2" />
                    Change Password
                  </Button>


                  <label className="flex items-center justify-between cursor-pointer p-4 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50 transition">
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">Two-Factor Authentication</p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Add an extra layer of security</p>
                    </div>
                    <button
                      onClick={() => toggle('twoFactorEnabled', !settings.twoFactorEnabled)}
                      disabled={isSaving}
                      className={`relative w-12 h-6 rounded-full px-1 flex items-center transition-all ${settings.twoFactorEnabled ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-600'
                        }`}
                    >
                      <span className={`w-5 h-5 bg-white rounded-full shadow transform transition-transform ${settings.twoFactorEnabled ? 'translate-x-6' : ''
                        }`} />
                    </button>
                  </label>
                </div>
              )}

              {/* APPEARANCE */}
              {activeTab === 'appearance' && (
                <div className="space-y-6">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                    Appearance
                  </h3>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Theme
                    </label>
                    {isEditing ? (
                      <select
                        value={formData.theme}
                        onChange={(e) => setFormData({ ...formData, theme: e.target.value })}
                        className="w-full px-4 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-[#1f1f23] text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="light">Light</option>
                        <option value="dark">Dark</option>
                        <option value="system">System</option>
                      </select>
                    ) : (
                      <p className="capitalize text-gray-700 dark:text-gray-300">{settings.theme}</p>
                    )}
                  </div>

                  {!isEditing && (
                    <Button
                      onClick={() => setIsEditing(true)}
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      Edit Theme
                    </Button>
                  )}
                </div>
              )}
            </motion.div>
          </div>
        </div>
      </div>
      {/* CHANGE PASSWORD MODAL */}
      <Modal
        isOpen={isPasswordChange}
        onClose={() => setIsPasswordChange(false)}
        title="Change Password"
      >
        <Suspense fallback={<div className="flex items-center justify-center p-6">
          <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
        </div>}>
          <LazyChangePasswordForm onClose={() => setIsPasswordChange(false)} />
        </Suspense>
      </Modal>
    </motion.div>
  );

};

export default SettingsPage;



import React, { useState, lazy, Suspense } from 'react';
import {
  Settings, Bell, Shield, Palette, Key, Save, X, Loader2
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useGetUserProfileQuery, useUpdateUserProfileMutation } from '@/features/user/userApi';
import toast from 'react-hot-toast';
import { Modal } from '@/components/ui/reusableComponents';

const LazyChangePasswordForm = lazy(() => import('@/components/user/ChangePasswordForm'));

const tabs = [
  { id: 'general', label: 'General', icon: Settings },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'security', label: 'Security', icon: Shield },
  { id: 'appearance', label: 'Appearance', icon: Palette },
];

const SettingsPage: React.FC = () => {
  const { data, isLoading, isError } = useGetUserProfileQuery();
  const [updateSettings, { isLoading: isSaving }] = useUpdateUserProfileMutation();
  const [activeTab, setActiveTab] = useState('general');
  const [isEditing, setIsEditing] = useState(false);
  const [isPasswordChange, setIsPasswordChange] = useState(false);

  const settings = (data?.data as any)?.settings || {};

  const [formData, setFormData] = useState({
    language: 'English',
    theme: 'dark',
  });

  // TOGGLE HANDLERS — API CALLS
  const toggle = async (key: string, value: any) => {
    // In a real app we'd use a toast context or hook here. For simplicity, we just trigger.
    try {
      await updateSettings({ [key]: value }).unwrap();
      toast.success('Updated!');
    } catch {
      toast.error('Failed to update');
    }
  };

  const handleSave = async () => {
    try {
      await updateSettings(formData).unwrap();
      toast.success('Settings saved!');
      setIsEditing(false);
    } catch {
      toast.error('Save failed');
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

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-brand-500" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex items-center justify-center h-64 text-red-600 dark:text-red-400">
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
      <div className="bg-white dark:bg-white/[0.03] rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800 overflow-hidden">
        {/* HEADER */}
        <div className="p-8 border-b border-gray-200 dark:border-gray-800">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Settings className="w-7 h-7 text-brand-500" />
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white/90">
                Settings
              </h1>
            </div>

            {isEditing && (
              <div className="flex gap-2">
                <button
                  onClick={handleCancel}
                  disabled={isSaving}
                  className="flex items-center justify-center px-4 py-2 border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 rounded-xl hover:bg-gray-50 dark:hover:bg-white/[0.05] transition disabled:opacity-50 text-sm font-medium"
                >
                  <X className="w-4 h-4 mr-1.5" />
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  disabled={!hasChanges || isSaving}
                  className="flex items-center justify-center px-4 py-2 bg-brand-500 hover:bg-brand-600 text-white rounded-xl transition shadow-md disabled:opacity-50 text-sm font-medium"
                >
                  {isSaving ? <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> : <Save className="w-4 h-4 mr-1.5" />}
                  Save
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col lg:flex-row min-h-[400px]">
          {/* TABS */}
          <div className="lg:w-64 border-b lg:border-b-0 lg:border-r border-gray-200 dark:border-gray-800">
            <nav className="p-4 space-y-1">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${
                      isActive
                        ? 'bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400'
                        : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-white/[0.05]'
                    }`}
                  >
                    <Icon className={`w-5 h-5 ${isActive ? 'text-brand-500' : 'text-gray-400'}`} />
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
                <div className="space-y-8">
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white/90">
                    General Settings
                  </h3>

                  <div className="space-y-4 max-w-sm">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                        Language
                      </label>
                      {isEditing ? (
                        <select
                          value={formData.language}
                          onChange={(e) => setFormData({ ...formData, language: e.target.value })}
                          className="w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#18181b] text-gray-900 dark:text-white focus:ring-2 focus:ring-brand-500 outline-none"
                        >
                          <option>English</option>
                          <option>Spanish</option>
                          <option>French</option>
                        </select>
                      ) : (
                        <p className="px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-white/[0.02] border border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300 font-medium">
                           {settings.language || 'English'}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                        Timezone
                      </label>
                      <p className="px-4 py-2.5 bg-gray-50 dark:bg-white/[0.02] border border-gray-200 dark:border-gray-800 rounded-xl text-gray-700 dark:text-gray-300 font-medium">
                        {settings.timezone || 'UTC'}
                      </p>
                    </div>

                    {!isEditing && (
                      <button
                        onClick={() => setIsEditing(true)}
                        className="mt-4 px-5 py-2.5 bg-brand-500 hover:bg-brand-600 text-white rounded-xl transition shadow-sm text-sm font-semibold"
                      >
                        Edit Preferences
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* NOTIFICATIONS — LIVE TOGGLES */}
              {activeTab === 'notifications' && (
                <div className="space-y-6">
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white/90">
                    Notification Preferences
                  </h3>

                  <div className="space-y-4">
                     <label className="flex items-center justify-between cursor-pointer p-5 border border-gray-200 dark:border-gray-800 rounded-xl hover:bg-gray-50 dark:hover:bg-white/[0.02] transition">
                       <div>
                         <p className="font-semibold text-gray-900 dark:text-white/90">Email Notifications</p>
                         <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Receive updates via email</p>
                       </div>
                       <button
                         onClick={() => toggle('emailNotifications', !settings.emailNotifications)}
                         disabled={isSaving}
                         className={`relative w-12 h-6 rounded-full px-1 flex items-center transition-all ${
                           settings.emailNotifications ? 'bg-brand-500' : 'bg-gray-300 dark:bg-gray-700'
                         }`}
                       >
                         <span className={`w-4 h-4 bg-white rounded-full shadow-sm transform transition-transform ${
                           settings.emailNotifications ? 'translate-x-6' : ''
                         }`} />
                       </button>
                     </label>

                     <label className="flex items-center justify-between cursor-pointer p-5 border border-gray-200 dark:border-gray-800 rounded-xl hover:bg-gray-50 dark:hover:bg-white/[0.02] transition">
                       <div>
                         <p className="font-semibold text-gray-900 dark:text-white/90">Push Notifications</p>
                         <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Get alerts in-app</p>
                       </div>
                       <button
                         onClick={() => toggle('pushNotifications', !settings.pushNotifications)}
                         disabled={isSaving}
                         className={`relative w-12 h-6 rounded-full px-1 flex items-center transition-all ${
                           settings.pushNotifications ? 'bg-brand-500' : 'bg-gray-300 dark:bg-gray-700'
                         }`}
                       >
                         <span className={`w-4 h-4 bg-white rounded-full shadow-sm transform transition-transform ${
                           settings.pushNotifications ? 'translate-x-6' : ''
                         }`} />
                       </button>
                     </label>
                  </div>
                </div>
              )}

              {/* SECURITY */}
              {activeTab === 'security' && (
                <div className="space-y-8">
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white/90">
                    Security Settings
                  </h3>
                  
                  <div className="max-w-md">
                     <button 
                        onClick={() => setIsPasswordChange(true)} 
                        className="w-full flex items-center justify-center px-5 py-3 border-2 border-gray-200 dark:border-gray-700 text-gray-800 dark:text-gray-200 font-semibold rounded-xl hover:border-brand-500 hover:text-brand-500 dark:hover:border-brand-500 dark:hover:text-brand-400 transition"
                     >
                       <Key className="w-4 h-4 mr-2" />
                       Change Password
                     </button>
                  </div>

                  <label className="flex items-center justify-between cursor-pointer p-5 border border-gray-200 dark:border-gray-800 rounded-xl hover:bg-gray-50 dark:hover:bg-white/[0.02] transition">
                    <div>
                      <p className="font-semibold text-gray-900 dark:text-white/90">Two-Factor Authentication</p>
                      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Add an extra layer of security</p>
                    </div>
                    <button
                      onClick={() => toggle('twoFactorEnabled', !settings.twoFactorEnabled)}
                      disabled={isSaving}
                      className={`relative w-12 h-6 rounded-full px-1 flex items-center transition-all ${
                        settings.twoFactorEnabled ? 'bg-brand-500' : 'bg-gray-300 dark:bg-gray-700'
                      }`}
                    >
                      <span className={`w-4 h-4 bg-white rounded-full shadow-sm transform transition-transform ${
                        settings.twoFactorEnabled ? 'translate-x-6' : ''
                      }`} />
                    </button>
                  </label>
                </div>
              )}

              {/* APPEARANCE */}
              {activeTab === 'appearance' && (
                <div className="space-y-8">
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white/90">
                    Appearance
                  </h3>

                  <div className="max-w-sm space-y-4">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                        Theme
                      </label>
                      {isEditing ? (
                        <select
                          value={formData.theme}
                          onChange={(e) => setFormData({ ...formData, theme: e.target.value })}
                          className="w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#18181b] text-gray-900 dark:text-white focus:ring-2 focus:ring-brand-500 outline-none"
                        >
                          <option value="light">Light</option>
                          <option value="dark">Dark</option>
                          <option value="system">System</option>
                        </select>
                      ) : (
                        <p className="px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-white/[0.02] border border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300 capitalize font-medium">
                           {settings.theme || 'dark'}
                        </p>
                      )}
                    </div>

                    {!isEditing && (
                      <button
                        onClick={() => setIsEditing(true)}
                        className="px-5 py-2.5 bg-brand-500 hover:bg-brand-600 text-white rounded-xl transition shadow-sm text-sm font-semibold"
                      >
                        Edit Theme
                      </button>
                    )}
                  </div>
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
          <Loader2 className="w-6 h-6 animate-spin text-brand-500" />
        </div>}>
          <LazyChangePasswordForm onClose={() => setIsPasswordChange(false)} />
        </Suspense>
      </Modal>
    </motion.div>
  );
};

export default SettingsPage;

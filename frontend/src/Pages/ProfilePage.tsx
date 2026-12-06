import React, { useState, useEffect, lazy, Suspense } from "react";
import {
  useGetUserProfileQuery,
  useUpdateUserProfileMutation,
  useUploadUserAvatarMutation,
} from "@/features/user/userApi";
import toast from "react-hot-toast";
import {
  Loader2,
  Upload,
  Mail,
  Calendar,
  CheckCircle,
  Book,
  Camera,
  Briefcase,
  MapPin,
  Phone,
  Globe,
  Shield,
  KeyRound,
  Clock,
  Plus,
  X,
  ExternalLink,
  Sparkles,
  Link2,
} from "lucide-react";
import { motion } from "framer-motion";
import { useDispatch } from "react-redux";
import { Modal } from "@/components/ui/reusableComponents";
import { setCredentials } from "@/features/auth/authSlice";
import PageMeta from "@/components/common/PageMeta";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";

const LazyChangePasswordForm = lazy(
  () => import("@/components/user/ChangePasswordForm"),
);

interface ProfileFormState {
  name: string;
  bio: string;
  jobTitle: string;
  location: string;
  phone: string;
  skills: string[];
  socialLinks: {
    github: string;
    linkedin: string;
    website: string;
  };
}

const normalizeUrl = (url: string) => {
  const trimmed = url.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
};

const ProfilePage: React.FC = () => {
  const { data, isLoading, isError } = useGetUserProfileQuery();
  const [updateProfile, { isLoading: isUpdating }] =
    useUpdateUserProfileMutation();
  const [uploadAvatar, { isLoading: isUploading }] =
    useUploadUserAvatarMutation();

  const user = (data?.data as any)?.user;

  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const dispatch = useDispatch();

  const [formData, setFormData] = useState<ProfileFormState>({
    name: "",
    bio: "",
    jobTitle: "",
    location: "",
    phone: "",
    skills: [],
    socialLinks: {
      github: "",
      linkedin: "",
      website: "",
    },
  });

  const [skillInput, setSkillInput] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");

  const getValidAvatar = (avatar?: string) => {
    if (!avatar || avatar === "profile.png") return "";
    return avatar;
  };

  const buildInitialForm = (u: any): ProfileFormState => ({
    name: u?.name || "",
    bio: u?.bio || "",
    jobTitle: u?.jobTitle || "",
    location: u?.location || "",
    phone: u?.phone || "",
    skills: Array.isArray(u?.skills) ? u.skills : [],
    socialLinks: {
      github: u?.socialLinks?.github || "",
      linkedin: u?.socialLinks?.linkedin || "",
      website: u?.socialLinks?.website || "",
    },
  });

  // Load user data
  useEffect(() => {
    if (user) {
      setFormData(buildInitialForm(user));
      if (!file) {
        setPreviewUrl(getValidAvatar(user.avatar));
      }
    }
  }, [user, file]);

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
    uploadData.append("avatar", file);
    try {
      const response = await uploadAvatar(uploadData).unwrap();
      const updatedUser = (response.data as any)?.user;
      if (updatedUser) {
        dispatch(setCredentials({ user: updatedUser, remember: true }));
        setPreviewUrl(getValidAvatar(updatedUser.avatar));
      }
      toast.success("Avatar updated!");
      setFile(null);
      const input = document.getElementById("avatar-upload") as HTMLInputElement;
      if (input) input.value = "";
    } catch (err: any) {
      toast.error(err?.data?.message || "Avatar upload failed");
    }
  };

  const handleAddSkill = () => {
    const trimmed = skillInput.trim();
    if (!trimmed) return;
    if (formData.skills.length >= 20) {
      toast.error("Maximum 20 skills allowed.");
      return;
    }
    if (
      formData.skills.some((s) => s.toLowerCase() === trimmed.toLowerCase())
    ) {
      setSkillInput("");
      return;
    }
    setFormData((prev) => ({
      ...prev,
      skills: [...prev.skills, trimmed],
    }));
    setSkillInput("");
  };

  const handleRemoveSkill = (skillToRemove: string) => {
    setFormData((prev) => ({
      ...prev,
      skills: prev.skills.filter((s) => s !== skillToRemove),
    }));
  };

  const initialForm = buildInitialForm(user);
  const hasFormChanges =
    JSON.stringify(formData) !== JSON.stringify(initialForm);
  const hasChanges = hasFormChanges || Boolean(file);

  const handleSave = async () => {
    try {
      let latestUser = user;

      // Upload selected avatar first if user picked a new file
      if (file) {
        const uploadData = new FormData();
        uploadData.append("avatar", file);
        const avatarRes = await uploadAvatar(uploadData).unwrap();
        if ((avatarRes.data as any)?.user) {
          latestUser = (avatarRes.data as any).user;
          setPreviewUrl(getValidAvatar(latestUser.avatar));
        }
        setFile(null);
        const input = document.getElementById(
          "avatar-upload",
        ) as HTMLInputElement;
        if (input) input.value = "";
      }

      // Update profile fields if changed
      if (hasFormChanges) {
        const response = await updateProfile(formData as any).unwrap();
        if ((response.data as any)?.user) {
          latestUser = (response.data as any).user;
        }
      }

      if (latestUser) {
        dispatch(setCredentials({ user: latestUser, remember: true }));
      }

      toast.success("Profile updated!");
      setIsEditing(false);
    } catch (err: any) {
      toast.error(err?.data?.message || "Save failed");
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
    setFile(null);
    setSkillInput("");
    setPreviewUrl(getValidAvatar(user?.avatar));
    setFormData(buildInitialForm(user));
    const input = document.getElementById("avatar-upload") as HTMLInputElement;
    if (input) input.value = "";
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return "N/A";
    return new Date(dateStr).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  if (isLoading) {
    return (
      <div className="flex h-[calc(100vh-160px)] items-center justify-center">
        <Loader2 className="size-8 animate-spin text-brand-500" />
      </div>
    );
  }

  if (isError || !user) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white p-12 text-center shadow-theme-xs dark:border-gray-800 dark:bg-gray-900">
        <p className="text-theme-sm font-semibold text-error-600 dark:text-error-400">
          Failed to load profile. Please try refreshing.
        </p>
      </div>
    );
  }

  const isGoogleUser = Boolean(user.googleId);
  const socialItems = [
    {
      key: "github" as const,
      label: "GitHub",
      placeholder: "https://github.com/username",
      value: user.socialLinks?.github || "",
    },
    {
      key: "linkedin" as const,
      label: "LinkedIn",
      placeholder: "https://linkedin.com/in/username",
      value: user.socialLinks?.linkedin || "",
    },
    {
      key: "website" as const,
      label: "Portfolio / Website",
      placeholder: "https://yourwebsite.com",
      value: user.socialLinks?.website || "",
    },
  ];
  const hasAnySocial = socialItems.some((item) => Boolean(item.value));

  return (
    <>
      <PageMeta
        title="Profile | Taskora"
        description="Manage your profile, professional details, and account security"
      />
      <PageBreadcrumb pageTitle="Profile" />

      <div className="space-y-6">
        {/* PROFILE HEADER CARD */}
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-theme-xs sm:p-6 dark:border-gray-800 dark:bg-gray-900">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
              {/* Avatar */}
              <div className="relative group size-24 shrink-0">
                <img
                  src={
                    previewUrl ||
                    getValidAvatar(user.avatar) ||
                    "https://ui-avatars.com/api/?name=" +
                      encodeURIComponent(user.name || "User")
                  }
                  alt="Profile"
                  className="size-full rounded-2xl object-cover ring-4 ring-gray-100 shadow-theme-xs dark:ring-gray-800"
                />
                {isEditing && (
                  <label
                    htmlFor="avatar-upload"
                    title="Change Avatar"
                    className="absolute inset-0 flex cursor-pointer items-center justify-center rounded-2xl bg-black/45 text-white opacity-90 transition sm:opacity-0 sm:group-hover:opacity-100"
                  >
                    <Camera className="size-6" />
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
              <div className="min-w-0">
                {isEditing ? (
                  <input
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    placeholder="Your Name"
                    className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-1.5 text-lg font-bold text-gray-800 outline-none focus:border-brand-500 focus:bg-white dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                  />
                ) : (
                  <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                    <h1 className="text-xl font-bold text-gray-800 sm:text-2xl dark:text-white/90">
                      {user.name}
                    </h1>
                    {user.role && (
                      <span className="inline-flex items-center rounded-full bg-brand-50 px-2.5 py-0.5 text-theme-xs font-semibold text-brand-600 dark:bg-brand-500/15 dark:text-brand-400">
                        {user.role}
                      </span>
                    )}
                  </div>
                )}

                {!isEditing && user.jobTitle && (
                  <p className="mt-1 text-theme-sm font-medium text-gray-600 dark:text-gray-300">
                    {user.jobTitle}
                  </p>
                )}

                <div className="mt-2 flex flex-wrap items-center justify-center gap-3 sm:justify-start">
                  <div className="flex items-center gap-1.5 text-theme-xs font-medium text-gray-500 dark:text-gray-400">
                    <Mail className="size-3.5 text-brand-500" />
                    <span>{user.email}</span>
                  </div>

                  {!isEditing && user.location && (
                    <div className="flex items-center gap-1 text-theme-xs font-medium text-gray-500 dark:text-gray-400">
                      <MapPin className="size-3.5 text-gray-400" />
                      <span>{user.location}</span>
                    </div>
                  )}

                  {user.isVerified && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-success-50 px-2 py-0.5 text-[11px] font-medium text-success-600 dark:bg-success-500/10 dark:text-success-400">
                      <CheckCircle className="size-3" />
                      Verified
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-wrap items-center justify-center gap-2.5 sm:justify-end">
              {isEditing ? (
                <>
                  <button
                    type="button"
                    onClick={handleCancel}
                    className="w-full cursor-pointer rounded-lg border border-gray-200 bg-white px-4 py-2 text-theme-sm font-medium text-gray-700 transition hover:bg-gray-50 sm:w-auto dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-white/5"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={!hasChanges || isUpdating || isUploading}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-brand-500 px-5 py-2 text-theme-sm font-medium text-white shadow-theme-xs transition hover:bg-brand-600 disabled:opacity-50 sm:w-auto"
                  >
                    {isUpdating || isUploading ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      "Save Changes"
                    )}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="inline-flex cursor-pointer items-center justify-center rounded-lg bg-brand-500 px-5 py-2 text-theme-sm font-medium text-white shadow-theme-xs transition hover:bg-brand-600"
                >
                  Edit Profile
                </button>
              )}
            </div>
          </div>

          {/* Avatar Upload Action Banner */}
          {file && isEditing && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-5 flex flex-col gap-3 rounded-xl border border-gray-100 bg-gray-50 p-3.5 sm:flex-row sm:items-center sm:justify-between dark:border-gray-800 dark:bg-gray-800/50"
            >
              <span className="truncate text-theme-xs font-medium text-gray-600 dark:text-gray-300">
                Selected image: {file.name}
              </span>
              <button
                type="button"
                onClick={handleUpload}
                disabled={isUploading}
                className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-success-500 px-3.5 py-1.5 text-xs font-medium text-white shadow-theme-xs transition hover:bg-success-600 disabled:opacity-50"
              >
                {isUploading ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Upload className="size-3.5" />
                )}
                Upload Avatar
              </button>
            </motion.div>
          )}
        </div>

        {/* MAIN 2-COLUMN GRID */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* LEFT COLUMN: Personal & Professional Details */}
          <div className="space-y-6 lg:col-span-2">
            {/* PERSONAL & PROFESSIONAL INFO CARD */}
            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-theme-xs sm:p-6 dark:border-gray-800 dark:bg-gray-900">
              <h2 className="mb-5 text-base font-bold text-gray-800 dark:text-white/90">
                Personal & Professional Information
              </h2>

              <div className="space-y-5">
                {/* Bio */}
                <div>
                  <label className="mb-2 flex items-center gap-1.5 text-theme-xs font-medium text-gray-700 dark:text-gray-300">
                    <Book className="size-4 text-brand-500" />
                    About / Bio
                  </label>
                  {isEditing ? (
                    <textarea
                      value={formData.bio}
                      onChange={(e) =>
                        setFormData({ ...formData, bio: e.target.value })
                      }
                      rows={4}
                      maxLength={500}
                      placeholder="Share a short bio or description about your role..."
                      className="w-full rounded-xl border border-gray-200 bg-gray-50 p-3.5 text-theme-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-brand-500 focus:bg-white dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:placeholder:text-gray-500"
                    />
                  ) : (
                    <div className="rounded-xl border border-gray-100 bg-gray-50/70 p-4 dark:border-gray-800 dark:bg-gray-800/40">
                      <p className="whitespace-pre-wrap text-theme-sm leading-relaxed text-gray-600 dark:text-gray-300">
                        {user.bio || (
                          <span className="italic text-gray-400 dark:text-gray-500">
                            No bio provided yet. Click &quot;Edit Profile&quot; to
                            add one.
                          </span>
                        )}
                      </p>
                    </div>
                  )}
                </div>

                {/* Professional Fields Grid */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {/* Job Title */}
                  <div>
                    <label className="mb-1.5 flex items-center gap-1.5 text-theme-xs font-medium text-gray-700 dark:text-gray-300">
                      <Briefcase className="size-3.5 text-brand-500" />
                      Job Title
                    </label>
                    {isEditing ? (
                      <input
                        type="text"
                        value={formData.jobTitle}
                        onChange={(e) =>
                          setFormData({ ...formData, jobTitle: e.target.value })
                        }
                        placeholder="e.g. Full Stack Developer"
                        className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-theme-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-brand-500 focus:bg-white dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                      />
                    ) : (
                      <div className="rounded-xl border border-gray-100 bg-gray-50/70 px-3.5 py-2.5 text-theme-sm text-gray-700 dark:border-gray-800 dark:bg-gray-800/40 dark:text-gray-200">
                        {user.jobTitle || (
                          <span className="italic text-gray-400">Not set</span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Location */}
                  <div>
                    <label className="mb-1.5 flex items-center gap-1.5 text-theme-xs font-medium text-gray-700 dark:text-gray-300">
                      <MapPin className="size-3.5 text-brand-500" />
                      Location
                    </label>
                    {isEditing ? (
                      <input
                        type="text"
                        value={formData.location}
                        onChange={(e) =>
                          setFormData({ ...formData, location: e.target.value })
                        }
                        placeholder="e.g. New Delhi, India"
                        className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-theme-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-brand-500 focus:bg-white dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                      />
                    ) : (
                      <div className="rounded-xl border border-gray-100 bg-gray-50/70 px-3.5 py-2.5 text-theme-sm text-gray-700 dark:border-gray-800 dark:bg-gray-800/40 dark:text-gray-200">
                        {user.location || (
                          <span className="italic text-gray-400">Not set</span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Phone */}
                  <div>
                    <label className="mb-1.5 flex items-center gap-1.5 text-theme-xs font-medium text-gray-700 dark:text-gray-300">
                      <Phone className="size-3.5 text-brand-500" />
                      Phone
                    </label>
                    {isEditing ? (
                      <input
                        type="text"
                        value={formData.phone}
                        onChange={(e) =>
                          setFormData({ ...formData, phone: e.target.value })
                        }
                        placeholder="e.g. +91 98765 43210"
                        className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-theme-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-brand-500 focus:bg-white dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                      />
                    ) : (
                      <div className="rounded-xl border border-gray-100 bg-gray-50/70 px-3.5 py-2.5 text-theme-sm text-gray-700 dark:border-gray-800 dark:bg-gray-800/40 dark:text-gray-200">
                        {user.phone || (
                          <span className="italic text-gray-400">Not set</span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Email (Read-Only) */}
                  <div>
                    <label className="mb-1.5 flex items-center gap-1.5 text-theme-xs font-medium text-gray-700 dark:text-gray-300">
                      <Mail className="size-3.5 text-brand-500" />
                      Email Address
                    </label>
                    <div className="truncate rounded-xl border border-gray-100 bg-gray-50/70 px-3.5 py-2.5 text-theme-sm text-gray-700 dark:border-gray-800 dark:bg-gray-800/40 dark:text-gray-200">
                      {user.email}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* SKILLS & SOCIAL LINKS CARD */}
            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-theme-xs sm:p-6 dark:border-gray-800 dark:bg-gray-900">
              <div className="space-y-6">
                {/* Skills */}
                <div>
                  <h3 className="mb-3 flex items-center gap-2 text-base font-bold text-gray-800 dark:text-white/90">
                    <Sparkles className="size-4 text-brand-500" />
                    Skills & Expertise
                  </h3>

                  {isEditing && (
                    <div className="mb-3 flex gap-2">
                      <input
                        type="text"
                        value={skillInput}
                        onChange={(e) => setSkillInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleAddSkill();
                          }
                        }}
                        placeholder="Add a skill (e.g. React, Node.js, UI Design)"
                        className="flex-1 rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2 text-theme-sm text-gray-800 outline-none focus:border-brand-500 focus:bg-white dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={handleAddSkill}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-brand-500 px-3.5 py-2 text-theme-xs font-semibold text-white transition hover:bg-brand-600"
                      >
                        <Plus className="size-4" />
                        Add
                      </button>
                    </div>
                  )}

                  {(isEditing ? formData.skills : user.skills || []).length >
                  0 ? (
                    <div className="flex flex-wrap gap-2">
                      {(isEditing ? formData.skills : user.skills || []).map(
                        (skill: string) => (
                          <span
                            key={skill}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-brand-50 px-3 py-1.5 text-theme-xs font-medium text-brand-600 dark:bg-brand-500/15 dark:text-brand-400"
                          >
                            <span>{skill}</span>
                            {isEditing && (
                              <button
                                type="button"
                                onClick={() => handleRemoveSkill(skill)}
                                aria-label={`Remove ${skill}`}
                                className="cursor-pointer rounded-full p-0.5 hover:bg-brand-100 dark:hover:bg-brand-500/20"
                              >
                                <X className="size-3" />
                              </button>
                            )}
                          </span>
                        ),
                      )}
                    </div>
                  ) : (
                    <p className="text-theme-sm italic text-gray-400 dark:text-gray-500">
                      No skills added yet.
                    </p>
                  )}
                </div>

                {/* Divider */}
                <div className="border-t border-gray-100 dark:border-gray-800" />

                {/* Social Links */}
                <div>
                  <h3 className="mb-3 flex items-center gap-2 text-base font-bold text-gray-800 dark:text-white/90">
                    <Link2 className="size-4 text-brand-500" />
                    Social & Portfolio Links
                  </h3>

                  {isEditing ? (
                    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                      {socialItems.map((item) => (
                        <div key={item.key}>
                          <label className="mb-1 block text-theme-xs font-medium text-gray-600 dark:text-gray-400">
                            {item.label}
                          </label>
                          <input
                            type="text"
                            value={formData.socialLinks[item.key]}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                socialLinks: {
                                  ...formData.socialLinks,
                                  [item.key]: e.target.value,
                                },
                              })
                            }
                            placeholder={item.placeholder}
                            className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-theme-xs text-gray-800 outline-none focus:border-brand-500 focus:bg-white dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                          />
                        </div>
                      ))}
                    </div>
                  ) : hasAnySocial ? (
                    <div className="flex flex-wrap gap-2.5">
                      {socialItems
                        .filter((item) => Boolean(item.value))
                        .map((item) => (
                          <a
                            key={item.key}
                            href={normalizeUrl(item.value)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50/70 px-3.5 py-2 text-theme-xs font-medium text-gray-700 transition hover:border-brand-300 hover:bg-brand-50/50 hover:text-brand-600 dark:border-gray-800 dark:bg-gray-800/40 dark:text-gray-200 dark:hover:border-brand-500/40 dark:hover:text-brand-400"
                          >
                            <Globe className="size-3.5 text-brand-500" />
                            <span>{item.label}</span>
                            <ExternalLink className="size-3 opacity-70" />
                          </a>
                        ))}
                    </div>
                  ) : (
                    <p className="text-theme-sm italic text-gray-400 dark:text-gray-500">
                      No social or portfolio links added yet.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Account & Security Summary */}
          <div className="space-y-6">
            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-theme-xs sm:p-6 dark:border-gray-800 dark:bg-gray-900">
              <div className="mb-5 flex items-center gap-2.5">
                <span className="flex size-9 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/10">
                  <Shield className="size-4.5" />
                </span>
                <div>
                  <h2 className="text-base font-bold text-gray-800 dark:text-white/90">
                    Account & Security
                  </h2>
                  <p className="text-theme-xs text-gray-500 dark:text-gray-400">
                    Workspace status and credentials
                  </p>
                </div>
              </div>

              <div className="space-y-3.5">
                {/* Workspace Role */}
                <div className="flex items-center justify-between rounded-xl border border-gray-100 bg-gray-50/70 px-3.5 py-3 dark:border-gray-800 dark:bg-gray-800/40">
                  <span className="text-theme-xs font-medium text-gray-500 dark:text-gray-400">
                    Workspace Role
                  </span>
                  <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-theme-xs font-semibold text-brand-600 dark:bg-brand-500/15 dark:text-brand-400">
                    {user.role || "Member"}
                  </span>
                </div>

                {/* Account Status */}
                <div className="flex items-center justify-between rounded-xl border border-gray-100 bg-gray-50/70 px-3.5 py-3 dark:border-gray-800 dark:bg-gray-800/40">
                  <span className="text-theme-xs font-medium text-gray-500 dark:text-gray-400">
                    Account Status
                  </span>
                  {user.isVerified ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-success-50 px-2.5 py-0.5 text-theme-xs font-semibold text-success-600 dark:bg-success-500/15 dark:text-success-400">
                      <CheckCircle className="size-3.5" />
                      Verified
                    </span>
                  ) : (
                    <span className="rounded-full bg-warning-50 px-2.5 py-0.5 text-theme-xs font-semibold text-warning-600 dark:bg-warning-500/15 dark:text-warning-400">
                      Pending
                    </span>
                  )}
                </div>

                {/* Login Method */}
                <div className="flex items-center justify-between rounded-xl border border-gray-100 bg-gray-50/70 px-3.5 py-3 dark:border-gray-800 dark:bg-gray-800/40">
                  <span className="text-theme-xs font-medium text-gray-500 dark:text-gray-400">
                    Login Method
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-theme-xs font-semibold text-gray-700 dark:text-gray-200">
                    <KeyRound className="size-3.5 text-brand-500" />
                    {isGoogleUser ? "Google OAuth" : "Email & Password"}
                  </span>
                </div>

                {/* Member Since */}
                <div className="flex items-center justify-between rounded-xl border border-gray-100 bg-gray-50/70 px-3.5 py-3 dark:border-gray-800 dark:bg-gray-800/40">
                  <span className="flex items-center gap-1.5 text-theme-xs font-medium text-gray-500 dark:text-gray-400">
                    <Calendar className="size-3.5" />
                    Member Since
                  </span>
                  <span className="text-theme-xs font-semibold text-gray-700 dark:text-gray-200">
                    {formatDate(user.createdAt)}
                  </span>
                </div>

                {/* Last Updated */}
                <div className="flex items-center justify-between rounded-xl border border-gray-100 bg-gray-50/70 px-3.5 py-3 dark:border-gray-800 dark:bg-gray-800/40">
                  <span className="flex items-center gap-1.5 text-theme-xs font-medium text-gray-500 dark:text-gray-400">
                    <Clock className="size-3.5" />
                    Last Updated
                  </span>
                  <span className="text-theme-xs font-semibold text-gray-700 dark:text-gray-200">
                    {formatDate(user.updatedAt)}
                  </span>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="mt-5 space-y-2.5 border-t border-gray-100 pt-5 dark:border-gray-800">
                {!isGoogleUser && (
                  <button
                    type="button"
                    onClick={() => setIsPasswordModalOpen(true)}
                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-theme-sm font-medium text-gray-700 transition hover:bg-gray-50 hover:text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-white/5"
                  >
                    <KeyRound className="size-4 text-brand-500" />
                    Change Password
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* CHANGE PASSWORD MODAL */}
      <Modal
        isOpen={isPasswordModalOpen}
        onClose={() => setIsPasswordModalOpen(false)}
        title="Change Password"
        size="md"
      >
        <Suspense
          fallback={
            <div className="flex items-center justify-center rounded-2xl border border-gray-200 bg-white p-10 shadow-theme-lg dark:border-gray-800 dark:bg-gray-900">
              <Loader2 className="size-6 animate-spin text-brand-500" />
            </div>
          }
        >
          <LazyChangePasswordForm
            onClose={() => setIsPasswordModalOpen(false)}
          />
        </Suspense>
      </Modal>
    </>
  );
};

export default ProfilePage;

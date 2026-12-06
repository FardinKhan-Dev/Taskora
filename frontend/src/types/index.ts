// =============================================================================
// Global Domain Types for TaskFlow
// =============================================================================

// --- User & Auth ---

export interface UserSocialLinks {
  github?: string;
  linkedin?: string;
  website?: string;
}

export interface User {
  _id: string;
  name: string;
  email: string;
  bio?: string;
  jobTitle?: string;
  location?: string;
  phone?: string;
  skills?: string[];
  socialLinks?: UserSocialLinks;
  avatar?: string;
  role?: string;
  isVerified: boolean;
  googleId?: string;
  preferences?: Record<string, unknown>;
  settings?: Record<string, unknown>;
  createdAt?: string;
  updatedAt?: string;
}

export interface AuthState {
  user: User | null;
  remember: boolean;
}

export interface SetCredentialsPayload {
  user: User;
  remember?: boolean;
}

// --- Task ---

export type TaskStatus =
  | 'To Do'
  | 'In Progress'
  | 'Done'
  | 'Review'
  | 'Blocked'
  | 'todo'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export type TaskPriority =
  | 'Low'
  | 'Medium'
  | 'High'
  | 'Urgent'
  | 'low'
  | 'medium'
  | 'high'
  | 'urgent';

export interface Task {
  _id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate?: string;
  assignedTo?: User;
  project?: Project;
  createdBy?: User;
  tags?: string[];
  createdAt: string;
  updatedAt: string;
}

// --- Project ---

export type ProjectRole = 'owner' | 'admin' | 'member' | 'viewer';

export interface ProjectMember {
  user: User;
  role: ProjectRole;
  joinedAt: string;
}

export interface Project {
  _id: string;
  name: string;
  description?: string;
  color?: string;
  icon?: string;
  members: ProjectMember[];
  membersCount?: number;
  createdBy: User;
  taskCount?: number;
  completedTaskCount?: number;
  createdAt: string;
  updatedAt: string;
}

// --- Comment ---

export interface Comment {
  _id: string;
  content: string;
  author: User;
  task: string;
  createdAt: string;
  updatedAt: string;
}

// --- Analytics ---

export interface AnalyticsTrend {
  period: string;
  completed: number;
  created: number;
}

export interface TaskAnalytics {
  total: number;
  completed: number;
  inProgress: number;
  todo: number;
  overdue: number;
  completionRate: number;
  trends: AnalyticsTrend[];
}

// --- API Response Wrappers ---

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// --- Form Types ---

export interface LoginFormValues {
  email: string;
  password: string;
  remember: boolean;
}

export interface RegisterFormValues {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export interface ForgotPasswordFormValues {
  email: string;
}

export interface ResetPasswordFormValues {
  password: string;
  confirmPassword: string;
}

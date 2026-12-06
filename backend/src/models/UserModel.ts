import mongoose, { type Document } from 'mongoose';
import bcrypt from 'bcrypt';
import crypto from 'crypto';
import CustomError from '../utils/customError';

export interface IUserPreferences {
  theme?: string;
  notifications?: boolean;
}

export interface IPersonalAnalytics {
  lastAnalyzed?: Date;
  summary?: string;
  priorityBreakdown?: Record<string, unknown>;
  totalTasks?: number;
  completedTasks?: number;
  avgDailyTasks?: number;
}

export interface ISocialLinks {
  github?: string;
  linkedin?: string;
  website?: string;
}

export interface IUser extends Document {
  _id: mongoose.Types.ObjectId;
  email: string;
  password?: string;
  role: 'Owner' | 'Admin' | 'Member' | 'Viewer';
  name: string;
  bio?: string;
  jobTitle?: string;
  location?: string;
  phone?: string;
  skills?: string[];
  socialLinks?: ISocialLinks;
  avatar: string;
  isVerified: boolean;
  verificationToken?: string;
  verificationTokenExpires?: Date;
  passwordResetToken?: string;
  passwordResetExpires?: Date;
  googleId?: string;
  preferences: IUserPreferences;
  settings?: Record<string, unknown>;
  loginAttempts: number;
  lockUntil?: Date;
  personalAnalytics?: IPersonalAnalytics;
  createdAt: Date;
  updatedAt: Date;
  isLocked: boolean;

  correctPassword(candidatePassword: string, userPasswordHash: string): Promise<boolean>;
  createPasswordResetToken(): string;
  createEmailVerificationToken(): string;
  incLoginAttempts(): Promise<unknown>;
  resetLoginAttempts(): Promise<unknown>;
}

const userSchema = new mongoose.Schema<IUser>(
  {
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[\w-]+(\.[\w-]+)*@([\w-]+\.)+[a-zA-Z]{2,7}$/, 'Please enter a valid email address'],
    },
    password: {
      type: String,
      select: false,
    },
    role: {
      type: String,
      enum: ['Owner', 'Admin', 'Member', 'Viewer'],
      default: 'Member',
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    bio: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    jobTitle: {
      type: String,
      trim: true,
      maxlength: 100,
      default: '',
    },
    location: {
      type: String,
      trim: true,
      maxlength: 120,
      default: '',
    },
    phone: {
      type: String,
      trim: true,
      maxlength: 30,
      default: '',
    },
    skills: {
      type: [String],
      default: [],
    },
    socialLinks: {
      github: { type: String, trim: true, maxlength: 200, default: '' },
      linkedin: { type: String, trim: true, maxlength: 200, default: '' },
      website: { type: String, trim: true, maxlength: 200, default: '' },
    },
    avatar: {
      type: String,
      default: 'profile.png',
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    verificationToken: String,
    verificationTokenExpires: Date,
    passwordResetToken: String,
    passwordResetExpires: Date,
    googleId: {
      type: String,
      unique: true,
      sparse: true,
    },
    preferences: {
      theme: { type: String, default: 'system' },
      notifications: { type: Boolean, default: true },
    },
    settings: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    loginAttempts: {
      type: Number,
      default: 0,
    },
    lockUntil: {
      type: Date,
    },
    personalAnalytics: {
      lastAnalyzed: Date,
      summary: String,
      priorityBreakdown: Object,
      totalTasks: { type: Number, default: 0 },
      completedTasks: { type: Number, default: 0 },
      avgDailyTasks: { type: Number, default: 0 },
    },
  },
  {
    timestamps: true,
  }
);

// Mongoose Middleware: Password Hashing
userSchema.pre('save', async function (next) {
  if (!this.isModified('password') || !this.password) return next();

  const saltRounds = 12;
  this.password = await bcrypt.hash(this.password, saltRounds);
  this.verificationToken = undefined;
  this.verificationTokenExpires = undefined;
  next();
});

// Instance Method: Password Comparison
userSchema.methods.correctPassword = async function (
  candidatePassword: string,
  userPasswordHash: string
): Promise<boolean> {
  if (!candidatePassword || !userPasswordHash) {
    throw new CustomError('Password or hash is missing for comparison.', 500);
  }
  return await bcrypt.compare(candidatePassword, userPasswordHash);
};

// Instance Method: Generate Password Reset Token
userSchema.methods.createPasswordResetToken = function (): string {
  const resetToken = crypto.randomBytes(32).toString('hex');

  this.passwordResetToken = crypto
    .createHash('sha256')
    .update(resetToken)
    .digest('hex');

  this.passwordResetExpires = new Date(Date.now() + 10 * 60 * 1000);

  return resetToken;
};

// Instance Method: Generate Email Verification Token
userSchema.methods.createEmailVerificationToken = function (): string {
  const verificationToken = crypto.randomBytes(32).toString('hex');

  this.verificationToken = crypto
    .createHash('sha256')
    .update(verificationToken)
    .digest('hex');

  this.verificationTokenExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);

  return verificationToken;
};

// Virtual: Check if account is locked
userSchema.virtual('isLocked').get(function (this: IUser) {
  return !!(this.lockUntil && this.lockUntil.getTime() > Date.now());
});

// Instance Method: Increment login attempts
userSchema.methods.incLoginAttempts = async function (this: IUser) {
  if (this.lockUntil && this.lockUntil.getTime() < Date.now()) {
    return await this.updateOne({
      $set: { loginAttempts: 1 },
      $unset: { lockUntil: 1 },
    });
  }

  const updates: { $inc: { loginAttempts: number }; $set?: { lockUntil: Date } } = {
    $inc: { loginAttempts: 1 },
  };
  const MAX_LOGIN_ATTEMPTS = 5;
  const LOCK_TIME = 15 * 60 * 1000;

  if (this.loginAttempts + 1 >= MAX_LOGIN_ATTEMPTS && !this.isLocked) {
    updates.$set = { lockUntil: new Date(Date.now() + LOCK_TIME) };
  }

  return await this.updateOne(updates);
};

// Instance Method: Reset login attempts
userSchema.methods.resetLoginAttempts = async function (this: IUser) {
  return await this.updateOne({
    $set: { loginAttempts: 0 },
    $unset: { lockUntil: 1 },
  });
};

const User = mongoose.model<IUser>('User', userSchema);

export default User;

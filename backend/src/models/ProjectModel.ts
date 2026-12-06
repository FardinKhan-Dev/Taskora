import mongoose, { type Document } from 'mongoose';

export interface IProjectAnalytics {
  lastAnalyzed?: Date | null;
  healthSummary?: string;
  bottlenecks?: unknown;
  totalTasks?: number;
  completedTasks?: number;
  avgDailyTasks?: number;
}

export interface IProject extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  description?: string;
  owner: mongoose.Types.ObjectId;
  settings?: {
    taskDefaults?: Record<string, unknown>;
  };
  projectAnalytics?: IProjectAnalytics;
  createdAt: Date;
  updatedAt: Date;
}

const projectSchema = new mongoose.Schema<IProject>(
  {
    name: { type: String, required: true, trim: true },
    description: String,
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    settings: {
      taskDefaults: { type: Object, default: {} },
    },
    projectAnalytics: {
      lastAnalyzed: { type: Date, default: null },
      healthSummary: { type: String, default: 'Analysis pending.' },
      bottlenecks: { type: mongoose.Schema.Types.Mixed, default: [] },
      totalTasks: { type: Number, default: 0 },
      completedTasks: { type: Number, default: 0 },
      avgDailyTasks: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

const Project = mongoose.model<IProject>('Project', projectSchema);
export default Project;

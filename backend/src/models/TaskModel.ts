import mongoose, { type Document } from 'mongoose';

export interface ISubtask {
  title: string;
  isCompleted: boolean;
}

export interface ITask extends Document {
  _id: mongoose.Types.ObjectId;
  title: string;
  description?: string;
  status: 'To Do' | 'In Progress' | 'Done' | 'Review' | 'Blocked';
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  category?: string;
  dueDate: string;
  owner: mongoose.Types.ObjectId;
  assignedTo?: mongoose.Types.ObjectId | null;
  project?: mongoose.Types.ObjectId | null;
  aiSuggestedDescription?: string | null;
  aiSuggestedPriority?: 'Low' | 'Medium' | 'High' | 'Urgent';
  aiTimeEstimate?: number;
  aiTags: string[];
  tags: string[];
  attachments: string[];
  subtasks: ISubtask[];
  reminderAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const taskSchema = new mongoose.Schema<ITask>(
  {
    title: {
      type: String,
      required: [true, 'Task title is required.'],
      trim: true,
      maxlength: 250,
    },
    description: {
      type: String,
      trim: true,
    },
    status: {
      type: String,
      enum: ['To Do', 'In Progress', 'Done', 'Review', 'Blocked'],
      default: 'To Do',
    },
    priority: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Urgent'],
      default: 'Medium',
    },
    category: {
      type: String,
      trim: true,
    },
    dueDate: {
      type: String,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      default: null,
      index: true,
    },
    aiSuggestedDescription: {
      type: String,
      default: null,
    },
    aiSuggestedPriority: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Urgent'],
    },
    aiTimeEstimate: {
      type: Number,
    },
    aiTags: [String],
    tags: [String],
    attachments: [String],
    subtasks: [
      {
        title: String,
        isCompleted: { type: Boolean, default: false },
      },
    ],
    reminderAt: {
      type: Date,
      default: null,
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

taskSchema.index({ owner: 1, project: 1 });
taskSchema.index({ assignedTo: 1 });

const Task = mongoose.model<ITask>('Task', taskSchema);

export default Task;

import mongoose, { type Document } from 'mongoose';

export interface IProjectMember extends Document {
  _id: mongoose.Types.ObjectId;
  project: mongoose.Types.ObjectId;
  user: mongoose.Types.ObjectId;
  role: 'Owner' | 'Admin' | 'Member' | 'Viewer';
  createdAt: Date;
  updatedAt: Date;
}

const projectMemberSchema = new mongoose.Schema<IProjectMember>(
  {
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    role: { type: String, enum: ['Owner', 'Admin', 'Member', 'Viewer'], default: 'Member' },
  },
  { timestamps: true }
);

projectMemberSchema.index({ project: 1, user: 1 }, { unique: true });

const ProjectMember = mongoose.model<IProjectMember>('ProjectMember', projectMemberSchema);
export default ProjectMember;

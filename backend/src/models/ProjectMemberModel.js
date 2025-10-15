import mongoose from 'mongoose';

const projectMemberSchema = new mongoose.Schema({
    project: { type: mongoose.Schema.ObjectId, ref: 'Project', required: true },
    user: { type: mongoose.Schema.ObjectId, ref: 'User', required: true },
    role: { type: String, enum: ['Owner', 'Admin', 'Member', 'Viewer'], default: 'Member' },
}, { timestamps: true });

projectMemberSchema.index({ project: 1, user: 1 }, { unique: true });

const ProjectMember = mongoose.model('ProjectMember', projectMemberSchema);
export default ProjectMember;
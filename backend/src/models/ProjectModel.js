import mongoose from 'mongoose';

const projectSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true },
    description: String,
    owner: { type: mongoose.Schema.ObjectId, ref: 'User', required: true },
    settings: {
        taskDefaults: { type: Object, default: {} }
    },
    projectAnalytics: {
        lastAnalyzed: { type: Date, default: null },
        healthSummary: { type: String, default: 'Analysis pending.' },
        bottlenecks: { type: mongoose.Schema.Types.Mixed, default: [] },
        totalTasks: { type: Number, default: 0 },
        completedTasks: { type: Number, default: 0 },
        avgDailyTasks: { type: Number, default: 0 },
    },
}, { timestamps: true });

const Project = mongoose.model('Project', projectSchema);
export default Project;
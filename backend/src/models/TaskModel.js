import mongoose from 'mongoose';

const taskSchema = new mongoose.Schema({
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
        type: 'string', 
        format: 'date' },
    owner: {
        type: mongoose.Schema.ObjectId,
        ref: 'User',
        required: true,
    },
    assignedTo: {
        type: mongoose.Schema.ObjectId,
        ref: 'User',
        default: null,
    },
    project: {
        type: mongoose.Schema.ObjectId,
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
    subtasks: [{
        title: String,
        isCompleted: { type: Boolean, default: false },
    }],
    reminderAt: {
        type: Date,
        default: null,
        index: true
    },
    

}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
});

taskSchema.index({ owner: 1, project: 1 });
taskSchema.index({ assignedTo: 1 });

const Task = mongoose.model('Task', taskSchema);

export default Task;
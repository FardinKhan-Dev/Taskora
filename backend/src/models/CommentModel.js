import mongoose from 'mongoose';

const commentSchema = new mongoose.Schema({
    project: { 
        type: mongoose.Schema.ObjectId, 
        ref: 'Project', 
        required: true 
    }, 
    user: { 
        type: mongoose.Schema.ObjectId, 
        ref: 'User', 
        required: true 
    },
    content: { 
        type: String, 
        required: true 
    },
}, { timestamps: true });

const Comment = mongoose.model('Comment', commentSchema);
export default Comment;
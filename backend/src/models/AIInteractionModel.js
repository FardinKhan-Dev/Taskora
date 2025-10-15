import mongoose from 'mongoose';

const aiInteractionSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.ObjectId, ref: 'User', required: true },
    task: { type: mongoose.Schema.ObjectId, ref: 'Task' },
    modelName: { type: String, default: 'gemini-pro' },
    prompt: { type: String, required: true },
    response: { type: String, required: true },
    usageMetadata: Object,
}, { timestamps: true });

const AIInteraction = mongoose.model('AIInteraction', aiInteractionSchema);
export default AIInteraction;
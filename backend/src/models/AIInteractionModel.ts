import mongoose, { type Document } from 'mongoose';

export interface IAIInteraction extends Document {
  _id: mongoose.Types.ObjectId;
  user: mongoose.Types.ObjectId;
  task?: mongoose.Types.ObjectId;
  modelName: string;
  prompt: string;
  response: string;
  usageMetadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

const aiInteractionSchema = new mongoose.Schema<IAIInteraction>(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    task: { type: mongoose.Schema.Types.ObjectId, ref: 'Task' },
    modelName: { type: String, default: 'gemini-pro' },
    prompt: { type: String, required: true },
    response: { type: String, required: true },
    usageMetadata: Object,
  },
  { timestamps: true }
);

const AIInteraction = mongoose.model<IAIInteraction>('AIInteraction', aiInteractionSchema);
export default AIInteraction;

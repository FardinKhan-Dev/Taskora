import mongoose, { type Document } from 'mongoose';

export interface ITeamMember extends Document {
  _id: mongoose.Types.ObjectId;
  owner: mongoose.Types.ObjectId;
  member: mongoose.Types.ObjectId;
  status: 'pending' | 'accepted';
  uniqueIdentifier: string;
  createdAt: Date;
  updatedAt: Date;
}

const teamMemberSchema = new mongoose.Schema<ITeamMember>(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    member: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: ['pending', 'accepted'],
      default: 'pending',
    },
    uniqueIdentifier: {
      type: String,
      required: true,
      unique: true,
    },
  },
  { timestamps: true }
);

teamMemberSchema.pre('validate', function (next) {
  if (this.owner && this.member) {
    this.uniqueIdentifier = `${this.owner.toString()}_${this.member.toString()}`;
  }
  next();
});

const TeamMember = mongoose.model<ITeamMember>('TeamMember', teamMemberSchema);
export default TeamMember;

import mongoose from 'mongoose';

const teamMemberSchema = new mongoose.Schema({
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
    uniqueIdentifier: {
        type: String,
        required: true,
        unique: true,
    }
}, { timestamps: true });

teamMemberSchema.pre('validate', function(next) {
    if (this.owner && this.member) {
        this.uniqueIdentifier = `${this.owner.toString()}_${this.member.toString()}`;
    }
    next();
});

const TeamMember = mongoose.model('TeamMember', teamMemberSchema);
export default TeamMember;
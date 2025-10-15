import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import crypto from 'crypto'; 
import CustomError from '../utils/customError.js';

const userSchema = new mongoose.Schema({
    email: {
        type: String,
        required: [true, 'Email is required'],
        unique: true,
        lowercase: true,
        trim: true,
        match: [/^[\w-]+(\.[\w-]+)*@([\w-]+\.)+[a-zA-Z]{2,7}$/, 'Please enter a valid email address'],
    },
    password: {
        type: String,
        select: false,
    },
    role: {
        type: String,
        enum: ['Owner', 'Admin', 'Member', 'Viewer'],
        default: 'Member',
    },
    name: {
        type: String,
        required: true,
        trim: true,
        maxlength: 100,
    },
    avatar: {
        type: String,
        default: 'default.png',
    },
    isVerified: {
        type: Boolean,
        default: false,
    },
    verificationToken: String,
    verificationTokenExpires: Date,
    passwordResetToken: String,
    passwordResetExpires: Date,
    googleId: {
        type: String,
        unique: true,
        sparse: true,
    },
    preferences: {
        theme: { type: String, default: 'system' },
        notifications: { type: Boolean, default: true },
    },
    personalAnalytics: {
        lastAnalyzed: { type: Date, default: null },
        summary: { type: String, default: 'No recent analysis available.' },
        priorityBreakdown: { type: mongoose.Schema.Types.Mixed, default: {} }
    }
}, {
    timestamps: true
});

// Mongoose Middleware: Password Hashing
userSchema.pre('save', async function(next) {
    if (!this.isModified('password') || !this.password) return next();

    const saltRounds = 12;
    this.password = await bcrypt.hash(this.password, saltRounds);
    this.verificationToken = undefined;
    this.verificationTokenExpires = undefined;
    next();
});

// Instance Method: Password Comparison
userSchema.methods.correctPassword = async function(candidatePassword, userPasswordHash) {
    if (!candidatePassword || !userPasswordHash) {
        throw new CustomError('Password or hash is missing for comparison.', 500);
    }
    return await bcrypt.compare(candidatePassword, userPasswordHash);
};


// Instance Method: Generate Password Reset Token
userSchema.methods.createPasswordResetToken = function() {
    const resetToken = crypto.randomBytes(32).toString('hex');
    
    this.passwordResetToken = crypto
        .createHash('sha256')
        .update(resetToken)
        .digest('hex');

    this.passwordResetExpires = Date.now() + 10 * 60 * 1000;
    
    return resetToken;
};

// Instance Method: Generate Email Verification Token
userSchema.methods.createEmailVerificationToken = function() {
    const verificationToken = crypto.randomBytes(32).toString('hex');

    this.verificationToken = crypto
        .createHash('sha256')
        .update(verificationToken)
        .digest('hex');
    
    this.verificationTokenExpires = Date.now() + 24 * 60 * 60 * 1000;

    return verificationToken;
};


const User = mongoose.model('User', userSchema);

export default User;
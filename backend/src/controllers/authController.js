import User from '../models/UserModel.js';
import CustomError from '../utils/customError.js';
import customResponse from '../utils/customResponse.js';
import { getUserKey, deleteCache } from '../services/cacheService.js';
import { signAccessToken, signRefreshToken, verifyToken, REFRESH_TOKEN_EXPIRES_IN, REFRESH_COOKIE_NAME, ACCESS_COOKIE_NAME, ACCESS_TOKEN_EXPIRES_IN } from '../services/jwtService.js';
import { addJob, QueueNames } from '../queues/queue.js';
import crypto from 'crypto';
import dotenv from 'dotenv'

dotenv.config({ path: './.env' })

const createSendTokens = (reply, user, remember) => {
    const accessToken = signAccessToken(user._id.toString());
    const refreshToken = signRefreshToken(user._id.toString());

    const accessCookieOptions = {
        httpOnly: true,
        path: '/',
        secure: process.env.NODE_ENV === 'production' ? true : false,
        sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    };

    const refreshCookieOptions = {
        httpOnly: true,
        path: '/',
        secure: process.env.NODE_ENV === 'production' ? true : false,
        sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    };

    if (remember) {
        accessCookieOptions.expires = new Date(Date.now() + parseInt(ACCESS_TOKEN_EXPIRES_IN) * 60 * 1000);
        refreshCookieOptions.expires = new Date(Date.now() + parseInt(REFRESH_TOKEN_EXPIRES_IN) * 24 * 60 * 60 * 1000);
    }

    reply.setCookie(ACCESS_COOKIE_NAME, accessToken, accessCookieOptions);
    reply.setCookie(REFRESH_COOKIE_NAME, refreshToken, refreshCookieOptions);

};


const register = async (request, reply) => {
    const { name, email, password } = request.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
        throw new CustomError('User with this email already exists.', 409);
    }

    const newUser = await User.create({
        name,
        email,
        password,
    });


    createSendTokens(reply, newUser, false);

    return customResponse(
        reply,
        201,
        'Registration successful. Access token granted.',
        {
            user: {
                id: newUser._id,
                name: newUser.name,
                email: newUser.email,
                role: newUser.role,
                isVerified: newUser.isVerified
            },
        }
    );
};


const sendVerificationEmail = async (request, reply) => {
    const user = request.user;

    if (!user) {
        return reply.code(401).send({ message: 'Authentication required or failed.' });
    }

    if (user.isVerified) return customResponse(reply, 200, 'User is already verified.', { user });

    const verificationToken = user.createEmailVerificationToken();
    await user.save({ validateBeforeSave: false });


    const verificationUrl = `${request.protocol}://${request.hostname}:5173/verifyEmail/${verificationToken}`;

    await addJob(
        QueueNames.EMAIL,
        'verification',
        {
            to: user.email,
            subject: 'Verify Your Email for AI Task Manager',
            payload: { name: user.name, verificationUrl },
        });

    return customResponse(reply, 200, 'Verification email sent successfully. Check your inbox.', {});
};

const verifyEmail = async (request, reply) => {
    const hashedToken = crypto.createHash('sha256').update(request.params.token).digest('hex');

    const user = await User.findOne({
        verificationToken: hashedToken,
        verificationTokenExpires: { $gt: Date.now() }
    });

    if (!user) {
        throw new CustomError('Token is invalid or has expired.', 400);
    }

    user.isVerified = true;
    user.verificationToken = undefined;
    user.verificationTokenExpires = undefined;

    await user.save({ validateBeforeSave: false });

    await addJob(
        QueueNames.EMAIL,
        'sendWelcomeEmail',
        {
            to: user.email,
            subject: 'Welcome to AI Task Management App',
            payload: { name: user.name },
        });

    const cacheKey = getUserKey(user._id.toString());
    await deleteCache(cacheKey);

    return customResponse(reply, 200, 'Email successfully verified. You can now log in.', {});
};



const login = async (request, reply) => {
    const { email, password, remember } = request.body;

    const user = await User.findOne({ email }).select('+password +loginAttempts +lockUntil');

    // Check if account locked
    if (user && user.isLocked) {
        const remainingTime = Math.ceil((user.lockUntil - Date.now()) / 1000 / 60);
        throw new CustomError(`Account locked due to too many failed login attempts. Try again in ${remainingTime} minutes.`, 423);
    }

    if (!user || !user.password || !(await user.correctPassword(password, user.password))) {
        // Increment login attempts only if user exists
        if (user) {
            await user.incLoginAttempts();
        }
        throw CustomError.Unauthorized('Invalid email or password.');
    }

    if (!user.isVerified) {
        throw new CustomError('Please verify your email to log in.', 403);
    }

    // Reset login attempts on successful login
    if (user.loginAttempts > 0 || user.lockUntil) {
        await user.resetLoginAttempts();
    }

    createSendTokens(reply, user, remember);

    return customResponse(
        reply,
        200,
        'Login successful. Access token granted.',
        {
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                avatar: user.avatar,
                isVerified: user.isVerified
            },
            remember
        }
    );
};


const googleCallback = async (request, reply) => {
    const { token } = await request.server.googleOAuth2.getAccessTokenFromAuthorizationCodeFlow(request);

    const accessToken = token.access_token;

    const googleUserResponse = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
        headers: {
            Authorization: `Bearer ${accessToken}`,
        },
    });
    const googleUser = await googleUserResponse.json();


    let user = await User.findOne({ googleId: googleUser.id });

    if (!user) {
        user = await User.create({
            googleId: googleUser.id,
            email: googleUser.email,
            name: googleUser.name,
            avatar: googleUser.picture,
            isVerified: true,
        });
    } else {
        user.name = googleUser.name;
        user.avatar = googleUser.picture;
        await user.save();
    }

    createSendTokens(reply, user, true);

    return reply.redirect(`${process.env.FRONTEND_URL}/dashboard`);
};

const refreshedTokens = async (request, reply) => {
    const refreshToken = request.cookies[REFRESH_COOKIE_NAME];

    if (!refreshToken) {
        throw CustomError.Unauthorized('Refresh token missing from cookie. Please log in.');
    }

    let decoded;
    try {
        decoded = verifyToken(refreshToken, 'refresh');
    } catch (err) {
        throw CustomError.Unauthorized('Invalid or expired refresh token. Please log in again.');
    }

    const user = await User.findById(decoded.id);

    if (!user) {
        throw CustomError.Unauthorized('User associated with this token no longer exists.');
    }

    createSendTokens(reply, user, true);

    return customResponse(
        reply,
        200,
        'Tokens successfully refreshed.',
        {
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
            },
            remember: true
        }
    );
};


const logout = async (_, reply) => {
    reply.clearCookie(ACCESS_COOKIE_NAME, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
    });

    return customResponse(
        reply,
        200,
        'Logout successful. Cookie cleared.',
        {}
    );
};

const forgotPassword = async (request, reply) => {
    const { email } = request.body;
    const user = await User.findOne({ email });

    if (user) {
        const resetToken = user.createPasswordResetToken()
        await user.save({ validateBeforeSave: false });

        const resetUrl = `${request.protocol}://${request.hostname}:5173/resetPassword/${resetToken}`;

        await addJob(
            QueueNames.EMAIL,
            'passwordReset',
            {
                to: user.email,
                subject: 'Your Password Reset Token (Valid for 10 min)',
                payload: { name: user.name, resetUrl },
            });
    }

    return customResponse(
        reply,
        200,
        'If an account with that email exists, a password reset link has been sent.',
        {}
    );
};

const resetPassword = async (request, reply) => {
    const hashedToken = crypto.createHash('sha256').update(request.params.token).digest('hex');

    const user = await User.findOne({
        passwordResetToken: hashedToken,
        passwordResetExpires: { $gt: Date.now() }
    });

    if (!user) {
        throw new CustomError('Token is invalid or has expired.', 400);
    }

    user.password = request.body.password;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    user.verificationToken = undefined;
    user.verificationTokenExpires = undefined;

    await user.save();

    const cacheKey = getUserKey(user._id.toString());
    await deleteCache(cacheKey);

    return customResponse(reply, 200, 'Password successfully reset. You are now logged in.');
};


const changePassword = async (request, reply) => {
    const userId = request.user._id;
    const { currentPassword, newPassword, confirmPassword } = request.body;



    if (!(currentPassword || newPassword || confirmPassword)) {
        throw CustomError.BadRequest('All fields are required.');
    }

    if (newPassword !== confirmPassword) {
        throw CustomError.BadRequest('New password and confirm password do not match.');
    }

    if (newPassword.length < 8) {
        throw CustomError.BadRequest('New password must be at least 8 characters long.');
    }


    const user = await User.findById(userId).select('+password');
    if (!user) throw CustomError.Unauthorized('User not found.');

    if (!user.password || !(await user.correctPassword(currentPassword, user.password))) {
        throw CustomError.BadRequest('Current password is incorrect.');
    }


    user.password = newPassword;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save();

    const cacheKey = getUserKey(user._id.toString());
    await deleteCache(cacheKey);

    return customResponse(
        reply,
        200,
        'Password changed successfully.',
        { user: { id: user._id, name: user.name, email: user.email } }
    );
};


export {
    register,
    login,
    googleCallback,
    refreshedTokens,
    logout,
    sendVerificationEmail,
    verifyEmail,
    forgotPassword,
    resetPassword,
    changePassword
};
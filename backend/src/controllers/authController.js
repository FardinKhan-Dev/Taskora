import User from '../models/UserModel.js';
import CustomError from '../utils/customError.js';
import customResponse from '../utils/customResponse.js';
import { signAccessToken, signRefreshToken, REFRESH_TOKEN_EXPIRES_IN, REFRESH_COOKIE_NAME } from '../services/jwtService.js';
import { addJob, QueueNames } from '../queues/queue.js';
import crypto from 'crypto';
import dotenv from 'dotenv'

dotenv.config({path: './.env'})



const createSendTokens = (reply, user) => {
    const accessToken = signAccessToken(user._id.toString(), user.role);
    const refreshToken = signRefreshToken(user._id.toString());

    const sevenDaysInMilliseconds = parseInt(REFRESH_TOKEN_EXPIRES_IN) * 24 * 60 * 60 * 1000;

    const cookieOptions = {
        expires: new Date(Date.now() + sevenDaysInMilliseconds),
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
    };

    reply.setCookie(REFRESH_COOKIE_NAME, refreshToken, cookieOptions);

    return { accessToken };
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

    const { accessToken } = createSendTokens(reply, newUser);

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
            },
            accessToken,
        }
    );
};

// Email Verification
const sendVerificationEmail = async (request, reply) => {
    const user = request.user;
    if (user.isVerified) return customResponse(reply, 200, 'User is already verified.', { user });

    const verificationToken = user.createEmailVerificationToken();
    await user.save({ validateBeforeSave: false });


    const verificationUrl = `${request.protocol}://${request.hostname}/api/v1/auth/verifyEmail/${verificationToken}`;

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

    return customResponse(reply, 200, 'Email successfully verified. You can now log in.', {});
};



const login = async (request, reply) => {
    const { email, password } = request.body;

    const user = await User.findOne({ email }).select('+password');

    if (!user || !user.password || !(await user.correctPassword(password, user.password))) {
        throw CustomError.Unauthorized('Invalid email or password.');
    }

    if (!user.isVerified) {
        throw new CustomError('Please verify your email to log in.', 403);
    }

    const { accessToken } = createSendTokens(reply, user);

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
            },
            accessToken,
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

    const tokens = createSendTokens(reply, user);

    reply.redirect(process.env.FRONTEND_URL + '/dashboard');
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

    const { accessToken } = createSendTokens(reply, user);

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
            accessToken,
        }
    );
};


const logout = async (_, reply) => {
    reply.clearCookie(REFRESH_COOKIE_NAME, {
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
        const resetToken = user.createPasswordResetToken();
        await user.save({ validateBeforeSave: false });

        const resetUrl = `${request.protocol}://${request.hostname}/api/v1/auth/resetPassword/${resetToken}`;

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

    const { accessToken } = createSendTokens(reply, user);

    return customResponse(reply, 200, 'Password successfully reset. You are now logged in.', { accessToken });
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
    resetPassword
};
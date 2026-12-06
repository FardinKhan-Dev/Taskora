import User, { type IUser } from '../models/UserModel';
import CustomError from '../utils/customError';
import customResponse from '../utils/customResponse';
import { getUserKey, deleteCache } from '../services/cacheService';
import {
  signAccessToken,
  signRefreshToken,
  verifyToken,
  REFRESH_TOKEN_EXPIRES_IN,
  REFRESH_COOKIE_NAME,
  ACCESS_COOKIE_NAME,
  ACCESS_TOKEN_EXPIRES_IN,
} from '../services/jwtService';
import { addJob, QueueNames } from '../queues/queue';
import crypto from 'crypto';
import dotenv from 'dotenv';
import type { FastifyRequest, FastifyReply } from 'fastify';

dotenv.config({ path: './.env' });

const createSendTokens = (reply: FastifyReply, user: IUser, remember?: boolean) => {
  const accessToken = signAccessToken(user._id.toString());
  const refreshToken = signRefreshToken(user._id.toString());

  interface AuthCookieOptions {
    httpOnly: boolean;
    path: string;
    secure: boolean;
    sameSite: 'none' | 'lax';
    expires?: Date;
  }

  const accessCookieOptions: AuthCookieOptions = {
    httpOnly: true,
    path: '/',
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  };

  const refreshCookieOptions: AuthCookieOptions = {
    httpOnly: true,
    path: '/',
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  };

  if (remember) {
    accessCookieOptions.expires = new Date(
      Date.now() + parseInt(ACCESS_TOKEN_EXPIRES_IN) * 60 * 1000
    );
    refreshCookieOptions.expires = new Date(
      Date.now() + parseInt(REFRESH_TOKEN_EXPIRES_IN) * 24 * 60 * 60 * 1000
    );
  }

  reply.setCookie(ACCESS_COOKIE_NAME, accessToken, accessCookieOptions);
  reply.setCookie(REFRESH_COOKIE_NAME, refreshToken, refreshCookieOptions);
};

const queueVerificationEmail = async (user: IUser) => {
  const verificationToken = user.createEmailVerificationToken();
  await user.save({ validateBeforeSave: false });

  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
  const verificationUrl = `${frontendUrl}/verifyEmail/${verificationToken}`;

  await addJob(QueueNames.EMAIL, 'verification', {
    to: user.email,
    subject: 'Verify Your Email - Taskora',
    payload: { name: user.name, verificationUrl },
  });
};

export const register = async (request: FastifyRequest, reply: FastifyReply) => {
  const { name, email, password } = request.body as { name: string; email: string; password: string };

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new CustomError('User with this email already exists.', 409);
  }

  const newUser = await User.create({
    name,
    email,
    password,
  });

  await queueVerificationEmail(newUser);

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
        isVerified: newUser.isVerified,
      },
    }
  );
};

export const sendVerificationEmail = async (request: FastifyRequest, reply: FastifyReply) => {
  const user = request.user as IUser;

  if (!user) {
    return reply.code(401).send({ message: 'Authentication required or failed.' });
  }

  if (user.isVerified) return customResponse(reply, 200, 'User is already verified.', { user });

  await queueVerificationEmail(user);

  return customResponse(
    reply,
    200,
    'Verification email sent successfully. Check your inbox.',
    {}
  );
};

export const verifyEmail = async (request: FastifyRequest, reply: FastifyReply) => {
  const { token } = request.params as { token: string };
  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

  const user = await User.findOne({
    verificationToken: hashedToken,
    verificationTokenExpires: { $gt: new Date() },
  });

  if (!user) {
    throw new CustomError('Token is invalid or has expired.', 400);
  }

  user.isVerified = true;
  user.verificationToken = undefined;
  user.verificationTokenExpires = undefined;

  await user.save({ validateBeforeSave: false });

  await addJob(QueueNames.EMAIL, 'sendWelcomeEmail', {
    to: user.email,
    subject: 'Welcome to Taskora - Plan Smart with AI.',
    payload: { name: user.name },
  });

  const cacheKey = getUserKey(user._id.toString());
  await deleteCache(cacheKey);

  return customResponse(reply, 200, 'Email successfully verified. You can now log in.', {});
};

export const login = async (request: FastifyRequest, reply: FastifyReply) => {
  const { email, password, remember } = request.body as {
    email: string;
    password: string;
    remember?: boolean;
  };

  const user = await User.findOne({ email }).select('+password +loginAttempts +lockUntil');

  if (user && user.isLocked) {
    const remainingTime = Math.ceil(
      (user.lockUntil!.getTime() - Date.now()) / 1000 / 60
    );
    throw new CustomError(
      `Account locked due to too many failed login attempts. Try again in ${remainingTime} minutes.`,
      423
    );
  }

  if (!user || !user.password || !(await user.correctPassword(password, user.password))) {
    if (user) {
      await user.incLoginAttempts();
    }
    throw CustomError.Unauthorized('Invalid email or password.');
  }

  if (!user.isVerified) {
    throw new CustomError('Please verify your email to log in.', 403);
  }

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
        isVerified: user.isVerified,
        settings: user.settings,
      },
      remember,
    }
  );
};

export const googleCallback = async (request: FastifyRequest, reply: FastifyReply) => {
  const { token } = await request.server.googleOAuth2!.getAccessTokenFromAuthorizationCodeFlow(
    request
  );

  const accessToken = token.access_token;

  const googleUserResponse = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  const googleUser = (await googleUserResponse.json()) as {
    id: string;
    email: string;
    name: string;
    picture: string;
  };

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

export const refreshedTokens = async (request: FastifyRequest, reply: FastifyReply) => {
  const refreshToken = request.cookies[REFRESH_COOKIE_NAME];

  if (!refreshToken) {
    throw CustomError.Unauthorized('Refresh token missing from cookie. Please log in.');
  }

  let decoded: { id: string };
  try {
    decoded = verifyToken(refreshToken, 'refresh') as { id: string };
  } catch {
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
      remember: true,
    }
  );
};

export const logout = async (_request: FastifyRequest, reply: FastifyReply) => {
  reply.clearCookie(ACCESS_COOKIE_NAME, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
  });

  return customResponse(reply, 200, 'Logout successful. Cookie cleared.', {});
};

export const forgotPassword = async (request: FastifyRequest, reply: FastifyReply) => {
  const { email } = request.body as { email: string };
  const user = await User.findOne({ email });

  if (user) {
    const resetToken = user.createPasswordResetToken();
    await user.save({ validateBeforeSave: false });

    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const resetUrl = `${frontendUrl}/resetPassword/${resetToken}`;

    await addJob(QueueNames.EMAIL, 'passwordReset', {
      to: user.email,
      subject: 'Reset Your Password - Taskora (Valid for 10 min)',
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

export const resetPassword = async (request: FastifyRequest, reply: FastifyReply) => {
  const { token } = request.params as { token: string };
  const { password } = request.body as { password: string };
  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

  const user = await User.findOne({
    passwordResetToken: hashedToken,
    passwordResetExpires: { $gt: new Date() },
  });

  if (!user) {
    throw new CustomError('Token is invalid or has expired.', 400);
  }

  user.password = password;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  user.verificationToken = undefined;
  user.verificationTokenExpires = undefined;

  await user.save();

  const cacheKey = getUserKey(user._id.toString());
  await deleteCache(cacheKey);

  return customResponse(reply, 200, 'Password successfully reset. You are now logged in.');
};

export const changePassword = async (request: FastifyRequest, reply: FastifyReply) => {
  const userId = request.user._id;
  const { currentPassword, newPassword, confirmPassword } = request.body as {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  };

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

import User from '../models/UserModel';
import Task from '../models/TaskModel';
import ProjectMember from '../models/ProjectMemberModel';
import TeamMember from '../models/TeamMemberModel';
import CustomError from '../utils/customError';
import customResponse from '../utils/customResponse';
import { uploadFile, deleteFile, getPublicIdFromUrl } from '../services/cloudinaryService';
import { getCache, setCache, deleteCache, getUserKey } from '../services/cacheService';
import { ACCESS_COOKIE_NAME, REFRESH_COOKIE_NAME } from '../services/jwtService';
import type { FastifyRequest, FastifyReply } from 'fastify';

const USER_PROFILE_SELECT =
  'name email avatar role bio jobTitle location phone skills socialLinks preferences settings isVerified googleId createdAt updatedAt';

export const getUser = async (request: FastifyRequest, reply: FastifyReply) => {
  const userId = request.user._id.toString();
  const cacheKey = getUserKey(userId);

  const cachedUser = await getCache(cacheKey);

  if (cachedUser) {
    return customResponse(
      reply,
      200,
      'User profile fetched from cache.',
      { user: cachedUser }
    );
  }

  const user = await User.findById(userId).select(USER_PROFILE_SELECT);

  if (!user) {
    throw CustomError.NotFound('User not found.');
  }

  await setCache(cacheKey, user.toJSON());

  return customResponse(
    reply,
    200,
    'User profile fetched successfully.',
    { user }
  );
};

const allowedUpdates = [
  'name',
  'email',
  'bio',
  'jobTitle',
  'location',
  'phone',
  'skills',
  'socialLinks',
  'preferences',
  'settings',
];

export const updateUser = async (request: FastifyRequest, reply: FastifyReply) => {
  const updates: Record<string, unknown> = {};
  const body = (request.body as Record<string, unknown>) || {};

  Object.keys(body).forEach((key) => {
    if (allowedUpdates.includes(key)) {
      updates[key] = body[key];
    }
  });

  if (Object.keys(updates).length === 0) {
    throw CustomError.BadRequest('No valid fields provided for update.');
  }

  if (updates.email && request.user?.googleId) {
    throw CustomError.Forbidden('Email cannot be updated if the account was registered via Google OAuth.');
  }

  const updatedUser = await User.findByIdAndUpdate(request.user._id, updates, {
    new: true,
    runValidators: true,
  }).select(USER_PROFILE_SELECT);

  if (!updatedUser) {
    throw CustomError.NotFound('User not found.');
  }

  const cacheKey = getUserKey(request.user._id.toString());
  await deleteCache(cacheKey);

  return customResponse(
    reply,
    200,
    'Profile details updated successfully.',
    { user: updatedUser }
  );
};

export const uploadAvatar = async (request: FastifyRequest, reply: FastifyReply) => {
  const multipartReq = request as FastifyRequest & {
    file: () => Promise<{ mimetype: string; toBuffer: () => Promise<Buffer> } | undefined>;
  };
  const data = await multipartReq.file();

  if (!data) {
    throw CustomError.BadRequest('No file uploaded.');
  }

  if (!data.mimetype.startsWith('image')) {
    throw CustomError.BadRequest('Uploaded file must be an image.');
  }

  const oldPublicId = getPublicIdFromUrl(request.user.avatar);

  let uploadResult: { public_id?: string; secure_url: string };
  try {
    const publicId = `user_${request.user._id}`;
    const fileBuffer = await data.toBuffer();
    const fileBase64 = fileBuffer.toString('base64');
    const dataUri = `data:${data.mimetype};base64,${fileBase64}`;

    uploadResult = (await uploadFile(dataUri, 'avatars', publicId)) as {
      public_id?: string;
      secure_url: string;
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    throw new CustomError(`Avatar upload failed: ${message}`, 500);
  }

  if (oldPublicId && oldPublicId !== uploadResult.public_id) {
    await deleteFile(oldPublicId);
  }

  const updatedUser = await User.findByIdAndUpdate(
    request.user._id,
    { avatar: uploadResult.secure_url },
    { new: true, runValidators: false }
  ).select(USER_PROFILE_SELECT);

  const cacheKey = getUserKey(request.user._id.toString());
  await deleteCache(cacheKey);

  return customResponse(
    reply,
    200,
    'Avatar updated successfully.',
    { user: updatedUser }
  );
};

export const deleteAccount = async (request: FastifyRequest, reply: FastifyReply) => {
  const userId = request.user._id;

  const avatarPublicId = getPublicIdFromUrl(request.user.avatar);
  if (avatarPublicId) {
    await deleteFile(avatarPublicId).catch(() => {});
  }

  await Promise.all([
    TeamMember.deleteMany({ $or: [{ owner: userId }, { member: userId }] }),
    ProjectMember.deleteMany({ user: userId }),
    Task.deleteMany({ user: userId, project: null }),
    Task.updateMany({ assignedTo: userId }, { $set: { assignedTo: null } }),
    User.findByIdAndDelete(userId),
    deleteCache(getUserKey(userId.toString())),
  ]);

  const cookieOpts = {
    httpOnly: true,
    path: '/',
    secure: process.env.NODE_ENV === 'production',
    sameSite: (process.env.NODE_ENV === 'production' ? 'none' : 'lax') as 'none' | 'lax',
  };

  reply.clearCookie(ACCESS_COOKIE_NAME, cookieOpts);
  reply.clearCookie(REFRESH_COOKIE_NAME, cookieOpts);

  return customResponse(reply, 200, 'Account deleted successfully.', {});
};

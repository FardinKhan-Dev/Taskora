import User from '../models/UserModel';
import CustomError from '../utils/customError';
import customResponse from '../utils/customResponse';
import { uploadFile, deleteFile, getPublicIdFromUrl } from '../services/cloudinaryService';
import { getCache, setCache, deleteCache, getUserKey } from '../services/cacheService';
import type { FastifyRequest, FastifyReply } from 'fastify';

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

  const user = await User.findById(userId).select(
    'name email avatar role preferences isVerified createdAt updatedAt'
  );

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

const allowedUpdates = ['name', 'email', 'preferences'];

export const updateUser = async (request: FastifyRequest, reply: FastifyReply) => {
  const updates: Record<string, any> = {};
  const body = (request.body as any) || {};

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
  }).select('name email role avatar preferences');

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
  const data = await (request as any).file();

  if (!data) {
    throw CustomError.BadRequest('No file uploaded.');
  }

  if (!data.mimetype.startsWith('image')) {
    throw CustomError.BadRequest('Uploaded file must be an image.');
  }

  let uploadResult: any;
  try {
    const publicId = `avatars/user_${request.user._id}`;
    const fileBuffer = await data.toBuffer();
    const fileBase64 = fileBuffer.toString('base64');
    const dataUri = `data:${data.mimetype};base64,${fileBase64}`;

    uploadResult = await uploadFile(dataUri, 'avatars', publicId);
  } catch (err: any) {
    throw new CustomError(`Avatar upload failed: ${err.message}`, 500);
  }

  const oldPublicId = getPublicIdFromUrl(request.user.avatar);
  if (oldPublicId) {
    await deleteFile(oldPublicId);
  }

  const updatedUser = await User.findByIdAndUpdate(
    request.user._id,
    { avatar: uploadResult.secure_url },
    { new: true, runValidators: false }
  ).select('name email role avatar preferences');

  const cacheKey = getUserKey(request.user._id.toString());
  await deleteCache(cacheKey);

  return customResponse(
    reply,
    200,
    'Avatar updated successfully.',
    { user: updatedUser }
  );
};

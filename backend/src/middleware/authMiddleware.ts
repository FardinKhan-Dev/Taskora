import { verifyToken, ACCESS_COOKIE_NAME } from '../services/jwtService';
import CustomError from '../utils/customError';
import User from '../models/UserModel';
import type { FastifyRequest, FastifyReply } from 'fastify';

export const verifyJWT = async (request: FastifyRequest, _reply?: FastifyReply): Promise<void> => {
  let token: string | undefined;

  if (request.cookies?.[ACCESS_COOKIE_NAME]) {
    token = request.cookies[ACCESS_COOKIE_NAME];
  } else if (
    request.headers.authorization &&
    request.headers.authorization.startsWith('Bearer')
  ) {
    token = request.headers.authorization.split(' ')[1];
  }

  if (!token) {
    throw CustomError.Unauthorized('You are not logged in. Please log in to get access.');
  }

  let decoded: { id: string };
  try {
    decoded = verifyToken(token, 'access') as { id: string };
  } catch {
    throw CustomError.Unauthorized('Invalid or expired token.');
  }

  const currentUser = await User.findById(decoded.id).select(
    'name email role avatar preferences'
  );

  if (!currentUser) {
    throw CustomError.Unauthorized('The user belonging to this token no longer exists.');
  }

  request.user = currentUser;
};

export const restrictTo = (...allowedRoles: string[]) => {
  return async (request: FastifyRequest, _reply?: FastifyReply): Promise<void> => {
    if (!request.user || !request.user.role) {
      throw CustomError.Unauthorized('User role not found.');
    }

    if (!allowedRoles.includes(request.user.role)) {
      throw CustomError.Forbidden('You do not have permission to perform this action.');
    }
  };
};

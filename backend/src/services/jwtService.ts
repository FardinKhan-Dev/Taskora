import jwt, { type SignOptions, type JwtPayload } from 'jsonwebtoken';
import CustomError from '../utils/customError';
import dotenv from 'dotenv';

dotenv.config({ path: './.env' });

const JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || 'default-secret-for-dev';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'default-refresh-secret-for-dev';
const ACCESS_TOKEN_EXPIRES_IN = process.env.ACCESS_TOKEN_EXPIRES_IN || '30m';
const REFRESH_TOKEN_EXPIRES_IN = process.env.REFRESH_TOKEN_EXPIRES_IN || '7d';
const REFRESH_COOKIE_NAME = 'jwtrefreshid';
const ACCESS_COOKIE_NAME = 'jwtaccessid';

const signAccessToken = (userId: string | unknown): string => {
  return jwt.sign({ id: userId }, JWT_ACCESS_SECRET, {
    expiresIn: ACCESS_TOKEN_EXPIRES_IN as SignOptions['expiresIn'],
  });
};

const signRefreshToken = (userId: string | unknown): string => {
  return jwt.sign({ id: userId }, JWT_REFRESH_SECRET, {
    expiresIn: REFRESH_TOKEN_EXPIRES_IN as SignOptions['expiresIn'],
  });
};

const verifyToken = (token: string, type: 'access' | 'refresh' = 'access'): string | JwtPayload => {
  const secret = type === 'access' ? JWT_ACCESS_SECRET : JWT_REFRESH_SECRET;
  try {
    return jwt.verify(token, secret);
  } catch (err: unknown) {
    if (err instanceof Error && (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError')) {
      throw CustomError.Unauthorized(`Invalid or expired ${type} token.`);
    }
    throw new CustomError('Token verification failed.', 500);
  }
};

export {
  signAccessToken,
  signRefreshToken,
  verifyToken,
  REFRESH_TOKEN_EXPIRES_IN,
  REFRESH_COOKIE_NAME,
  ACCESS_COOKIE_NAME,
  ACCESS_TOKEN_EXPIRES_IN,
};

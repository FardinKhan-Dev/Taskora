import type { FastifyRequest } from 'fastify';

/**
 * Log an authorization decision
 */
export const logAuthDecision = (
  request: FastifyRequest,
  action: string,
  resource: string,
  granted: boolean,
  reason = ''
): void => {
  const reqUser = request.user as { email?: string; _id?: { toString(): string } } | undefined;
  const log = {
    timestamp: new Date().toISOString(),
    user: reqUser?.email || 'unknown',
    userId: reqUser?._id?.toString() || 'unknown',
    action,
    resource,
    granted,
    ip: request.ip,
    userAgent: request.headers['user-agent'],
    ...(reason && { reason }),
  };

  if (!granted) {
    request.server.log.warn({ auth: log }, 'Authorization denied');
  } else {
    request.server.log.info({ auth: log }, 'Authorization granted');
  }
};

/**
 * Log failed authentication attempt
 */
export const logAuthFailure = (request: FastifyRequest, reason: string): void => {
  const log = {
    timestamp: new Date().toISOString(),
    reason,
    ip: request.ip,
    path: request.url,
    method: request.method,
    userAgent: request.headers['user-agent'],
  };

  request.server.log.warn({ auth: log }, 'Authentication failed');
};

/**
 * Log successful login
 */
export const logLoginSuccess = (
  request: FastifyRequest,
  userId: string,
  email: string,
  method = 'password'
): void => {
  const log = {
    timestamp: new Date().toISOString(),
    userId,
    email,
    method,
    ip: request.ip,
    userAgent: request.headers['user-agent'],
  };

  request.server.log.info({ auth: log }, 'User logged in');
};

/**
 * Log logout
 */
export const logLogout = (request: FastifyRequest): void => {
  const reqUser = request.user as { email?: string; _id?: { toString(): string } } | undefined;
  const log = {
    timestamp: new Date().toISOString(),
    userId: reqUser?._id?.toString(),
    email: reqUser?.email,
    ip: request.ip,
  };

  request.server.log.info({ auth: log }, 'User logged out');
};

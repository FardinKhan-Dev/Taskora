/**
 * Authorization Logger Utility
 * 
 * Logs authorization decisions for security auditing and debugging.
 * Logs denials as warnings and grants as info level.
 */

/**
 * Log an authorization decision
 * 
 * @param {Object} request - Fastify request object
 * @param {string} action - Action being attempted (e.g., 'delete', 'update')
 * @param {string} resource - Resource type and ID (e.g., 'task:123abc')
 * @param {boolean} granted - Whether authorization was granted
 * @param {string} [reason] - Optional reason for the decision
 */
export const logAuthDecision = (request, action, resource, granted, reason = '') => {
    const log = {
        timestamp: new Date().toISOString(),
        user: request.user?.email || 'unknown',
        userId: request.user?._id?.toString() || 'unknown',
        action,
        resource,
        granted,
        ip: request.ip,
        userAgent: request.headers['user-agent'],
        ...(reason && { reason })
    };

    if (!granted) {
        request.server.log.warn({ auth: log }, 'Authorization denied');
    } else {
        request.server.log.info({ auth: log }, 'Authorization granted');
    }
};

/**
 * Log failed authentication attempt
 * 
 * @param {Object} request - Fastify request object
 * @param {string} reason - Reason for authentication failure
 */
export const logAuthFailure = (request, reason) => {
    const log = {
        timestamp: new Date().toISOString(),
        reason,
        ip: request.ip,
        path: request.url,
        method: request.method,
        userAgent: request.headers['user-agent']
    };

    request.server.log.warn({ auth: log }, 'Authentication failed');
};

/**
 * Log successful login
 * 
 * @param {Object} request - Fastify request object
 * @param {string} userId - User ID who logged in
 * @param {string} email - User email
 * @param {string} method - Login method (e.g., 'password', 'oauth')
 */
export const logLoginSuccess = (request, userId, email, method = 'password') => {
    const log = {
        timestamp: new Date().toISOString(),
        userId,
        email,
        method,
        ip: request.ip,
        userAgent: request.headers['user-agent']
    };

    request.server.log.info({ auth: log }, 'User logged in');
};

/**
 * Log logout
 * 
 * @param {Object} request - Fastify request object
 */
export const logLogout = (request) => {
    const log = {
        timestamp: new Date().toISOString(),
        userId: request.user?._id?.toString(),
        email: request.user?.email,
        ip: request.ip
    };

    request.server.log.info({ auth: log }, 'User logged out');
};

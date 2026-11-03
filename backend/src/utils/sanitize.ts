import sanitizeHtml from 'sanitize-html';
import type { FastifyRequest, FastifyReply } from 'fastify';

/**
 * Sanitize user input to prevent XSS attacks
 */
export const sanitizeInput = (input: unknown, options: sanitizeHtml.IOptions = {}): unknown => {
  if (typeof input !== 'string') return input;

  const defaultOptions: sanitizeHtml.IOptions = {
    allowedTags: [], // Strip all HTML tags by default
    allowedAttributes: {},
    disallowedTagsMode: 'discard',
  };

  return sanitizeHtml(input, { ...defaultOptions, ...options });
};

/**
 * Sanitize object properties recursively
 */
export const sanitizeObject = (obj: any, fieldsToSanitize: string[] = []): any => {
  if (!obj || typeof obj !== 'object') return obj;

  const sanitized: any = Array.isArray(obj) ? [] : {};

  for (const [key, value] of Object.entries(obj)) {
    if (typeof value === 'string') {
      if (fieldsToSanitize.length === 0 || fieldsToSanitize.includes(key)) {
        sanitized[key] = sanitizeInput(value);
      } else {
        sanitized[key] = value;
      }
    } else if (typeof value === 'object' && value !== null) {
      sanitized[key] = sanitizeObject(value, fieldsToSanitize);
    } else {
      sanitized[key] = value;
    }
  }

  return sanitized;
};

/**
 * Sanitize request body middleware
 */
export const sanitizeRequestBody = (options: { fieldsToSanitize?: string[] } = {}) => {
  return async (request: FastifyRequest, _reply: FastifyReply) => {
    if (request.body && typeof request.body === 'object') {
      const { fieldsToSanitize = [] } = options;
      request.body = sanitizeObject(request.body, fieldsToSanitize);
    }
  };
};

export default {
  sanitizeInput,
  sanitizeObject,
  sanitizeRequestBody,
};

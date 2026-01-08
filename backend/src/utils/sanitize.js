import sanitizeHtml from 'sanitize-html';

/**
 * Sanitize user input to prevent XSS attacks
 * @param {string} input - Raw user input
 * @param {object} options - Sanitization options
 * @returns {string} - Sanitized string
 */
export const sanitizeInput = (input, options = {}) => {
    if (typeof input !== 'string') return input;

    const defaultOptions = {
        allowedTags: [], // Strip all HTML tags by default
        allowedAttributes: {},
        disallowedTagsMode: 'discard'
    };

    return sanitizeHtml(input, { ...defaultOptions, ...options });
};

/**
 * Sanitize object properties recursively
 * @param {object} obj - Object to sanitize
 * @param {array} fieldsToSanitize - Specific fields to sanitize (if empty, sanitizes all strings)
 * @returns {object} - Sanitized object
 */
export const sanitizeObject = (obj, fieldsToSanitize = []) => {
    if (!obj || typeof obj !== 'object') return obj;

    const sanitized = Array.isArray(obj) ? [] : {};

    for (const [key, value] of Object.entries(obj)) {
        if (typeof value === 'string') {
            // Sanitize if no specific fields specified, or if key is in fieldsToSanitize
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
 * @param {object} options - Optional configuration
 */
export const sanitizeRequestBody = (options = {}) => {
    return async (request, reply) => {
        if (request.body && typeof request.body === 'object') {
            // Sanitize specific fields or all string fields
            const { fieldsToSanitize = [] } = options;
            request.body = sanitizeObject(request.body, fieldsToSanitize);
        }
    };
};

export default {
    sanitizeInput,
    sanitizeObject,
    sanitizeRequestBody
};

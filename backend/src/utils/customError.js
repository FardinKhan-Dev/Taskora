class CustomError extends Error {
    constructor(message, statusCode = 500) {
        super(message);
        this.statusCode = statusCode;
        this.status = statusCode >= 400 && statusCode < 500 ? 'fail' : 'error';
        if (Error.captureStackTrace) {
            Error.captureStackTrace(this, this.constructor);
        }
        this.name = this.constructor.name;
    }
}

// Pre-defined common error types for convenience
CustomError.NotFound = (message = 'Resource not found') => new CustomError(message, 404);
CustomError.BadRequest = (message = 'Bad request: Invalid data provided') => new CustomError(message, 400);
CustomError.Unauthorized = (message = 'Authentication required') => new CustomError(message, 401);
CustomError.Forbidden = (message = 'Access denied') => new CustomError(message, 403);

export default CustomError;
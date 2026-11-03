class CustomError extends Error {
  statusCode: number;
  status: 'fail' | 'error';

  constructor(message: string, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
    this.status = statusCode >= 400 && statusCode < 500 ? 'fail' : 'error';
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
    this.name = this.constructor.name;
  }

  static NotFound(message = 'Resource not found'): CustomError {
    return new CustomError(message, 404);
  }

  static BadRequest(message = 'Bad request: Invalid data provided'): CustomError {
    return new CustomError(message, 400);
  }

  static Unauthorized(message = 'Authentication required'): CustomError {
    return new CustomError(message, 401);
  }

  static Forbidden(message = 'Access denied'): CustomError {
    return new CustomError(message, 403);
  }
}

export default CustomError;

/**
 * Custom API Error class for consistent error handling across the application
 * 
 * This class extends the native Error class and provides additional properties
 * for better error handling and response formatting in the Netflix backend.
 */
export class ApiError extends Error {
  public statusCode: number;
  public isOperational: boolean;
  public success: boolean;
  
  /**
   * Constructor for ApiError
   * 
   * @param statusCode - HTTP status code (400, 401, 404, 500, etc.)
   * @param message - Error message describing what went wrong
   * @param isOperational - Whether this is an operational error (true) or programming error (false)
   * @param stack - Stack trace (optional, will be captured automatically if not provided)
   */
  constructor(
    statusCode: number,
    message: string,
    isOperational: boolean = true,
    stack: string = ''
  ) {
    super(message);
    
    this.statusCode = statusCode;
    this.message = message;
    this.isOperational = isOperational;
    this.success = false; // API errors are always unsuccessful
    
    // Capture stack trace if not provided
    if (stack) {
      this.stack = stack;
    } else {
      Error.captureStackTrace(this, this.constructor);
    }
  }
  
  /**
   * Static method to create a Bad Request error (400)
   */
  static badRequest(message: string = 'Bad Request'): ApiError {
    return new ApiError(400, message);
  }
  
  /**
   * Static method to create an Unauthorized error (401)
   */
  static unauthorized(message: string = 'Unauthorized access'): ApiError {
    return new ApiError(401, message);
  }
  
  /**
   * Static method to create a Forbidden error (403)
   */
  static forbidden(message: string = 'Access forbidden'): ApiError {
    return new ApiError(403, message);
  }
  
  /**
   * Static method to create a Not Found error (404)
   */
  static notFound(message: string = 'Resource not found'): ApiError {
    return new ApiError(404, message);
  }
  
  /**
   * Static method to create a Method Not Allowed error (405)
   */
  static methodNotAllowed(message: string = 'Method not allowed'): ApiError {
    return new ApiError(405, message);
  }
  
  /**
   * Static method to create a Conflict error (409)
   */
  static conflict(message: string = 'Resource conflict'): ApiError {
    return new ApiError(409, message);
  }
  
  /**
   * Static method to create an Unprocessable Entity error (422)
   */
  static unprocessableEntity(message: string = 'Validation failed'): ApiError {
    return new ApiError(422, message);
  }
  
  /**
   * Static method to create a Too Many Requests error (429)
   */
  static tooManyRequests(message: string = 'Too many requests'): ApiError {
    return new ApiError(429, message);
  }
  
  /**
   * Static method to create an Internal Server Error (500)
   */
  static internal(message: string = 'Internal server error'): ApiError {
    return new ApiError(500, message, false); // Server errors are not operational
  }
  
  /**
   * Static method to create a Service Unavailable error (503)
   */
  static serviceUnavailable(message: string = 'Service temporarily unavailable'): ApiError {
    return new ApiError(503, message);
  }
  
  /**
   * Convert the error to a JSON object for API responses
   */
  toJSON(): object {
    return {
      success: this.success,
      statusCode: this.statusCode,
      message: this.message,
      ...(process.env.NODE_ENV === 'development' && { stack: this.stack })
    };
  }
}

// Common Netflix-specific errors
export class NetflixApiError {
  /**
   * Content-related errors
   */
  static contentNotFound(): ApiError {
    return new ApiError(404, 'Content not found');
  }
  
  static contentNotAvailable(): ApiError {
    return new ApiError(403, 'Content not available in your region');
  }
  
  static contentExpired(): ApiError {
    return new ApiError(410, 'Content is no longer available');
  }
  
  /**
   * User/Authentication errors
   */
  static invalidCredentials(): ApiError {
    return new ApiError(401, 'Invalid email or password');
  }
  
  static accountSuspended(): ApiError {
    return new ApiError(403, 'Your account has been suspended');
  }
  
  static emailNotVerified(): ApiError {
    return new ApiError(401, 'Please verify your email address');
  }
  
  static passwordResetRequired(): ApiError {
    return new ApiError(401, 'Password reset required');
  }
  
  /**
   * Subscription-related errors
   */
  static subscriptionRequired(): ApiError {
    return new ApiError(402, 'Active subscription required');
  }
  
  static subscriptionExpired(): ApiError {
    return new ApiError(402, 'Your subscription has expired');
  }
  
  static upgradeRequired(): ApiError {
    return new ApiError(402, 'Please upgrade your subscription to access this content');
  }
  
  static deviceLimitExceeded(): ApiError {
    return new ApiError(429, 'Maximum number of devices exceeded');
  }
  
  static streamLimitExceeded(): ApiError {
    return new ApiError(429, 'Maximum number of concurrent streams exceeded');
  }
  
  /**
   * Streaming-related errors
   */
  static streamingNotAvailable(): ApiError {
    return new ApiError(503, 'Streaming service temporarily unavailable');
  }
  
  static qualityNotSupported(): ApiError {
    return new ApiError(400, 'Requested video quality not supported');
  }
  
  static downloadLimitExceeded(): ApiError {
    return new ApiError(429, 'Download limit exceeded');
  }
  
  static downloadExpired(): ApiError {
    return new ApiError(410, 'Downloaded content has expired');
  }
  
  /**
   * Social features errors
   */
  static cannotFollowSelf(): ApiError {
    return new ApiError(400, 'Cannot follow yourself');
  }
  
  static alreadyFollowing(): ApiError {
    return new ApiError(409, 'Already following this user');
  }
  
  static reviewAlreadyExists(): ApiError {
    return new ApiError(409, 'You have already reviewed this content');
  }
  
  /**
   * Admin/Moderation errors
   */
  static insufficientPermissions(): ApiError {
    return new ApiError(403, 'Insufficient permissions for this action');
  }
  
  static contentUnderReview(): ApiError {
    return new ApiError(423, 'Content is currently under review');
  }
  
  static moderationRequired(): ApiError {
    return new ApiError(423, 'Content requires moderation approval');
  }
}

export default ApiError;
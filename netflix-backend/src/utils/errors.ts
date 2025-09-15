/**
 * Comprehensive Error Handling System for Netflix-like Streaming Platform
 * 
 * This module provides custom error classes and utilities for handling
 * different types of errors that can occur in a streaming platform:
 * - Authentication and authorization errors
 * - Content access and streaming errors
 * - Subscription and payment errors
 * - Validation and input errors
 * - External service errors
 * 
 * Each error type includes appropriate HTTP status codes and user-friendly messages
 */

/**
 * Base application error class
 * All custom errors extend this class for consistent error handling
 */
export abstract class AppError extends Error {
  public readonly name: string;
  public readonly httpCode: number;
  public readonly isOperational: boolean;
  public readonly timestamp: string;
  public readonly path?: string;
  public readonly method?: string;
  public readonly userId?: string;

  constructor(
    message: string,
    httpCode: number,
    isOperational: boolean = true,
    stack?: string,
    path?: string,
    method?: string,
    userId?: string
  ) {
    super(message);
    
    Object.setPrototypeOf(this, new.target.prototype);
    
    this.name = this.constructor.name;
    this.httpCode = httpCode;
    this.isOperational = isOperational;
    this.timestamp = new Date().toISOString();
    this.path = path;
    this.method = method;
    this.userId = userId;
    
    if (stack) {
      this.stack = stack;
    } else {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}

// ================================================================================================
// AUTHENTICATION AND AUTHORIZATION ERRORS
// ================================================================================================

/**
 * Authentication error - user not authenticated
 */
export class AuthenticationError extends AppError {
  constructor(message: string = 'Authentication required', path?: string, method?: string) {
    super(message, 401, true, undefined, path, method);
  }
}

/**
 * Authorization error - user authenticated but not authorized
 */
export class AuthorizationError extends AppError {
  constructor(message: string = 'Insufficient permissions', path?: string, method?: string, userId?: string) {
    super(message, 403, true, undefined, path, method, userId);
  }
}

/**
 * Token-related errors (invalid, expired, malformed)
 */
export class TokenError extends AppError {
  public readonly tokenType: string;

  constructor(message: string, tokenType: string = 'access_token', path?: string, method?: string) {
    super(message, 401, true, undefined, path, method);
    this.tokenType = tokenType;
  }
}

/**
 * Account-related errors (suspended, unverified, etc.)
 */
export class AccountError extends AppError {
  public readonly accountStatus: string;

  constructor(message: string, accountStatus: string, userId?: string) {
    super(message, 403, true, undefined, undefined, undefined, userId);
    this.accountStatus = accountStatus;
  }
}

// ================================================================================================
// SUBSCRIPTION AND PAYMENT ERRORS
// ================================================================================================

/**
 * Subscription-related errors
 */
export class SubscriptionError extends AppError {
  public readonly subscriptionStatus?: string;
  public readonly requiredPlan?: string;

  constructor(
    message: string, 
    subscriptionStatus?: string, 
    requiredPlan?: string,
    userId?: string
  ) {
    super(message, 403, true, undefined, undefined, undefined, userId);
    this.subscriptionStatus = subscriptionStatus;
    this.requiredPlan = requiredPlan;
  }
}

/**
 * Payment processing errors
 */
export class PaymentError extends AppError {
  public readonly paymentCode?: string;
  public readonly provider?: string;

  constructor(
    message: string, 
    paymentCode?: string, 
    provider: string = 'stripe',
    userId?: string
  ) {
    super(message, 402, true, undefined, undefined, undefined, userId);
    this.paymentCode = paymentCode;
    this.provider = provider;
  }
}

// ================================================================================================
// CONTENT AND STREAMING ERRORS
// ================================================================================================

/**
 * Content not found error
 */
export class ContentNotFoundError extends AppError {
  public readonly contentId: string;
  public readonly contentType?: string;

  constructor(contentId: string, contentType?: string) {
    super(
      `${contentType || 'Content'} not found`,
      404,
      true
    );
    this.contentId = contentId;
    this.contentType = contentType;
  }
}

/**
 * Content access denied (geo-blocking, maturity rating, etc.)
 */
export class ContentAccessError extends AppError {
  public readonly contentId: string;
  public readonly reason: string;

  constructor(contentId: string, reason: string, message?: string) {
    super(
      message || `Content access denied: ${reason}`,
      403,
      true
    );
    this.contentId = contentId;
    this.reason = reason;
  }
}

/**
 * Streaming-related errors
 */
export class StreamingError extends AppError {
  public readonly contentId: string;
  public readonly streamingCode?: string;

  constructor(message: string, contentId: string, streamingCode?: string, userId?: string) {
    super(message, 503, true, undefined, undefined, undefined, userId);
    this.contentId = contentId;
    this.streamingCode = streamingCode;
  }
}

/**
 * Device limit exceeded error
 */
export class DeviceLimitError extends AppError {
  public readonly currentDevices: number;
  public readonly maxDevices: number;

  constructor(currentDevices: number, maxDevices: number, userId?: string) {
    super(
      `Device limit exceeded. Currently using ${currentDevices} of ${maxDevices} allowed devices.`,
      429,
      true,
      undefined,
      undefined,
      undefined,
      userId
    );
    this.currentDevices = currentDevices;
    this.maxDevices = maxDevices;
  }
}

// ================================================================================================
// VALIDATION AND INPUT ERRORS
// ================================================================================================

/**
 * Validation error for input data
 */
export class ValidationError extends AppError {
  public readonly field?: string;
  public readonly value?: any;
  public readonly validationRule?: string;

  constructor(
    message: string, 
    field?: string, 
    value?: any, 
    validationRule?: string,
    path?: string,
    method?: string
  ) {
    super(message, 400, true, undefined, path, method);
    this.field = field;
    this.value = value;
    this.validationRule = validationRule;
  }
}

/**
 * Resource already exists error
 */
export class ConflictError extends AppError {
  public readonly resource: string;
  public readonly field?: string;

  constructor(resource: string, field?: string, path?: string, method?: string) {
    super(
      `${resource} already exists${field ? ` with this ${field}` : ''}`,
      409,
      true,
      undefined,
      path,
      method
    );
    this.resource = resource;
    this.field = field;
  }
}

/**
 * Resource not found error
 */
export class NotFoundError extends AppError {
  public readonly resource: string;
  public readonly resourceId?: string;

  constructor(resource: string, resourceId?: string, path?: string, method?: string) {
    super(
      `${resource} not found${resourceId ? ` with ID: ${resourceId}` : ''}`,
      404,
      true,
      undefined,
      path,
      method
    );
    this.resource = resource;
    this.resourceId = resourceId;
  }
}

// ================================================================================================
// RATE LIMITING AND ABUSE ERRORS
// ================================================================================================

/**
 * Rate limiting error
 */
export class RateLimitError extends AppError {
  public readonly limit: number;
  public readonly windowMs: number;
  public readonly retryAfter?: number;

  constructor(
    limit: number, 
    windowMs: number, 
    retryAfter?: number,
    path?: string,
    method?: string,
    userId?: string
  ) {
    super(
      `Rate limit exceeded. Maximum ${limit} requests per ${windowMs}ms${retryAfter ? `. Try again after ${retryAfter}ms` : ''}`,
      429,
      true,
      undefined,
      path,
      method,
      userId
    );
    this.limit = limit;
    this.windowMs = windowMs;
    this.retryAfter = retryAfter;
  }
}

// ================================================================================================
// EXTERNAL SERVICE ERRORS
// ================================================================================================

/**
 * External service error
 */
export class ExternalServiceError extends AppError {
  public readonly service: string;
  public readonly serviceCode?: string;
  public readonly originalError?: Error;

  constructor(
    message: string, 
    service: string, 
    serviceCode?: string,
    originalError?: Error
  ) {
    super(message, 502, true);
    this.service = service;
    this.serviceCode = serviceCode;
    this.originalError = originalError;
  }
}

// ================================================================================================
// DATABASE ERRORS
// ================================================================================================

/**
 * Database operation error
 */
export class DatabaseError extends AppError {
  public readonly operation: string;
  public readonly table?: string;

  constructor(message: string, operation: string, table?: string) {
    super(message, 500, false); // Not operational - indicates system issue
    this.operation = operation;
    this.table = table;
  }
}

// ================================================================================================
// ERROR UTILITIES
// ================================================================================================

/**
 * Check if error is operational (expected) or programming error
 */
export function isOperationalError(error: Error): boolean {
  if (error instanceof AppError) {
    return error.isOperational;
  }
  return false;
}

/**
 * Extract error details for logging
 */
export function extractErrorDetails(error: Error): Record<string, any> {
  const details: Record<string, any> = {
    name: error.name,
    message: error.message,
    stack: error.stack,
  };

  if (error instanceof AppError) {
    details.httpCode = error.httpCode;
    details.isOperational = error.isOperational;
    details.timestamp = error.timestamp;
    details.path = error.path;
    details.method = error.method;
    details.userId = error.userId;

    // Add specific error type details
    if (error instanceof ValidationError) {
      details.field = error.field;
      details.value = error.value;
      details.validationRule = error.validationRule;
    } else if (error instanceof SubscriptionError) {
      details.subscriptionStatus = error.subscriptionStatus;
      details.requiredPlan = error.requiredPlan;
    } else if (error instanceof ContentAccessError) {
      details.contentId = error.contentId;
      details.reason = error.reason;
    } else if (error instanceof ExternalServiceError) {
      details.service = error.service;
      details.serviceCode = error.serviceCode;
    }
  }

  return details;
}

/**
 * Create user-friendly error message
 */
export function createUserFriendlyMessage(error: Error): string {
  if (error instanceof AppError) {
    // Return the message as-is for operational errors (they're already user-friendly)
    if (error.isOperational) {
      return error.message;
    }
  }

  // For programming errors or unknown errors, return generic message
  return 'An unexpected error occurred. Please try again later.';
}

/**
 * Error response format for API
 */
export interface ErrorResponse {
  error: {
    type: string;
    message: string;
    code: number;
    timestamp: string;
    path?: string;
    method?: string;
    details?: Record<string, any>;
  };
  success: false;
}

/**
 * Format error for API response
 */
export function formatErrorResponse(
  error: Error, 
  path?: string, 
  method?: string
): ErrorResponse {
  const isAppError = error instanceof AppError;
  
  return {
    error: {
      type: error.name,
      message: createUserFriendlyMessage(error),
      code: isAppError ? error.httpCode : 500,
      timestamp: isAppError ? error.timestamp : new Date().toISOString(),
      path: path || (isAppError ? error.path : undefined),
      method: method || (isAppError ? error.method : undefined),
      details: isAppError && process.env.NODE_ENV !== 'production' 
        ? extractErrorDetails(error) 
        : undefined,
    },
    success: false,
  };
}

/**
 * Common error messages
 */
export const ERROR_MESSAGES = {
  // Authentication
  INVALID_CREDENTIALS: 'Invalid email or password',
  TOKEN_EXPIRED: 'Token has expired',
  TOKEN_INVALID: 'Invalid token',
  ACCOUNT_SUSPENDED: 'Your account has been suspended',
  ACCOUNT_NOT_VERIFIED: 'Please verify your email address',
  
  // Authorization
  INSUFFICIENT_PERMISSIONS: 'You do not have permission to perform this action',
  ADMIN_REQUIRED: 'Administrator privileges required',
  
  // Subscription
  SUBSCRIPTION_REQUIRED: 'Active subscription required to access this content',
  SUBSCRIPTION_EXPIRED: 'Your subscription has expired',
  UPGRADE_REQUIRED: 'Please upgrade your subscription to access this feature',
  
  // Content
  CONTENT_NOT_FOUND: 'The requested content was not found',
  CONTENT_UNAVAILABLE: 'This content is not available in your region',
  CONTENT_MATURE: 'This content requires parental approval',
  
  // Streaming
  STREAMING_UNAVAILABLE: 'Streaming is currently unavailable',
  DEVICE_LIMIT_EXCEEDED: 'Maximum number of devices reached',
  BANDWIDTH_EXCEEDED: 'Bandwidth limit exceeded',
  
  // General
  SERVER_ERROR: 'Internal server error',
  VALIDATION_ERROR: 'Invalid input data',
  RESOURCE_NOT_FOUND: 'Resource not found',
  RESOURCE_EXISTS: 'Resource already exists',
} as const;
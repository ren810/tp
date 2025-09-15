/**
 * Comprehensive Logging System for Netflix-like Streaming Platform
 * 
 * This logger provides structured logging with multiple transports:
 * - Console logging for development
 * - Daily rotating files for production
 * - Separate files for errors and combined logs
 * - JSON formatting for better log parsing
 * 
 * Features:
 * - Different log levels (error, warn, info, debug)
 * - Automatic log rotation to prevent disk space issues
 * - Colorized console output for better readability
 * - Request correlation IDs for tracing
 * - Performance monitoring capabilities
 */

import winston from 'winston';
import DailyRotateFile from 'winston-daily-rotate-file';
import path from 'path';

/**
 * Custom log levels for our streaming platform
 * Each level has a specific purpose in monitoring the application
 */
const levels = {
  error: 0,    // System errors, exceptions, critical issues
  warn: 1,     // Warnings, deprecated features, potential issues
  info: 2,     // General information, user actions, system events
  http: 3,     // HTTP requests, API calls, external service calls
  debug: 4,    // Detailed debugging information, development info
};

/**
 * Color mapping for different log levels
 * Makes console output more readable during development
 */
const colors = {
  error: 'red',
  warn: 'yellow',
  info: 'green',
  http: 'magenta',
  debug: 'blue',
};

// Tell winston about our custom colors
winston.addColors(colors);

/**
 * Custom format for console output
 * Provides colorized, readable logs for development
 */
const consoleFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss:ms' }),
  winston.format.colorize({ all: true }),
  winston.format.printf(
    (info) => `${info.timestamp} [${info.level}]: ${info.message}`,
  ),
);

/**
 * Custom format for file output
 * Provides structured JSON logs for production parsing
 */
const fileFormat = winston.format.combine(
  winston.format.timestamp(),
  winston.format.errors({ stack: true }), // Include stack traces for errors
  winston.format.json(),
);

/**
 * Create logs directory if it doesn't exist
 */
const logsDir = path.join(process.cwd(), 'logs');

/**
 * Daily rotating file transport for all logs
 * Automatically creates new files daily and compresses old ones
 */
const dailyRotateFileTransport: DailyRotateFile = new DailyRotateFile({
  filename: path.join(logsDir, '%DATE%-combined.log'),
  datePattern: 'YYYY-MM-DD',
  zippedArchive: true,      // Compress old log files
  maxSize: '20m',           // Maximum size per file
  maxFiles: '14d',          // Keep logs for 14 days
  format: fileFormat,
});

/**
 * Daily rotating file transport for error logs only
 * Separate error logs for quick issue identification
 */
const dailyRotateFileErrorTransport: DailyRotateFile = new DailyRotateFile({
  level: 'error',
  filename: path.join(logsDir, '%DATE%-error.log'),
  datePattern: 'YYYY-MM-DD',
  zippedArchive: true,
  maxSize: '20m',
  maxFiles: '30d',          // Keep error logs longer
  format: fileFormat,
});

/**
 * Create the main logger instance
 */
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  levels,
  defaultMeta: { 
    service: 'netflix-backend',
    version: process.env.APP_VERSION || '1.0.0',
    environment: process.env.NODE_ENV || 'development',
  },
  transports: [
    // Console transport for development
    new winston.transports.Console({
      format: consoleFormat,
      level: process.env.NODE_ENV === 'production' ? 'warn' : 'debug',
    }),
    // Daily rotating file transports
    dailyRotateFileTransport,
    dailyRotateFileErrorTransport,
  ],
  // Handle uncaught exceptions and rejections
  exceptionHandlers: [
    new DailyRotateFile({
      filename: path.join(logsDir, 'exceptions-%DATE%.log'),
      datePattern: 'YYYY-MM-DD',
      maxFiles: '30d',
      format: fileFormat,
    }),
  ],
  rejectionHandlers: [
    new DailyRotateFile({
      filename: path.join(logsDir, 'rejections-%DATE%.log'),
      datePattern: 'YYYY-MM-DD', 
      maxFiles: '30d',
      format: fileFormat,
    }),
  ],
});

/**
 * Enhanced logging methods with additional context
 */
export class Logger {
  /**
   * Log error messages with optional error object and context
   */
  static error(message: string, error?: Error | unknown, context?: Record<string, any>): void {
    const logData: any = { message, ...context };
    
    if (error instanceof Error) {
      logData.error = {
        name: error.name,
        message: error.message,
        stack: error.stack,
      };
    } else if (error) {
      logData.error = error;
    }
    
    logger.error(logData);
  }

  /**
   * Log warning messages with optional context
   */
  static warn(message: string, context?: Record<string, any>): void {
    logger.warn({ message, ...context });
  }

  /**
   * Log info messages with optional context
   */
  static info(message: string, context?: Record<string, any>): void {
    logger.info({ message, ...context });
  }

  /**
   * Log HTTP requests and responses
   */
  static http(message: string, context?: Record<string, any>): void {
    logger.http({ message, ...context });
  }

  /**
   * Log debug information
   */
  static debug(message: string, context?: Record<string, any>): void {
    logger.debug({ message, ...context });
  }

  /**
   * Log user actions with user context
   */
  static userAction(
    userId: string, 
    action: string, 
    details?: Record<string, any>
  ): void {
    logger.info({
      message: `User action: ${action}`,
      userId,
      action,
      ...details,
      category: 'user_action',
    });
  }

  /**
   * Log content interactions (views, ratings, etc.)
   */
  static contentInteraction(
    userId: string,
    contentId: string,
    interaction: string,
    details?: Record<string, any>
  ): void {
    logger.info({
      message: `Content interaction: ${interaction}`,
      userId,
      contentId,
      interaction,
      ...details,
      category: 'content_interaction',
    });
  }

  /**
   * Log streaming events (play, pause, seek, etc.)
   */
  static streamingEvent(
    userId: string,
    contentId: string,
    event: string,
    details?: Record<string, any>
  ): void {
    logger.info({
      message: `Streaming event: ${event}`,
      userId,
      contentId,
      event,
      ...details,
      category: 'streaming',
    });
  }

  /**
   * Log payment and subscription events
   */
  static payment(
    userId: string,
    event: string,
    details?: Record<string, any>
  ): void {
    // Don't log sensitive payment information
    const sanitizedDetails = { ...details };
    delete sanitizedDetails.paymentMethod;
    delete sanitizedDetails.cardNumber;
    delete sanitizedDetails.cvv;

    logger.info({
      message: `Payment event: ${event}`,
      userId,
      event,
      ...sanitizedDetails,
      category: 'payment',
    });
  }

  /**
   * Log security events (failed logins, suspicious activity, etc.)
   */
  static security(
    event: string,
    details?: Record<string, any>
  ): void {
    logger.warn({
      message: `Security event: ${event}`,
      event,
      ...details,
      category: 'security',
    });
  }

  /**
   * Log performance metrics
   */
  static performance(
    operation: string,
    duration: number,
    details?: Record<string, any>
  ): void {
    logger.info({
      message: `Performance: ${operation} took ${duration}ms`,
      operation,
      duration,
      ...details,
      category: 'performance',
    });
  }

  /**
   * Log database operations
   */
  static database(
    operation: string,
    table: string,
    duration?: number,
    details?: Record<string, any>
  ): void {
    logger.debug({
      message: `Database: ${operation} on ${table}`,
      operation,
      table,
      duration,
      ...details,
      category: 'database',
    });
  }

  /**
   * Log external API calls
   */
  static externalApi(
    service: string,
    endpoint: string,
    method: string,
    statusCode?: number,
    duration?: number,
    details?: Record<string, any>
  ): void {
    logger.http({
      message: `External API: ${method} ${service}${endpoint}`,
      service,
      endpoint,
      method,
      statusCode,
      duration,
      ...details,
      category: 'external_api',
    });
  }
}

// Export the winston logger instance for direct use if needed
export { logger };

// Export default logger for convenience
export default Logger;
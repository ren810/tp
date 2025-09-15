/**
 * Rate Limiting Middleware for Netflix-like Streaming Platform
 * 
 * WHAT IS RATE LIMITING:
 * - Controls the number of requests a client can make within a time window
 * - Prevents abuse, DoS attacks, and resource exhaustion
 * - Ensures fair usage and protects system performance
 * - Different limits for different types of operations
 * - Role-based rate limiting for privileged users
 * 
 * RATE LIMITING STRATEGIES:
 * 1. Fixed Window: Simple time-based windows (requests per minute/hour)
 * 2. Sliding Window: More accurate, prevents burst attacks
 * 3. Token Bucket: Allows bursts but limits sustained rate
 * 4. Role-based: Different limits based on user roles
 * 5. IP-based: Limits based on IP address
 * 6. User-based: Limits based on authenticated user ID
 * 
 * HOW IT WORKS:
 * - Uses Redis for distributed rate limiting across servers
 * - Tracks request counts with expiring keys
 * - Returns 429 status when limits exceeded
 * - Includes retry-after headers for clients
 * - Supports whitelist for trusted IPs/users
 */

import { Request, Response, NextFunction } from 'express';
import { getRedisClient } from '../config/redis';
import Logger from '../utils/logger';
import { AuthenticatedRequest } from '../types/auth';

interface RateLimitOptions {
  windowMs: number; // Time window in milliseconds
  max: number; // Maximum requests per window
  message?: string; // Custom error message
  skipSuccessfulRequests?: boolean; // Don't count successful requests
  skipFailedRequests?: boolean; // Don't count failed requests
  keyGenerator?: (req: Request) => string; // Custom key generator
  onLimitReached?: (req: Request, res: Response) => void; // Callback when limit reached
  whitelist?: string[]; // IPs to skip rate limiting
  roleBasedLimits?: Record<string, number>; // Different limits per role
}

interface RateLimitInfo {
  totalHits: number;
  totalTime: number;
  resetTime: Date;
  remainingRequests: number;
}

/**
 * Create rate limiting middleware
 */
export function rateLimiter(options: RateLimitOptions) {
  const {
    windowMs,
    max,
    message = 'Too many requests, please try again later',
    skipSuccessfulRequests = false,
    skipFailedRequests = false,
    keyGenerator = (req: Request) => req.ip || 'unknown',
    onLimitReached,
    whitelist = [],
    roleBasedLimits = {}
  } = options;

  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const redis = getRedisClient();
      if (!redis) {
        Logger.warn('Redis not available, skipping rate limiting', {
          path: req.path,
          category: 'rate_limit_middleware'
        });
        return next();
      }

      // Check if IP is whitelisted
      const clientIP = req.ip || req.connection.remoteAddress || 'unknown';
      if (whitelist.includes(clientIP)) {
        Logger.debug('IP whitelisted, skipping rate limiting', {
          ip: clientIP,
          path: req.path,
          category: 'rate_limit_middleware'
        });
        return next();
      }

      // Generate rate limit key
      const key = keyGenerator(req);
      const rateLimitKey = `ratelimit:${key}:${req.route?.path || req.path}`;

      // Determine rate limit based on user role
      const authReq = req as AuthenticatedRequest;
      const userRole = authReq.user?.role;
      const effectiveLimit = (userRole && roleBasedLimits[userRole]) || max;

      Logger.debug('Rate limiting check', {
        key: rateLimitKey,
        limit: effectiveLimit,
        window: windowMs,
        userRole,
        category: 'rate_limit_middleware'
      });

      // Get current request count
      const currentCount = await redis.get(rateLimitKey);
      const requestCount = currentCount ? parseInt(currentCount, 10) : 0;

      // Calculate reset time
      const resetTime = new Date(Date.now() + windowMs);

      // Set rate limit headers
      res.set({
        'X-RateLimit-Limit': effectiveLimit.toString(),
        'X-RateLimit-Remaining': Math.max(0, effectiveLimit - requestCount - 1).toString(),
        'X-RateLimit-Reset': resetTime.getTime().toString(),
        'X-RateLimit-Window': windowMs.toString()
      });

      // Check if limit exceeded
      if (requestCount >= effectiveLimit) {
        Logger.warn('Rate limit exceeded', {
          key: rateLimitKey,
          requestCount,
          limit: effectiveLimit,
          ip: clientIP,
          userAgent: req.get('User-Agent'),
          path: req.path,
          category: 'rate_limit_middleware'
        });

        // Set retry-after header
        res.set('Retry-After', Math.ceil(windowMs / 1000).toString());

        // Call limit reached callback
        if (onLimitReached) {
          onLimitReached(req, res);
        }

        return res.status(429).json({
          success: false,
          error: message,
          code: 'RATE_LIMIT_EXCEEDED',
          retryAfter: Math.ceil(windowMs / 1000),
          limit: effectiveLimit,
          remaining: 0,
          resetTime: resetTime.toISOString()
        });
      }

      // Store original res.json to intercept response
      const originalJson = res.json;
      let responseIntercepted = false;

      res.json = function(data: any) {
        if (!responseIntercepted) {
          responseIntercepted = true;
          
          // Check if we should count this request
          const shouldCount = !((skipSuccessfulRequests && res.statusCode < 400) ||
                               (skipFailedRequests && res.statusCode >= 400));

          if (shouldCount) {
            // Increment counter asynchronously
            incrementCounter(redis, rateLimitKey, windowMs).catch(error => {
              Logger.error('Failed to increment rate limit counter', error, {
                key: rateLimitKey,
                category: 'rate_limit_middleware'
              });
            });
          }
        }
        
        return originalJson.call(this, data);
      };

      next();

    } catch (error) {
      Logger.error('Rate limiting middleware error', error, {
        path: req.path,
        category: 'rate_limit_middleware'
      });
      
      // Continue without rate limiting on error
      next();
    }
  };
}

/**
 * Increment rate limit counter
 */
async function incrementCounter(redis: any, key: string, windowMs: number): Promise<void> {
  try {
    const pipeline = redis.pipeline();
    pipeline.incr(key);
    pipeline.expire(key, Math.ceil(windowMs / 1000));
    await pipeline.exec();
  } catch (error) {
    Logger.error('Failed to increment rate limit counter', error, {
      key,
      category: 'rate_limit_middleware'
    });
    throw error;
  }
}

/**
 * Get rate limit info for a key
 */
export async function getRateLimitInfo(key: string, windowMs: number, max: number): Promise<RateLimitInfo> {
  try {
    const redis = getRedisClient();
    if (!redis) {
      throw new Error('Redis not available');
    }

    const currentCount = await redis.get(`ratelimit:${key}`);
    const requestCount = currentCount ? parseInt(currentCount, 10) : 0;
    const resetTime = new Date(Date.now() + windowMs);

    return {
      totalHits: requestCount,
      totalTime: windowMs,
      resetTime,
      remainingRequests: Math.max(0, max - requestCount)
    };
  } catch (error) {
    Logger.error('Failed to get rate limit info', error, {
      key,
      category: 'rate_limit_middleware'
    });
    throw error;
  }
}

/**
 * Clear rate limit for a key (admin function)
 */
export async function clearRateLimit(key: string): Promise<void> {
  try {
    const redis = getRedisClient();
    if (!redis) {
      throw new Error('Redis not available');
    }

    await redis.del(`ratelimit:${key}`);
    
    Logger.info('Rate limit cleared', {
      key,
      category: 'rate_limit_middleware'
    });
  } catch (error) {
    Logger.error('Failed to clear rate limit', error, {
      key,
      category: 'rate_limit_middleware'
    });
    throw error;
  }
}

/**
 * Predefined rate limiters for different endpoint types
 */

// General API rate limiting
export const generalRateLimit = rateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // 1000 requests per 15 minutes
  message: 'Too many requests from this IP, please try again later'
});

// Authentication endpoints (login, register, etc.)
export const authRateLimit = rateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // 10 attempts per 15 minutes
  message: 'Too many authentication attempts, please try again later',
  skipSuccessfulRequests: true, // Only count failed attempts
  onLimitReached: (req, res) => {
    Logger.warn('Authentication rate limit exceeded', {
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      path: req.path,
      category: 'auth_rate_limit'
    });
  }
});

// Password reset rate limiting
export const passwordResetRateLimit = rateLimiter({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5, // 5 attempts per hour
  message: 'Too many password reset attempts, please try again later'
});

// Content streaming rate limiting
export const streamingRateLimit = rateLimiter({
  windowMs: 60 * 1000, // 1 minute
  max: 100, // 100 requests per minute
  message: 'Too many streaming requests, please try again later',
  roleBasedLimits: {
    'PREMIUM': 200, // Premium users get higher limits
    'ADMIN': 500, // Admins get very high limits
    'CONTENT_MANAGER': 300
  }
});

// Search API rate limiting
export const searchRateLimit = rateLimiter({
  windowMs: 60 * 1000, // 1 minute
  max: 60, // 60 searches per minute
  message: 'Too many search requests, please try again later'
});

// File upload rate limiting
export const uploadRateLimit = rateLimiter({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 20, // 20 uploads per hour
  message: 'Too many upload requests, please try again later',
  roleBasedLimits: {
    'CONTENT_MANAGER': 100, // Content managers get higher limits
    'ADMIN': 200
  }
});

// Admin operations rate limiting
export const adminRateLimit = rateLimiter({
  windowMs: 60 * 1000, // 1 minute
  max: 120, // 120 requests per minute
  message: 'Too many admin requests, please try again later',
  keyGenerator: (req) => {
    // Use user ID for authenticated admin requests
    const authReq = req as AuthenticatedRequest;
    return authReq.user?.id || req.ip || 'unknown';
  }
});

// Social features rate limiting
export const socialRateLimit = rateLimiter({
  windowMs: 60 * 1000, // 1 minute
  max: 30, // 30 social actions per minute
  message: 'Too many social interactions, please try again later',
  keyGenerator: (req) => {
    // Use user ID for authenticated social requests
    const authReq = req as AuthenticatedRequest;
    return authReq.user?.id || req.ip || 'unknown';
  }
});

// Recommendation API rate limiting
export const recommendationRateLimit = rateLimiter({
  windowMs: 60 * 1000, // 1 minute
  max: 30, // 30 recommendation requests per minute
  message: 'Too many recommendation requests, please try again later',
  keyGenerator: (req) => {
    const authReq = req as AuthenticatedRequest;
    return authReq.user?.id || req.ip || 'unknown';
  }
});

/**
 * Distributed rate limiting with Redis
 * 
 * ADVANTAGES:
 * - Works across multiple server instances
 * - Persistent across server restarts
 * - High performance with Redis
 * - Flexible key generation strategies
 * - Role-based rate limiting support
 * 
 * SECURITY FEATURES:
 * - IP-based limiting for anonymous users
 * - User-based limiting for authenticated users
 * - Whitelist support for trusted sources
 * - Different limits for different user roles
 * - Comprehensive logging and monitoring
 * 
 * PERFORMANCE CONSIDERATIONS:
 * - Uses Redis pipeline for atomic operations
 * - Minimal memory footprint with expiring keys
 * - Non-blocking operations with async/await
 * - Graceful degradation when Redis unavailable
 * - Efficient key naming for better Redis performance
 */
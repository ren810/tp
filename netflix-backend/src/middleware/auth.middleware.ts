/**
 * Authentication Middleware for Netflix-like Streaming Platform
 * 
 * WHY WE NEED MIDDLEWARE:
 * - Check if user is logged in before allowing access to protected routes
 * - Extract user information from JWT token and add it to request
 * - Handle authentication errors gracefully
 * - Protect sensitive endpoints from unauthorized access
 * 
 * HOW MIDDLEWARE WORKS:
 * - Middleware runs BEFORE your route handler
 * - It checks the request and can modify it or stop it
 * - If authentication passes, request continues to route handler
 * - If authentication fails, error response is sent immediately
 * 
 * EXPRESS MIDDLEWARE PATTERN:
 * - Takes (req, res, next) parameters
 * - Modifies req or res objects
 * - Calls next() to continue to next middleware/route
 * - Or sends response to stop the chain
 */

import { Request, Response, NextFunction } from 'express';
import { AuthService } from '../services/auth.service';
import { db } from '../config/database';
import { getCache, setCache } from '../config/redis';
import Logger from '../utils/logger';
import { 
  AuthenticationError, 
  TokenError,
  formatErrorResponse 
} from '../utils/errors';
import { CustomRequest, JwtTokenPayload } from '../types/common.types';

// Create auth service instance
// WHY HERE: Middleware needs access to auth service to verify tokens
const authService = new AuthService(db);

/**
 * Main Authentication Middleware
 * 
 * PURPOSE:
 * - Verify JWT token from request headers
 * - Add user information to request object
 * - Allow request to continue if valid token
 * - Block request if invalid/missing token
 * 
 * HOW TO USE:
 * - Add this middleware to protected routes
 * - Example: router.get('/profile', authenticateToken, getProfile)
 * - User info will be available in req.user
 */
export async function authenticateToken(
  req: CustomRequest, 
  res: Response, 
  next: NextFunction
): Promise<void> {
  try {
    // STEP 1: Extract token from request headers
    // Common ways to send JWT token:
    // - Authorization header: "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
    // - Cookie (more secure for web apps)
    // - Query parameter (less secure, not recommended)
    
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1]; // Remove "Bearer " prefix
    
    if (!token) {
      Logger.warn('Authentication attempt without token', {
        path: req.path,
        method: req.method,
        ip: req.ip,
        category: 'auth_middleware'
      });
      
      throw new AuthenticationError('Access token is required');
    }

    // STEP 2: Check if user info is cached (performance optimization)
    // WHY CACHE: Avoid database lookup on every request
    // Cache key based on token to ensure different tokens get different cache entries
    const tokenHash = Buffer.from(token).toString('base64').substring(0, 10);
    const cacheKey = `auth:${tokenHash}`;
    
    let userInfo = await getCache<{
      userId: string;
      email: string;
      role: string;
      sessionId?: string;
      deviceId?: string;
    }>(cacheKey);

    if (!userInfo) {
      // STEP 3: Verify token if not in cache
      Logger.debug('Token not in cache, verifying with auth service', {
        tokenHash,
        category: 'auth_middleware'
      });

      // Use auth service to verify the JWT token
      const tokenPayload: JwtTokenPayload = await authService.verifyAccessToken(token);
      
      // STEP 4: Get fresh user data from database
      // WHY: Ensure user still exists and account is still active
      const user = await db.user.findUnique({
        where: { id: tokenPayload.userId },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          role: true,
          isActive: true,
          isSuspended: true,
          emailVerified: true
        }
      });

      if (!user) {
        Logger.warn('Token valid but user not found', {
          userId: tokenPayload.userId,
          category: 'auth_middleware'
        });
        throw new AuthenticationError('User not found');
      }

      // STEP 5: Check account status
      if (!user.isActive) {
        Logger.warn('Login attempt from deactivated account', {
          userId: user.id,
          email: user.email,
          category: 'auth_security'
        });
        throw new AuthenticationError('Account is deactivated');
      }

      if (user.isSuspended) {
        Logger.warn('Login attempt from suspended account', {
          userId: user.id,
          email: user.email,
          category: 'auth_security'
        });
        throw new AuthenticationError('Account is suspended');
      }

      // STEP 6: Create user info object and cache it
      userInfo = {
        userId: user.id,
        email: user.email,
        role: user.role,
        sessionId: tokenPayload.sessionId,
        deviceId: tokenPayload.deviceId
      };

      // Cache for 5 minutes to improve performance
      await setCache(cacheKey, userInfo, 300);

      Logger.debug('Token verified and cached', {
        userId: user.id,
        email: user.email,
        category: 'auth_middleware'
      });
    } else {
      Logger.debug('Using cached token verification', {
        userId: userInfo.userId,
        category: 'auth_middleware'
      });
    }

    // STEP 7: Add user information to request object
    // This makes user info available to all route handlers
    req.user = {
      id: userInfo.userId,
      email: userInfo.email,
      role: userInfo.role as any,
      deviceId: userInfo.deviceId,
      sessionId: userInfo.sessionId
    };

    // STEP 8: Add request metadata for logging
    req.requestId = `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    req.startTime = Date.now();

    // Log successful authentication
    Logger.debug('Request authenticated successfully', {
      userId: userInfo.userId,
      path: req.path,
      method: req.method,
      requestId: req.requestId,
      category: 'auth_middleware'
    });

    // Continue to next middleware or route handler
    next();

  } catch (error) {
    // Log authentication failure
    Logger.warn('Authentication failed', {
      error: error instanceof Error ? error.message : 'Unknown error',
      path: req.path,
      method: req.method,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      category: 'auth_middleware'
    });

    // Send error response
    const errorResponse = formatErrorResponse(error, req.path, req.method);
    res.status(errorResponse.error.code).json(errorResponse);
  }
}

/**
 * Optional Authentication Middleware
 * 
 * PURPOSE:
 * - Similar to authenticateToken but doesn't require authentication
 * - If token is provided and valid, adds user info to request
 * - If no token or invalid token, continues without user info
 * - Useful for routes that work for both logged-in and anonymous users
 * 
 * EXAMPLE USE CASE:
 * - Public content pages that show different info for logged-in users
 * - Search results that can be personalized if user is logged in
 */
export async function optionalAuth(
  req: CustomRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];

    // If no token provided, continue without authentication
    if (!token) {
      Logger.debug('No token provided for optional auth', {
        path: req.path,
        method: req.method,
        category: 'auth_middleware'
      });
      return next();
    }

    // Try to authenticate, but don't fail if it doesn't work
    try {
      const tokenPayload = await authService.verifyAccessToken(token);
      
      const user = await db.user.findUnique({
        where: { id: tokenPayload.userId },
        select: {
          id: true,
          email: true,
          role: true,
          isActive: true,
          isSuspended: true
        }
      });

      // Only add user info if user exists and account is active
      if (user && user.isActive && !user.isSuspended) {
        req.user = {
          id: user.id,
          email: user.email,
          role: user.role as any,
          deviceId: tokenPayload.deviceId,
          sessionId: tokenPayload.sessionId
        };

        Logger.debug('Optional auth successful', {
          userId: user.id,
          path: req.path,
          category: 'auth_middleware'
        });
      }
    } catch (error) {
      // Log but don't fail the request
      Logger.debug('Optional auth failed, continuing without user', {
        error: error instanceof Error ? error.message : 'Unknown error',
        path: req.path,
        category: 'auth_middleware'
      });
    }

    next();

  } catch (error) {
    // Even if optional auth fails completely, continue
    Logger.debug('Optional auth middleware error', {
      error: error instanceof Error ? error.message : 'Unknown error',
      path: req.path,
      category: 'auth_middleware'
    });
    next();
  }
}

/**
 * Role-based Authorization Middleware
 * 
 * PURPOSE:
 * - Check if authenticated user has required role
 * - Must be used AFTER authenticateToken middleware
 * - Allows different access levels (USER, ADMIN, etc.)
 * 
 * HOW TO USE:
 * - router.get('/admin', authenticateToken, requireRole(['ADMIN']), adminHandler)
 * - router.delete('/content', authenticateToken, requireRole(['ADMIN', 'CONTENT_MANAGER']), deleteContent)
 */
export function requireRole(allowedRoles: string[]) {
  return (req: CustomRequest, res: Response, next: NextFunction): void => {
    try {
      // Check if user is authenticated (should be done by authenticateToken middleware)
      if (!req.user) {
        Logger.error('requireRole middleware used without authentication', {
          path: req.path,
          method: req.method,
          category: 'auth_middleware'
        });
        throw new AuthenticationError('Authentication required');
      }

      // Check if user's role is in the allowed roles
      if (!allowedRoles.includes(req.user.role)) {
        Logger.warn('Insufficient permissions', {
          userId: req.user.id,
          userRole: req.user.role,
          requiredRoles: allowedRoles,
          path: req.path,
          method: req.method,
          category: 'auth_authorization'
        });
        
        const error = formatErrorResponse(
          new AuthenticationError('Insufficient permissions'), 
          req.path, 
          req.method
        );
        return res.status(403).json(error);
      }

      Logger.debug('Role authorization successful', {
        userId: req.user.id,
        userRole: req.user.role,
        path: req.path,
        category: 'auth_middleware'
      });

      next();

    } catch (error) {
      const errorResponse = formatErrorResponse(error, req.path, req.method);
      res.status(errorResponse.error.code).json(errorResponse);
    }
  };
}

/**
 * Admin-only Authorization Middleware
 * 
 * PURPOSE:
 * - Shortcut for admin-only routes
 * - Equivalent to requireRole(['ADMIN'])
 * 
 * HOW TO USE:
 * - router.get('/admin', authenticateToken, requireAdmin, adminHandler)
 */
export const requireAdmin = requireRole(['ADMIN']);

/**
 * Content Manager Authorization Middleware
 * 
 * PURPOSE:
 * - Allow both admins and content managers
 * - For content management routes
 * 
 * HOW TO USE:
 * - router.post('/content', authenticateToken, requireContentManager, createContent)
 */
export const requireContentManager = requireRole(['ADMIN', 'CONTENT_MANAGER']);

/**
 * Moderator Authorization Middleware
 * 
 * PURPOSE:
 * - Allow admins and moderators
 * - For content moderation routes
 */
export const requireModerator = requireRole(['ADMIN', 'MODERATOR']);

/**
 * Rate Limiting for Auth Routes
 * 
 * PURPOSE:
 * - Prevent brute force attacks on login
 * - Limit registration spam
 * - Protect sensitive auth endpoints
 * 
 * HOW IT WORKS:
 * - Track requests per IP address
 * - Block if too many requests in time window
 * - Different limits for different endpoints
 */
export function authRateLimit(maxAttempts: number = 5, windowMinutes: number = 15) {
  // Simple in-memory rate limiting (in production, use Redis)
  const attempts = new Map<string, { count: number; resetTime: number }>();

  return (req: Request, res: Response, next: NextFunction): void => {
    const clientIP = req.ip || req.connection.remoteAddress || 'unknown';
    const now = Date.now();
    const windowMs = windowMinutes * 60 * 1000;

    // Get or create attempt record for this IP
    let attemptRecord = attempts.get(clientIP);
    
    if (!attemptRecord || now > attemptRecord.resetTime) {
      // First attempt or window expired, reset counter
      attemptRecord = { 
        count: 1, 
        resetTime: now + windowMs 
      };
      attempts.set(clientIP, attemptRecord);
    } else {
      // Increment attempt count
      attemptRecord.count++;
    }

    // Check if limit exceeded
    if (attemptRecord.count > maxAttempts) {
      const resetIn = Math.ceil((attemptRecord.resetTime - now) / 1000 / 60);
      
      Logger.warn('Rate limit exceeded for auth endpoint', {
        clientIP,
        attempts: attemptRecord.count,
        maxAttempts,
        resetInMinutes: resetIn,
        path: req.path,
        category: 'auth_rate_limit'
      });

      return res.status(429).json({
        success: false,
        error: {
          type: 'RateLimitError',
          message: `Too many attempts. Try again in ${resetIn} minutes.`,
          code: 429,
          timestamp: new Date().toISOString()
        }
      });
    }

    // Log attempt
    Logger.debug('Auth rate limit check passed', {
      clientIP,
      attempts: attemptRecord.count,
      maxAttempts,
      path: req.path,
      category: 'auth_rate_limit'
    });

    next();
  };
}
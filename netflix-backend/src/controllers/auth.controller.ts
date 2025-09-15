/**
 * Authentication Controller for Netflix-like Streaming Platform
 * 
 * WHY WE NEED CONTROLLERS:
 * - Controllers handle HTTP requests and send responses
 * - They use services to do the actual work (separation of concerns)
 * - Controllers focus on request/response, services focus on business logic
 * - Makes the code more organized and testable
 * 
 * WHAT THIS CONTROLLER DOES:
 * - Handle user registration (sign up)
 * - Handle user login (sign in) 
 * - Handle user logout
 * - Handle token refresh
 * - Handle password reset
 * - Handle email verification
 * 
 * EXPRESS CONTROLLER PATTERN:
 * - Each function handles one type of HTTP request
 * - Functions receive (req, res) parameters
 * - Extract data from req.body, req.params, req.query
 * - Call service functions to do the work
 * - Send JSON response back to client
 */

import { Response } from 'express';
import { AuthService } from '../services/auth.service';
import { db } from '../config/database';
import Logger from '../utils/logger';
import { 
  validateData, 
  userRegistrationSchema, 
  userLoginSchema,
  passwordResetRequestSchema,
  passwordResetConfirmSchema
} from '../utils/validation';
import { CustomRequest } from '../types/common.types';

// Create auth service instance
const authService = new AuthService(db);

/**
 * User Registration Controller
 * 
 * PURPOSE:
 * - Allow new users to create accounts
 * - Validate registration data
 * - Send welcome/verification emails
 * 
 * ENDPOINT: POST /api/auth/register
 * 
 * REQUEST BODY:
 * {
 *   "email": "user@example.com",
 *   "password": "SecurePass123!",
 *   "firstName": "John",
 *   "lastName": "Doe",
 *   "dateOfBirth": "1990-01-01", // optional
 *   "country": "US" // optional
 * }
 * 
 * RESPONSE:
 * {
 *   "success": true,
 *   "message": "Registration successful",
 *   "data": {
 *     "id": "user_123",
 *     "email": "user@example.com",
 *     "firstName": "John",
 *     "lastName": "Doe",
 *     "emailVerified": false
 *   }
 * }
 */
export async function register(req: CustomRequest, res: Response): Promise<void> {
  try {
    Logger.info('Registration request received', {
      email: req.body.email,
      category: 'auth_controller'
    });

    // STEP 1: Validate request data
    // WHY VALIDATE: Ensure data is in correct format and meets requirements
    // This prevents bad data from reaching the database
    const validationResult = validateData(userRegistrationSchema, req.body);
    
    if (!validationResult.success) {
      Logger.warn('Registration validation failed', {
        email: req.body.email,
        errors: validationResult.errors,
        category: 'auth_controller'
      });
      
      res.status(400).json({
        success: false,
        message: 'Validation failed',
        error: {
          type: 'ValidationError',
          message: 'Invalid input data',
          details: validationResult.errors,
          code: 400,
          timestamp: new Date().toISOString()
        }
      });
      return;
    }

    // STEP 2: Use auth service to create user
    const userData = validationResult.data!;
    const newUser = await authService.register(userData);

    // STEP 3: Send success response
    Logger.info('User registered successfully', {
      userId: newUser.id,
      email: newUser.email,
      category: 'auth_controller'
    });

    res.status(201).json({
      success: true,
      message: 'Registration successful. Please check your email to verify your account.',
      data: {
        id: newUser.id,
        email: newUser.email,
        firstName: newUser.firstName,
        lastName: newUser.lastName,
        emailVerified: newUser.emailVerified,
        createdAt: newUser.createdAt
      },
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    Logger.error('Registration failed', error, {
      email: req.body?.email,
      category: 'auth_controller'
    });

    // Determine error status code
    let statusCode = 500;
    let message = 'Registration failed';

    if (error instanceof Error) {
      message = error.message;
      // Check if it's a known error type with specific status code
      if ('httpCode' in error) {
        statusCode = (error as any).httpCode;
      }
    }

    res.status(statusCode).json({
      success: false,
      message,
      error: {
        type: error instanceof Error ? error.constructor.name : 'UnknownError',
        message,
        code: statusCode,
        timestamp: new Date().toISOString()
      }
    });
  }
}

/**
 * User Login Controller
 * 
 * PURPOSE:
 * - Authenticate users with email and password
 * - Generate JWT tokens for session management
 * - Track device information for security
 * 
 * ENDPOINT: POST /api/auth/login
 * 
 * REQUEST BODY:
 * {
 *   "email": "user@example.com",
 *   "password": "SecurePass123!",
 *   "deviceInfo": { // optional
 *     "deviceName": "iPhone 12",
 *     "deviceType": "MOBILE",
 *     "userAgent": "Mozilla/5.0..."
 *   }
 * }
 * 
 * RESPONSE:
 * {
 *   "success": true,
 *   "message": "Login successful",
 *   "data": {
 *     "user": {...},
 *     "tokens": {
 *       "accessToken": "eyJ...",
 *       "refreshToken": "eyJ...",
 *       "expiresIn": 900
 *     },
 *     "session": {...}
 *   }
 * }
 */
export async function login(req: CustomRequest, res: Response): Promise<void> {
  try {
    Logger.info('Login request received', {
      email: req.body.email,
      deviceType: req.body.deviceInfo?.deviceType,
      category: 'auth_controller'
    });

    // STEP 1: Validate request data
    const validationResult = validateData(userLoginSchema, req.body);
    
    if (!validationResult.success) {
      Logger.warn('Login validation failed', {
        email: req.body.email,
        errors: validationResult.errors,
        category: 'auth_controller'
      });
      
      res.status(400).json({
        success: false,
        message: 'Validation failed',
        error: {
          type: 'ValidationError',
          message: 'Invalid input data',
          details: validationResult.errors,
          code: 400,
          timestamp: new Date().toISOString()
        }
      });
      return;
    }

    // STEP 2: Add IP address and User-Agent to device info
    const loginData = validationResult.data!;
    if (loginData.deviceInfo) {
      loginData.deviceInfo.userAgent = req.get('User-Agent') || loginData.deviceInfo.userAgent;
    }

    // STEP 3: Use auth service to login user
    const loginResult = await authService.login(loginData);

    // STEP 4: Send success response
    Logger.info('User logged in successfully', {
      userId: loginResult.user.id,
      email: loginResult.user.email,
      sessionId: loginResult.session.id,
      category: 'auth_controller'
    });

    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: loginResult,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    Logger.error('Login failed', error, {
      email: req.body?.email,
      category: 'auth_controller'
    });

    let statusCode = 500;
    let message = 'Login failed';

    if (error instanceof Error) {
      message = error.message;
      if ('httpCode' in error) {
        statusCode = (error as any).httpCode;
      }
    }

    res.status(statusCode).json({
      success: false,
      message,
      error: {
        type: error instanceof Error ? error.constructor.name : 'UnknownError',
        message,
        code: statusCode,
        timestamp: new Date().toISOString()
      }
    });
  }
}

/**
 * User Logout Controller
 * 
 * PURPOSE:
 * - End user session securely
 * - Invalidate tokens
 * - Clean up session data
 * 
 * ENDPOINT: POST /api/auth/logout
 * 
 * HEADERS:
 * Authorization: Bearer <access_token>
 * 
 * REQUEST BODY: (optional)
 * {
 *   "allDevices": false // logout from all devices or just current
 * }
 * 
 * RESPONSE:
 * {
 *   "success": true,
 *   "message": "Logged out successfully"
 * }
 */
export async function logout(req: CustomRequest, res: Response): Promise<void> {
  try {
    // User info should be available from auth middleware
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required',
        error: {
          type: 'AuthenticationError',
          message: 'Authentication required',
          code: 401,
          timestamp: new Date().toISOString()
        }
      });
      return;
    }

    Logger.info('Logout request received', {
      userId: req.user.id,
      sessionId: req.user.sessionId,
      allDevices: req.body.allDevices,
      category: 'auth_controller'
    });

    // STEP 1: Determine logout scope
    const allDevices = req.body.allDevices === true;
    const sessionId = allDevices ? undefined : req.user.sessionId;

    // STEP 2: Use auth service to logout
    const result = await authService.logout(req.user.id, sessionId);

    // STEP 3: Send success response
    Logger.info('User logged out successfully', {
      userId: req.user.id,
      sessionId: req.user.sessionId,
      allDevices,
      category: 'auth_controller'
    });

    res.status(200).json({
      success: true,
      message: allDevices ? 'Logged out from all devices' : 'Logged out successfully',
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    Logger.error('Logout failed', error, {
      userId: req.user?.id,
      category: 'auth_controller'
    });

    res.status(500).json({
      success: false,
      message: 'Logout failed',
      error: {
        type: error instanceof Error ? error.constructor.name : 'UnknownError',
        message: error instanceof Error ? error.message : 'Unknown error',
        code: 500,
        timestamp: new Date().toISOString()
      }
    });
  }
}

/**
 * Refresh Token Controller
 * 
 * PURPOSE:
 * - Get new access token using refresh token
 * - Extend user session without requiring login
 * - Maintain security with short-lived access tokens
 * 
 * ENDPOINT: POST /api/auth/refresh
 * 
 * REQUEST BODY:
 * {
 *   "refreshToken": "eyJ..."
 * }
 * 
 * RESPONSE:
 * {
 *   "success": true,
 *   "data": {
 *     "accessToken": "eyJ...",
 *     "refreshToken": "eyJ...",
 *     "expiresIn": 900,
 *     "user": {...}
 *   }
 * }
 */
export async function refreshToken(req: CustomRequest, res: Response): Promise<void> {
  try {
    const { refreshToken } = req.body;

    // STEP 1: Validate refresh token is provided
    if (!refreshToken) {
      Logger.warn('Refresh token request without token', {
        category: 'auth_controller'
      });
      
      res.status(400).json({
        success: false,
        message: 'Refresh token is required',
        error: {
          type: 'ValidationError',
          message: 'Refresh token is required',
          code: 400,
          timestamp: new Date().toISOString()
        }
      });
      return;
    }

    Logger.debug('Token refresh request received', {
      category: 'auth_controller'
    });

    // STEP 2: Use auth service to refresh token
    const result = await authService.refreshToken(refreshToken);

    // STEP 3: Send success response
    Logger.debug('Token refreshed successfully', {
      userId: result.user.id,
      category: 'auth_controller'
    });

    res.status(200).json({
      success: true,
      message: 'Token refreshed successfully',
      data: result,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    Logger.error('Token refresh failed', error, {
      category: 'auth_controller'
    });

    let statusCode = 500;
    let message = 'Token refresh failed';

    if (error instanceof Error) {
      message = error.message;
      if ('httpCode' in error) {
        statusCode = (error as any).httpCode;
      }
    }

    res.status(statusCode).json({
      success: false,
      message,
      error: {
        type: error instanceof Error ? error.constructor.name : 'UnknownError',
        message,
        code: statusCode,
        timestamp: new Date().toISOString()
      }
    });
  }
}

/**
 * Get Current User Controller
 * 
 * PURPOSE:
 * - Get current user's profile information
 * - Verify user is still authenticated
 * - Provide user data to frontend
 * 
 * ENDPOINT: GET /api/auth/me
 * 
 * HEADERS:
 * Authorization: Bearer <access_token>
 * 
 * RESPONSE:
 * {
 *   "success": true,
 *   "data": {
 *     "id": "user_123",
 *     "email": "user@example.com",
 *     "firstName": "John",
 *     "lastName": "Doe",
 *     "role": "USER",
 *     "profile": {...}
 *   }
 * }
 */
export async function getCurrentUser(req: CustomRequest, res: Response): Promise<void> {
  try {
    // User info should be available from auth middleware
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required',
        error: {
          type: 'AuthenticationError',
          message: 'Authentication required',
          code: 401,
          timestamp: new Date().toISOString()
        }
      });
      return;
    }

    Logger.debug('Get current user request', {
      userId: req.user.id,
      category: 'auth_controller'
    });

    // STEP 1: Get full user data from database
    const user = await db.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        emailVerified: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
        profile: {
          select: {
            avatar: true,
            bio: true,
            dateOfBirth: true,
            country: true,
            language: true,
            timezone: true,
            preferredGenres: true,
            contentRating: true,
            autoplayNext: true,
            autoplayPreviews: true,
            subtitleLanguage: true,
            audioLanguage: true,
            videoQuality: true,
            maturityLevel: true
          }
        }
      }
    });

    if (!user) {
      Logger.warn('Current user not found in database', {
        userId: req.user.id,
        category: 'auth_controller'
      });
      
      res.status(404).json({
        success: false,
        message: 'User not found',
        error: {
          type: 'NotFoundError',
          message: 'User not found',
          code: 404,
          timestamp: new Date().toISOString()
        }
      });
      return;
    }

    // STEP 2: Send user data response
    res.status(200).json({
      success: true,
      data: user,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    Logger.error('Get current user failed', error, {
      userId: req.user?.id,
      category: 'auth_controller'
    });

    res.status(500).json({
      success: false,
      message: 'Failed to get user information',
      error: {
        type: error instanceof Error ? error.constructor.name : 'UnknownError',
        message: error instanceof Error ? error.message : 'Unknown error',
        code: 500,
        timestamp: new Date().toISOString()
      }
    });
  }
}

/**
 * Get User Sessions Controller
 * 
 * PURPOSE:
 * - Show user all their active sessions/devices
 * - Security feature to detect unauthorized access
 * - Allow user to logout from specific devices
 * 
 * ENDPOINT: GET /api/auth/sessions
 * 
 * HEADERS:
 * Authorization: Bearer <access_token>
 * 
 * RESPONSE:
 * {
 *   "success": true,
 *   "data": [
 *     {
 *       "id": "session_123",
 *       "deviceName": "iPhone 12",
 *       "deviceType": "MOBILE",
 *       "lastActive": "2023-01-01T10:00:00Z",
 *       "createdAt": "2023-01-01T09:00:00Z",
 *       "current": false
 *     }
 *   ]
 * }
 */
export async function getUserSessions(req: CustomRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required',
        error: {
          type: 'AuthenticationError',
          message: 'Authentication required',
          code: 401,
          timestamp: new Date().toISOString()
        }
      });
      return;
    }

    Logger.debug('Get user sessions request', {
      userId: req.user.id,
      category: 'auth_controller'
    });

    // STEP 1: Use auth service to get sessions
    const sessions = await authService.getUserSessions(req.user.id);

    // STEP 2: Mark current session
    const sessionsWithCurrent = sessions.map(session => ({
      ...session,
      current: session.id === req.user!.sessionId
    }));

    // STEP 3: Send response
    res.status(200).json({
      success: true,
      data: sessionsWithCurrent,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    Logger.error('Get user sessions failed', error, {
      userId: req.user?.id,
      category: 'auth_controller'
    });

    res.status(500).json({
      success: false,
      message: 'Failed to get sessions',
      error: {
        type: error instanceof Error ? error.constructor.name : 'UnknownError',
        message: error instanceof Error ? error.message : 'Unknown error',
        code: 500,
        timestamp: new Date().toISOString()
      }
    });
  }
}

/**
 * Logout from Specific Session Controller
 * 
 * PURPOSE:
 * - Allow user to logout from a specific device/session
 * - Security feature for when device is lost/stolen
 * - Better session management
 * 
 * ENDPOINT: DELETE /api/auth/sessions/:sessionId
 * 
 * HEADERS:
 * Authorization: Bearer <access_token>
 * 
 * RESPONSE:
 * {
 *   "success": true,
 *   "message": "Logged out from device successfully"
 * }
 */
export async function logoutFromSession(req: CustomRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required',
        error: {
          type: 'AuthenticationError',
          message: 'Authentication required',
          code: 401,
          timestamp: new Date().toISOString()
        }
      });
      return;
    }

    const { sessionId } = req.params;

    if (!sessionId) {
      res.status(400).json({
        success: false,
        message: 'Session ID is required',
        error: {
          type: 'ValidationError',
          message: 'Session ID is required',
          code: 400,
          timestamp: new Date().toISOString()
        }
      });
      return;
    }

    Logger.info('Logout from session request', {
      userId: req.user.id,
      targetSessionId: sessionId,
      category: 'auth_controller'
    });

    // STEP 1: Use auth service to logout from specific session
    const result = await authService.logoutFromSession(req.user.id, sessionId);

    // STEP 2: Send success response
    res.status(200).json({
      success: true,
      message: result.message,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    Logger.error('Logout from session failed', error, {
      userId: req.user?.id,
      sessionId: req.params?.sessionId,
      category: 'auth_controller'
    });

    let statusCode = 500;
    let message = 'Failed to logout from session';

    if (error instanceof Error) {
      message = error.message;
      if ('httpCode' in error) {
        statusCode = (error as any).httpCode;
      }
    }

    res.status(statusCode).json({
      success: false,
      message,
      error: {
        type: error instanceof Error ? error.constructor.name : 'UnknownError',
        message,
        code: statusCode,
        timestamp: new Date().toISOString()
      }
    });
  }
}
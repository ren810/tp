/**
 * Authentication Routes for Netflix-like Streaming Platform
 * 
 * WHY WE NEED ROUTES:
 * - Routes define which URLs our API responds to
 * - They connect HTTP requests to controller functions
 * - Routes organize our API endpoints logically
 * - They apply middleware (auth, validation) to specific endpoints
 * 
 * EXPRESS ROUTER PATTERN:
 * - Create router instance with express.Router()
 * - Define routes with HTTP methods (GET, POST, PUT, DELETE)
 * - Add middleware functions before controller functions
 * - Export router to be used in main app
 * 
 * AUTHENTICATION ROUTES STRUCTURE:
 * - POST /register - Create new user account
 * - POST /login - Authenticate user and get tokens
 * - POST /logout - End user session
 * - POST /refresh - Get new access token
 * - GET /me - Get current user information
 * - GET /sessions - Get user's active sessions
 * - DELETE /sessions/:sessionId - Logout from specific session
 */

import { Router } from 'express';
import {
  register,
  login,
  logout,
  refreshToken,
  getCurrentUser,
  getUserSessions,
  logoutFromSession
} from '../controllers/auth.controller';
import { 
  authenticateToken, 
  authRateLimit 
} from '../middleware/auth.middleware';

// Create Express router instance
// WHY ROUTER: Allows us to group related routes together
// and apply common middleware to all routes in this file
const router = Router();

/**
 * User Registration Route
 * 
 * METHOD: POST
 * URL: /api/auth/register
 * 
 * PURPOSE:
 * - Allow new users to create accounts
 * - Apply rate limiting to prevent spam registrations
 * - No authentication required (public route)
 * 
 * MIDDLEWARE:
 * - authRateLimit(3, 15): Max 3 registration attempts per 15 minutes per IP
 *   WHY: Prevent automated account creation and spam
 * 
 * REQUEST BODY:
 * {
 *   "email": "user@example.com",
 *   "password": "SecurePassword123!",
 *   "firstName": "John",
 *   "lastName": "Doe",
 *   "dateOfBirth": "1990-01-01",
 *   "country": "US"
 * }
 * 
 * RESPONSE:
 * - 201: Registration successful
 * - 400: Validation error or email already exists
 * - 429: Too many registration attempts
 * - 500: Server error
 */
router.post('/register', 
  authRateLimit(3, 15), // Limit: 3 attempts per 15 minutes
  register
);

/**
 * User Login Route
 * 
 * METHOD: POST
 * URL: /api/auth/login
 * 
 * PURPOSE:
 * - Authenticate users with email/password
 * - Generate JWT access and refresh tokens
 * - Track device information for security
 * 
 * MIDDLEWARE:
 * - authRateLimit(5, 15): Max 5 login attempts per 15 minutes per IP
 *   WHY: Prevent brute force password attacks
 * 
 * REQUEST BODY:
 * {
 *   "email": "user@example.com",
 *   "password": "SecurePassword123!",
 *   "deviceInfo": {
 *     "deviceName": "iPhone 12",
 *     "deviceType": "MOBILE"
 *   }
 * }
 * 
 * RESPONSE:
 * - 200: Login successful with user data and tokens
 * - 400: Validation error
 * - 401: Invalid credentials or account suspended
 * - 429: Too many login attempts
 * - 500: Server error
 */
router.post('/login', 
  authRateLimit(5, 15), // Limit: 5 attempts per 15 minutes
  login
);

/**
 * User Logout Route
 * 
 * METHOD: POST
 * URL: /api/auth/logout
 * 
 * PURPOSE:
 * - End user session securely
 * - Invalidate current or all sessions
 * - Clean up tokens and cached data
 * 
 * MIDDLEWARE:
 * - authenticateToken: Verify user is logged in
 *   WHY: Only authenticated users can logout
 * 
 * HEADERS:
 * Authorization: Bearer <access_token>
 * 
 * REQUEST BODY: (optional)
 * {
 *   "allDevices": false
 * }
 * 
 * RESPONSE:
 * - 200: Logout successful
 * - 401: Invalid or missing token
 * - 500: Server error
 */
router.post('/logout', 
  authenticateToken, // Must be logged in to logout
  logout
);

/**
 * Token Refresh Route
 * 
 * METHOD: POST
 * URL: /api/auth/refresh
 * 
 * PURPOSE:
 * - Get new access token using refresh token
 * - Extend user session without re-login
 * - Maintain security with short-lived access tokens
 * 
 * MIDDLEWARE:
 * - authRateLimit(10, 5): Max 10 refresh attempts per 5 minutes per IP
 *   WHY: Prevent refresh token abuse while allowing normal usage
 * 
 * REQUEST BODY:
 * {
 *   "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
 * }
 * 
 * RESPONSE:
 * - 200: New tokens provided
 * - 400: Missing refresh token
 * - 401: Invalid or expired refresh token
 * - 429: Too many refresh attempts
 * - 500: Server error
 */
router.post('/refresh', 
  authRateLimit(10, 5), // Limit: 10 attempts per 5 minutes
  refreshToken
);

/**
 * Get Current User Route
 * 
 * METHOD: GET
 * URL: /api/auth/me
 * 
 * PURPOSE:
 * - Get authenticated user's profile information
 * - Verify user is still authenticated
 * - Provide user data to frontend for UI
 * 
 * MIDDLEWARE:
 * - authenticateToken: Verify JWT token and get user info
 *   WHY: Only authenticated users can access their own data
 * 
 * HEADERS:
 * Authorization: Bearer <access_token>
 * 
 * RESPONSE:
 * - 200: User data returned
 * - 401: Invalid or missing token
 * - 404: User not found (rare case)
 * - 500: Server error
 */
router.get('/me', 
  authenticateToken, // Must be logged in
  getCurrentUser
);

/**
 * Get User Sessions Route
 * 
 * METHOD: GET
 * URL: /api/auth/sessions
 * 
 * PURPOSE:
 * - Show user all their active sessions/devices
 * - Security feature to detect unauthorized access
 * - Allow user to manage their logged-in devices
 * 
 * MIDDLEWARE:
 * - authenticateToken: Verify user is logged in
 *   WHY: Users can only see their own sessions
 * 
 * HEADERS:
 * Authorization: Bearer <access_token>
 * 
 * RESPONSE:
 * - 200: Array of user's active sessions
 * - 401: Invalid or missing token
 * - 500: Server error
 */
router.get('/sessions', 
  authenticateToken, // Must be logged in
  getUserSessions
);

/**
 * Logout from Specific Session Route
 * 
 * METHOD: DELETE
 * URL: /api/auth/sessions/:sessionId
 * 
 * PURPOSE:
 * - Allow user to logout from a specific device/session
 * - Security feature for when device is lost/stolen
 * - Better session management and control
 * 
 * MIDDLEWARE:
 * - authenticateToken: Verify user is logged in
 *   WHY: Users can only logout their own sessions
 * 
 * HEADERS:
 * Authorization: Bearer <access_token>
 * 
 * URL PARAMETERS:
 * - sessionId: ID of the session to logout from
 * 
 * RESPONSE:
 * - 200: Successfully logged out from session
 * - 400: Invalid session ID
 * - 401: Invalid or missing token
 * - 404: Session not found or doesn't belong to user
 * - 500: Server error
 */
router.delete('/sessions/:sessionId', 
  authenticateToken, // Must be logged in
  logoutFromSession
);

/**
 * Route Documentation Summary
 * 
 * PUBLIC ROUTES (No authentication required):
 * - POST /register - Create new account
 * - POST /login - Login to existing account
 * - POST /refresh - Get new access token
 * 
 * PROTECTED ROUTES (Authentication required):
 * - POST /logout - End current session
 * - GET /me - Get current user info
 * - GET /sessions - List all user sessions
 * - DELETE /sessions/:sessionId - Logout specific session
 * 
 * RATE LIMITING:
 * - Registration: 3 attempts per 15 minutes (prevent spam)
 * - Login: 5 attempts per 15 minutes (prevent brute force)
 * - Token refresh: 10 attempts per 5 minutes (allow normal usage)
 * 
 * SECURITY FEATURES:
 * - JWT tokens with short expiry (15 minutes)
 * - Refresh tokens for seamless user experience
 * - Device tracking for security monitoring
 * - Session management across multiple devices
 * - Rate limiting on sensitive endpoints
 * - Comprehensive request logging
 */

// Export the router to be used in main app
export default router;
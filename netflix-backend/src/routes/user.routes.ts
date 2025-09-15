/**
 * User Routes for Netflix-like Streaming Platform
 * 
 * WHAT ARE ROUTES:
 * - Routes define the URL endpoints that clients can call
 * - They connect URLs to controller methods
 * - They define what HTTP methods are allowed (GET, POST, PUT, DELETE)
 * - They can include middleware for authentication, validation, etc.
 * 
 * URL STRUCTURE EXPLAINED:
 * - Base URL: /api/users
 * - Full examples: 
 *   - GET /api/users/profile (get current user's profile)
 *   - PUT /api/users/profile (update profile)
 *   - POST /api/users/favorites/movie-123 (add movie to favorites)
 *   - DELETE /api/users/favorites/movie-123 (remove from favorites)
 * 
 * HTTP METHODS USED:
 * - GET: Retrieve data (doesn't change anything)
 * - POST: Create new data
 * - PUT: Update existing data (replace entire record)
 * - PATCH: Update existing data (partial update)
 * - DELETE: Remove data
 * 
 * MIDDLEWARE EXPLAINED:
 * - Functions that run BEFORE the controller method
 * - Common middleware: authentication, rate limiting, validation
 * - Example: authenticateToken ensures user is logged in before accessing routes
 */

import { Router } from 'express';
import { UserController } from '../controllers/user.controller';
import { UserService } from '../services/user.service';
import { PrismaClient } from '@prisma/client';
import { authenticateToken } from '../middleware/auth';
import { userValidation, validateRequest } from '../utils/userValidation';
import { rateLimiter } from '../middleware/rateLimiter';

// Create router instance
const router = Router();

// Initialize dependencies
// Note: In a real app, you'd use dependency injection or a service container
const db = new PrismaClient();
const userService = new UserService(db);
const userController = new UserController(userService);

/**
 * MIDDLEWARE CHAIN EXPLANATION:
 * 
 * Every route can have multiple middleware functions that run in order:
 * 1. Rate limiter (prevent spam/abuse)
 * 2. Authentication (check if user is logged in)
 * 3. Validation (check if request data is valid)
 * 4. Controller method (the actual business logic)
 * 
 * If any middleware fails, the request stops there and returns an error
 */

// ==========================================
// USER PROFILE ROUTES
// ==========================================

/**
 * GET /api/users/profile
 * Get current user's profile information
 * 
 * MIDDLEWARE:
 * - rateLimiter.standard: Allow 100 requests per 15 minutes
 * - authenticateToken: Must be logged in
 * 
 * RESPONSE EXAMPLE:
 * {
 *   "success": true,
 *   "message": "Profile retrieved successfully",
 *   "data": {
 *     "id": "user-123",
 *     "email": "john@example.com",
 *     "firstName": "John",
 *     "lastName": "Doe",
 *     "profile": { ... },
 *     "stats": { ... }
 *   }
 * }
 */
router.get('/profile', 
  rateLimiter.standard, // Rate limiting
  authenticateToken,    // Must be authenticated
  userController.getProfile.bind(userController) // Bind is needed to preserve 'this' context
);

/**
 * PUT /api/users/profile
 * Update current user's profile
 * 
 * REQUEST BODY VALIDATION:
 * - firstName: optional string, 1-50 characters
 * - lastName: optional string, 1-50 characters
 * - bio: optional string, max 500 characters
 * - avatar: optional URL string
 * - dateOfBirth: optional ISO date string
 * - country: optional 2-letter country code
 * - language: optional language code
 * - timezone: optional timezone string
 */
router.put('/profile',
  rateLimiter.standard,
  authenticateToken,
  validateRequest(userValidation.updateProfile), // Validate request body
  userController.updateProfile.bind(userController)
);

// ==========================================
// USER PREFERENCES ROUTES
// ==========================================

/**
 * PUT /api/users/preferences
 * Update user's viewing preferences
 * 
 * WHAT ARE PREFERENCES:
 * - Settings that affect how content is displayed and played
 * - Video quality, autoplay settings, language preferences
 * - Content filtering (maturity level, genres)
 * - Privacy settings
 * 
 * REQUEST BODY EXAMPLE:
 * {
 *   "preferredGenres": ["Action", "Comedy"],
 *   "videoQuality": "1080p",
 *   "autoplayNext": true,
 *   "autoplayPreviews": false,
 *   "subtitleLanguage": "en",
 *   "audioLanguage": "original",
 *   "maturityLevel": "mature"
 * }
 */
router.put('/preferences',
  rateLimiter.standard,
  authenticateToken,
  validateRequest(userValidation.updatePreferences),
  userController.updatePreferences.bind(userController)
);

// ==========================================
// FAVORITES (MY LIST) ROUTES
// ==========================================

/**
 * GET /api/users/favorites
 * Get user's favorites list with pagination
 * 
 * QUERY PARAMETERS:
 * - page: Page number (default: 1)
 * - limit: Items per page (default: 20, max: 100)
 * 
 * EXAMPLE URLs:
 * - /api/users/favorites (get first 20 favorites)
 * - /api/users/favorites?page=2 (get next 20 favorites)
 * - /api/users/favorites?page=1&limit=10 (get first 10 favorites)
 */
router.get('/favorites',
  rateLimiter.standard,
  authenticateToken,
  userController.getFavorites.bind(userController)
);

/**
 * POST /api/users/favorites/:contentId
 * Add content to user's favorites
 * 
 * URL PARAMETER:
 * - contentId: The ID of the movie/show to add
 * 
 * EXAMPLE: POST /api/users/favorites/movie-123
 * 
 * RESPONSE: 201 Created if successful
 * ERRORS: 409 Conflict if already in favorites
 */
router.post('/favorites/:contentId',
  rateLimiter.standard,
  authenticateToken,
  userController.addToFavorites.bind(userController)
);

/**
 * DELETE /api/users/favorites/:contentId
 * Remove content from user's favorites
 * 
 * EXAMPLE: DELETE /api/users/favorites/movie-123
 * 
 * RESPONSE: 200 OK if successful
 * ERRORS: 404 Not Found if not in favorites
 */
router.delete('/favorites/:contentId',
  rateLimiter.standard,
  authenticateToken,
  userController.removeFromFavorites.bind(userController)
);

// ==========================================
// VIEWING PROGRESS ROUTES
// ==========================================

/**
 * POST /api/users/watch-progress
 * Update viewing progress for content
 * 
 * WHY THIS IS IMPORTANT:
 * - Allows users to resume where they left off
 * - Tracks viewing history for analytics
 * - Powers "Continue Watching" feature
 * - Helps with recommendations
 * 
 * REQUEST BODY:
 * {
 *   "contentId": "movie-123" OR "episodeId": "episode-456",
 *   "progress": 1800, // seconds watched
 *   "totalDuration": 5400 // total duration in seconds
 * }
 * 
 * RATE LIMITING:
 * - Uses relaxed rate limiting since this endpoint is called frequently
 * - During video playback, progress is updated every 30 seconds
 */
router.post('/watch-progress',
  rateLimiter.relaxed, // More lenient rate limiting for frequent updates
  authenticateToken,
  validateRequest(userValidation.watchProgress),
  userController.updateWatchProgress.bind(userController)
);

/**
 * GET /api/users/continue-watching
 * Get user's continue watching list
 * 
 * WHAT THIS RETURNS:
 * - Content user started but didn't finish (less than 90% watched)
 * - Sorted by most recently watched
 * - Includes progress percentage and time remaining
 * 
 * QUERY PARAMETERS:
 * - limit: Max items to return (default: 10, max: 50)
 */
router.get('/continue-watching',
  rateLimiter.standard,
  authenticateToken,
  userController.getContinueWatching.bind(userController)
);

// ==========================================
// USER STATISTICS ROUTES
// ==========================================

/**
 * GET /api/users/stats
 * Get user's viewing statistics and analytics
 * 
 * WHAT THIS RETURNS:
 * - Total watch time (in minutes)
 * - Favorite genres (top 5)
 * - Content type breakdown (movies vs shows)
 * - Account age and activity patterns
 * - Average session duration
 * 
 * USE CASES:
 * - User profile dashboard
 * - Recommendations algorithm
 * - User engagement analytics
 * - Personalized content discovery
 * 
 * CACHING:
 * - Results are cached for better performance
 * - Stats don't need to be real-time accurate
 */
router.get('/stats',
  rateLimiter.standard,
  authenticateToken,
  userController.getUserStats.bind(userController)
);

// ==========================================
// EXPORT ROUTER
// ==========================================

/**
 * Export the router to be used in the main app
 * 
 * HOW THIS CONNECTS TO THE APP:
 * 1. This router is imported in the main Express app
 * 2. It's mounted at /api/users
 * 3. So all these routes become /api/users/profile, /api/users/favorites, etc.
 * 
 * EXAMPLE USAGE IN MAIN APP:
 * app.use('/api/users', userRoutes);
 */
export default router;

/**
 * ROUTE SUMMARY FOR FRONTEND DEVELOPERS:
 * 
 * All routes require authentication (JWT token in Authorization header)
 * Base URL: /api/users
 * 
 * Profile Management:
 * - GET  /profile                     - Get user profile
 * - PUT  /profile                     - Update user profile
 * - PUT  /preferences                 - Update viewing preferences
 * 
 * Favorites (My List):
 * - GET    /favorites                 - Get favorites list
 * - POST   /favorites/:contentId      - Add to favorites
 * - DELETE /favorites/:contentId      - Remove from favorites
 * 
 * Viewing Progress:
 * - POST /watch-progress              - Update watch progress
 * - GET  /continue-watching           - Get continue watching list
 * 
 * Analytics:
 * - GET /stats                        - Get user statistics
 * 
 * All responses follow this format:
 * {
 *   "success": boolean,
 *   "message": string,
 *   "data": any,      // Only present on success
 *   "error": string,  // Only present on error
 *   "details": any    // Only present on validation errors
 * }
 */
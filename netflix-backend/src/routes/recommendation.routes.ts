/**
 * Recommendation Routes for Netflix-like Streaming Platform
 * 
 * ROUTE DEFINITIONS:
 * - Handles all HTTP routes for recommendation functionality
 * - Includes authentication, validation, and rate limiting
 * - Supports both authenticated and anonymous access where appropriate
 * - Implements caching for performance optimization
 * 
 * RECOMMENDATION ENDPOINTS:
 * 1. GET /recommendations - Get personalized recommendations (Auth Required)
 * 2. POST /recommendations/feedback - Record recommendation feedback (Auth Required) 
 * 3. GET /recommendations/trending - Get trending content (Public)
 * 4. GET /recommendations/similar/:contentId - Get similar content (Public)
 * 5. GET /recommendations/genres/:genre - Get genre-based recommendations (Public)
 * 6. GET /recommendations/stats - Get recommendation statistics (Admin/Manager)
 * 
 * RATE LIMITING:
 * - Personalized recommendations: 30 requests per minute
 * - Feedback recording: 60 requests per minute
 * - Public endpoints: 60 requests per minute
 * - Admin endpoints: 120 requests per minute
 */

import { Router } from 'express';
import { RecommendationController } from '../controllers/recommendation.controller';
import { RecommendationService } from '../services/recommendation.service';
import { authenticateToken, optionalAuth } from '../middleware/auth.middleware';
import { rateLimiter } from '../middleware/rateLimit.middleware';
import { validateContentAccess } from '../middleware/subscription.middleware';
import { PrismaClient } from '@prisma/client';
import Logger from '../utils/logger';

// Initialize services and controllers
const db = new PrismaClient();
const recommendationService = new RecommendationService(db);
const recommendationController = new RecommendationController(recommendationService);

const router = Router();

/**
 * ROUTE: GET /api/recommendations
 * PURPOSE: Get personalized recommendations for authenticated user
 * AUTH: Required - JWT token
 * RATE LIMIT: 30 requests per minute
 * 
 * HOW TO USE:
 * curl -H "Authorization: Bearer YOUR_JWT_TOKEN" \
 *      "http://localhost:3000/api/recommendations?limit=10&contentTypes=MOVIE,TV_SHOW"
 * 
 * QUERY PARAMETERS:
 * - limit: Number of recommendations (1-50, default: 20)
 * - contentTypes: Comma-separated content types (MOVIE, TV_SHOW, etc.)
 * - excludeWatched: Exclude already watched content (true/false, default: true)
 * - includeGenres: Comma-separated genres to include
 * - excludeGenres: Comma-separated genres to exclude  
 * - minRating: Minimum content rating (0-5, default: 0)
 * - diversityWeight: Weight for diversity algorithm (0-1, default: 0.3)
 * 
 * RESPONSE FORMAT:
 * {
 *   "success": true,
 *   "message": "Personalized recommendations retrieved successfully",
 *   "data": {
 *     "recommendations": [...],
 *     "metadata": { ... }
 *   }
 * }
 * 
 * ERROR HANDLING:
 * - 401: Authentication required
 * - 400: Invalid parameters
 * - 500: Server error
 */
router.get(
  '/',
  rateLimiter({
    windowMs: 60 * 1000, // 1 minute
    max: 30, // 30 requests per minute
    message: 'Too many recommendation requests, please try again later'
  }),
  authenticateToken,
  recommendationController.getPersonalizedRecommendations
);

/**
 * ROUTE: POST /api/recommendations/feedback
 * PURPOSE: Record user feedback on recommendations for learning
 * AUTH: Required - JWT token
 * RATE LIMIT: 60 requests per minute
 * 
 * HOW TO USE:
 * curl -X POST -H "Authorization: Bearer YOUR_JWT_TOKEN" \
 *      -H "Content-Type: application/json" \
 *      -d '{"contentId":"uuid","action":"like","recommendationSource":"content-based"}' \
 *      http://localhost:3000/api/recommendations/feedback
 * 
 * REQUEST BODY:
 * {
 *   "contentId": "uuid-of-content", // Required
 *   "action": "view|like|dislike|ignore|watch", // Required
 *   "recommendationSource": "content-based|collaborative|trending", // Optional
 *   "recommendationScore": 0.85 // Optional (0-1)
 * }
 * 
 * RESPONSE FORMAT:
 * {
 *   "success": true,
 *   "message": "Recommendation feedback recorded successfully",
 *   "data": { "userId": "...", "contentId": "...", "action": "...", "recordedAt": "..." }
 * }
 * 
 * ERROR HANDLING:
 * - 401: Authentication required
 * - 400: Invalid request body
 * - 500: Server error
 */
router.post(
  '/feedback',
  rateLimiter({
    windowMs: 60 * 1000, // 1 minute  
    max: 60, // 60 requests per minute
    message: 'Too many feedback requests, please try again later'
  }),
  authenticateToken,
  recommendationController.recordRecommendationFeedback
);

/**
 * ROUTE: GET /api/recommendations/trending
 * PURPOSE: Get trending content recommendations (public endpoint)
 * AUTH: Optional - better recommendations if authenticated
 * RATE LIMIT: 60 requests per minute
 * 
 * HOW TO USE:
 * curl "http://localhost:3000/api/recommendations/trending?limit=15&timeframe=weekly&genre=Action"
 * 
 * QUERY PARAMETERS:
 * - limit: Number of recommendations (1-50, default: 20)
 * - contentTypes: Comma-separated content types
 * - timeframe: daily|weekly|monthly (default: weekly)
 * - genre: Specific genre to filter by
 * 
 * RESPONSE FORMAT:
 * {
 *   "success": true,
 *   "message": "Trending recommendations retrieved successfully",
 *   "data": {
 *     "recommendations": [...],
 *     "metadata": { "timeframe": "weekly", "authenticated": false, ... }
 *   }
 * }
 * 
 * ERROR HANDLING:
 * - 400: Invalid parameters
 * - 500: Server error
 */
router.get(
  '/trending',
  rateLimiter({
    windowMs: 60 * 1000, // 1 minute
    max: 60, // 60 requests per minute  
    message: 'Too many trending requests, please try again later'
  }),
  optionalAuth, // Optional authentication for better personalization
  recommendationController.getTrendingRecommendations
);

/**
 * ROUTE: GET /api/recommendations/similar/:contentId
 * PURPOSE: Get content similar to a specific item (public endpoint)
 * AUTH: Optional - excludes watched content if authenticated
 * RATE LIMIT: 60 requests per minute
 * 
 * HOW TO USE:
 * curl "http://localhost:3000/api/recommendations/similar/uuid-content-id?limit=10"
 * 
 * PARAMETERS:
 * - contentId: UUID of the content to find similar items for
 * 
 * QUERY PARAMETERS:
 * - limit: Number of recommendations (1-30, default: 10)
 * - excludeWatched: Exclude watched content if authenticated (true/false)
 * 
 * RESPONSE FORMAT:
 * {
 *   "success": true,
 *   "message": "Similar content recommendations retrieved successfully",
 *   "data": {
 *     "recommendations": [...],
 *     "metadata": { "targetContentId": "uuid", ... }
 *   }
 * }
 * 
 * ERROR HANDLING:
 * - 400: Invalid contentId format
 * - 404: Content not found
 * - 500: Server error
 */
router.get(
  '/similar/:contentId',
  rateLimiter({
    windowMs: 60 * 1000, // 1 minute
    max: 60, // 60 requests per minute
    message: 'Too many similar content requests, please try again later'
  }),
  optionalAuth, // Optional authentication
  recommendationController.getSimilarContentRecommendations
);

/**
 * ROUTE: GET /api/recommendations/genres/:genre
 * PURPOSE: Get recommendations for a specific genre (public endpoint)
 * AUTH: Optional - better personalization if authenticated
 * RATE LIMIT: 60 requests per minute
 * 
 * HOW TO USE:
 * curl "http://localhost:3000/api/recommendations/genres/Action?limit=20&sortBy=rating"
 * 
 * PARAMETERS:
 * - genre: Name of the genre (e.g., Action, Drama, Comedy)
 * 
 * QUERY PARAMETERS:
 * - limit: Number of recommendations (1-50, default: 20)
 * - contentTypes: Comma-separated content types
 * - minRating: Minimum content rating (0-5, default: 0)
 * - sortBy: popular|recent|rating (default: popular)
 * 
 * RESPONSE FORMAT:
 * {
 *   "success": true,
 *   "message": "Recommendations for Action genre retrieved successfully",
 *   "data": {
 *     "recommendations": [...],
 *     "metadata": { "genre": "Action", "sortBy": "rating", ... }
 *   }
 * }
 * 
 * ERROR HANDLING:
 * - 400: Invalid genre or parameters
 * - 500: Server error
 */
router.get(
  '/genres/:genre',
  rateLimiter({
    windowMs: 60 * 1000, // 1 minute
    max: 60, // 60 requests per minute
    message: 'Too many genre requests, please try again later'
  }),
  optionalAuth, // Optional authentication
  recommendationController.getGenreRecommendations
);

/**
 * ROUTE: GET /api/recommendations/stats
 * PURPOSE: Get recommendation system statistics and analytics
 * AUTH: Required - Admin or Content Manager role only
 * RATE LIMIT: 120 requests per minute (higher limit for admin operations)
 * 
 * HOW TO USE:
 * curl -H "Authorization: Bearer ADMIN_JWT_TOKEN" \
 *      "http://localhost:3000/api/recommendations/stats?timeframe=monthly&userId=specific-user-id"
 * 
 * QUERY PARAMETERS:
 * - timeframe: daily|weekly|monthly (default: weekly)
 * - userId: Specific user stats (admin only, optional)
 * 
 * RESPONSE FORMAT:
 * {
 *   "success": true,
 *   "message": "Recommendation statistics retrieved successfully",
 *   "data": {
 *     "totalRecommendations": 12345,
 *     "successfulRecommendations": 8901,
 *     "feedbackCount": 2345,
 *     "averageEngagementRate": 0.72,
 *     "topRecommendationSources": [...],
 *     "genreDistribution": {...},
 *     "timeframe": "weekly",
 *     "generatedAt": "2023-12-14T10:30:00.000Z"
 *   }
 * }
 * 
 * PERMISSION REQUIREMENTS:
 * - User must have ADMIN or CONTENT_MANAGER role
 * - Only admins can view specific user statistics
 * 
 * ERROR HANDLING:
 * - 401: Authentication required
 * - 403: Insufficient permissions
 * - 400: Invalid parameters
 * - 500: Server error
 */
router.get(
  '/stats',
  rateLimiter({
    windowMs: 60 * 1000, // 1 minute
    max: 120, // 120 requests per minute (higher for admin operations)
    message: 'Too many stats requests, please try again later'
  }),
  authenticateToken, // Authentication required
  // Note: Permission checking is handled in the controller
  recommendationController.getRecommendationStats
);

// Add route logging middleware
router.use((req, res, next) => {
  Logger.debug('Recommendation route accessed', {
    method: req.method,
    path: req.path,
    query: req.query,
    userId: (req as any).user?.id || 'anonymous',
    category: 'recommendation_routes'
  });
  next();
});

// Error handling middleware specific to recommendation routes
router.use((error: any, req: any, res: any, next: any) => {
  Logger.error('Recommendation route error', error, {
    method: req.method,
    path: req.path,
    userId: req.user?.id || 'anonymous',
    category: 'recommendation_routes'
  });

  // Handle specific recommendation errors
  if (error.code === 'RECOMMENDATION_SERVICE_ERROR') {
    return res.status(503).json({
      success: false,
      error: 'Recommendation service temporarily unavailable',
      code: 'SERVICE_UNAVAILABLE',
      retryAfter: 60 // seconds
    });
  }

  if (error.code === 'CACHE_ERROR') {
    // Continue without cache but log the issue
    Logger.warn('Recommendation cache error, continuing without cache', {
      error: error.message,
      category: 'recommendation_routes'
    });
    next();
    return;
  }

  // Default error handling
  res.status(500).json({
    success: false,
    error: 'An unexpected error occurred in recommendation system',
    code: 'RECOMMENDATION_ERROR'
  });
});

/**
 * ROUTE USAGE EXAMPLES:
 * 
 * 1. GET PERSONALIZED RECOMMENDATIONS:
 * curl -H "Authorization: Bearer jwt_token" \
 *      "http://localhost:3000/api/recommendations?limit=10&excludeWatched=true"
 * 
 * 2. RECORD FEEDBACK:
 * curl -X POST -H "Authorization: Bearer jwt_token" \
 *      -H "Content-Type: application/json" \
 *      -d '{"contentId":"uuid","action":"like"}' \
 *      http://localhost:3000/api/recommendations/feedback
 * 
 * 3. GET TRENDING:
 * curl "http://localhost:3000/api/recommendations/trending?timeframe=weekly&limit=15"
 * 
 * 4. GET SIMILAR CONTENT:
 * curl "http://localhost:3000/api/recommendations/similar/content-uuid?limit=10"
 * 
 * 5. GET GENRE RECOMMENDATIONS:
 * curl "http://localhost:3000/api/recommendations/genres/Action?sortBy=rating&limit=20"
 * 
 * 6. GET ADMIN STATS:
 * curl -H "Authorization: Bearer admin_jwt_token" \
 *      "http://localhost:3000/api/recommendations/stats?timeframe=monthly"
 * 
 * CACHING STRATEGY:
 * - Personalized recommendations: 2 hours cache
 * - Trending content: 30 minutes cache
 * - Genre recommendations: 1 hour cache
 * - Similar content: 4 hours cache
 * - Statistics: 15 minutes cache
 * 
 * PERFORMANCE CONSIDERATIONS:
 * - Rate limiting prevents abuse
 * - Caching reduces database load
 * - Optional authentication allows public access while providing better experience for logged-in users
 * - Background recommendation pre-computation for active users
 * - Database query optimization with proper indexes
 * 
 * MONITORING & ANALYTICS:
 * - All routes are logged for monitoring
 * - Error tracking and alerting
 * - Performance metrics collection
 * - Recommendation effectiveness tracking
 * - User engagement analysis
 */

export default router;
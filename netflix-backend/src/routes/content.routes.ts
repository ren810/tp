/**
 * Content Routes for Netflix-like Streaming Platform
 * 
 * WHAT ARE CONTENT ROUTES:
 * - Define URL endpoints for content-related operations
 * - Connect HTTP methods to controller functions
 * - Include middleware for authentication, validation, and rate limiting
 * - Handle movies, TV shows, search, recommendations, and content discovery
 * 
 * URL STRUCTURE EXPLAINED:
 * - Base URL: /api/content
 * - Full examples:
 *   - GET /api/content/search?q=batman&type=MOVIE
 *   - GET /api/content/trending?timeframe=7d&limit=20
 *   - GET /api/content/recommendations (requires auth)
 *   - GET /api/content/featured?includeHero=true
 *   - GET /api/content/genre/Action?sortBy=rating
 * 
 * MIDDLEWARE CHAIN:
 * 1. Rate limiting (prevent abuse)
 * 2. Authentication (optional for some routes)
 * 3. Validation (check query parameters)
 * 4. Controller method (business logic)
 * 
 * AUTHENTICATION LEVELS:
 * - Public routes: Search, browse, trending, featured content
 * - Authenticated routes: Recommendations, personalized content
 * - Optional auth: Content details (enhanced with user data if logged in)
 */

import { Router } from 'express';
import { ContentController } from '../controllers/content.controller';
import { ContentService } from '../services/content.service';
import { PrismaClient } from '@prisma/client';
import { authenticateToken, optionalAuth } from '../middleware/auth.middleware';
import { contentValidation, validateQuery, validateParams } from '../utils/contentValidation';
import { rateLimiter } from '../middleware/rateLimiter';

// Create router instance
const router = Router();

// Initialize dependencies
const db = new PrismaClient();
const contentService = new ContentService(db);
const contentController = new ContentController(contentService);

/**
 * ROUTE ORGANIZATION:
 * Routes are organized by functionality:
 * 1. Content Discovery (search, browse, featured)
 * 2. Content Details (individual content pages)
 * 3. Personalized Content (recommendations, trending)
 * 4. Genre and Category Browsing
 * 5. Content Statistics and Analytics
 */

// ==========================================
// CONTENT DISCOVERY ROUTES
// ==========================================

/**
 * GET /api/content/search
 * Search content with advanced filtering
 * 
 * FEATURES:
 * - Text search across multiple fields
 * - Advanced filtering (type, genre, year, rating, language)
 * - Multiple sorting options
 * - Pagination for large result sets
 * 
 * QUERY PARAMETERS:
 * - q or query: Search text (optional)
 * - type: Content type filter
 * - genres: Comma-separated genres
 * - year: Release year
 * - rating: Content rating
 * - language: Content language
 * - sortBy: Sort field (relevance, popularity, rating, release_date, title)
 * - sortOrder: Sort direction (asc, desc)
 * - page: Page number
 * - limit: Items per page
 * 
 * EXAMPLES:
 * - /api/content/search?q=batman&type=MOVIE&sortBy=rating
 * - /api/content/search?genres=Action,Comedy&year=2023
 * 
 * AUTHENTICATION: Optional (enhanced results if authenticated)
 * RATE LIMITING: Standard (100 requests per 15 minutes)
 */
router.get('/search',
  rateLimiter.standard,
  optionalAuth, // Optional authentication for personalized results
  contentController.searchContent.bind(contentController)
);

/**
 * GET /api/content/browse
 * Browse all content with comprehensive filtering
 * 
 * FEATURES:
 * - Similar to search but without text query
 * - Filter by multiple criteria simultaneously
 * - Ideal for category pages and filtered browsing
 * 
 * QUERY PARAMETERS:
 * - type: Content type (MOVIE, TV_SHOW, etc.)
 * - genres: Comma-separated genre names
 * - year: Release year
 * - rating: Content rating
 * - language: Content language
 * - sortBy: Sort field
 * - sortOrder: Sort direction
 * - page: Page number
 * - limit: Items per page
 * 
 * EXAMPLES:
 * - /api/content/browse?type=MOVIE&sortBy=rating&sortOrder=desc
 * - /api/content/browse?genres=Horror,Thriller&year=2023
 * 
 * AUTHENTICATION: Optional
 * RATE LIMITING: Standard
 */
router.get('/browse',
  rateLimiter.standard,
  optionalAuth,
  contentController.browseContent.bind(contentController)
);

/**
 * GET /api/content/featured
 * Get featured content for homepage display
 * 
 * FEATURES:
 * - Hero content for main banner
 * - Featured collection of high-quality content
 * - Editor's picks and premium content
 * - Optimized for homepage performance
 * 
 * QUERY PARAMETERS:
 * - limit: Number of featured items (default: 10, max: 50)
 * - includeHero: Include hero content (default: true)
 * 
 * EXAMPLES:
 * - /api/content/featured?limit=15&includeHero=true
 * - /api/content/featured?includeHero=false (collection only)
 * 
 * AUTHENTICATION: None required
 * RATE LIMITING: Relaxed (cached heavily)
 */
router.get('/featured',
  rateLimiter.relaxed,
  contentController.getFeaturedContent.bind(contentController)
);

// ==========================================
// CONTENT DETAILS ROUTES
// ==========================================

/**
 * GET /api/content/:id
 * Get specific content details by ID
 * 
 * FEATURES:
 * - Complete content information
 * - Cast and crew details
 * - Seasons and episodes for TV shows
 * - User-specific data if authenticated (favorites, progress)
 * - Content ratings and reviews summary
 * 
 * URL PARAMETERS:
 * - id: Content ID (required)
 * 
 * QUERY PARAMETERS:
 * - includeUserData: Include user-specific data (default: true if auth'd)
 * 
 * EXAMPLES:
 * - /api/content/movie-12345
 * - /api/content/show-67890?includeUserData=true
 * 
 * AUTHENTICATION: Optional (enhanced data if authenticated)
 * RATE LIMITING: Standard
 */
router.get('/:id',
  rateLimiter.standard,
  optionalAuth, // Optional auth for user-specific data
  contentController.getContentById.bind(contentController)
);

// ==========================================
// PERSONALIZED CONTENT ROUTES
// ==========================================

/**
 * GET /api/content/recommendations
 * Get personalized content recommendations
 * 
 * FEATURES:
 * - AI-powered recommendations based on viewing history
 * - Content-based filtering (similar genres, cast)
 * - Collaborative filtering (similar user preferences)
 * - Diversity algorithm to avoid filter bubbles
 * - Trending boost for popular content
 * 
 * QUERY PARAMETERS:
 * - limit: Number of recommendations (default: 20, max: 50)
 * - type: Content type filter (optional)
 * - diversify: Enable diversity algorithm (default: true)
 * 
 * EXAMPLES:
 * - /api/content/recommendations?limit=15&diversify=true
 * - /api/content/recommendations?type=TV_SHOW&limit=10
 * 
 * AUTHENTICATION: Required (personalized for user)
 * RATE LIMITING: Standard
 */
router.get('/recommendations',
  rateLimiter.standard,
  authenticateToken, // Authentication required for personalization
  contentController.getRecommendations.bind(contentController)
);

/**
 * GET /api/content/trending
 * Get trending content based on recent activity
 * 
 * FEATURES:
 * - Algorithm based on views, ratings, favorites
 * - Weighted by recency (recent activity counts more)
 * - Content quality consideration (rating influence)
 * - Configurable timeframes
 * 
 * QUERY PARAMETERS:
 * - type: Content type filter (optional)
 * - timeframe: Time period (24h, 7d, 30d) - default: 7d
 * - limit: Number of results (default: 20, max: 100)
 * 
 * EXAMPLES:
 * - /api/content/trending?timeframe=24h&limit=10
 * - /api/content/trending?type=MOVIE&timeframe=7d
 * 
 * AUTHENTICATION: None required
 * RATE LIMITING: Relaxed (cached heavily)
 */
router.get('/trending',
  rateLimiter.relaxed,
  contentController.getTrendingContent.bind(contentController)
);

// ==========================================
// GENRE AND CATEGORY ROUTES
// ==========================================

/**
 * GET /api/content/genre/:genre
 * Browse content by specific genre
 * 
 * FEATURES:
 * - All content in specified genre
 * - Advanced sorting options
 * - Content type filtering within genre
 * - Pagination for large collections
 * 
 * URL PARAMETERS:
 * - genre: Genre name (required, case-insensitive)
 * 
 * QUERY PARAMETERS:
 * - type: Content type filter (optional)
 * - sortBy: Sort field (popularity, rating, release_date, title)
 * - sortOrder: Sort direction (asc, desc)
 * - page: Page number
 * - limit: Items per page
 * 
 * EXAMPLES:
 * - /api/content/genre/Action?sortBy=rating&sortOrder=desc
 * - /api/content/genre/Comedy?type=MOVIE&page=2
 * - /api/content/genre/Horror?sortBy=release_date&limit=15
 * 
 * AUTHENTICATION: None required
 * RATE LIMITING: Standard
 */
router.get('/genre/:genre',
  rateLimiter.standard,
  contentController.getContentByGenre.bind(contentController)
);

// ==========================================
// ANALYTICS AND STATISTICS ROUTES
// ==========================================

/**
 * GET /api/content/stats
 * Get content statistics and analytics
 * 
 * FEATURES:
 * - Platform-wide content statistics
 * - Popular genres and trends
 * - Content distribution analytics
 * - User engagement metrics (if authenticated)
 * 
 * QUERY PARAMETERS:
 * - dateFrom: Start date for statistics (optional)
 * - dateTo: End date for statistics (optional)
 * - groupBy: Group statistics by field (optional)
 * - includeUserStats: Include user-specific stats (default: false)
 * 
 * EXAMPLES:
 * - /api/content/stats
 * - /api/content/stats?groupBy=genre&includeUserStats=true
 * 
 * AUTHENTICATION: Optional (enhanced stats if authenticated)
 * RATE LIMITING: Relaxed (expensive queries, cached)
 */
router.get('/stats',
  rateLimiter.relaxed,
  optionalAuth,
  contentController.getContentStats.bind(contentController)
);

// ==========================================
// EXPORT ROUTER
// ==========================================

/**
 * Export the router to be used in the main app
 * 
 * HOW THIS CONNECTS TO THE APP:
 * 1. This router is imported in the main Express app
 * 2. It's mounted at /api/content
 * 3. All routes become /api/content/search, /api/content/trending, etc.
 * 
 * EXAMPLE USAGE IN MAIN APP:
 * app.use('/api/content', contentRoutes);
 */
export default router;

/**
 * ROUTE SUMMARY FOR FRONTEND DEVELOPERS:
 * 
 * Base URL: /api/content
 * 
 * Public Routes (No Authentication Required):
 * - GET  /search                     - Search content with filters
 * - GET  /browse                     - Browse content with filters  
 * - GET  /featured                   - Get featured content for homepage
 * - GET  /trending                   - Get trending content
 * - GET  /genre/:genre              - Browse content by genre
 * - GET  /stats                     - Get content statistics
 * - GET  /:id                       - Get content details by ID
 * 
 * Authenticated Routes (Requires Login):
 * - GET  /recommendations           - Get personalized recommendations
 * 
 * Optional Authentication (Enhanced if Logged In):
 * - GET  /search                    - Enhanced search results
 * - GET  /browse                    - Personalized browsing
 * - GET  /:id                       - User-specific data (favorites, progress)
 * - GET  /stats                     - Personal viewing statistics
 * 
 * Response Format:
 * All responses follow this structure:
 * {
 *   "success": boolean,
 *   "message": string,
 *   "data": any,         // Main response data
 *   "error": string,     // Only present on errors
 *   "details": any       // Only present on validation errors
 * }
 * 
 * Pagination Format (for paginated endpoints):
 * {
 *   "content": [...],    // Array of content items
 *   "pagination": {
 *     "page": number,
 *     "limit": number,
 *     "total": number,
 *     "totalPages": number,
 *     "hasNextPage": boolean,
 *     "hasPreviousPage": boolean
 *   }
 * }
 * 
 * Error Handling:
 * - 400: Bad Request (invalid parameters)
 * - 401: Unauthorized (authentication required)
 * - 404: Not Found (content not found)
 * - 429: Too Many Requests (rate limit exceeded)
 * - 500: Internal Server Error (server problem)
 */
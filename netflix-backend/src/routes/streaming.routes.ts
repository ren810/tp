/**
 * Streaming Routes for Netflix-like Streaming Platform
 * 
 * WHAT ARE STREAMING ROUTES:
 * - Define HTTP endpoints for video streaming functionality
 * - Handle streaming session management (start/stop/progress)
 * - Manage user viewing progress and analytics
 * - Provide streaming health checks and monitoring
 * 
 * URL STRUCTURE EXPLAINED:
 * - Base URL: /api/streaming
 * - Full examples:
 *   - POST /api/streaming/start (start streaming session)
 *   - PUT /api/streaming/progress (update viewing progress)
 *   - POST /api/streaming/end (end streaming session)
 *   - GET /api/streaming/sessions (get active sessions)
 *   - GET /api/streaming/analytics (get streaming analytics)
 * 
 * AUTHENTICATION REQUIREMENTS:
 * - All endpoints require authentication except health check
 * - Users can only manage their own streaming sessions
 * - Rate limiting to prevent abuse and ensure quality
 * 
 * MIDDLEWARE CHAIN:
 * 1. Rate limiting (prevent streaming abuse)
 * 2. Authentication (verify user identity)
 * 3. Validation (check request parameters)
 * 4. Controller method (handle business logic)
 */

import { Router } from 'express';
import { StreamingController } from '../controllers/streaming.controller';
import { StreamingService } from '../services/streaming.service';
import { PrismaClient } from '@prisma/client';
import { authenticateToken } from '../middleware/auth.middleware';
import { rateLimiter } from '../middleware/rateLimiter';

// Create router instance
const router = Router();

// Initialize dependencies
const db = new PrismaClient();
const streamingService = new StreamingService(db);
const streamingController = new StreamingController(streamingService);

/**
 * ROUTE ORGANIZATION:
 * Routes are organized by streaming functionality:
 * 1. Session Management (start, end, force end)
 * 2. Progress Tracking (update progress during playback)
 * 3. Session Information (active sessions, analytics)
 * 4. System Health (health checks, monitoring)
 */

// ==========================================
// SESSION MANAGEMENT ROUTES
// ==========================================

/**
 * POST /api/streaming/start
 * Start a new streaming session
 * 
 * FEATURES:
 * - Validates user access to content
 * - Checks content rating restrictions
 * - Creates secure streaming session
 * - Generates temporary streaming URL
 * - Returns session info and playback data
 * 
 * REQUEST BODY:
 * {
 *   "contentId": "movie-123",           // For movies (required if no episodeId)
 *   "episodeId": "episode-456",         // For TV episodes (required if no contentId)
 *   "quality": "1080p",                 // Video quality (optional, default: AUTO)
 *   "deviceInfo": {
 *     "deviceType": "WEB",              // Device type (required)
 *     "userAgent": "Mozilla/5.0...",    // Browser info (optional)
 *     "location": "New York, US"        // User location (optional)
 *   }
 * }
 * 
 * RESPONSE EXAMPLE:
 * {
 *   "success": true,
 *   "message": "Streaming session started successfully",
 *   "data": {
 *     "sessionId": "stream_1234567890_abc123",
 *     "streamingUrl": "https://stream.cdn.com/video/movie-123/1080p?token=...",
 *     "content": {
 *       "id": "movie-123",
 *       "title": "The Dark Knight",
 *       "type": "MOVIE",
 *       "duration": 152
 *     },
 *     "progress": {
 *       "currentTime": 0,
 *       "totalDuration": 9120,
 *       "percentage": 0
 *     },
 *     "quality": "1080p",
 *     "sessionStartTime": "2024-01-15T10:30:00.000Z"
 *   }
 * }
 * 
 * AUTHENTICATION: Required
 * RATE LIMITING: Standard (to prevent session creation abuse)
 */
router.post('/start',
  rateLimiter.standard,
  authenticateToken,
  streamingController.startStreaming.bind(streamingController)
);

/**
 * POST /api/streaming/end
 * End a streaming session
 * 
 * FEATURES:
 * - Marks session as inactive
 * - Records final viewing progress
 * - Calculates session analytics
 * - Cleans up session resources
 * - Logs viewing statistics
 * 
 * REQUEST BODY:
 * {
 *   "sessionId": "stream_1234567890_abc123",  // Session to end (required)
 *   "finalTime": 3600,                        // Final position in seconds (optional)
 *   "totalDuration": 9120,                    // Total content duration (optional)
 *   "reason": "USER_STOPPED"                  // End reason (optional)
 * }
 * 
 * END REASONS:
 * - USER_STOPPED: User manually stopped playback
 * - COMPLETED: Content finished playing to the end
 * - ERROR: Streaming error or technical issue
 * - TIMEOUT: Session timed out due to inactivity
 * 
 * AUTHENTICATION: Required
 * RATE LIMITING: Standard
 */
router.post('/end',
  rateLimiter.standard,
  authenticateToken,
  streamingController.endStreaming.bind(streamingController)
);

/**
 * DELETE /api/streaming/session/:sessionId
 * Force end a specific streaming session
 * 
 * FEATURES:
 * - Allows ending streaming on other devices
 * - Useful for device management and security
 * - Prevents unauthorized streaming sessions
 * - Enforces concurrent streaming limits
 * 
 * URL PARAMETERS:
 * - sessionId: ID of the session to terminate
 * 
 * EXAMPLES:
 * - DELETE /api/streaming/session/stream_1234567890_abc123
 * 
 * USE CASES:
 * - "Sign out of all devices" functionality
 * - End streaming when device is stolen/lost
 * - Manage concurrent streaming limits
 * - Security incident response
 * 
 * AUTHENTICATION: Required (user can only end their own sessions)
 * RATE LIMITING: Standard
 */
router.delete('/session/:sessionId',
  rateLimiter.standard,
  authenticateToken,
  streamingController.forceEndSession.bind(streamingController)
);

// ==========================================
// PROGRESS TRACKING ROUTES
// ==========================================

/**
 * PUT /api/streaming/progress
 * Update viewing progress during streaming
 * 
 * FEATURES:
 * - Tracks current playback position
 * - Enables resume functionality
 * - Records viewing history for analytics
 * - Updates session activity timestamp
 * - Calculates completion percentage
 * 
 * REQUEST BODY:
 * {
 *   "sessionId": "stream_1234567890_abc123",  // Active session ID (required)
 *   "currentTime": 1800,                      // Current position in seconds (required)
 *   "totalDuration": 9120,                    // Total duration in seconds (required)
 *   "playbackRate": 1.0,                      // Playback speed (optional, default: 1.0)
 *   "quality": "1080p"                        // Current quality (optional)
 * }
 * 
 * RESPONSE EXAMPLE:
 * {
 *   "success": true,
 *   "message": "Progress updated successfully",
 *   "data": {
 *     "currentTime": 1800,
 *     "totalDuration": 9120,
 *     "percentage": 20,
 *     "remainingTime": 7320
 *   }
 * }
 * 
 * UPDATE FREQUENCY:
 * - Called every 30 seconds during active playback
 * - More frequent during seek operations
 * - Less frequent for audio-only content
 * 
 * AUTHENTICATION: Required
 * RATE LIMITING: Relaxed (frequent updates during streaming)
 */
router.put('/progress',
  rateLimiter.relaxed, // More lenient for frequent progress updates
  authenticateToken,
  streamingController.updateProgress.bind(streamingController)
);

// ==========================================
// SESSION INFORMATION ROUTES
// ==========================================

/**
 * GET /api/streaming/sessions
 * Get user's active streaming sessions
 * 
 * FEATURES:
 * - Lists all active streaming sessions
 * - Shows device and quality information
 * - Displays current progress for each session
 * - Provides last activity timestamps
 * - Enables device management functionality
 * 
 * RESPONSE EXAMPLE:
 * {
 *   "success": true,
 *   "message": "Active sessions retrieved successfully",
 *   "data": {
 *     "sessions": [
 *       {
 *         "sessionId": "stream_1234567890_abc123",
 *         "startTime": "2024-01-15T10:30:00.000Z",
 *         "lastActivity": "2024-01-15T11:00:00.000Z",
 *         "deviceType": "WEB",
 *         "quality": "1080p",
 *         "currentTime": 1800,
 *         "content": {
 *           "id": "movie-123",
 *           "title": "The Dark Knight",
 *           "type": "MOVIE",
 *           "posterUrl": "https://cdn.example.com/posters/movie-123.jpg"
 *         }
 *       }
 *     ],
 *     "totalActiveSessions": 1
 *   }
 * }
 * 
 * USE CASES:
 * - Show "Currently watching" across devices
 * - Device management dashboard
 * - Concurrent streaming limit enforcement
 * - Session security monitoring
 * 
 * AUTHENTICATION: Required
 * RATE LIMITING: Standard
 */
router.get('/sessions',
  rateLimiter.standard,
  authenticateToken,
  streamingController.getActiveSessions.bind(streamingController)
);

/**
 * GET /api/streaming/analytics
 * Get streaming analytics and statistics
 * 
 * FEATURES:
 * - Total streaming time and session counts
 * - Device usage distribution
 * - Video quality preferences
 * - Popular content analysis
 * - Viewing pattern insights
 * 
 * QUERY PARAMETERS:
 * - dateFrom: Start date for analytics (optional, ISO format)
 * - dateTo: End date for analytics (optional, ISO format)
 * - contentId: Analytics for specific content (optional)
 * - groupBy: Group data by time period (optional: hour/day/week/month)
 * 
 * EXAMPLES:
 * - GET /api/streaming/analytics
 * - GET /api/streaming/analytics?dateFrom=2024-01-01&dateTo=2024-01-31
 * - GET /api/streaming/analytics?contentId=movie-123&groupBy=day
 * 
 * RESPONSE EXAMPLE:
 * {
 *   "success": true,
 *   "message": "Streaming analytics retrieved successfully",
 *   "data": {
 *     "totalSessions": 45,
 *     "totalWatchTime": 162000,
 *     "averageSessionTime": 3600,
 *     "deviceDistribution": {
 *       "WEB": 20,
 *       "MOBILE": 15,
 *       "TV": 10
 *     },
 *     "qualityDistribution": {
 *       "1080p": 25,
 *       "720p": 15,
 *       "AUTO": 5
 *     },
 *     "popularContent": [
 *       {
 *         "contentId": "movie-123",
 *         "sessionCount": 10,
 *         "totalWatchTime": 36000
 *       }
 *     ]
 *   }
 * }
 * 
 * AUTHENTICATION: Required
 * RATE LIMITING: Relaxed (expensive queries, cached results)
 */
router.get('/analytics',
  rateLimiter.relaxed,
  authenticateToken,
  streamingController.getAnalytics.bind(streamingController)
);

// ==========================================
// SYSTEM HEALTH ROUTES
// ==========================================

/**
 * GET /api/streaming/health
 * Health check endpoint for streaming service
 * 
 * FEATURES:
 * - Service status and uptime
 * - Memory usage statistics
 * - Response time monitoring
 * - System resource utilization
 * - Database connection status
 * 
 * RESPONSE EXAMPLE:
 * {
 *   "success": true,
 *   "data": {
 *     "status": "healthy",
 *     "timestamp": "2024-01-15T12:00:00.000Z",
 *     "service": "streaming",
 *     "version": "1.0.0",
 *     "uptime": 86400,
 *     "memory": {
 *       "used": 256,
 *       "total": 512
 *     }
 *   }
 * }
 * 
 * USE CASES:
 * - Load balancer health checks
 * - Monitoring and alerting systems
 * - Service status dashboards
 * - Performance monitoring
 * - Troubleshooting and debugging
 * 
 * AUTHENTICATION: None (public endpoint)
 * RATE LIMITING: None (health checks should always work)
 */
router.get('/health',
  streamingController.healthCheck.bind(streamingController)
);

// ==========================================
// EXPORT ROUTER
// ==========================================

/**
 * Export the router to be used in the main app
 * 
 * HOW THIS CONNECTS TO THE APP:
 * 1. This router is imported in the main Express app
 * 2. It's mounted at /api/streaming
 * 3. All routes become /api/streaming/start, /api/streaming/progress, etc.
 * 
 * EXAMPLE USAGE IN MAIN APP:
 * app.use('/api/streaming', streamingRoutes);
 */
export default router;

/**
 * ROUTE SUMMARY FOR FRONTEND DEVELOPERS:
 * 
 * Base URL: /api/streaming
 * All routes require authentication except health check
 * 
 * Session Management:
 * - POST   /start                    - Start new streaming session
 * - POST   /end                      - End streaming session
 * - DELETE /session/:sessionId       - Force end specific session
 * 
 * Progress Tracking:
 * - PUT    /progress                 - Update viewing progress (frequent calls)
 * 
 * Information & Analytics:
 * - GET    /sessions                 - Get active streaming sessions
 * - GET    /analytics                - Get streaming analytics and stats
 * 
 * System Health:
 * - GET    /health                   - Health check (no auth required)
 * 
 * Request/Response Format:
 * All responses follow this structure:
 * {
 *   "success": boolean,
 *   "message": string,
 *   "data": any,         // Main response data
 *   "error": string      // Only present on errors
 * }
 * 
 * Error Handling:
 * - 400: Bad Request (invalid parameters/missing data)
 * - 401: Unauthorized (not authenticated)
 * - 403: Forbidden (session doesn't belong to user)
 * - 404: Not Found (session/content not found)
 * - 429: Too Many Requests (rate limit exceeded)
 * - 500: Internal Server Error (server problems)
 * 
 * Rate Limiting:
 * - Standard routes: 100 requests per 15 minutes
 * - Progress updates: 200 requests per 15 minutes (more frequent)
 * - Health check: No rate limiting
 * 
 * Security Features:
 * - All streaming URLs are temporary and expire
 * - Session tokens prevent unauthorized access
 * - User can only access their own sessions
 * - Device information is tracked for security
 * - Rate limiting prevents abuse
 * 
 * Integration Notes:
 * - Progress should be updated every 30 seconds during playback
 * - Always end sessions when user stops watching
 * - Handle network errors gracefully
 * - Cache session data locally for better UX
 * - Implement retry logic for progress updates
 */
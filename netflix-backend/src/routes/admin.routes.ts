/**
 * Admin Routes for Netflix-like Streaming Platform
 * 
 * ROUTE DEFINITIONS:
 * - Handles all HTTP routes for admin panel functionality
 * - Includes strict role-based authentication and authorization
 * - Implements rate limiting and audit logging
 * - Supports comprehensive platform administration
 * 
 * ADMIN ENDPOINTS:
 * 1. User Management - List, moderate, and manage users
 * 2. Content Management - Approve/reject content, manage metadata
 * 3. Analytics Dashboard - Platform metrics and insights
 * 4. System Monitoring - Health checks and performance monitoring
 * 5. Bulk Operations - Efficient mass operations
 * 6. Audit Logging - Track all admin actions
 * 7. Data Export - GDPR compliance features
 * 
 * SECURITY FEATURES:
 * - Role-based access control (Admin/Content Manager)
 * - Rate limiting for admin operations
 * - Comprehensive audit logging
 * - Input validation and sanitization
 * - IP whitelisting support (configurable)
 */

import { Router } from 'express';
import { AdminController } from '../controllers/admin.controller';
import { AdminService } from '../services/admin.service';
import { authenticateToken, requireRole } from '../middleware/auth.middleware';
import { rateLimiter } from '../middleware/rateLimit.middleware';
import { PrismaClient } from '@prisma/client';
import Logger from '../utils/logger';

// Initialize services and controllers
const db = new PrismaClient();
const adminService = new AdminService(db);
const adminController = new AdminController(adminService);

const router = Router();

// Apply authentication to all admin routes
router.use(authenticateToken);

/**
 * ROUTE: GET /api/admin/users
 * PURPOSE: Get list of all users with filtering and pagination
 * AUTH: Required - Admin or Content Manager role
 * RATE LIMIT: 120 requests per minute
 * 
 * HOW TO USE:
 * curl -H "Authorization: Bearer ADMIN_JWT_TOKEN" \
 *      "http://localhost:3000/api/admin/users?page=1&limit=25&status=active&role=USER"
 * 
 * QUERY PARAMETERS:
 * - page (optional): Page number (default: 1)
 * - limit (optional): Items per page (default: 25, max: 100)
 * - search (optional): Search by username, email, or display name
 * - status (optional): active | inactive | banned | pending
 * - subscriptionStatus (optional): active | inactive | expired | cancelled
 * - role (optional): USER | ADMIN | CONTENT_MANAGER
 * - sortBy (optional): created | lastLogin | username | subscriptionEnd
 * - sortOrder (optional): asc | desc
 * 
 * RESPONSE FORMAT:
 * {
 *   "success": true,
 *   "message": "Users retrieved successfully",
 *   "data": {
 *     "users": [...],
 *     "pagination": { ... }
 *   }
 * }
 * 
 * PERMISSION REQUIREMENTS:
 * - User must have ADMIN or CONTENT_MANAGER role
 * - Full user data access for platform management
 * 
 * ERROR HANDLING:
 * - 401: Authentication required
 * - 403: Insufficient permissions
 * - 400: Invalid parameters
 * - 500: Server error
 */
router.get(
  '/users',
  rateLimiter({
    windowMs: 60 * 1000, // 1 minute
    max: 120, // 120 requests per minute for admin operations
    message: 'Too many admin requests, please try again later'
  }),
  requireRole(['ADMIN', 'CONTENT_MANAGER']),
  adminController.getUsers
);

/**
 * ROUTE: POST /api/admin/users/:userId/moderate
 * PURPOSE: Moderate user (ban/unban)
 * AUTH: Required - Admin role only
 * RATE LIMIT: 60 requests per minute
 * 
 * HOW TO USE:
 * curl -X POST -H "Authorization: Bearer ADMIN_JWT_TOKEN" \
 *      -H "Content-Type: application/json" \
 *      -d '{"action":"ban","reason":"Violation of terms"}' \
 *      http://localhost:3000/api/admin/users/user-uuid/moderate
 * 
 * PARAMETERS:
 * - userId: UUID of the user to moderate
 * 
 * REQUEST BODY:
 * {
 *   "action": "ban|unban", // Required
 *   "reason": "Reason for moderation" // Optional
 * }
 * 
 * RESPONSE FORMAT:
 * {
 *   "success": true,
 *   "message": "User ban completed successfully",
 *   "data": {
 *     "user": { ... },
 *     "action": "ban",
 *     "actionAt": "2023-12-14T10:30:00.000Z"
 *   }
 * }
 * 
 * PERMISSION REQUIREMENTS:
 * - User must have ADMIN role (not Content Manager)
 * - Cannot ban other admin users
 * - All actions are logged in audit trail
 */
router.post(
  '/users/:userId/moderate',
  rateLimiter({
    windowMs: 60 * 1000, // 1 minute
    max: 60, // 60 requests per minute
    message: 'Too many user moderation requests, please try again later'
  }),
  requireRole(['ADMIN']),
  adminController.moderateUser
);

/**
 * ROUTE: GET /api/admin/content
 * PURPOSE: Get content management dashboard
 * AUTH: Required - Admin or Content Manager role
 * RATE LIMIT: 120 requests per minute
 * 
 * HOW TO USE:
 * curl -H "Authorization: Bearer ADMIN_JWT_TOKEN" \
 *      "http://localhost:3000/api/admin/content?status=pending&type=MOVIE&sortBy=created"
 * 
 * QUERY PARAMETERS:
 * - page (optional): Page number (default: 1)
 * - limit (optional): Items per page (default: 25, max: 100)
 * - status (optional): active | inactive | pending | rejected
 * - type (optional): MOVIE | TV_SHOW | DOCUMENTARY | etc.
 * - contentRating (optional): GENERAL | PARENTAL | RESTRICTED | etc.
 * - sortBy (optional): created | updated | title | views | rating
 * - sortOrder (optional): asc | desc
 * 
 * RESPONSE FORMAT:
 * {
 *   "success": true,
 *   "message": "Content dashboard retrieved successfully",
 *   "data": {
 *     "content": [...],
 *     "pagination": { ... }
 *   }
 * }
 */
router.get(
  '/content',
  rateLimiter({
    windowMs: 60 * 1000, // 1 minute
    max: 120, // 120 requests per minute
    message: 'Too many content requests, please try again later'
  }),
  requireRole(['ADMIN', 'CONTENT_MANAGER']),
  adminController.getContentDashboard
);

/**
 * ROUTE: POST /api/admin/content/:contentId/moderate
 * PURPOSE: Moderate content (approve/reject)
 * AUTH: Required - Admin or Content Manager role
 * RATE LIMIT: 60 requests per minute
 * 
 * HOW TO USE:
 * curl -X POST -H "Authorization: Bearer ADMIN_JWT_TOKEN" \
 *      -H "Content-Type: application/json" \
 *      -d '{"action":"approve","reason":"Quality content"}' \
 *      http://localhost:3000/api/admin/content/content-uuid/moderate
 * 
 * REQUEST BODY:
 * {
 *   "action": "approve|reject", // Required
 *   "reason": "Reason for decision" // Optional
 * }
 */
router.post(
  '/content/:contentId/moderate',
  rateLimiter({
    windowMs: 60 * 1000, // 1 minute
    max: 60, // 60 requests per minute
    message: 'Too many content moderation requests, please try again later'
  }),
  requireRole(['ADMIN', 'CONTENT_MANAGER']),
  adminController.moderateContent
);

/**
 * ROUTE: GET /api/admin/analytics
 * PURPOSE: Get comprehensive platform analytics
 * AUTH: Required - Admin or Content Manager role
 * RATE LIMIT: 60 requests per minute
 * 
 * HOW TO USE:
 * curl -H "Authorization: Bearer ADMIN_JWT_TOKEN" \
 *      "http://localhost:3000/api/admin/analytics?timeframe=month"
 * 
 * QUERY PARAMETERS:
 * - timeframe (optional): day | week | month | year (default: week)
 * 
 * RESPONSE FORMAT:
 * {
 *   "success": true,
 *   "message": "Analytics retrieved successfully",
 *   "data": {
 *     "timeframe": "week",
 *     "users": { "total": 1000, "active": 850, ... },
 *     "content": { "total": 500, "active": 480, ... },
 *     "subscriptions": { "total": 800, "active": 720, ... },
 *     "engagement": { ... },
 *     "topContent": [...],
 *     "recentActivities": [...]
 *   }
 * }
 * 
 * ANALYTICS INCLUDED:
 * - User statistics and growth metrics
 * - Content performance and categorization
 * - Subscription and revenue analytics
 * - Engagement and activity metrics
 * - Top performing content
 * - Recent admin activities
 */
router.get(
  '/analytics',
  rateLimiter({
    windowMs: 60 * 1000, // 1 minute
    max: 60, // 60 requests per minute
    message: 'Too many analytics requests, please try again later'
  }),
  requireRole(['ADMIN', 'CONTENT_MANAGER']),
  adminController.getDashboardAnalytics
);

/**
 * ROUTE: GET /api/admin/system/health
 * PURPOSE: Get system health and monitoring data
 * AUTH: Required - Admin role only
 * RATE LIMIT: 30 requests per minute
 * 
 * HOW TO USE:
 * curl -H "Authorization: Bearer ADMIN_JWT_TOKEN" \
 *      http://localhost:3000/api/admin/system/health
 * 
 * RESPONSE FORMAT:
 * {
 *   "success": true,
 *   "message": "System health retrieved successfully",
 *   "data": {
 *     "status": "healthy",
 *     "timestamp": "2023-12-14T10:30:00.000Z",
 *     "database": { "status": "healthy", "responseTime": "15ms", ... },
 *     "cache": { "status": "healthy", "hitRate": "95%", ... },
 *     "errors": { ... },
 *     "performance": { ... },
 *     "resources": { ... }
 *   }
 * }
 * 
 * MONITORING INCLUDES:
 * - Database health and performance
 * - Cache system status and metrics
 * - Error statistics and tracking
 * - System resource utilization
 * - Performance metrics
 * - Service availability
 */
router.get(
  '/system/health',
  rateLimiter({
    windowMs: 60 * 1000, // 1 minute
    max: 30, // 30 requests per minute for system monitoring
    message: 'Too many system health requests, please try again later'
  }),
  requireRole(['ADMIN']),
  adminController.getSystemHealth
);

/**
 * ROUTE: POST /api/admin/users/bulk
 * PURPOSE: Perform bulk operations on multiple users
 * AUTH: Required - Admin role only
 * RATE LIMIT: 10 requests per minute (lower due to resource intensity)
 * 
 * HOW TO USE:
 * curl -X POST -H "Authorization: Bearer ADMIN_JWT_TOKEN" \
 *      -H "Content-Type: application/json" \
 *      -d '{"userIds":["uuid1","uuid2"],"operation":"ban","reason":"Spam accounts"}' \
 *      http://localhost:3000/api/admin/users/bulk
 * 
 * REQUEST BODY:
 * {
 *   "userIds": ["uuid1", "uuid2", ...], // Required - max 100 users
 *   "operation": "ban|unban|activate|deactivate", // Required
 *   "reason": "Reason for bulk operation" // Optional
 * }
 * 
 * RESPONSE FORMAT:
 * {
 *   "success": true,
 *   "message": "Bulk ban operation completed successfully",
 *   "data": {
 *     "operation": "ban",
 *     "affectedCount": 25,
 *     "users": [{ "id": "uuid", "username": "user1" }, ...]
 *   }
 * }
 * 
 * OPERATION LIMITS:
 * - Maximum 100 users per bulk operation
 * - Cannot perform operations on admin users (for ban/deactivate)
 * - All operations are logged with full audit trail
 */
router.post(
  '/users/bulk',
  rateLimiter({
    windowMs: 60 * 1000, // 1 minute
    max: 10, // 10 requests per minute (bulk operations are resource intensive)
    message: 'Too many bulk operation requests, please try again later'
  }),
  requireRole(['ADMIN']),
  adminController.bulkUserOperation
);

/**
 * ROUTE: GET /api/admin/users/:userId/export
 * PURPOSE: Export user data for GDPR compliance
 * AUTH: Required - Admin role only
 * RATE LIMIT: 20 requests per minute
 * 
 * HOW TO USE:
 * curl -H "Authorization: Bearer ADMIN_JWT_TOKEN" \
 *      http://localhost:3000/api/admin/users/user-uuid/export
 * 
 * RESPONSE FORMAT (202 Accepted):
 * {
 *   "success": true,
 *   "message": "User data export initiated",
 *   "data": {
 *     "userId": "user-uuid",
 *     "exportId": "export_1699960200000",
 *     "status": "processing",
 *     "estimatedCompletion": "2023-12-14T10:35:00.000Z",
 *     "downloadUrl": null
 *   }
 * }
 * 
 * GDPR COMPLIANCE:
 * - Exports all user data including personal info, preferences, activity
 * - Includes watch history, ratings, reviews, and social interactions
 * - Generates downloadable archive file
 * - Tracks export requests for audit purposes
 * - Automatic cleanup of export files after 30 days
 */
router.get(
  '/users/:userId/export',
  rateLimiter({
    windowMs: 60 * 1000, // 1 minute
    max: 20, // 20 requests per minute for data exports
    message: 'Too many export requests, please try again later'
  }),
  requireRole(['ADMIN']),
  adminController.exportUserData
);

/**
 * ROUTE: GET /api/admin/audit-logs
 * PURPOSE: Get admin action audit logs
 * AUTH: Required - Admin role only
 * RATE LIMIT: 60 requests per minute
 * 
 * HOW TO USE:
 * curl -H "Authorization: Bearer ADMIN_JWT_TOKEN" \
 *      "http://localhost:3000/api/admin/audit-logs?page=1&limit=50&action=BAN_USER"
 * 
 * QUERY PARAMETERS:
 * - page (optional): Page number (default: 1)
 * - limit (optional): Items per page (default: 50, max: 100)
 * - adminUserId (optional): Filter by specific admin user
 * - action (optional): Filter by action type
 * - targetType (optional): Filter by target type (USER, CONTENT, etc.)
 * - startDate (optional): Filter from date (ISO format)
 * - endDate (optional): Filter to date (ISO format)
 * 
 * AUDIT LOG FEATURES:
 * - Complete trail of all admin actions
 * - IP address and user agent tracking
 * - Timestamp and metadata for each action
 * - Filterable and searchable
 * - Immutable record keeping
 * - Compliance with audit requirements
 */
router.get(
  '/audit-logs',
  rateLimiter({
    windowMs: 60 * 1000, // 1 minute
    max: 60, // 60 requests per minute
    message: 'Too many audit log requests, please try again later'
  }),
  requireRole(['ADMIN']),
  adminController.getAuditLogs
);

// Add route-level logging middleware
router.use((req, res, next) => {
  Logger.debug('Admin route accessed', {
    method: req.method,
    path: req.path,
    query: req.query,
    adminId: (req as any).user?.id || 'unknown',
    role: (req as any).user?.role || 'unknown',
    category: 'admin_routes'
  });
  next();
});

// Error handling middleware specific to admin routes
router.use((error: any, req: any, res: any, next: any) => {
  Logger.error('Admin route error', error, {
    method: req.method,
    path: req.path,
    adminId: req.user?.id || 'unknown',
    role: req.user?.role || 'unknown',
    category: 'admin_routes'
  });

  // Handle specific admin errors
  if (error.code === 'ADMIN_SERVICE_ERROR') {
    return res.status(503).json({
      success: false,
      error: 'Admin service temporarily unavailable',
      code: 'SERVICE_UNAVAILABLE',
      retryAfter: 60 // seconds
    });
  }

  if (error.code === 'INSUFFICIENT_PERMISSIONS') {
    return res.status(403).json({
      success: false,
      error: 'Insufficient permissions for admin operation',
      code: 'FORBIDDEN',
      requiredRole: error.requiredRole || 'ADMIN'
    });
  }

  if (error.code === 'BULK_OPERATION_LIMIT') {
    return res.status(400).json({
      success: false,
      error: 'Bulk operation exceeds maximum allowed items',
      code: 'BULK_LIMIT_EXCEEDED',
      maxItems: 100
    });
  }

  // Default error handling
  res.status(500).json({
    success: false,
    error: 'An unexpected error occurred in admin system',
    code: 'ADMIN_ERROR'
  });
});

/**
 * ADMIN ROUTE USAGE EXAMPLES:
 * 
 * 1. GET USERS LIST:
 * curl -H "Authorization: Bearer admin_jwt_token" \
 *      "http://localhost:3000/api/admin/users?page=1&status=active&role=USER"
 * 
 * 2. BAN USER:
 * curl -X POST -H "Authorization: Bearer admin_jwt_token" \
 *      -H "Content-Type: application/json" \
 *      -d '{"action":"ban","reason":"Terms violation"}' \
 *      http://localhost:3000/api/admin/users/user-uuid/moderate
 * 
 * 3. GET CONTENT DASHBOARD:
 * curl -H "Authorization: Bearer admin_jwt_token" \
 *      "http://localhost:3000/api/admin/content?status=pending&limit=50"
 * 
 * 4. APPROVE CONTENT:
 * curl -X POST -H "Authorization: Bearer admin_jwt_token" \
 *      -H "Content-Type: application/json" \
 *      -d '{"action":"approve","reason":"High quality content"}' \
 *      http://localhost:3000/api/admin/content/content-uuid/moderate
 * 
 * 5. GET ANALYTICS:
 * curl -H "Authorization: Bearer admin_jwt_token" \
 *      "http://localhost:3000/api/admin/analytics?timeframe=month"
 * 
 * 6. CHECK SYSTEM HEALTH:
 * curl -H "Authorization: Bearer admin_jwt_token" \
 *      http://localhost:3000/api/admin/system/health
 * 
 * 7. BULK USER OPERATION:
 * curl -X POST -H "Authorization: Bearer admin_jwt_token" \
 *      -H "Content-Type: application/json" \
 *      -d '{"userIds":["uuid1","uuid2"],"operation":"deactivate","reason":"Inactive accounts"}' \
 *      http://localhost:3000/api/admin/users/bulk
 * 
 * 8. EXPORT USER DATA:
 * curl -H "Authorization: Bearer admin_jwt_token" \
 *      http://localhost:3000/api/admin/users/user-uuid/export
 * 
 * 9. VIEW AUDIT LOGS:
 * curl -H "Authorization: Bearer admin_jwt_token" \
 *      "http://localhost:3000/api/admin/audit-logs?action=BAN_USER&limit=20"
 * 
 * SECURITY CONSIDERATIONS:
 * - All admin routes require authentication
 * - Role-based access control enforced at route level
 * - Rate limiting prevents abuse of admin endpoints
 * - Comprehensive audit logging for compliance
 * - IP whitelisting can be configured for additional security
 * - Sensitive operations require admin role (not just content manager)
 * 
 * MONITORING & ALERTING:
 * - All admin actions are logged and monitored
 * - Unusual activity patterns trigger alerts
 * - Performance metrics tracked for admin operations
 * - Error rates monitored for system health
 * - Audit trail maintained for compliance requirements
 */

export default router;
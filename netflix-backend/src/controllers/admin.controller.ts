/**
 * Admin Controller for Netflix-like Streaming Platform
 * 
 * CONTROLLER RESPONSIBILITIES:
 * - Handle HTTP requests for admin panel endpoints
 * - Validate admin permissions and request parameters
 * - Call admin service methods for business logic
 * - Format and return admin API responses
 * - Handle errors and provide appropriate HTTP status codes
 * 
 * ADMIN ENDPOINTS:
 * 1. User Management - View, moderate, and manage users
 * 2. Content Management - Approve/reject content, manage metadata
 * 3. Analytics Dashboard - Platform metrics and insights
 * 4. System Monitoring - Health checks and performance metrics
 * 5. Bulk Operations - Efficient mass operations
 */

import { Response } from 'express';
import { AdminService } from '../services/admin.service';
import Logger from '../utils/logger';
import { 
  validateRequest, 
  validateUUID, 
  validateEnum, 
  validateArray,
  validateNumber,
  validateBoolean
} from '../utils/validation';
import { 
  ValidationError, 
  NotFoundError, 
  UnauthorizedError,
  ForbiddenError
} from '../utils/errors';
import { AuthenticatedRequest } from '../types/auth';

export class AdminController {
  private adminService: AdminService;

  constructor(adminService: AdminService) {
    this.adminService = adminService;
  }

  /**
   * Get users list with filters and pagination
   * 
   * ENDPOINT: GET /api/admin/users
   * AUTH: Required (Admin/Content Manager)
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
   */
  getUsers = async (req: AuthenticatedRequest, res: Response) => {
    try {
      const adminId = req.user?.id;
      const userRole = req.user?.role;

      if (!adminId) {
        throw new UnauthorizedError('Admin authentication required');
      }

      // Check admin permissions
      if (!['ADMIN', 'CONTENT_MANAGER'].includes(userRole || '')) {
        throw new ForbiddenError('Insufficient permissions to view users');
      }

      Logger.debug('Admin getting users list', {
        adminId,
        query: req.query,
        category: 'admin_controller'
      });

      // Validate and parse query parameters
      const {
        page = 1,
        limit = 25,
        search,
        status,
        subscriptionStatus,
        role,
        sortBy = 'created',
        sortOrder = 'desc'
      } = req.query;

      // Validate parameters
      const parsedPage = validateNumber(page as string, 'page', { min: 1 });
      const parsedLimit = validateNumber(limit as string, 'limit', { min: 1, max: 100 });

      if (status && !['active', 'inactive', 'banned', 'pending'].includes(status as string)) {
        throw new ValidationError('Invalid status filter');
      }

      if (subscriptionStatus && !['active', 'inactive', 'expired', 'cancelled'].includes(subscriptionStatus as string)) {
        throw new ValidationError('Invalid subscription status filter');
      }

      if (role && !['USER', 'ADMIN', 'CONTENT_MANAGER'].includes(role as string)) {
        throw new ValidationError('Invalid role filter');
      }

      if (sortBy && !['created', 'lastLogin', 'username', 'subscriptionEnd'].includes(sortBy as string)) {
        throw new ValidationError('Invalid sortBy parameter');
      }

      if (sortOrder && !['asc', 'desc'].includes(sortOrder as string)) {
        throw new ValidationError('Invalid sortOrder parameter');
      }

      // Get users from service
      const result = await this.adminService.getUsers(adminId, {
        page: parsedPage,
        limit: parsedLimit,
        search: search as string,
        status: status as any,
        subscriptionStatus: subscriptionStatus as any,
        role: role as any,
        sortBy: sortBy as any,
        sortOrder: sortOrder as any
      });

      Logger.info('Admin users list retrieved', {
        adminId,
        userCount: result.users.length,
        totalCount: result.pagination.totalCount,
        category: 'admin_controller'
      });

      res.status(200).json({
        success: true,
        message: 'Users retrieved successfully',
        data: result
      });

    } catch (error) {
      Logger.error('Failed to get users for admin', error, {
        adminId: req.user?.id,
        category: 'admin_controller'
      });

      if (error instanceof ValidationError || error instanceof UnauthorizedError || error instanceof ForbiddenError) {
        const statusCode = error instanceof ValidationError ? 400 : 
                          error instanceof UnauthorizedError ? 401 : 403;
        res.status(statusCode).json({
          success: false,
          error: error.message,
          code: error.constructor.name.replace('Error', '').toUpperCase()
        });
      } else {
        res.status(500).json({
          success: false,
          error: 'Failed to retrieve users',
          code: 'INTERNAL_ERROR'
        });
      }
    }
  };

  /**
   * Moderate user (ban/unban)
   * 
   * ENDPOINT: POST /api/admin/users/:userId/moderate
   * AUTH: Required (Admin only)
   * 
   * REQUEST BODY:
   * - action: 'ban' | 'unban'
   * - reason (optional): Reason for moderation action
   */
  moderateUser = async (req: AuthenticatedRequest, res: Response) => {
    try {
      const adminId = req.user?.id;
      const userRole = req.user?.role;
      const { userId } = req.params;

      if (!adminId) {
        throw new UnauthorizedError('Admin authentication required');
      }

      // Only admins can ban/unban users
      if (userRole !== 'ADMIN') {
        throw new ForbiddenError('Only admins can moderate users');
      }

      Logger.debug('Admin moderating user', {
        adminId,
        userId,
        body: req.body,
        category: 'admin_controller'
      });

      // Validate userId
      validateUUID(userId, 'userId');

      // Validate request body
      const { action, reason } = req.body;

      validateRequest(req.body, [
        { field: 'action', type: 'string', required: true },
        { field: 'reason', type: 'string', required: false }
      ]);

      if (!['ban', 'unban'].includes(action)) {
        throw new ValidationError('Action must be "ban" or "unban"');
      }

      // Moderate user
      const result = await this.adminService.moderateUser(adminId, userId, action, reason);

      Logger.info('User moderation completed', {
        adminId,
        userId,
        action,
        category: 'admin_controller'
      });

      res.status(200).json({
        success: true,
        message: `User ${action} completed successfully`,
        data: result
      });

    } catch (error) {
      Logger.error('Failed to moderate user', error, {
        adminId: req.user?.id,
        userId: req.params.userId,
        category: 'admin_controller'
      });

      if (error instanceof ValidationError || error instanceof UnauthorizedError || 
          error instanceof ForbiddenError || error instanceof NotFoundError) {
        const statusCode = error instanceof ValidationError ? 400 : 
                          error instanceof UnauthorizedError ? 401 : 
                          error instanceof ForbiddenError ? 403 : 404;
        res.status(statusCode).json({
          success: false,
          error: error.message,
          code: error.constructor.name.replace('Error', '').toUpperCase()
        });
      } else {
        res.status(500).json({
          success: false,
          error: 'Failed to moderate user',
          code: 'INTERNAL_ERROR'
        });
      }
    }
  };

  /**
   * Get content management dashboard
   * 
   * ENDPOINT: GET /api/admin/content
   * AUTH: Required (Admin/Content Manager)
   */
  getContentDashboard = async (req: AuthenticatedRequest, res: Response) => {
    try {
      const adminId = req.user?.id;
      const userRole = req.user?.role;

      if (!adminId) {
        throw new UnauthorizedError('Admin authentication required');
      }

      if (!['ADMIN', 'CONTENT_MANAGER'].includes(userRole || '')) {
        throw new ForbiddenError('Insufficient permissions to view content dashboard');
      }

      Logger.debug('Admin getting content dashboard', {
        adminId,
        query: req.query,
        category: 'admin_controller'
      });

      const {
        page = 1,
        limit = 25,
        status,
        type,
        contentRating,
        sortBy = 'created',
        sortOrder = 'desc'
      } = req.query;

      // Validate parameters
      const parsedPage = validateNumber(page as string, 'page', { min: 1 });
      const parsedLimit = validateNumber(limit as string, 'limit', { min: 1, max: 100 });

      if (status && !['active', 'inactive', 'pending', 'rejected'].includes(status as string)) {
        throw new ValidationError('Invalid status filter');
      }

      if (sortBy && !['created', 'updated', 'title', 'views', 'rating'].includes(sortBy as string)) {
        throw new ValidationError('Invalid sortBy parameter');
      }

      if (sortOrder && !['asc', 'desc'].includes(sortOrder as string)) {
        throw new ValidationError('Invalid sortOrder parameter');
      }

      const result = await this.adminService.getContentDashboard(adminId, {
        page: parsedPage,
        limit: parsedLimit,
        status: status as any,
        type: type as string,
        contentRating: contentRating as string,
        sortBy: sortBy as any,
        sortOrder: sortOrder as any
      });

      Logger.info('Content dashboard retrieved', {
        adminId,
        contentCount: result.content.length,
        totalCount: result.pagination.totalCount,
        category: 'admin_controller'
      });

      res.status(200).json({
        success: true,
        message: 'Content dashboard retrieved successfully',
        data: result
      });

    } catch (error) {
      Logger.error('Failed to get content dashboard', error, {
        adminId: req.user?.id,
        category: 'admin_controller'
      });

      if (error instanceof ValidationError || error instanceof UnauthorizedError || error instanceof ForbiddenError) {
        const statusCode = error instanceof ValidationError ? 400 : 
                          error instanceof UnauthorizedError ? 401 : 403;
        res.status(statusCode).json({
          success: false,
          error: error.message,
          code: error.constructor.name.replace('Error', '').toUpperCase()
        });
      } else {
        res.status(500).json({
          success: false,
          error: 'Failed to retrieve content dashboard',
          code: 'INTERNAL_ERROR'
        });
      }
    }
  };

  /**
   * Moderate content (approve/reject)
   * 
   * ENDPOINT: POST /api/admin/content/:contentId/moderate
   * AUTH: Required (Admin/Content Manager)
   */
  moderateContent = async (req: AuthenticatedRequest, res: Response) => {
    try {
      const adminId = req.user?.id;
      const userRole = req.user?.role;
      const { contentId } = req.params;

      if (!adminId) {
        throw new UnauthorizedError('Admin authentication required');
      }

      if (!['ADMIN', 'CONTENT_MANAGER'].includes(userRole || '')) {
        throw new ForbiddenError('Insufficient permissions to moderate content');
      }

      Logger.debug('Admin moderating content', {
        adminId,
        contentId,
        body: req.body,
        category: 'admin_controller'
      });

      // Validate contentId
      validateUUID(contentId, 'contentId');

      // Validate request body
      const { action, reason } = req.body;

      validateRequest(req.body, [
        { field: 'action', type: 'string', required: true },
        { field: 'reason', type: 'string', required: false }
      ]);

      if (!['approve', 'reject'].includes(action)) {
        throw new ValidationError('Action must be "approve" or "reject"');
      }

      const result = await this.adminService.moderateContent(adminId, contentId, action, reason);

      Logger.info('Content moderation completed', {
        adminId,
        contentId,
        action,
        category: 'admin_controller'
      });

      res.status(200).json({
        success: true,
        message: `Content ${action} completed successfully`,
        data: result
      });

    } catch (error) {
      Logger.error('Failed to moderate content', error, {
        adminId: req.user?.id,
        contentId: req.params.contentId,
        category: 'admin_controller'
      });

      if (error instanceof ValidationError || error instanceof UnauthorizedError || 
          error instanceof ForbiddenError || error instanceof NotFoundError) {
        const statusCode = error instanceof ValidationError ? 400 : 
                          error instanceof UnauthorizedError ? 401 : 
                          error instanceof ForbiddenError ? 403 : 404;
        res.status(statusCode).json({
          success: false,
          error: error.message,
          code: error.constructor.name.replace('Error', '').toUpperCase()
        });
      } else {
        res.status(500).json({
          success: false,
          error: 'Failed to moderate content',
          code: 'INTERNAL_ERROR'
        });
      }
    }
  };

  /**
   * Get dashboard analytics
   * 
   * ENDPOINT: GET /api/admin/analytics
   * AUTH: Required (Admin/Content Manager)
   */
  getDashboardAnalytics = async (req: AuthenticatedRequest, res: Response) => {
    try {
      const adminId = req.user?.id;
      const userRole = req.user?.role;

      if (!adminId) {
        throw new UnauthorizedError('Admin authentication required');
      }

      if (!['ADMIN', 'CONTENT_MANAGER'].includes(userRole || '')) {
        throw new ForbiddenError('Insufficient permissions to view analytics');
      }

      Logger.debug('Admin getting dashboard analytics', {
        adminId,
        query: req.query,
        category: 'admin_controller'
      });

      const { timeframe = 'week' } = req.query;

      if (!['day', 'week', 'month', 'year'].includes(timeframe as string)) {
        throw new ValidationError('Invalid timeframe. Must be one of: day, week, month, year');
      }

      const analytics = await this.adminService.getDashboardAnalytics(adminId, timeframe as any);

      Logger.info('Dashboard analytics retrieved', {
        adminId,
        timeframe,
        category: 'admin_controller'
      });

      res.status(200).json({
        success: true,
        message: 'Analytics retrieved successfully',
        data: analytics
      });

    } catch (error) {
      Logger.error('Failed to get dashboard analytics', error, {
        adminId: req.user?.id,
        category: 'admin_controller'
      });

      if (error instanceof ValidationError || error instanceof UnauthorizedError || error instanceof ForbiddenError) {
        const statusCode = error instanceof ValidationError ? 400 : 
                          error instanceof UnauthorizedError ? 401 : 403;
        res.status(statusCode).json({
          success: false,
          error: error.message,
          code: error.constructor.name.replace('Error', '').toUpperCase()
        });
      } else {
        res.status(500).json({
          success: false,
          error: 'Failed to retrieve analytics',
          code: 'INTERNAL_ERROR'
        });
      }
    }
  };

  /**
   * Get system health monitoring
   * 
   * ENDPOINT: GET /api/admin/system/health
   * AUTH: Required (Admin only)
   */
  getSystemHealth = async (req: AuthenticatedRequest, res: Response) => {
    try {
      const adminId = req.user?.id;
      const userRole = req.user?.role;

      if (!adminId) {
        throw new UnauthorizedError('Admin authentication required');
      }

      // Only admins can view system health
      if (userRole !== 'ADMIN') {
        throw new ForbiddenError('Only admins can view system health');
      }

      Logger.debug('Admin getting system health', {
        adminId,
        category: 'admin_controller'
      });

      const systemHealth = await this.adminService.getSystemHealth(adminId);

      Logger.info('System health retrieved', {
        adminId,
        systemStatus: systemHealth.status,
        category: 'admin_controller'
      });

      res.status(200).json({
        success: true,
        message: 'System health retrieved successfully',
        data: systemHealth
      });

    } catch (error) {
      Logger.error('Failed to get system health', error, {
        adminId: req.user?.id,
        category: 'admin_controller'
      });

      if (error instanceof ValidationError || error instanceof UnauthorizedError || error instanceof ForbiddenError) {
        const statusCode = error instanceof ValidationError ? 400 : 
                          error instanceof UnauthorizedError ? 401 : 403;
        res.status(statusCode).json({
          success: false,
          error: error.message,
          code: error.constructor.name.replace('Error', '').toUpperCase()
        });
      } else {
        res.status(500).json({
          success: false,
          error: 'Failed to retrieve system health',
          code: 'INTERNAL_ERROR'
        });
      }
    }
  };

  /**
   * Perform bulk user operations
   * 
   * ENDPOINT: POST /api/admin/users/bulk
   * AUTH: Required (Admin only)
   * 
   * REQUEST BODY:
   * - userIds: Array of user IDs
   * - operation: 'ban' | 'unban' | 'activate' | 'deactivate'
   * - reason (optional): Reason for bulk operation
   */
  bulkUserOperation = async (req: AuthenticatedRequest, res: Response) => {
    try {
      const adminId = req.user?.id;
      const userRole = req.user?.role;

      if (!adminId) {
        throw new UnauthorizedError('Admin authentication required');
      }

      // Only admins can perform bulk operations
      if (userRole !== 'ADMIN') {
        throw new ForbiddenError('Only admins can perform bulk operations');
      }

      Logger.debug('Admin performing bulk user operation', {
        adminId,
        body: req.body,
        category: 'admin_controller'
      });

      // Validate request body
      const { userIds, operation, reason } = req.body;

      validateRequest(req.body, [
        { field: 'userIds', type: 'array', required: true },
        { field: 'operation', type: 'string', required: true },
        { field: 'reason', type: 'string', required: false }
      ]);

      if (!Array.isArray(userIds) || userIds.length === 0) {
        throw new ValidationError('userIds must be a non-empty array');
      }

      if (userIds.length > 100) {
        throw new ValidationError('Bulk operations limited to 100 users at a time');
      }

      // Validate all userIds are UUIDs
      userIds.forEach((userId, index) => {
        try {
          validateUUID(userId, `userIds[${index}]`);
        } catch (error) {
          throw new ValidationError(`Invalid UUID at userIds[${index}]: ${userId}`);
        }
      });

      if (!['ban', 'unban', 'activate', 'deactivate'].includes(operation)) {
        throw new ValidationError('Operation must be one of: ban, unban, activate, deactivate');
      }

      const result = await this.adminService.bulkUserOperation(adminId, userIds, operation, reason);

      Logger.info('Bulk user operation completed', {
        adminId,
        operation,
        affectedCount: result.affectedCount,
        category: 'admin_controller'
      });

      res.status(200).json({
        success: true,
        message: `Bulk ${operation} operation completed successfully`,
        data: result
      });

    } catch (error) {
      Logger.error('Failed to perform bulk user operation', error, {
        adminId: req.user?.id,
        category: 'admin_controller'
      });

      if (error instanceof ValidationError || error instanceof UnauthorizedError || 
          error instanceof ForbiddenError || error instanceof NotFoundError) {
        const statusCode = error instanceof ValidationError ? 400 : 
                          error instanceof UnauthorizedError ? 401 : 
                          error instanceof ForbiddenError ? 403 : 404;
        res.status(statusCode).json({
          success: false,
          error: error.message,
          code: error.constructor.name.replace('Error', '').toUpperCase()
        });
      } else {
        res.status(500).json({
          success: false,
          error: 'Failed to perform bulk operation',
          code: 'INTERNAL_ERROR'
        });
      }
    }
  };

  /**
   * Export user data (GDPR compliance)
   * 
   * ENDPOINT: GET /api/admin/users/:userId/export
   * AUTH: Required (Admin only)
   */
  exportUserData = async (req: AuthenticatedRequest, res: Response) => {
    try {
      const adminId = req.user?.id;
      const userRole = req.user?.role;
      const { userId } = req.params;

      if (!adminId) {
        throw new UnauthorizedError('Admin authentication required');
      }

      if (userRole !== 'ADMIN') {
        throw new ForbiddenError('Only admins can export user data');
      }

      Logger.debug('Admin exporting user data', {
        adminId,
        userId,
        category: 'admin_controller'
      });

      // Validate userId
      validateUUID(userId, 'userId');

      // This would typically generate and return user data export
      // For now, return a placeholder response
      const exportData = {
        message: 'User data export initiated',
        userId,
        exportId: `export_${Date.now()}`,
        status: 'processing',
        estimatedCompletion: new Date(Date.now() + 5 * 60 * 1000), // 5 minutes
        downloadUrl: null // Would be populated when ready
      };

      Logger.info('User data export initiated', {
        adminId,
        userId,
        exportId: exportData.exportId,
        category: 'admin_controller'
      });

      res.status(202).json({
        success: true,
        message: 'User data export initiated',
        data: exportData
      });

    } catch (error) {
      Logger.error('Failed to export user data', error, {
        adminId: req.user?.id,
        userId: req.params.userId,
        category: 'admin_controller'
      });

      if (error instanceof ValidationError || error instanceof UnauthorizedError || 
          error instanceof ForbiddenError || error instanceof NotFoundError) {
        const statusCode = error instanceof ValidationError ? 400 : 
                          error instanceof UnauthorizedError ? 401 : 
                          error instanceof ForbiddenError ? 403 : 404;
        res.status(statusCode).json({
          success: false,
          error: error.message,
          code: error.constructor.name.replace('Error', '').toUpperCase()
        });
      } else {
        res.status(500).json({
          success: false,
          error: 'Failed to export user data',
          code: 'INTERNAL_ERROR'
        });
      }
    }
  };

  /**
   * Get admin audit logs
   * 
   * ENDPOINT: GET /api/admin/audit-logs
   * AUTH: Required (Admin only)
   */
  getAuditLogs = async (req: AuthenticatedRequest, res: Response) => {
    try {
      const adminId = req.user?.id;
      const userRole = req.user?.role;

      if (!adminId) {
        throw new UnauthorizedError('Admin authentication required');
      }

      if (userRole !== 'ADMIN') {
        throw new ForbiddenError('Only admins can view audit logs');
      }

      Logger.debug('Admin getting audit logs', {
        adminId,
        query: req.query,
        category: 'admin_controller'
      });

      const {
        page = 1,
        limit = 50,
        adminUserId,
        action,
        targetType,
        startDate,
        endDate
      } = req.query;

      // Validate parameters
      const parsedPage = validateNumber(page as string, 'page', { min: 1 });
      const parsedLimit = validateNumber(limit as string, 'limit', { min: 1, max: 100 });

      if (adminUserId) {
        validateUUID(adminUserId as string, 'adminUserId');
      }

      // This would typically fetch audit logs from the service
      // For now, return a placeholder response
      const auditLogs = {
        logs: [],
        pagination: {
          page: parsedPage,
          limit: parsedLimit,
          totalCount: 0,
          totalPages: 0,
          hasNext: false,
          hasPrev: false
        }
      };

      Logger.info('Audit logs retrieved', {
        adminId,
        logCount: auditLogs.logs.length,
        category: 'admin_controller'
      });

      res.status(200).json({
        success: true,
        message: 'Audit logs retrieved successfully',
        data: auditLogs
      });

    } catch (error) {
      Logger.error('Failed to get audit logs', error, {
        adminId: req.user?.id,
        category: 'admin_controller'
      });

      if (error instanceof ValidationError || error instanceof UnauthorizedError || error instanceof ForbiddenError) {
        const statusCode = error instanceof ValidationError ? 400 : 
                          error instanceof UnauthorizedError ? 401 : 403;
        res.status(statusCode).json({
          success: false,
          error: error.message,
          code: error.constructor.name.replace('Error', '').toUpperCase()
        });
      } else {
        res.status(500).json({
          success: false,
          error: 'Failed to retrieve audit logs',
          code: 'INTERNAL_ERROR'
        });
      }
    }
  };
}
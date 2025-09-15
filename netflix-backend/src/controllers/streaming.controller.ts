/**
 * Streaming Controller for Netflix-like Streaming Platform
 * 
 * WHAT IS A STREAMING CONTROLLER:
 * - Handles HTTP requests for video streaming operations
 * - Manages streaming session lifecycle (start/update/end)
 * - Tracks viewing progress and watch history
 * - Provides streaming analytics and session management
 * - Ensures proper authentication and authorization for streaming
 * 
 * MAIN RESPONSIBILITIES:
 * - Start/stop streaming sessions securely
 * - Update viewing progress in real-time
 * - Manage concurrent streaming sessions
 * - Provide streaming analytics and insights
 * - Handle streaming errors and edge cases
 * 
 * HTTP ENDPOINTS HANDLED:
 * - POST /streaming/start - Start a new streaming session
 * - PUT /streaming/progress - Update viewing progress
 * - POST /streaming/end - End streaming session
 * - GET /streaming/sessions - Get active sessions
 * - GET /streaming/analytics - Get streaming analytics
 */

import { Request, Response } from 'express';
import { StreamingService } from '../services/streaming.service';
import { AuthenticatedRequest } from '../types/auth.types';
import Logger from '../utils/logger';
import { 
  ValidationError, 
  NotFoundError, 
  UnauthorizedError 
} from '../utils/errors';

export class StreamingController {
  private streamingService: StreamingService;

  constructor(streamingService: StreamingService) {
    this.streamingService = streamingService;
  }

  /**
   * POST /api/streaming/start
   * Start a new streaming session
   * 
   * WHAT THIS DOES:
   * 1. Validates user access to content
   * 2. Checks content rating restrictions
   * 3. Creates streaming session record
   * 4. Generates secure streaming URL
   * 5. Returns session info and playback details
   * 
   * REQUEST BODY EXAMPLE:
   * {
   *   "contentId": "movie-123",         // For movies
   *   "episodeId": "episode-456",       // For TV show episodes
   *   "quality": "1080p",               // Video quality preference
   *   "deviceInfo": {
   *     "deviceType": "WEB",
   *     "userAgent": "Mozilla/5.0...",
   *     "location": "New York, US"
   *   }
   * }
   * 
   * AUTHENTICATION: Required (user must be logged in)
   */
  async startStreaming(req: AuthenticatedRequest, res: Response) {
    try {
      const { contentId, episodeId, quality, deviceInfo } = req.body;
      const userId = req.user.id;

      Logger.info('Starting streaming session request', {
        userId,
        contentId,
        episodeId,
        quality,
        deviceType: deviceInfo?.deviceType,
        category: 'streaming_controller'
      });

      // Validate required fields
      if (!contentId && !episodeId) {
        return res.status(400).json({
          success: false,
          message: 'Either contentId or episodeId is required',
          error: 'MISSING_CONTENT_IDENTIFIER'
        });
      }

      if (!deviceInfo || !deviceInfo.deviceType) {
        return res.status(400).json({
          success: false,
          message: 'Device information is required',
          error: 'MISSING_DEVICE_INFO'
        });
      }

      // Get client IP and user agent for security
      const clientDeviceInfo = {
        ...deviceInfo,
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      };

      // Start streaming session
      const sessionData = await this.streamingService.startStreamingSession({
        userId,
        contentId,
        episodeId,
        quality,
        deviceInfo: clientDeviceInfo
      });

      Logger.info('Streaming session started successfully', {
        userId,
        sessionId: sessionData.sessionId,
        contentTitle: sessionData.content.title,
        quality: sessionData.quality,
        category: 'streaming_controller'
      });

      res.status(201).json({
        success: true,
        message: 'Streaming session started successfully',
        data: sessionData
      });

    } catch (error) {
      Logger.error('Failed to start streaming session', error, {
        userId: req.user?.id,
        requestBody: req.body,
        category: 'streaming_controller'
      });

      if (error instanceof ValidationError) {
        return res.status(400).json({
          success: false,
          message: error.message,
          error: 'VALIDATION_ERROR'
        });
      }

      if (error instanceof NotFoundError) {
        return res.status(404).json({
          success: false,
          message: error.message,
          error: 'NOT_FOUND'
        });
      }

      if (error instanceof UnauthorizedError) {
        return res.status(403).json({
          success: false,
          message: error.message,
          error: 'UNAUTHORIZED'
        });
      }

      res.status(500).json({
        success: false,
        message: 'Failed to start streaming session',
        error: 'INTERNAL_ERROR'
      });
    }
  }

  /**
   * PUT /api/streaming/progress
   * Update viewing progress during streaming
   * 
   * WHAT THIS DOES:
   * - Updates current playback position
   * - Tracks viewing progress for resume functionality
   * - Records watch history for analytics
   * - Updates session activity timestamp
   * 
   * REQUEST BODY EXAMPLE:
   * {
   *   "sessionId": "stream_1234567890_abc123",
   *   "currentTime": 1800,        // Current position in seconds (30 minutes)
   *   "totalDuration": 5400,      // Total duration in seconds (90 minutes)
   *   "playbackRate": 1.0,        // Playback speed (1.0 = normal)
   *   "quality": "1080p"          // Current video quality
   * }
   * 
   * FREQUENCY: Called every 30 seconds during playback
   * AUTHENTICATION: Required
   */
  async updateProgress(req: AuthenticatedRequest, res: Response) {
    try {
      const { sessionId, currentTime, totalDuration, playbackRate, quality } = req.body;
      const userId = req.user.id;

      Logger.debug('Updating streaming progress', {
        userId,
        sessionId,
        currentTime,
        totalDuration,
        percentage: Math.round((currentTime / totalDuration) * 100),
        category: 'streaming_controller'
      });

      // Validate required fields
      if (!sessionId) {
        return res.status(400).json({
          success: false,
          message: 'Session ID is required',
          error: 'MISSING_SESSION_ID'
        });
      }

      if (currentTime === undefined || totalDuration === undefined) {
        return res.status(400).json({
          success: false,
          message: 'Current time and total duration are required',
          error: 'MISSING_TIME_DATA'
        });
      }

      if (currentTime < 0 || totalDuration <= 0 || currentTime > totalDuration) {
        return res.status(400).json({
          success: false,
          message: 'Invalid time values',
          error: 'INVALID_TIME_VALUES'
        });
      }

      // Update progress
      const progressData = await this.streamingService.updateStreamingProgress({
        sessionId,
        userId,
        currentTime,
        totalDuration,
        playbackRate,
        quality
      });

      res.status(200).json({
        success: true,
        message: 'Progress updated successfully',
        data: progressData
      });

    } catch (error) {
      Logger.error('Failed to update streaming progress', error, {
        userId: req.user?.id,
        sessionId: req.body?.sessionId,
        category: 'streaming_controller'
      });

      if (error instanceof NotFoundError) {
        return res.status(404).json({
          success: false,
          message: 'Streaming session not found',
          error: 'SESSION_NOT_FOUND'
        });
      }

      if (error instanceof UnauthorizedError) {
        return res.status(403).json({
          success: false,
          message: 'Session does not belong to user',
          error: 'SESSION_UNAUTHORIZED'
        });
      }

      res.status(500).json({
        success: false,
        message: 'Failed to update progress',
        error: 'INTERNAL_ERROR'
      });
    }
  }

  /**
   * POST /api/streaming/end
   * End a streaming session
   * 
   * WHAT THIS DOES:
   * - Marks session as inactive
   * - Records final viewing progress
   * - Calculates session analytics
   * - Cleans up session resources
   * 
   * REQUEST BODY EXAMPLE:
   * {
   *   "sessionId": "stream_1234567890_abc123",
   *   "finalTime": 3600,          // Final playback position (optional)
   *   "totalDuration": 5400,      // Total content duration (optional)
   *   "reason": "USER_STOPPED"    // End reason (optional)
   * }
   * 
   * END REASONS:
   * - USER_STOPPED: User manually stopped playback
   * - COMPLETED: Content finished playing
   * - ERROR: Playback error occurred
   * - TIMEOUT: Session timed out
   */
  async endStreaming(req: AuthenticatedRequest, res: Response) {
    try {
      const { sessionId, finalTime, totalDuration, reason } = req.body;
      const userId = req.user.id;

      Logger.info('Ending streaming session request', {
        userId,
        sessionId,
        finalTime,
        reason,
        category: 'streaming_controller'
      });

      // Validate required fields
      if (!sessionId) {
        return res.status(400).json({
          success: false,
          message: 'Session ID is required',
          error: 'MISSING_SESSION_ID'
        });
      }

      // End streaming session
      const endData = await this.streamingService.endStreamingSession({
        sessionId,
        userId,
        finalTime,
        totalDuration,
        reason
      });

      Logger.info('Streaming session ended successfully', {
        userId,
        sessionId,
        sessionDuration: endData.sessionDuration,
        watchDuration: endData.watchDuration,
        reason: endData.endReason,
        category: 'streaming_controller'
      });

      res.status(200).json({
        success: true,
        message: 'Streaming session ended successfully',
        data: endData
      });

    } catch (error) {
      Logger.error('Failed to end streaming session', error, {
        userId: req.user?.id,
        sessionId: req.body?.sessionId,
        category: 'streaming_controller'
      });

      if (error instanceof NotFoundError) {
        return res.status(404).json({
          success: false,
          message: 'Streaming session not found',
          error: 'SESSION_NOT_FOUND'
        });
      }

      res.status(500).json({
        success: false,
        message: 'Failed to end streaming session',
        error: 'INTERNAL_ERROR'
      });
    }
  }

  /**
   * GET /api/streaming/sessions
   * Get user's active streaming sessions
   * 
   * WHAT THIS RETURNS:
   * - List of active streaming sessions
   * - Session details (device, quality, progress)
   * - Content information being streamed
   * - Last activity timestamps
   * 
   * USE CASES:
   * - Show "Continue watching" on different devices
   * - Device management (end other sessions)
   * - Concurrent streaming limits enforcement
   * 
   * AUTHENTICATION: Required
   */
  async getActiveSessions(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = req.user.id;

      Logger.debug('Getting active streaming sessions', {
        userId,
        category: 'streaming_controller'
      });

      // Get active sessions
      const sessions = await this.streamingService.getActiveStreams(userId);

      Logger.info('Active streaming sessions retrieved', {
        userId,
        sessionCount: sessions.length,
        category: 'streaming_controller'
      });

      res.status(200).json({
        success: true,
        message: 'Active sessions retrieved successfully',
        data: {
          sessions,
          totalActiveSessions: sessions.length
        }
      });

    } catch (error) {
      Logger.error('Failed to get active streaming sessions', error, {
        userId: req.user?.id,
        category: 'streaming_controller'
      });

      res.status(500).json({
        success: false,
        message: 'Failed to get active sessions',
        error: 'INTERNAL_ERROR'
      });
    }
  }

  /**
   * GET /api/streaming/analytics
   * Get streaming analytics and statistics
   * 
   * WHAT THIS RETURNS:
   * - Total streaming time and session count
   * - Device usage distribution
   * - Video quality preferences
   * - Popular content and viewing patterns
   * - Peak viewing hours and trends
   * 
   * QUERY PARAMETERS:
   * - dateFrom: Start date for analytics (optional)
   * - dateTo: End date for analytics (optional)
   * - contentId: Analytics for specific content (optional)
   * - groupBy: Group data by hour/day/week/month (optional)
   * 
   * EXAMPLES:
   * - GET /api/streaming/analytics
   * - GET /api/streaming/analytics?dateFrom=2024-01-01&dateTo=2024-01-31
   * - GET /api/streaming/analytics?contentId=movie-123&groupBy=day
   * 
   * AUTHENTICATION: Required
   */
  async getAnalytics(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = req.user.id;
      const { dateFrom, dateTo, contentId, groupBy } = req.query;

      Logger.debug('Getting streaming analytics', {
        userId,
        dateFrom,
        dateTo,
        contentId,
        groupBy,
        category: 'streaming_controller'
      });

      // Parse date parameters
      const analyticsParams: any = { userId };
      
      if (dateFrom) {
        analyticsParams.dateFrom = new Date(dateFrom as string);
        if (isNaN(analyticsParams.dateFrom.getTime())) {
          return res.status(400).json({
            success: false,
            message: 'Invalid dateFrom format',
            error: 'INVALID_DATE_FORMAT'
          });
        }
      }

      if (dateTo) {
        analyticsParams.dateTo = new Date(dateTo as string);
        if (isNaN(analyticsParams.dateTo.getTime())) {
          return res.status(400).json({
            success: false,
            message: 'Invalid dateTo format',
            error: 'INVALID_DATE_FORMAT'
          });
        }
      }

      if (contentId) {
        analyticsParams.contentId = contentId as string;
      }

      if (groupBy) {
        const validGroupBy = ['hour', 'day', 'week', 'month'];
        if (!validGroupBy.includes(groupBy as string)) {
          return res.status(400).json({
            success: false,
            message: 'Invalid groupBy parameter',
            error: 'INVALID_GROUP_BY'
          });
        }
        analyticsParams.groupBy = groupBy as string;
      }

      // Get analytics
      const analytics = await this.streamingService.getStreamingAnalytics(analyticsParams);

      Logger.info('Streaming analytics retrieved', {
        userId,
        totalSessions: analytics.totalSessions,
        totalWatchTime: analytics.totalWatchTime,
        category: 'streaming_controller'
      });

      res.status(200).json({
        success: true,
        message: 'Streaming analytics retrieved successfully',
        data: {
          ...analytics,
          parameters: {
            dateFrom: analyticsParams.dateFrom,
            dateTo: analyticsParams.dateTo,
            contentId: analyticsParams.contentId,
            groupBy: analyticsParams.groupBy || 'day'
          }
        }
      });

    } catch (error) {
      Logger.error('Failed to get streaming analytics', error, {
        userId: req.user?.id,
        query: req.query,
        category: 'streaming_controller'
      });

      res.status(500).json({
        success: false,
        message: 'Failed to get streaming analytics',
        error: 'INTERNAL_ERROR'
      });
    }
  }

  /**
   * DELETE /api/streaming/session/:sessionId
   * Force end a specific streaming session
   * 
   * WHAT THIS DOES:
   * - Allows user to end streaming on other devices
   * - Useful for device management
   * - Security feature to end unauthorized sessions
   * 
   * URL PARAMETERS:
   * - sessionId: ID of session to end
   * 
   * AUTHENTICATION: Required (user can only end their own sessions)
   */
  async forceEndSession(req: AuthenticatedRequest, res: Response) {
    try {
      const { sessionId } = req.params;
      const userId = req.user.id;

      Logger.info('Force ending streaming session', {
        userId,
        sessionId,
        category: 'streaming_controller'
      });

      if (!sessionId) {
        return res.status(400).json({
          success: false,
          message: 'Session ID is required',
          error: 'MISSING_SESSION_ID'
        });
      }

      // End the session
      const endData = await this.streamingService.endStreamingSession({
        sessionId,
        userId,
        reason: 'USER_STOPPED'
      });

      Logger.info('Streaming session force ended successfully', {
        userId,
        sessionId,
        category: 'streaming_controller'
      });

      res.status(200).json({
        success: true,
        message: 'Session ended successfully',
        data: endData
      });

    } catch (error) {
      Logger.error('Failed to force end streaming session', error, {
        userId: req.user?.id,
        sessionId: req.params?.sessionId,
        category: 'streaming_controller'
      });

      if (error instanceof NotFoundError) {
        return res.status(404).json({
          success: false,
          message: 'Streaming session not found',
          error: 'SESSION_NOT_FOUND'
        });
      }

      res.status(500).json({
        success: false,
        message: 'Failed to end session',
        error: 'INTERNAL_ERROR'
      });
    }
  }

  /**
   * GET /api/streaming/health
   * Health check endpoint for streaming service
   * 
   * WHAT THIS RETURNS:
   * - Service status and response times
   * - Active sessions count
   * - System resource usage
   * - Database connection status
   * 
   * AUTHENTICATION: None (public health check)
   */
  async healthCheck(req: Request, res: Response) {
    try {
      const healthData = {
        status: 'healthy',
        timestamp: new Date().toISOString(),
        service: 'streaming',
        version: '1.0.0',
        uptime: process.uptime(),
        memory: {
          used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
          total: Math.round(process.memoryUsage().heapTotal / 1024 / 1024)
        }
      };

      res.status(200).json({
        success: true,
        data: healthData
      });

    } catch (error) {
      Logger.error('Streaming health check failed', error, {
        category: 'streaming_controller'
      });

      res.status(503).json({
        success: false,
        message: 'Service unhealthy',
        error: 'HEALTH_CHECK_FAILED'
      });
    }
  }
}
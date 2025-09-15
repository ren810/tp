/**
 * Streaming Service for Netflix-like Streaming Platform
 * 
 * WHAT IS STREAMING:
 * - Deliver video content over the internet in real-time
 * - Track user viewing progress and session data
 * - Manage video quality and adaptive streaming
 * - Handle resume functionality and watch history
 * - Provide streaming analytics and monitoring
 * 
 * HOW STREAMING WORKS:
 * - User requests to play a video
 * - System authenticates and authorizes access
 * - Video stream URL is generated (with CDN/cloud storage)
 * - Progress is tracked throughout playback
 * - Session data is stored for analytics and resume
 * - Quality adjusts based on connection speed
 * 
 * STREAMING COMPONENTS:
 * - Session management (start/stop/pause streaming)
 * - Progress tracking (where user stopped watching)
 * - Quality selection (480p, 720p, 1080p, 4K)
 * - Resume functionality (continue where left off)
 * - Analytics (viewing patterns, popular content)
 */

import { PrismaClient } from '@prisma/client';
import Logger from '../utils/logger';
import { setCache, getCache, deleteCache } from '../config/redis';
import { 
  ValidationError, 
  NotFoundError,
  ConflictError,
  UnauthorizedError 
} from '../utils/errors';
import { formatDuration } from '../utils/helpers';

export class StreamingService {
  private db: PrismaClient;

  constructor(db: PrismaClient) {
    this.db = db;
  }

  /**
   * Start a streaming session
   * 
   * WHAT HAPPENS WHEN STREAMING STARTS:
   * 1. Verify user has access to this content
   * 2. Check subscription and content availability
   * 3. Create streaming session record
   * 4. Generate secure streaming URL
   * 5. Log session start for analytics
   * 
   * STREAMING URL SECURITY:
   * - URLs are temporary and expire after set time
   * - Include user-specific tokens
   * - Prevent sharing and unauthorized access
   * - Track usage for billing/analytics
   */
  async startStreamingSession(params: {
    userId: string;
    contentId?: string;
    episodeId?: string;
    quality?: string;
    deviceInfo: {
      deviceType: string;
      userAgent?: string;
      ipAddress?: string;
      location?: string;
    };
  }) {
    try {
      const { userId, contentId, episodeId, quality = 'AUTO', deviceInfo } = params;

      Logger.info('Starting streaming session', {
        userId,
        contentId,
        episodeId,
        quality,
        deviceType: deviceInfo.deviceType,
        category: 'streaming_service'
      });

      // STEP 1: Validate input - either contentId or episodeId required
      if (!contentId && !episodeId) {
        throw new ValidationError('Either contentId or episodeId is required');
      }

      // STEP 2: Get content information
      let content: any;
      let episode: any;
      let actualContentId = contentId;

      if (episodeId) {
        // For TV show episodes
        episode = await this.db.episode.findUnique({
          where: { id: episodeId },
          include: {
            season: {
              include: {
                content: {
                  select: {
                    id: true,
                    title: true,
                    type: true,
                    contentRating: true,
                    isActive: true
                  }
                }
              }
            }
          }
        });

        if (!episode) {
          throw new NotFoundError('Episode', episodeId);
        }

        content = episode.season.content;
        actualContentId = content.id;
      } else {
        // For movies and direct content
        content = await this.db.content.findUnique({
          where: { id: contentId! },
          select: {
            id: true,
            title: true,
            type: true,
            contentRating: true,
            isActive: true,
            videoUrl: true,
            duration: true
          }
        });

        if (!content) {
          throw new NotFoundError('Content', contentId!);
        }
      }

      // STEP 3: Check if content is active and available
      if (!content.isActive) {
        Logger.warn('Streaming attempt on inactive content', {
          userId,
          contentId: actualContentId,
          category: 'streaming_security'
        });
        throw new UnauthorizedError('Content is not available for streaming');
      }

      // STEP 4: Check user's subscription and access rights
      // In a real app, you'd check subscription tiers, regional restrictions, etc.
      const userProfile = await this.db.userProfile.findUnique({
        where: { userId },
        select: {
          contentRating: true,
          maturityLevel: true
        }
      });

      if (!userProfile) {
        throw new NotFoundError('User profile', userId);
      }

      // STEP 5: Check content rating restrictions
      const contentRatingOrder = ['GENERAL', 'PARENTAL', 'PARENTAL_13', 'RESTRICTED', 'MATURE'];
      const userMaxRating = userProfile.contentRating || 'GENERAL';
      const contentRating = content.contentRating || 'GENERAL';

      if (contentRatingOrder.indexOf(contentRating) > contentRatingOrder.indexOf(userMaxRating)) {
        Logger.warn('Content rating restriction violation', {
          userId,
          contentId: actualContentId,
          userMaxRating,
          contentRating,
          category: 'streaming_security'
        });
        throw new UnauthorizedError('Content rating exceeds user permissions');
      }

      // STEP 6: Generate unique session ID
      const sessionId = `stream_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      // STEP 7: Create streaming session record
      const streamingSession = await this.db.streamingSession.create({
        data: {
          id: sessionId,
          userId,
          contentId: actualContentId,
          episodeId: episodeId || null,
          quality,
          deviceType: deviceInfo.deviceType,
          deviceInfo: deviceInfo.userAgent ? {
            userAgent: deviceInfo.userAgent,
            ipAddress: deviceInfo.ipAddress,
            location: deviceInfo.location
          } : undefined,
          startTime: new Date(),
          isActive: true
        }
      });

      // STEP 8: Get or create streaming URL
      // In a real app, this would integrate with CDN (AWS CloudFront, Cloudflare)
      const streamingUrl = this.generateStreamingUrl({
        sessionId,
        contentId: actualContentId,
        episodeId,
        quality,
        userId
      });

      // STEP 9: Get user's previous progress if exists
      const progressKey = episodeId ? 
        { userId_episodeId: { userId, episodeId } } :
        { userId_contentId: { userId, contentId: actualContentId } };

      const existingProgress = await this.db.watchProgress.findUnique({
        where: progressKey
      });

      // STEP 10: Cache session info for quick access
      const sessionCacheKey = `session:${sessionId}`;
      await setCache(sessionCacheKey, {
        userId,
        contentId: actualContentId,
        episodeId,
        startTime: Date.now(),
        quality,
        deviceType: deviceInfo.deviceType
      }, 3600 * 8); // Cache for 8 hours

      Logger.info('Streaming session started successfully', {
        userId,
        sessionId,
        contentTitle: content.title,
        episodeTitle: episode?.title,
        quality,
        hasExistingProgress: !!existingProgress,
        category: 'streaming_service'
      });

      return {
        sessionId,
        streamingUrl,
        content: {
          id: content.id,
          title: content.title,
          type: content.type,
          duration: episode?.duration || content.duration,
          ...(episode && {
            episode: {
              id: episode.id,
              title: episode.title,
              episodeNumber: episode.episodeNumber,
              seasonNumber: episode.season.seasonNumber
            }
          })
        },
        progress: existingProgress ? {
          currentTime: existingProgress.progress,
          totalDuration: existingProgress.totalDuration,
          percentage: Math.round((existingProgress.progress / existingProgress.totalDuration) * 100)
        } : null,
        quality,
        sessionStartTime: streamingSession.startTime.toISOString()
      };

    } catch (error) {
      Logger.error('Failed to start streaming session', error, {
        userId: params.userId,
        contentId: params.contentId,
        episodeId: params.episodeId,
        category: 'streaming_service'
      });
      throw error;
    }
  }

  /**
   * Update streaming progress during playback
   * 
   * WHY TRACK PROGRESS:
   * - Allow users to resume where they left off
   * - Analytics on viewing patterns
   * - Content completion tracking
   * - Recommendations based on viewing behavior
   * 
   * PROGRESS TRACKING:
   * - Current playback position in seconds
   * - Total video duration
   * - Last update timestamp
   * - Completion percentage
   */
  async updateStreamingProgress(params: {
    sessionId: string;
    userId: string;
    currentTime: number;
    totalDuration: number;
    playbackRate?: number;
    quality?: string;
  }) {
    try {
      const { sessionId, userId, currentTime, totalDuration, playbackRate = 1, quality } = params;

      Logger.debug('Updating streaming progress', {
        sessionId,
        userId,
        currentTime,
        totalDuration,
        percentage: Math.round((currentTime / totalDuration) * 100),
        category: 'streaming_service'
      });

      // STEP 1: Get session information
      const sessionCacheKey = `session:${sessionId}`;
      let sessionInfo = await getCache(sessionCacheKey);

      if (!sessionInfo) {
        // Fallback to database if not in cache
        const session = await this.db.streamingSession.findUnique({
          where: { id: sessionId, userId },
          select: {
            userId: true,
            contentId: true,
            episodeId: true,
            isActive: true
          }
        });

        if (!session || !session.isActive) {
          throw new NotFoundError('Active streaming session', sessionId);
        }

        sessionInfo = session;
      }

      // STEP 2: Validate that session belongs to user
      if (sessionInfo.userId !== userId) {
        Logger.warn('Session access violation attempt', {
          sessionId,
          requestedUserId: userId,
          actualUserId: sessionInfo.userId,
          category: 'streaming_security'
        });
        throw new UnauthorizedError('Session does not belong to user');
      }

      // STEP 3: Update progress in database
      const progressData = {
        progress: Math.floor(currentTime),
        totalDuration: Math.floor(totalDuration),
        lastWatched: new Date(),
        playbackRate
      };

      const progressKey = sessionInfo.episodeId ? 
        { userId_episodeId: { userId, episodeId: sessionInfo.episodeId } } :
        { userId_contentId: { userId, contentId: sessionInfo.contentId } };

      await this.db.watchProgress.upsert({
        where: progressKey,
        update: progressData,
        create: {
          userId,
          contentId: sessionInfo.episodeId ? null : sessionInfo.contentId,
          episodeId: sessionInfo.episodeId || null,
          ...progressData
        }
      });

      // STEP 4: Update session info
      await this.db.streamingSession.update({
        where: { id: sessionId },
        data: {
          lastActivity: new Date(),
          currentTime: Math.floor(currentTime),
          ...(quality && { quality })
        }
      });

      // STEP 5: Add to watch history if significant progress (>5%)
      const watchPercentage = (currentTime / totalDuration) * 100;
      if (watchPercentage > 5) {
        await this.db.watchHistory.upsert({
          where: sessionInfo.episodeId ? 
            { userId_episodeId: { userId, episodeId: sessionInfo.episodeId } } :
            { userId_contentId: { userId, contentId: sessionInfo.contentId } },
          update: {
            watchDuration: Math.floor(currentTime),
            totalDuration: Math.floor(totalDuration),
            watchPercentage: Math.round(watchPercentage),
            completedWatch: watchPercentage > 90,
            watchedAt: new Date()
          },
          create: {
            userId,
            contentId: sessionInfo.episodeId ? null : sessionInfo.contentId,
            episodeId: sessionInfo.episodeId || null,
            watchDuration: Math.floor(currentTime),
            totalDuration: Math.floor(totalDuration),
            watchPercentage: Math.round(watchPercentage),
            completedWatch: watchPercentage > 90,
            watchedAt: new Date()
          }
        });
      }

      // STEP 6: Update cache with new progress
      const updatedSessionInfo = {
        ...sessionInfo,
        currentTime: Math.floor(currentTime),
        lastActivity: Date.now()
      };
      await setCache(sessionCacheKey, updatedSessionInfo, 3600 * 8);

      Logger.debug('Streaming progress updated successfully', {
        sessionId,
        userId,
        currentTime: Math.floor(currentTime),
        watchPercentage: Math.round(watchPercentage),
        category: 'streaming_service'
      });

      return {
        success: true,
        currentTime: Math.floor(currentTime),
        totalDuration: Math.floor(totalDuration),
        percentage: Math.round(watchPercentage),
        remainingTime: Math.floor(totalDuration - currentTime)
      };

    } catch (error) {
      Logger.error('Failed to update streaming progress', error, {
        sessionId: params.sessionId,
        userId: params.userId,
        category: 'streaming_service'
      });
      throw error;
    }
  }

  /**
   * End a streaming session
   * 
   * WHAT HAPPENS WHEN STREAMING ENDS:
   * 1. Mark session as inactive
   * 2. Calculate total watch time
   * 3. Update final progress
   * 4. Clean up temporary resources
   * 5. Log session analytics
   */
  async endStreamingSession(params: {
    sessionId: string;
    userId: string;
    finalTime?: number;
    totalDuration?: number;
    reason?: 'COMPLETED' | 'USER_STOPPED' | 'ERROR' | 'TIMEOUT';
  }) {
    try {
      const { sessionId, userId, finalTime, totalDuration, reason = 'USER_STOPPED' } = params;

      Logger.info('Ending streaming session', {
        sessionId,
        userId,
        reason,
        finalTime,
        category: 'streaming_service'
      });

      // STEP 1: Get session information
      const session = await this.db.streamingSession.findUnique({
        where: { id: sessionId, userId },
        include: {
          content: {
            select: {
              title: true,
              type: true
            }
          },
          episode: {
            select: {
              title: true,
              episodeNumber: true
            }
          }
        }
      });

      if (!session) {
        throw new NotFoundError('Streaming session', sessionId);
      }

      // STEP 2: Calculate session duration
      const sessionDuration = Math.floor((Date.now() - session.startTime.getTime()) / 1000);
      const watchDuration = finalTime || session.currentTime || 0;

      // STEP 3: Update final progress if provided
      if (finalTime && totalDuration) {
        await this.updateStreamingProgress({
          sessionId,
          userId,
          currentTime: finalTime,
          totalDuration
        });
      }

      // STEP 4: Mark session as ended
      await this.db.streamingSession.update({
        where: { id: sessionId },
        data: {
          isActive: false,
          endTime: new Date(),
          endReason: reason,
          totalWatchTime: watchDuration,
          sessionDuration
        }
      });

      // STEP 5: Clean up cache
      const sessionCacheKey = `session:${sessionId}`;
      await deleteCache(sessionCacheKey);

      // STEP 6: Log analytics event
      Logger.info('Streaming session ended', {
        sessionId,
        userId,
        contentTitle: session.content?.title,
        episodeTitle: session.episode?.title,
        sessionDuration,
        watchDuration,
        reason,
        category: 'streaming_analytics'
      });

      return {
        success: true,
        sessionDuration,
        watchDuration,
        endReason: reason
      };

    } catch (error) {
      Logger.error('Failed to end streaming session', error, {
        sessionId: params.sessionId,
        userId: params.userId,
        category: 'streaming_service'
      });
      throw error;
    }
  }

  /**
   * Get active streaming sessions for a user
   * 
   * USE CASES:
   * - Show "currently watching" across devices
   * - Device management (end sessions on other devices)
   * - Concurrent streaming limits
   * - Session management dashboard
   */
  async getActiveStreams(userId: string) {
    try {
      Logger.debug('Getting active streaming sessions', {
        userId,
        category: 'streaming_service'
      });

      const activeSessions = await this.db.streamingSession.findMany({
        where: {
          userId,
          isActive: true,
          startTime: {
            gte: new Date(Date.now() - 24 * 60 * 60 * 1000) // Last 24 hours
          }
        },
        include: {
          content: {
            select: {
              id: true,
              title: true,
              type: true,
              posterUrl: true
            }
          },
          episode: {
            select: {
              id: true,
              title: true,
              episodeNumber: true,
              season: {
                select: {
                  seasonNumber: true
                }
              }
            }
          }
        },
        orderBy: {
          lastActivity: 'desc'
        }
      });

      const sessions = activeSessions.map(session => ({
        sessionId: session.id,
        startTime: session.startTime,
        lastActivity: session.lastActivity,
        deviceType: session.deviceType,
        quality: session.quality,
        currentTime: session.currentTime,
        content: {
          id: session.content?.id,
          title: session.content?.title,
          type: session.content?.type,
          posterUrl: session.content?.posterUrl
        },
        episode: session.episode ? {
          id: session.episode.id,
          title: session.episode.title,
          episodeNumber: session.episode.episodeNumber,
          seasonNumber: session.episode.season.seasonNumber
        } : null
      }));

      Logger.info('Active streaming sessions retrieved', {
        userId,
        sessionCount: sessions.length,
        category: 'streaming_service'
      });

      return sessions;

    } catch (error) {
      Logger.error('Failed to get active streaming sessions', error, {
        userId,
        category: 'streaming_service'
      });
      throw error;
    }
  }

  /**
   * Get streaming analytics for content or user
   * 
   * ANALYTICS PROVIDED:
   * - Total watch time
   * - Most popular content
   * - Peak viewing hours
   * - Device distribution
   * - Quality preferences
   * - Completion rates
   */
  async getStreamingAnalytics(params: {
    userId?: string;
    contentId?: string;
    dateFrom?: Date;
    dateTo?: Date;
    groupBy?: 'hour' | 'day' | 'week' | 'month';
  }) {
    try {
      const { userId, contentId, dateFrom, dateTo, groupBy = 'day' } = params;

      Logger.debug('Getting streaming analytics', {
        userId,
        contentId,
        dateFrom,
        dateTo,
        groupBy,
        category: 'streaming_service'
      });

      // Build where clause
      const whereClause: any = {};
      if (userId) whereClause.userId = userId;
      if (contentId) whereClause.contentId = contentId;
      if (dateFrom || dateTo) {
        whereClause.startTime = {};
        if (dateFrom) whereClause.startTime.gte = dateFrom;
        if (dateTo) whereClause.startTime.lte = dateTo;
      }

      // Get analytics data
      const [
        totalSessions,
        totalWatchTime,
        deviceStats,
        qualityStats,
        popularContent
      ] = await Promise.all([
        // Total sessions count
        this.db.streamingSession.count({ where: whereClause }),

        // Total watch time
        this.db.streamingSession.aggregate({
          where: whereClause,
          _sum: { totalWatchTime: true }
        }),

        // Device distribution
        this.db.streamingSession.groupBy({
          by: ['deviceType'],
          where: whereClause,
          _count: { deviceType: true }
        }),

        // Quality distribution
        this.db.streamingSession.groupBy({
          by: ['quality'],
          where: whereClause,
          _count: { quality: true }
        }),

        // Popular content
        this.db.streamingSession.groupBy({
          by: ['contentId'],
          where: whereClause,
          _count: { contentId: true },
          _sum: { totalWatchTime: true },
          orderBy: { _count: { contentId: 'desc' } },
          take: 10
        })
      ]);

      const analytics = {
        totalSessions,
        totalWatchTime: totalWatchTime._sum.totalWatchTime || 0,
        averageSessionTime: totalSessions > 0 ? 
          Math.round((totalWatchTime._sum.totalWatchTime || 0) / totalSessions) : 0,
        deviceDistribution: deviceStats.reduce((acc, stat) => {
          acc[stat.deviceType] = stat._count.deviceType;
          return acc;
        }, {} as Record<string, number>),
        qualityDistribution: qualityStats.reduce((acc, stat) => {
          acc[stat.quality] = stat._count.quality;
          return acc;
        }, {} as Record<string, number>),
        popularContent: popularContent.map(item => ({
          contentId: item.contentId,
          sessionCount: item._count.contentId,
          totalWatchTime: item._sum.totalWatchTime || 0
        }))
      };

      Logger.info('Streaming analytics retrieved', {
        userId,
        contentId,
        totalSessions,
        totalWatchTime: analytics.totalWatchTime,
        category: 'streaming_service'
      });

      return analytics;

    } catch (error) {
      Logger.error('Failed to get streaming analytics', error, {
        userId: params.userId,
        contentId: params.contentId,
        category: 'streaming_service'
      });
      throw error;
    }
  }

  /**
   * Generate secure streaming URL
   * 
   * PRIVATE METHOD - generates URLs for video streaming
   * In a real app, this would integrate with:
   * - AWS CloudFront (signed URLs)
   * - Google Cloud CDN
   * - Azure Media Services
   * - Custom video servers
   */
  private generateStreamingUrl(params: {
    sessionId: string;
    contentId: string;
    episodeId?: string;
    quality: string;
    userId: string;
  }): string {
    const { sessionId, contentId, episodeId, quality, userId } = params;
    
    // Create secure token with expiration
    const expirationTime = Date.now() + (8 * 60 * 60 * 1000); // 8 hours
    const token = Buffer.from(JSON.stringify({
      sessionId,
      userId,
      contentId,
      episodeId,
      quality,
      exp: expirationTime
    })).toString('base64');

    // In production, this would be your CDN domain
    const baseUrl = process.env.STREAMING_BASE_URL || 'https://stream.yourapp.com';
    const videoId = episodeId || contentId;
    
    return `${baseUrl}/stream/${videoId}/${quality}?token=${token}&session=${sessionId}`;
  }

  /**
   * Clean up old streaming sessions
   * 
   * MAINTENANCE FUNCTION:
   * - Remove old inactive sessions
   * - Clean up expired cache entries
   * - Archive session data for analytics
   * - Free up database space
   */
  async cleanupOldSessions(olderThanDays: number = 30) {
    try {
      const cutoffDate = new Date(Date.now() - olderThanDays * 24 * 60 * 60 * 1000);

      Logger.info('Cleaning up old streaming sessions', {
        cutoffDate,
        olderThanDays,
        category: 'streaming_maintenance'
      });

      // Count sessions to be cleaned up
      const sessionCount = await this.db.streamingSession.count({
        where: {
          startTime: { lt: cutoffDate },
          isActive: false
        }
      });

      // Delete old sessions
      const result = await this.db.streamingSession.deleteMany({
        where: {
          startTime: { lt: cutoffDate },
          isActive: false
        }
      });

      Logger.info('Old streaming sessions cleaned up', {
        deletedSessions: result.count,
        cutoffDate,
        category: 'streaming_maintenance'
      });

      return {
        deletedSessions: result.count,
        cutoffDate
      };

    } catch (error) {
      Logger.error('Failed to clean up old streaming sessions', error, {
        category: 'streaming_maintenance'
      });
      throw error;
    }
  }
}
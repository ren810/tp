/**
 * Recommendation Controller for Netflix-like Streaming Platform
 * 
 * CONTROLLER RESPONSIBILITIES:
 * - Handle HTTP requests for recommendation endpoints
 * - Validate request parameters and user permissions
 * - Call recommendation service methods
 * - Format and return API responses
 * - Handle errors and edge cases
 * 
 * RECOMMENDATION ENDPOINTS:
 * 1. GET /recommendations - Get personalized recommendations
 * 2. POST /recommendations/feedback - Record user feedback
 * 3. GET /recommendations/trending - Get trending content
 * 4. GET /recommendations/similar/:contentId - Get similar content
 * 5. GET /recommendations/genres/:genre - Get genre-based recommendations
 */

import { Request, Response } from 'express';
import { RecommendationService } from '../services/recommendation.service';
import Logger from '../utils/logger';
import { 
  validateRequest, 
  validateUUID, 
  validateEnum, 
  validateArray,
  validateNumber 
} from '../utils/validation';
import { 
  ValidationError, 
  NotFoundError, 
  UnauthorizedError 
} from '../utils/errors';
import { AuthenticatedRequest } from '../types/auth';

export class RecommendationController {
  private recommendationService: RecommendationService;

  constructor(recommendationService: RecommendationService) {
    this.recommendationService = recommendationService;
  }

  /**
   * Get personalized recommendations for user
   * 
   * ENDPOINT: GET /api/recommendations
   * AUTH: Required
   * 
   * QUERY PARAMETERS:
   * - limit (optional): Number of recommendations (default: 20, max: 50)
   * - contentTypes (optional): Array of content types to include
   * - excludeWatched (optional): Exclude already watched content (default: true)
   * - includeGenres (optional): Array of genres to include
   * - excludeGenres (optional): Array of genres to exclude
   * - minRating (optional): Minimum content rating (0-5)
   * - diversityWeight (optional): Weight for diversity algorithm (0-1)
   */
  getPersonalizedRecommendations = async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        throw new UnauthorizedError('User authentication required');
      }

      Logger.debug('Processing personalized recommendations request', {
        userId,
        query: req.query,
        category: 'recommendation_controller'
      });

      // Validate and parse query parameters
      const {
        limit = 20,
        contentTypes,
        excludeWatched = true,
        includeGenres,
        excludeGenres,
        minRating = 0,
        diversityWeight = 0.3
      } = req.query;

      // Validate parameters
      const parsedLimit = validateNumber(limit as string, 'limit', { min: 1, max: 50 });
      const parsedMinRating = validateNumber(minRating as string, 'minRating', { min: 0, max: 5 });
      const parsedDiversityWeight = validateNumber(diversityWeight as string, 'diversityWeight', { min: 0, max: 1 });
      
      let parsedContentTypes: string[] | undefined;
      if (contentTypes) {
        parsedContentTypes = Array.isArray(contentTypes) 
          ? contentTypes as string[]
          : [contentTypes as string];
        
        // Validate content types
        const validTypes = ['MOVIE', 'TV_SHOW', 'DOCUMENTARY', 'SERIES', 'SHORT'];
        parsedContentTypes.forEach(type => {
          if (!validTypes.includes(type)) {
            throw new ValidationError(`Invalid content type: ${type}`);
          }
        });
      }

      let parsedIncludeGenres: string[] | undefined;
      if (includeGenres) {
        parsedIncludeGenres = Array.isArray(includeGenres) 
          ? includeGenres as string[]
          : [includeGenres as string];
      }

      let parsedExcludeGenres: string[] | undefined;
      if (excludeGenres) {
        parsedExcludeGenres = Array.isArray(excludeGenres) 
          ? excludeGenres as string[]
          : [excludeGenres as string];
      }

      // Get recommendations
      const recommendations = await this.recommendationService.getPersonalizedRecommendations({
        userId,
        limit: parsedLimit,
        contentTypes: parsedContentTypes,
        excludeWatched: excludeWatched === 'true' || excludeWatched === true,
        includeGenres: parsedIncludeGenres,
        excludeGenres: parsedExcludeGenres,
        minRating: parsedMinRating,
        diversityWeight: parsedDiversityWeight
      });

      Logger.info('Personalized recommendations retrieved', {
        userId,
        recommendationCount: recommendations.length,
        category: 'recommendation_controller'
      });

      res.status(200).json({
        success: true,
        message: 'Personalized recommendations retrieved successfully',
        data: {
          recommendations,
          metadata: {
            totalCount: recommendations.length,
            userId,
            generatedAt: new Date().toISOString(),
            parameters: {
              limit: parsedLimit,
              contentTypes: parsedContentTypes,
              excludeWatched,
              includeGenres: parsedIncludeGenres,
              excludeGenres: parsedExcludeGenres,
              minRating: parsedMinRating,
              diversityWeight: parsedDiversityWeight
            }
          }
        }
      });

    } catch (error) {
      Logger.error('Failed to get personalized recommendations', error, {
        userId: req.user?.id,
        category: 'recommendation_controller'
      });

      if (error instanceof ValidationError || error instanceof UnauthorizedError) {
        res.status(error instanceof ValidationError ? 400 : 401).json({
          success: false,
          error: error.message,
          code: error instanceof ValidationError ? 'VALIDATION_ERROR' : 'UNAUTHORIZED'
        });
      } else {
        res.status(500).json({
          success: false,
          error: 'Failed to get recommendations',
          code: 'RECOMMENDATION_ERROR'
        });
      }
    }
  };

  /**
   * Record user feedback on recommendations
   * 
   * ENDPOINT: POST /api/recommendations/feedback
   * AUTH: Required
   * 
   * REQUEST BODY:
   * - contentId: UUID of the content
   * - action: 'view' | 'like' | 'dislike' | 'ignore' | 'watch'
   * - recommendationSource (optional): Source of the recommendation
   * - recommendationScore (optional): Score of the recommendation
   */
  recordRecommendationFeedback = async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        throw new UnauthorizedError('User authentication required');
      }

      Logger.debug('Recording recommendation feedback', {
        userId,
        body: req.body,
        category: 'recommendation_controller'
      });

      // Validate request body
      const { contentId, action, recommendationSource, recommendationScore } = req.body;

      validateRequest(req.body, [
        { field: 'contentId', type: 'string', required: true },
        { field: 'action', type: 'string', required: true },
        { field: 'recommendationSource', type: 'string', required: false },
        { field: 'recommendationScore', type: 'number', required: false }
      ]);

      // Validate contentId format
      validateUUID(contentId, 'contentId');

      // Validate action
      const validActions = ['view', 'like', 'dislike', 'ignore', 'watch'];
      if (!validActions.includes(action)) {
        throw new ValidationError(`Invalid action. Must be one of: ${validActions.join(', ')}`);
      }

      // Validate recommendationScore if provided
      if (recommendationScore !== undefined) {
        validateNumber(recommendationScore, 'recommendationScore', { min: 0, max: 1 });
      }

      // Record feedback
      await this.recommendationService.recordRecommendationFeedback({
        userId,
        contentId,
        action,
        recommendationSource,
        recommendationScore
      });

      Logger.info('Recommendation feedback recorded', {
        userId,
        contentId,
        action,
        category: 'recommendation_controller'
      });

      res.status(200).json({
        success: true,
        message: 'Recommendation feedback recorded successfully',
        data: {
          userId,
          contentId,
          action,
          recordedAt: new Date().toISOString()
        }
      });

    } catch (error) {
      Logger.error('Failed to record recommendation feedback', error, {
        userId: req.user?.id,
        category: 'recommendation_controller'
      });

      if (error instanceof ValidationError || error instanceof UnauthorizedError) {
        res.status(error instanceof ValidationError ? 400 : 401).json({
          success: false,
          error: error.message,
          code: error instanceof ValidationError ? 'VALIDATION_ERROR' : 'UNAUTHORIZED'
        });
      } else {
        res.status(500).json({
          success: false,
          error: 'Failed to record feedback',
          code: 'FEEDBACK_ERROR'
        });
      }
    }
  };

  /**
   * Get trending recommendations
   * 
   * ENDPOINT: GET /api/recommendations/trending
   * AUTH: Optional (better recommendations if authenticated)
   * 
   * QUERY PARAMETERS:
   * - limit (optional): Number of recommendations (default: 20, max: 50)
   * - contentTypes (optional): Array of content types to include
   * - timeframe (optional): 'daily' | 'weekly' | 'monthly' (default: 'weekly')
   * - genre (optional): Specific genre to filter by
   */
  getTrendingRecommendations = async (req: Request, res: Response) => {
    try {
      const userId = (req as AuthenticatedRequest).user?.id; // Optional auth

      Logger.debug('Processing trending recommendations request', {
        userId: userId || 'anonymous',
        query: req.query,
        category: 'recommendation_controller'
      });

      const {
        limit = 20,
        contentTypes,
        timeframe = 'weekly',
        genre
      } = req.query;

      // Validate parameters
      const parsedLimit = validateNumber(limit as string, 'limit', { min: 1, max: 50 });

      let parsedContentTypes: string[] | undefined;
      if (contentTypes) {
        parsedContentTypes = Array.isArray(contentTypes) 
          ? contentTypes as string[]
          : [contentTypes as string];
      }

      // Validate timeframe
      const validTimeframes = ['daily', 'weekly', 'monthly'];
      if (timeframe && !validTimeframes.includes(timeframe as string)) {
        throw new ValidationError(`Invalid timeframe. Must be one of: ${validTimeframes.join(', ')}`);
      }

      // For trending recommendations, we'll use a simplified approach
      // In production, you'd have sophisticated trending algorithms
      let userProfile = null;
      if (userId) {
        // Get user profile if authenticated for better filtering
        userProfile = { 
          userId, 
          preferredGenres: genre ? [genre as string] : undefined,
          contentRating: 'MATURE' // Default fallback
        };
      }

      // Get trending recommendations using the recommendation service
      const recommendations = await this.recommendationService['getTrendingRecommendations'](
        userProfile || { 
          userId: 'anonymous', 
          preferredGenres: genre ? [genre as string] : undefined,
          contentRating: 'MATURE'
        }, 
        parsedLimit
      );

      // Filter by content types if specified
      let filteredRecommendations = recommendations;
      if (parsedContentTypes?.length) {
        filteredRecommendations = recommendations.filter(rec => 
          parsedContentTypes!.includes(rec.type)
        );
      }

      Logger.info('Trending recommendations retrieved', {
        userId: userId || 'anonymous',
        recommendationCount: filteredRecommendations.length,
        timeframe,
        category: 'recommendation_controller'
      });

      res.status(200).json({
        success: true,
        message: 'Trending recommendations retrieved successfully',
        data: {
          recommendations: filteredRecommendations,
          metadata: {
            totalCount: filteredRecommendations.length,
            timeframe,
            generatedAt: new Date().toISOString(),
            parameters: {
              limit: parsedLimit,
              contentTypes: parsedContentTypes,
              genre,
              authenticated: !!userId
            }
          }
        }
      });

    } catch (error) {
      Logger.error('Failed to get trending recommendations', error, {
        userId: (req as AuthenticatedRequest).user?.id,
        category: 'recommendation_controller'
      });

      if (error instanceof ValidationError) {
        res.status(400).json({
          success: false,
          error: error.message,
          code: 'VALIDATION_ERROR'
        });
      } else {
        res.status(500).json({
          success: false,
          error: 'Failed to get trending recommendations',
          code: 'TRENDING_ERROR'
        });
      }
    }
  };

  /**
   * Get recommendations similar to specific content
   * 
   * ENDPOINT: GET /api/recommendations/similar/:contentId
   * AUTH: Optional
   * 
   * PARAMETERS:
   * - contentId: UUID of the content to find similar items for
   * 
   * QUERY PARAMETERS:
   * - limit (optional): Number of recommendations (default: 10, max: 30)
   * - excludeWatched (optional): Exclude watched content if authenticated
   */
  getSimilarContentRecommendations = async (req: Request, res: Response) => {
    try {
      const { contentId } = req.params;
      const userId = (req as AuthenticatedRequest).user?.id; // Optional auth

      Logger.debug('Processing similar content recommendations request', {
        contentId,
        userId: userId || 'anonymous',
        category: 'recommendation_controller'
      });

      // Validate contentId
      validateUUID(contentId, 'contentId');

      const { limit = 10, excludeWatched = false } = req.query;
      const parsedLimit = validateNumber(limit as string, 'limit', { min: 1, max: 30 });

      // This would typically be implemented as a separate method in the recommendation service
      // For now, we'll simulate it using content-based filtering
      
      // First, get the target content to analyze
      // This would be implemented in the service layer
      const similarRecommendations = []; // Placeholder

      Logger.info('Similar content recommendations retrieved', {
        contentId,
        userId: userId || 'anonymous',
        recommendationCount: similarRecommendations.length,
        category: 'recommendation_controller'
      });

      res.status(200).json({
        success: true,
        message: 'Similar content recommendations retrieved successfully',
        data: {
          recommendations: similarRecommendations,
          metadata: {
            totalCount: similarRecommendations.length,
            targetContentId: contentId,
            generatedAt: new Date().toISOString(),
            parameters: {
              limit: parsedLimit,
              excludeWatched,
              authenticated: !!userId
            }
          }
        }
      });

    } catch (error) {
      Logger.error('Failed to get similar content recommendations', error, {
        contentId: req.params.contentId,
        userId: (req as AuthenticatedRequest).user?.id,
        category: 'recommendation_controller'
      });

      if (error instanceof ValidationError) {
        res.status(400).json({
          success: false,
          error: error.message,
          code: 'VALIDATION_ERROR'
        });
      } else {
        res.status(500).json({
          success: false,
          error: 'Failed to get similar content recommendations',
          code: 'SIMILAR_CONTENT_ERROR'
        });
      }
    }
  };

  /**
   * Get genre-based recommendations
   * 
   * ENDPOINT: GET /api/recommendations/genres/:genre
   * AUTH: Optional
   * 
   * PARAMETERS:
   * - genre: Name of the genre
   * 
   * QUERY PARAMETERS:
   * - limit (optional): Number of recommendations (default: 20, max: 50)
   * - contentTypes (optional): Array of content types to include
   * - minRating (optional): Minimum content rating
   * - sortBy (optional): 'popular' | 'recent' | 'rating' (default: 'popular')
   */
  getGenreRecommendations = async (req: Request, res: Response) => {
    try {
      const { genre } = req.params;
      const userId = (req as AuthenticatedRequest).user?.id; // Optional auth

      Logger.debug('Processing genre recommendations request', {
        genre,
        userId: userId || 'anonymous',
        query: req.query,
        category: 'recommendation_controller'
      });

      // Validate genre parameter
      if (!genre || genre.trim().length === 0) {
        throw new ValidationError('Genre parameter is required');
      }

      const {
        limit = 20,
        contentTypes,
        minRating = 0,
        sortBy = 'popular'
      } = req.query;

      // Validate parameters
      const parsedLimit = validateNumber(limit as string, 'limit', { min: 1, max: 50 });
      const parsedMinRating = validateNumber(minRating as string, 'minRating', { min: 0, max: 5 });

      let parsedContentTypes: string[] | undefined;
      if (contentTypes) {
        parsedContentTypes = Array.isArray(contentTypes) 
          ? contentTypes as string[]
          : [contentTypes as string];
      }

      // Validate sortBy
      const validSortOptions = ['popular', 'recent', 'rating'];
      if (sortBy && !validSortOptions.includes(sortBy as string)) {
        throw new ValidationError(`Invalid sortBy option. Must be one of: ${validSortOptions.join(', ')}`);
      }

      // Get genre-based recommendations
      const recommendations = await this.recommendationService['getGenreBasedRecommendations'](
        [genre], 
        parsedLimit
      );

      // Apply additional filters
      let filteredRecommendations = recommendations;

      // Filter by content types
      if (parsedContentTypes?.length) {
        filteredRecommendations = filteredRecommendations.filter(rec => 
          parsedContentTypes!.includes(rec.type)
        );
      }

      // Filter by minimum rating
      if (parsedMinRating > 0) {
        filteredRecommendations = filteredRecommendations.filter(rec => 
          (rec.averageRating || 0) >= parsedMinRating
        );
      }

      // Sort recommendations
      switch (sortBy) {
        case 'recent':
          filteredRecommendations.sort((a, b) => 
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
          break;
        case 'rating':
          filteredRecommendations.sort((a, b) => 
            (b.averageRating || 0) - (a.averageRating || 0)
          );
          break;
        case 'popular':
        default:
          // Already sorted by popularity in service
          break;
      }

      // Limit results
      filteredRecommendations = filteredRecommendations.slice(0, parsedLimit);

      Logger.info('Genre recommendations retrieved', {
        genre,
        userId: userId || 'anonymous',
        recommendationCount: filteredRecommendations.length,
        sortBy,
        category: 'recommendation_controller'
      });

      res.status(200).json({
        success: true,
        message: `Recommendations for ${genre} genre retrieved successfully`,
        data: {
          recommendations: filteredRecommendations,
          metadata: {
            totalCount: filteredRecommendations.length,
            genre,
            generatedAt: new Date().toISOString(),
            parameters: {
              limit: parsedLimit,
              contentTypes: parsedContentTypes,
              minRating: parsedMinRating,
              sortBy,
              authenticated: !!userId
            }
          }
        }
      });

    } catch (error) {
      Logger.error('Failed to get genre recommendations', error, {
        genre: req.params.genre,
        userId: (req as AuthenticatedRequest).user?.id,
        category: 'recommendation_controller'
      });

      if (error instanceof ValidationError) {
        res.status(400).json({
          success: false,
          error: error.message,
          code: 'VALIDATION_ERROR'
        });
      } else {
        res.status(500).json({
          success: false,
          error: 'Failed to get genre recommendations',
          code: 'GENRE_RECOMMENDATION_ERROR'
        });
      }
    }
  };

  /**
   * Get recommendation statistics for analytics
   * 
   * ENDPOINT: GET /api/recommendations/stats
   * AUTH: Required (Admin or Content Manager)
   * 
   * QUERY PARAMETERS:
   * - timeframe (optional): 'daily' | 'weekly' | 'monthly' (default: 'weekly')
   * - userId (optional): Specific user stats (admin only)
   */
  getRecommendationStats = async (req: AuthenticatedRequest, res: Response) => {
    try {
      const currentUserId = req.user?.id;
      const userRole = req.user?.role;

      if (!currentUserId) {
        throw new UnauthorizedError('User authentication required');
      }

      Logger.debug('Processing recommendation stats request', {
        userId: currentUserId,
        role: userRole,
        query: req.query,
        category: 'recommendation_controller'
      });

      // Check permissions
      if (!['ADMIN', 'CONTENT_MANAGER'].includes(userRole || '')) {
        throw new UnauthorizedError('Insufficient permissions to view recommendation stats');
      }

      const { timeframe = 'weekly', userId } = req.query;

      // Validate parameters
      const validTimeframes = ['daily', 'weekly', 'monthly'];
      if (timeframe && !validTimeframes.includes(timeframe as string)) {
        throw new ValidationError(`Invalid timeframe. Must be one of: ${validTimeframes.join(', ')}`);
      }

      if (userId) {
        validateUUID(userId as string, 'userId');
      }

      // This would typically fetch recommendation statistics
      // For now, return a placeholder response
      const stats = {
        totalRecommendations: 0,
        successfulRecommendations: 0,
        feedbackCount: 0,
        averageEngagementRate: 0,
        topRecommendationSources: [],
        genreDistribution: {},
        timeframe,
        generatedAt: new Date().toISOString()
      };

      Logger.info('Recommendation stats retrieved', {
        userId: currentUserId,
        targetUserId: userId,
        timeframe,
        category: 'recommendation_controller'
      });

      res.status(200).json({
        success: true,
        message: 'Recommendation statistics retrieved successfully',
        data: stats
      });

    } catch (error) {
      Logger.error('Failed to get recommendation stats', error, {
        userId: req.user?.id,
        category: 'recommendation_controller'
      });

      if (error instanceof ValidationError || error instanceof UnauthorizedError) {
        res.status(error instanceof ValidationError ? 400 : 403).json({
          success: false,
          error: error.message,
          code: error instanceof ValidationError ? 'VALIDATION_ERROR' : 'UNAUTHORIZED'
        });
      } else {
        res.status(500).json({
          success: false,
          error: 'Failed to get recommendation statistics',
          code: 'STATS_ERROR'
        });
      }
    }
  };
}
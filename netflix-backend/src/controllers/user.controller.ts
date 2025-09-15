/**
 * User Controller for Netflix-like Streaming Platform
 * 
 * WHAT IS A CONTROLLER:
 * - Controllers handle HTTP requests and responses (like GET, POST, PUT, DELETE)
 * - They receive data from the frontend (React/Vue/Angular app)
 * - They validate the input data
 * - They call services to do the actual work
 * - They send responses back to the frontend
 * 
 * WHAT THIS CONTROLLER DOES:
 * - Handle user profile requests (get/update profile)
 * - Manage user preferences (video quality, language, etc.)
 * - Handle favorites (add/remove/list)
 * - Track viewing progress and continue watching
 * - Provide user statistics and analytics
 * 
 * HTTP STATUS CODES USED:
 * - 200: Success (everything worked fine)
 * - 201: Created (something new was created)
 * - 400: Bad Request (invalid input from user)
 * - 401: Unauthorized (user not logged in)
 * - 404: Not Found (resource doesn't exist)
 * - 409: Conflict (already exists)
 * - 500: Internal Server Error (something went wrong on our side)
 */

import { Request, Response } from 'express';
import { UserService } from '../services/user.service';
import { AuthenticatedRequest } from '../types/auth.types';
import Logger from '../utils/logger';
import { 
  ValidationError, 
  NotFoundError, 
  ConflictError,
  UnauthorizedError 
} from '../utils/errors';
import { userValidation, validateRequest } from '../utils/userValidation';

export class UserController {
  private userService: UserService;

  constructor(userService: UserService) {
    this.userService = userService;
  }

  /**
   * GET /api/users/profile
   * Get current user's profile information
   * 
   * HOW THIS WORKS:
   * 1. User is already authenticated (middleware checked this)
   * 2. We get user ID from the JWT token
   * 3. We call service to get profile data
   * 4. We return the profile data as JSON
   */
  async getProfile(req: AuthenticatedRequest, res: Response) {
    try {
      Logger.info('Getting user profile', {
        userId: req.user.id,
        category: 'user_controller'
      });

      // The user ID comes from JWT token (set by auth middleware)
      const profile = await this.userService.getUserProfile(req.user.id);

      res.status(200).json({
        success: true,
        message: 'Profile retrieved successfully',
        data: profile
      });

    } catch (error) {
      Logger.error('Failed to get user profile', error, {
        userId: req.user?.id,
        category: 'user_controller'
      });

      if (error instanceof NotFoundError) {
        return res.status(404).json({
          success: false,
          message: 'User profile not found',
          error: 'PROFILE_NOT_FOUND'
        });
      }

      res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: 'INTERNAL_ERROR'
      });
    }
  }

  /**
   * PUT /api/users/profile
   * Update current user's profile information
   * 
   * REQUEST BODY EXAMPLE:
   * {
   *   "firstName": "John",
   *   "lastName": "Doe",
   *   "bio": "I love movies and TV shows",
   *   "avatar": "https://example.com/avatar.jpg",
   *   "dateOfBirth": "1990-01-01",
   *   "country": "US",
   *   "language": "en",
   *   "timezone": "America/New_York"
   * }
   */
  async updateProfile(req: AuthenticatedRequest, res: Response) {
    try {
      Logger.info('Updating user profile', {
        userId: req.user.id,
        fieldsToUpdate: Object.keys(req.body),
        category: 'user_controller'
      });

      // STEP 1: Validate input data
      const validation = userValidation.updateProfile.safeParse(req.body);
      if (!validation.success) {
        Logger.warn('Invalid profile update data', {
          userId: req.user.id,
          errors: validation.error.errors,
          category: 'user_controller'
        });

        return res.status(400).json({
          success: false,
          message: 'Invalid input data',
          error: 'VALIDATION_ERROR',
          details: validation.error.errors
        });
      }

      // STEP 2: Update profile using service
      const updatedProfile = await this.userService.updateProfile(req.user.id, validation.data);

      Logger.info('User profile updated successfully', {
        userId: req.user.id,
        category: 'user_controller'
      });

      res.status(200).json({
        success: true,
        message: 'Profile updated successfully',
        data: updatedProfile
      });

    } catch (error) {
      Logger.error('Failed to update user profile', error, {
        userId: req.user?.id,
        category: 'user_controller'
      });

      if (error instanceof NotFoundError) {
        return res.status(404).json({
          success: false,
          message: 'User profile not found',
          error: 'PROFILE_NOT_FOUND'
        });
      }

      if (error instanceof ValidationError) {
        return res.status(400).json({
          success: false,
          message: error.message,
          error: 'VALIDATION_ERROR'
        });
      }

      res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: 'INTERNAL_ERROR'
      });
    }
  }

  /**
   * PUT /api/users/preferences
   * Update user's viewing preferences
   * 
   * REQUEST BODY EXAMPLE:
   * {
   *   "preferredGenres": ["Action", "Comedy", "Drama"],
   *   "videoQuality": "1080p",
   *   "autoplayNext": true,
   *   "autoplayPreviews": false,
   *   "subtitleLanguage": "en",
   *   "audioLanguage": "original",
   *   "maturityLevel": "mature",
   *   "allowRecommendations": true
   * }
   */
  async updatePreferences(req: AuthenticatedRequest, res: Response) {
    try {
      Logger.info('Updating user preferences', {
        userId: req.user.id,
        preferencesToUpdate: Object.keys(req.body),
        category: 'user_controller'
      });

      // Validate input
      const validation = userValidation.updatePreferences.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({
          success: false,
          message: 'Invalid preferences data',
          error: 'VALIDATION_ERROR',
          details: validation.error.errors
        });
      }

      // Update preferences
      const updatedPreferences = await this.userService.updatePreferences(req.user.id, validation.data);

      res.status(200).json({
        success: true,
        message: 'Preferences updated successfully',
        data: updatedPreferences
      });

    } catch (error) {
      Logger.error('Failed to update user preferences', error, {
        userId: req.user?.id,
        category: 'user_controller'
      });

      if (error instanceof NotFoundError) {
        return res.status(404).json({
          success: false,
          message: 'User profile not found',
          error: 'PROFILE_NOT_FOUND'
        });
      }

      res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: 'INTERNAL_ERROR'
      });
    }
  }

  /**
   * POST /api/users/favorites/:contentId
   * Add content to user's favorites (My List)
   * 
   * URL PARAMETER:
   * - contentId: The ID of the movie or TV show to add
   * 
   * EXAMPLE: POST /api/users/favorites/movie-123
   */
  async addToFavorites(req: AuthenticatedRequest, res: Response) {
    try {
      const { contentId } = req.params;

      Logger.info('Adding content to favorites', {
        userId: req.user.id,
        contentId,
        category: 'user_controller'
      });

      // Validate contentId
      if (!contentId || contentId.trim() === '') {
        return res.status(400).json({
          success: false,
          message: 'Content ID is required',
          error: 'MISSING_CONTENT_ID'
        });
      }

      // Add to favorites
      const favorite = await this.userService.addToFavorites(req.user.id, contentId);

      res.status(201).json({
        success: true,
        message: 'Content added to favorites',
        data: favorite
      });

    } catch (error) {
      Logger.error('Failed to add to favorites', error, {
        userId: req.user?.id,
        contentId: req.params.contentId,
        category: 'user_controller'
      });

      if (error instanceof ConflictError) {
        return res.status(409).json({
          success: false,
          message: 'Content is already in your favorites',
          error: 'ALREADY_IN_FAVORITES'
        });
      }

      if (error instanceof NotFoundError) {
        return res.status(404).json({
          success: false,
          message: 'Content not found',
          error: 'CONTENT_NOT_FOUND'
        });
      }

      res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: 'INTERNAL_ERROR'
      });
    }
  }

  /**
   * DELETE /api/users/favorites/:contentId
   * Remove content from user's favorites
   */
  async removeFromFavorites(req: AuthenticatedRequest, res: Response) {
    try {
      const { contentId } = req.params;

      Logger.info('Removing content from favorites', {
        userId: req.user.id,
        contentId,
        category: 'user_controller'
      });

      await this.userService.removeFromFavorites(req.user.id, contentId);

      res.status(200).json({
        success: true,
        message: 'Content removed from favorites'
      });

    } catch (error) {
      Logger.error('Failed to remove from favorites', error, {
        userId: req.user?.id,
        contentId: req.params.contentId,
        category: 'user_controller'
      });

      if (error instanceof NotFoundError) {
        return res.status(404).json({
          success: false,
          message: 'Favorite not found',
          error: 'FAVORITE_NOT_FOUND'
        });
      }

      res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: 'INTERNAL_ERROR'
      });
    }
  }

  /**
   * GET /api/users/favorites
   * Get user's favorites list with pagination
   * 
   * QUERY PARAMETERS:
   * - page: Page number (default: 1)
   * - limit: Items per page (default: 20, max: 100)
   * 
   * EXAMPLE: GET /api/users/favorites?page=2&limit=10
   */
  async getFavorites(req: AuthenticatedRequest, res: Response) {
    try {
      // Parse pagination parameters with defaults
      const page = Math.max(1, parseInt(req.query.page as string) || 1);
      const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 20));

      Logger.debug('Getting user favorites', {
        userId: req.user.id,
        page,
        limit,
        category: 'user_controller'
      });

      const favorites = await this.userService.getFavorites(req.user.id, page, limit);

      res.status(200).json({
        success: true,
        message: 'Favorites retrieved successfully',
        data: favorites
      });

    } catch (error) {
      Logger.error('Failed to get favorites', error, {
        userId: req.user?.id,
        category: 'user_controller'
      });

      res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: 'INTERNAL_ERROR'
      });
    }
  }

  /**
   * POST /api/users/watch-progress
   * Update viewing progress for content
   * 
   * REQUEST BODY EXAMPLE:
   * {
   *   "contentId": "movie-123", // for movies
   *   "episodeId": "episode-456", // for TV show episodes
   *   "progress": 1800, // seconds watched (30 minutes)
   *   "totalDuration": 5400 // total duration in seconds (90 minutes)
   * }
   */
  async updateWatchProgress(req: AuthenticatedRequest, res: Response) {
    try {
      Logger.debug('Updating watch progress', {
        userId: req.user.id,
        body: req.body,
        category: 'user_controller'
      });

      // Validate input
      const validation = userValidation.watchProgress.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({
          success: false,
          message: 'Invalid watch progress data',
          error: 'VALIDATION_ERROR',
          details: validation.error.errors
        });
      }

      const progress = await this.userService.updateWatchProgress(req.user.id, validation.data);

      res.status(200).json({
        success: true,
        message: 'Watch progress updated',
        data: progress
      });

    } catch (error) {
      Logger.error('Failed to update watch progress', error, {
        userId: req.user?.id,
        category: 'user_controller'
      });

      res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: 'INTERNAL_ERROR'
      });
    }
  }

  /**
   * GET /api/users/continue-watching
   * Get user's continue watching list
   * 
   * QUERY PARAMETERS:
   * - limit: Maximum items to return (default: 10, max: 50)
   * 
   * WHAT THIS RETURNS:
   * - List of content user started watching but didn't finish
   * - Includes current progress and percentage completed
   * - Sorted by most recently watched
   */
  async getContinueWatching(req: AuthenticatedRequest, res: Response) {
    try {
      const limit = Math.min(50, Math.max(1, parseInt(req.query.limit as string) || 10));

      Logger.debug('Getting continue watching list', {
        userId: req.user.id,
        limit,
        category: 'user_controller'
      });

      const continueWatching = await this.userService.getContinueWatching(req.user.id, limit);

      res.status(200).json({
        success: true,
        message: 'Continue watching list retrieved',
        data: continueWatching
      });

    } catch (error) {
      Logger.error('Failed to get continue watching list', error, {
        userId: req.user?.id,
        category: 'user_controller'
      });

      res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: 'INTERNAL_ERROR'
      });
    }
  }

  /**
   * GET /api/users/stats
   * Get user's viewing statistics
   * 
   * WHAT THIS RETURNS:
   * - Total time watched
   * - Favorite genres
   * - Content type breakdown (movies vs TV shows)
   * - Account age and activity patterns
   * - Used for user dashboard and analytics
   */
  async getUserStats(req: AuthenticatedRequest, res: Response) {
    try {
      Logger.debug('Getting user statistics', {
        userId: req.user.id,
        category: 'user_controller'
      });

      const stats = await this.userService.getUserStats(req.user.id);

      res.status(200).json({
        success: true,
        message: 'User statistics retrieved',
        data: stats
      });

    } catch (error) {
      Logger.error('Failed to get user statistics', error, {
        userId: req.user?.id,
        category: 'user_controller'
      });

      res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: 'INTERNAL_ERROR'
      });
    }
  }
}
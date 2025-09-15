/**
 * Content Controller for Netflix-like Streaming Platform
 * 
 * WHAT IS A CONTENT CONTROLLER:
 * - Handles HTTP requests related to movies, TV shows, and other content
 * - Processes search queries, filtering, and content discovery
 * - Manages content recommendations and trending algorithms
 * - Returns formatted JSON responses to frontend applications
 * 
 * MAIN RESPONSIBILITIES:
 * - Content browsing and discovery (search, browse by genre)
 * - Content details with user-specific data
 * - Trending content and recommendations  
 * - Featured content for homepage
 * - Content analytics and statistics
 * 
 * HTTP ENDPOINTS HANDLED:
 * - GET /content/:id - Get specific content details
 * - GET /content/search - Search content with filters
 * - GET /content/trending - Get trending content
 * - GET /content/featured - Get featured content for homepage
 * - GET /content/recommendations - Get personalized recommendations
 * - GET /content/genre/:genre - Browse content by genre
 */

import { Request, Response } from 'express';
import { ContentService } from '../services/content.service';
import { AuthenticatedRequest } from '../types/auth.types';
import Logger from '../utils/logger';
import { 
  ValidationError, 
  NotFoundError, 
  ConflictError 
} from '../utils/errors';
import { contentValidation, validateRequest } from '../utils/contentValidation';

export class ContentController {
  private contentService: ContentService;

  constructor(contentService: ContentService) {
    this.contentService = contentService;
  }

  /**
   * GET /api/content/:id
   * Get specific content details by ID
   * 
   * WHAT THIS RETURNS:
   * - Complete content information (title, description, cast, etc.)
   * - Seasons and episodes for TV shows
   * - User-specific data if authenticated (favorites, watch progress)
   * - Related content suggestions
   * 
   * URL PARAMETERS:
   * - id: Content ID (required)
   * 
   * QUERY PARAMETERS:
   * - includeUserData: Include user-specific data (default: true if authenticated)
   * 
   * EXAMPLE: GET /api/content/movie-123?includeUserData=true
   */
  async getContentById(req: AuthenticatedRequest, res: Response) {
    try {
      const { id: contentId } = req.params;
      const userId = req.user?.id; // Optional - only if authenticated
      const includeUserData = req.query.includeUserData !== 'false';

      Logger.info('Getting content details', {
        contentId,
        userId: userId || 'anonymous',
        includeUserData,
        category: 'content_controller'
      });

      // Validate content ID
      if (!contentId || contentId.trim() === '') {
        return res.status(400).json({
          success: false,
          message: 'Content ID is required',
          error: 'MISSING_CONTENT_ID'
        });
      }

      // Get content from service
      const content = await this.contentService.getContentById(
        contentId, 
        (userId && includeUserData) ? userId : undefined
      );

      res.status(200).json({
        success: true,
        message: 'Content retrieved successfully',
        data: content
      });

    } catch (error) {
      Logger.error('Failed to get content details', error, {
        contentId: req.params.id,
        userId: req.user?.id,
        category: 'content_controller'
      });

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
   * GET /api/content/search
   * Search content with advanced filtering and sorting
   * 
   * SEARCH CAPABILITIES:
   * - Text search across title, description, cast, crew
   * - Filter by content type (movie, TV show, documentary, etc.)
   * - Filter by genre, release year, content rating, language
   * - Sort by relevance, popularity, rating, release date, title
   * - Pagination support for large result sets
   * 
   * QUERY PARAMETERS:
   * - q or query: Search text (optional)
   * - type: Content type filter (optional)
   * - genres: Comma-separated genre names (optional)
   * - year or releaseYear: Release year filter (optional)  
   * - rating or contentRating: Content rating filter (optional)
   * - language: Language filter (optional)
   * - sortBy: Sort field (relevance, popularity, rating, release_date, title)
   * - sortOrder: Sort direction (asc, desc)
   * - page: Page number (default: 1)
   * - limit: Items per page (default: 20, max: 100)
   * 
   * EXAMPLES:
   * - /api/content/search?q=batman&type=MOVIE&sortBy=rating
   * - /api/content/search?genres=Action,Comedy&year=2023&page=2
   */
  async searchContent(req: AuthenticatedRequest, res: Response) {
    try {
      // Parse and validate query parameters
      const searchParams = {
        query: (req.query.q || req.query.query) as string || '',
        type: req.query.type as any,
        genres: req.query.genres ? String(req.query.genres).split(',').map(g => g.trim()) : [],
        releaseYear: req.query.year || req.query.releaseYear ? parseInt(String(req.query.year || req.query.releaseYear)) : undefined,
        contentRating: req.query.rating || req.query.contentRating as string,
        language: req.query.language as string,
        sortBy: (req.query.sortBy as any) || 'relevance',
        sortOrder: (req.query.sortOrder as any) || 'desc',
        page: Math.max(1, parseInt(String(req.query.page)) || 1),
        limit: Math.min(100, Math.max(1, parseInt(String(req.query.limit)) || 20)),
        userId: req.user?.id
      };

      Logger.debug('Searching content', {
        searchParams: {
          ...searchParams,
          userId: searchParams.userId ? 'authenticated' : 'anonymous'
        },
        category: 'content_controller'
      });

      // Validate search parameters
      if (searchParams.query && searchParams.query.length > 100) {
        return res.status(400).json({
          success: false,
          message: 'Search query too long (max 100 characters)',
          error: 'QUERY_TOO_LONG'
        });
      }

      if (searchParams.releaseYear && (searchParams.releaseYear < 1900 || searchParams.releaseYear > new Date().getFullYear() + 5)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid release year',
          error: 'INVALID_YEAR'
        });
      }

      // Perform search
      const searchResults = await this.contentService.searchContent(searchParams);

      Logger.info('Content search completed', {
        query: searchParams.query,
        totalResults: searchResults.pagination.total,
        resultsReturned: searchResults.content.length,
        page: searchParams.page,
        category: 'content_controller'
      });

      res.status(200).json({
        success: true,
        message: 'Search completed successfully',
        data: searchResults
      });

    } catch (error) {
      Logger.error('Content search failed', error, {
        query: req.query.q || req.query.query,
        userId: req.user?.id,
        category: 'content_controller'
      });

      res.status(500).json({
        success: false,
        message: 'Search failed',
        error: 'SEARCH_ERROR'
      });
    }
  }

  /**
   * GET /api/content/trending
   * Get trending content based on recent activity
   * 
   * TRENDING ALGORITHM:
   * - Analyzes recent views, ratings, and favorites
   * - Weights recent activity higher than older activity
   * - Considers content quality (rating) in trending score
   * - Filters by content type if specified
   * 
   * QUERY PARAMETERS:
   * - type: Content type filter (optional)
   * - timeframe: Time period for trending (24h, 7d, 30d) - default: 7d
   * - limit: Number of results (default: 20, max: 100)
   * 
   * EXAMPLES:
   * - /api/content/trending?timeframe=24h&limit=10
   * - /api/content/trending?type=MOVIE&timeframe=7d
   */
  async getTrendingContent(req: AuthenticatedRequest, res: Response) {
    try {
      const trendingParams = {
        type: req.query.type as any,
        timeframe: (req.query.timeframe as any) || '7d',
        limit: Math.min(100, Math.max(1, parseInt(String(req.query.limit)) || 20)),
        userId: req.user?.id
      };

      Logger.debug('Getting trending content', {
        trendingParams: {
          ...trendingParams,
          userId: trendingParams.userId ? 'authenticated' : 'anonymous'
        },
        category: 'content_controller'
      });

      // Validate timeframe
      if (!['24h', '7d', '30d'].includes(trendingParams.timeframe)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid timeframe. Must be 24h, 7d, or 30d',
          error: 'INVALID_TIMEFRAME'
        });
      }

      // Get trending content
      const trendingContent = await this.contentService.getTrendingContent(trendingParams);

      Logger.info('Trending content retrieved', {
        count: trendingContent.length,
        timeframe: trendingParams.timeframe,
        type: trendingParams.type || 'all',
        category: 'content_controller'
      });

      res.status(200).json({
        success: true,
        message: 'Trending content retrieved successfully',
        data: {
          content: trendingContent,
          timeframe: trendingParams.timeframe,
          generatedAt: new Date().toISOString()
        }
      });

    } catch (error) {
      Logger.error('Failed to get trending content', error, {
        userId: req.user?.id,
        category: 'content_controller'
      });

      res.status(500).json({
        success: false,
        message: 'Failed to get trending content',
        error: 'TRENDING_ERROR'
      });
    }
  }

  /**
   * GET /api/content/recommendations
   * Get personalized content recommendations for authenticated user
   * 
   * RECOMMENDATION FEATURES:
   * - Based on user's viewing history and ratings
   * - Content-based filtering (similar genres, cast)
   * - Collaborative filtering (similar users)
   * - Diversity to avoid filter bubble effect
   * - Trending boost for popular content
   * 
   * AUTHENTICATION: Required (must be logged in)
   * 
   * QUERY PARAMETERS:
   * - limit: Number of recommendations (default: 20, max: 50)
   * - type: Content type filter (optional)
   * - diversify: Enable diversity algorithm (default: true)
   * 
   * EXAMPLES:
   * - /api/content/recommendations?limit=15&diversify=true
   * - /api/content/recommendations?type=TV_SHOW&limit=10
   */
  async getRecommendations(req: AuthenticatedRequest, res: Response) {
    try {
      // Check authentication
      if (!req.user?.id) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required for personalized recommendations',
          error: 'AUTHENTICATION_REQUIRED'
        });
      }

      const recommendationParams = {
        limit: Math.min(50, Math.max(1, parseInt(String(req.query.limit)) || 20)),
        type: req.query.type as any,
        diversify: req.query.diversify !== 'false' // Default to true
      };

      Logger.debug('Getting content recommendations', {
        userId: req.user.id,
        recommendationParams,
        category: 'content_controller'
      });

      // Get personalized recommendations
      const recommendations = await this.contentService.getRecommendations(req.user.id, recommendationParams);

      Logger.info('Recommendations generated', {
        userId: req.user.id,
        count: recommendations.length,
        type: recommendationParams.type || 'all',
        diversified: recommendationParams.diversify,
        category: 'content_controller'
      });

      res.status(200).json({
        success: true,
        message: 'Recommendations generated successfully',
        data: {
          recommendations,
          generatedAt: new Date().toISOString(),
          parameters: recommendationParams
        }
      });

    } catch (error) {
      Logger.error('Failed to get recommendations', error, {
        userId: req.user?.id,
        category: 'content_controller'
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
        message: 'Failed to generate recommendations',
        error: 'RECOMMENDATION_ERROR'
      });
    }
  }

  /**
   * GET /api/content/genre/:genre
   * Browse content by specific genre
   * 
   * WHAT THIS PROVIDES:
   * - All content in a specific genre with filtering options
   * - Sorting by popularity, rating, release date, or title
   * - Pagination for large genre collections
   * - Content type filtering within genre
   * 
   * URL PARAMETERS:
   * - genre: Genre name (required, case-insensitive)
   * 
   * QUERY PARAMETERS:
   * - type: Content type filter (optional)
   * - sortBy: Sort field (popularity, rating, release_date, title) - default: popularity
   * - sortOrder: Sort direction (asc, desc) - default: desc
   * - page: Page number (default: 1)
   * - limit: Items per page (default: 20, max: 100)
   * 
   * EXAMPLES:
   * - /api/content/genre/Action?sortBy=rating&sortOrder=desc
   * - /api/content/genre/Comedy?type=MOVIE&page=2&limit=15
   */
  async getContentByGenre(req: AuthenticatedRequest, res: Response) {
    try {
      const { genre: genreName } = req.params;

      // Validate genre name
      if (!genreName || genreName.trim() === '') {
        return res.status(400).json({
          success: false,
          message: 'Genre name is required',
          error: 'MISSING_GENRE'
        });
      }

      const genreParams = {
        type: req.query.type as any,
        sortBy: (req.query.sortBy as any) || 'popularity',
        sortOrder: (req.query.sortOrder as any) || 'desc',
        page: Math.max(1, parseInt(String(req.query.page)) || 1),
        limit: Math.min(100, Math.max(1, parseInt(String(req.query.limit)) || 20))
      };

      Logger.debug('Getting content by genre', {
        genreName,
        genreParams,
        category: 'content_controller'
      });

      // Validate sort parameters
      const validSortBy = ['popularity', 'rating', 'release_date', 'title'];
      const validSortOrder = ['asc', 'desc'];

      if (!validSortBy.includes(genreParams.sortBy)) {
        return res.status(400).json({
          success: false,
          message: `Invalid sortBy. Must be one of: ${validSortBy.join(', ')}`,
          error: 'INVALID_SORT_BY'
        });
      }

      if (!validSortOrder.includes(genreParams.sortOrder)) {
        return res.status(400).json({
          success: false,
          message: `Invalid sortOrder. Must be one of: ${validSortOrder.join(', ')}`,
          error: 'INVALID_SORT_ORDER'
        });
      }

      // Get content by genre
      const genreContent = await this.contentService.getContentByGenre(genreName, genreParams);

      Logger.info('Content by genre retrieved', {
        genre: genreName,
        totalResults: genreContent.pagination.total,
        resultsReturned: genreContent.content.length,
        page: genreParams.page,
        category: 'content_controller'
      });

      res.status(200).json({
        success: true,
        message: `Content in ${genreName} genre retrieved successfully`,
        data: genreContent
      });

    } catch (error) {
      Logger.error('Failed to get content by genre', error, {
        genre: req.params.genre,
        category: 'content_controller'
      });

      res.status(500).json({
        success: false,
        message: 'Failed to get content by genre',
        error: 'GENRE_ERROR'
      });
    }
  }

  /**
   * GET /api/content/featured
   * Get featured content for homepage display
   * 
   * FEATURED CONTENT INCLUDES:
   * - Hero content: Top-rated recent release for main banner
   * - Featured collection: Editor's picks and premium content
   * - High-quality content suitable for homepage promotion
   * 
   * QUERY PARAMETERS:
   * - limit: Number of featured items (default: 10, max: 50)
   * - includeHero: Include hero content for main banner (default: true)
   * 
   * EXAMPLES:
   * - /api/content/featured?limit=15&includeHero=true
   * - /api/content/featured?includeHero=false (featured collection only)
   */
  async getFeaturedContent(req: AuthenticatedRequest, res: Response) {
    try {
      const featuredParams = {
        limit: Math.min(50, Math.max(1, parseInt(String(req.query.limit)) || 10)),
        includeHero: req.query.includeHero !== 'false' // Default to true
      };

      Logger.debug('Getting featured content', {
        featuredParams,
        category: 'content_controller'
      });

      // Get featured content
      const featuredContent = await this.contentService.getFeaturedContent(featuredParams);

      Logger.info('Featured content retrieved', {
        hasHero: !!featuredContent.hero,
        featuredCount: featuredContent.featured.length,
        category: 'content_controller'
      });

      res.status(200).json({
        success: true,
        message: 'Featured content retrieved successfully',
        data: featuredContent
      });

    } catch (error) {
      Logger.error('Failed to get featured content', error, {
        category: 'content_controller'
      });

      res.status(500).json({
        success: false,
        message: 'Failed to get featured content',
        error: 'FEATURED_ERROR'
      });
    }
  }

  /**
   * GET /api/content/browse
   * Browse all content with comprehensive filtering
   * 
   * BROWSING OPTIONS:
   * - Filter by multiple criteria simultaneously
   * - Advanced sorting options
   * - Pagination for performance
   * - Similar to search but without text query
   * 
   * QUERY PARAMETERS:
   * - type: Content type (MOVIE, TV_SHOW, etc.)
   * - genres: Comma-separated genre names
   * - year: Release year
   * - rating: Content rating
   * - language: Content language
   * - sortBy: Sort field (popularity, rating, release_date, title)
   * - sortOrder: Sort direction (asc, desc)
   * - page: Page number
   * - limit: Items per page
   * 
   * EXAMPLES:
   * - /api/content/browse?type=MOVIE&sortBy=rating&sortOrder=desc
   * - /api/content/browse?genres=Action,Thriller&year=2023
   */
  async browseContent(req: AuthenticatedRequest, res: Response) {
    try {
      // Use search service with empty query for browsing
      const browseParams = {
        query: '', // Empty query means browse all
        type: req.query.type as any,
        genres: req.query.genres ? String(req.query.genres).split(',').map(g => g.trim()) : [],
        releaseYear: req.query.year ? parseInt(String(req.query.year)) : undefined,
        contentRating: req.query.rating as string,
        language: req.query.language as string,
        sortBy: (req.query.sortBy as any) || 'popularity',
        sortOrder: (req.query.sortOrder as any) || 'desc',
        page: Math.max(1, parseInt(String(req.query.page)) || 1),
        limit: Math.min(100, Math.max(1, parseInt(String(req.query.limit)) || 20)),
        userId: req.user?.id
      };

      Logger.debug('Browsing content', {
        browseParams: {
          ...browseParams,
          userId: browseParams.userId ? 'authenticated' : 'anonymous'
        },
        category: 'content_controller'
      });

      // Use search service for browsing
      const browseResults = await this.contentService.searchContent(browseParams);

      Logger.info('Content browsing completed', {
        totalResults: browseResults.pagination.total,
        resultsReturned: browseResults.content.length,
        page: browseParams.page,
        category: 'content_controller'
      });

      res.status(200).json({
        success: true,
        message: 'Content browsing completed successfully',
        data: {
          ...browseResults,
          searchInfo: {
            ...browseResults.searchInfo,
            isBrowsing: true
          }
        }
      });

    } catch (error) {
      Logger.error('Content browsing failed', error, {
        userId: req.user?.id,
        category: 'content_controller'
      });

      res.status(500).json({
        success: false,
        message: 'Browse failed',
        error: 'BROWSE_ERROR'
      });
    }
  }

  /**
   * GET /api/content/stats
   * Get content statistics and analytics
   * 
   * STATISTICS PROVIDED:
   * - Total content count by type
   * - Popular genres
   * - Recent additions
   * - Trending statistics
   * - Content distribution analytics
   * 
   * AUTHENTICATION: Optional (more stats for authenticated users)
   */
  async getContentStats(req: AuthenticatedRequest, res: Response) {
    try {
      Logger.debug('Getting content statistics', {
        userId: req.user?.id || 'anonymous',
        category: 'content_controller'
      });

      // This would be implemented with specific analytics queries
      // For now, return a placeholder response structure
      const stats = {
        totalContent: 0,
        contentByType: {
          MOVIE: 0,
          TV_SHOW: 0,
          DOCUMENTARY: 0,
          ANIMATED: 0
        },
        popularGenres: [],
        recentlyAdded: 0,
        totalViews: 0,
        averageRating: 0
      };

      res.status(200).json({
        success: true,
        message: 'Content statistics retrieved successfully',
        data: stats
      });

    } catch (error) {
      Logger.error('Failed to get content statistics', error, {
        userId: req.user?.id,
        category: 'content_controller'
      });

      res.status(500).json({
        success: false,
        message: 'Failed to get content statistics',
        error: 'STATS_ERROR'
      });
    }
  }
}
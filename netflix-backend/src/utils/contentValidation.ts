/**
 * Content Validation Schemas for Netflix-like Streaming Platform
 * 
 * WHAT ARE CONTENT VALIDATION SCHEMAS:
 * - They define validation rules for content-related operations
 * - Ensure data integrity for movies, TV shows, and other content
 * - Validate search parameters, content metadata, and user interactions
 * - Provide type safety and clear error messages
 * 
 * WHY WE NEED CONTENT VALIDATION:
 * - Prevent invalid content data from corrupting the database
 * - Ensure search parameters are within acceptable ranges
 * - Validate user inputs for content interactions (ratings, reviews)
 * - Maintain data consistency across the platform
 * 
 * This file defines schemas for:
 * - Content search and filtering
 * - Content creation and updates (for admin/content management)
 * - User interactions with content (ratings, reviews, favorites)
 * - Content analytics and statistics
 */

import { z } from 'zod';
import { contentSearchSchema, browseContentSchema, ratingSchema, reviewSchema } from './validation';

/**
 * Schemas for content-related operations organized by function
 */
export const contentValidation = {
  /**
   * Content search validation schema
   * 
   * WHAT THIS VALIDATES:
   * - Search query text (length limits)
   * - Content type filters
   * - Genre filters (array of genre names)
   * - Release year range
   * - Content rating filters
   * - Language preferences
   * - Sort parameters and pagination
   */
  search: contentSearchSchema,

  /**
   * Content browsing validation schema
   * 
   * WHAT THIS VALIDATES:
   * - Similar to search but without query text
   * - Used for category browsing and filtering
   * - Pagination and sorting parameters
   */
  browse: browseContentSchema,

  /**
   * Content rating validation schema
   * 
   * WHAT THIS VALIDATES:
   * - User ratings for content (1-5 stars)
   * - Content ID or episode ID being rated
   * - User can only rate content they have access to
   */
  rate: ratingSchema,

  /**
   * Content review validation schema
   * 
   * WHAT THIS VALIDATES:
   * - Review title and body text
   * - Rating associated with review
   * - Content being reviewed
   * - Review length limits
   */
  review: reviewSchema,

  /**
   * Trending content parameters validation
   * 
   * WHAT THIS VALIDATES:
   * - Timeframe for trending calculation
   * - Content type filters
   * - Result limits
   */
  trending: z.object({
    type: z.enum(['MOVIE', 'TV_SHOW', 'DOCUMENTARY', 'ANIMATED', 'STAND_UP', 'REALITY_SHOW', 'MINI_SERIES', 'SHORT']).optional(),
    timeframe: z.enum(['24h', '7d', '30d']).default('7d'),
    limit: z.number().int().min(1).max(100).default(20),
  }),

  /**
   * Recommendation parameters validation
   * 
   * WHAT THIS VALIDATES:
   * - Number of recommendations requested
   * - Content type filtering for recommendations
   * - Diversity algorithm settings
   */
  recommendations: z.object({
    limit: z.number().int().min(1).max(50).default(20),
    type: z.enum(['MOVIE', 'TV_SHOW', 'DOCUMENTARY', 'ANIMATED', 'STAND_UP', 'REALITY_SHOW', 'MINI_SERIES', 'SHORT']).optional(),
    diversify: z.boolean().default(true),
  }),

  /**
   * Genre browsing parameters validation
   * 
   * WHAT THIS VALIDATES:
   * - Genre name (required)
   * - Content type filtering within genre
   * - Sorting and pagination parameters
   */
  genreBrowsing: z.object({
    genre: z.string().min(1, 'Genre name is required').max(50),
    type: z.enum(['MOVIE', 'TV_SHOW', 'DOCUMENTARY', 'ANIMATED', 'STAND_UP', 'REALITY_SHOW', 'MINI_SERIES', 'SHORT']).optional(),
    sortBy: z.enum(['popularity', 'rating', 'release_date', 'title']).default('popularity'),
    sortOrder: z.enum(['asc', 'desc']).default('desc'),
    page: z.number().int().min(1).default(1),
    limit: z.number().int().min(1).max(100).default(20),
  }),

  /**
   * Featured content parameters validation
   * 
   * WHAT THIS VALIDATES:
   * - Number of featured items to return
   * - Whether to include hero content for main banner
   */
  featured: z.object({
    limit: z.number().int().min(1).max(50).default(10),
    includeHero: z.boolean().default(true),
  }),

  /**
   * Content details parameters validation
   * 
   * WHAT THIS VALIDATES:
   * - Content ID format and requirements
   * - Whether to include user-specific data
   * - Additional data options
   */
  contentDetails: z.object({
    id: z.string().min(1, 'Content ID is required'),
    includeUserData: z.boolean().default(true),
    includeCast: z.boolean().default(true),
    includeSeasons: z.boolean().default(true),
    includeRecommendations: z.boolean().default(false),
  }),

  /**
   * Content filtering validation schema
   * 
   * WHAT THIS VALIDATES:
   * - Advanced filtering options for content discovery
   * - Multiple filter criteria that can be combined
   * - Date ranges, rating ranges, and other complex filters
   */
  contentFiltering: z.object({
    types: z.array(z.enum(['MOVIE', 'TV_SHOW', 'DOCUMENTARY', 'ANIMATED', 'STAND_UP', 'REALITY_SHOW', 'MINI_SERIES', 'SHORT'])).optional(),
    genres: z.array(z.string()).max(10, 'Maximum 10 genres allowed').optional(),
    releaseYearFrom: z.number().int().min(1900).max(new Date().getFullYear() + 5).optional(),
    releaseYearTo: z.number().int().min(1900).max(new Date().getFullYear() + 5).optional(),
    ratingFrom: z.number().min(0).max(5).optional(),
    ratingTo: z.number().min(0).max(5).optional(),
    contentRatings: z.array(z.enum(['GENERAL', 'PARENTAL', 'PARENTAL_13', 'RESTRICTED', 'MATURE'])).optional(),
    languages: z.array(z.string().min(2).max(5)).optional(),
    durationFrom: z.number().int().min(0).optional(), // Minutes
    durationTo: z.number().int().min(0).optional(), // Minutes
    hasSubtitles: z.boolean().optional(),
    hasHDR: z.boolean().optional(),
    is4K: z.boolean().optional(),
  }).refine((data) => {
    // Validate release year range
    if (data.releaseYearFrom && data.releaseYearTo) {
      return data.releaseYearFrom <= data.releaseYearTo;
    }
    return true;
  }, {
    message: 'Release year "from" must be less than or equal to "to"',
    path: ['releaseYearFrom']
  }).refine((data) => {
    // Validate rating range
    if (data.ratingFrom && data.ratingTo) {
      return data.ratingFrom <= data.ratingTo;
    }
    return true;
  }, {
    message: 'Rating "from" must be less than or equal to "to"',
    path: ['ratingFrom']
  }).refine((data) => {
    // Validate duration range
    if (data.durationFrom && data.durationTo) {
      return data.durationFrom <= data.durationTo;
    }
    return true;
  }, {
    message: 'Duration "from" must be less than or equal to "to"',
    path: ['durationFrom']
  }),

  /**
   * Content statistics request validation
   * 
   * WHAT THIS VALIDATES:
   * - Parameters for content analytics and statistics
   * - Date ranges for statistical analysis
   * - Grouping and aggregation options
   */
  contentStats: z.object({
    dateFrom: z.date().optional(),
    dateTo: z.date().optional(),
    groupBy: z.enum(['type', 'genre', 'year', 'rating', 'language']).optional(),
    includeUserStats: z.boolean().default(false),
    includeViewingStats: z.boolean().default(true),
    includeRatingStats: z.boolean().default(true),
  }).refine((data) => {
    // Validate date range
    if (data.dateFrom && data.dateTo) {
      return data.dateFrom <= data.dateTo;
    }
    return true;
  }, {
    message: 'Date "from" must be before or equal to date "to"',
    path: ['dateFrom']
  }),
};

/**
 * Export type definitions for TypeScript inference
 * This allows using these types throughout the application
 */
export type ContentSearchData = z.infer<typeof contentValidation.search>;
export type ContentBrowseData = z.infer<typeof contentValidation.browse>;
export type ContentRateData = z.infer<typeof contentValidation.rate>;
export type ContentReviewData = z.infer<typeof contentValidation.review>;
export type TrendingData = z.infer<typeof contentValidation.trending>;
export type RecommendationsData = z.infer<typeof contentValidation.recommendations>;
export type GenreBrowsingData = z.infer<typeof contentValidation.genreBrowsing>;
export type FeaturedData = z.infer<typeof contentValidation.featured>;
export type ContentDetailsData = z.infer<typeof contentValidation.contentDetails>;
export type ContentFilteringData = z.infer<typeof contentValidation.contentFiltering>;
export type ContentStatsData = z.infer<typeof contentValidation.contentStats>;

/**
 * Export a middleware helper for Express to validate request bodies and query parameters
 */
import { Request, Response, NextFunction } from 'express';

/**
 * Validate request middleware factory for content operations
 * 
 * HOW TO USE:
 * router.get('/content/search', validateRequest(contentValidation.search), controller.searchContent);
 * 
 * WHAT IT DOES:
 * 1. Takes a zod schema for validation
 * 2. Returns middleware that validates request data (body, query, params)
 * 3. If valid, attaches validated data to req.validatedData
 * 4. If invalid, sends 400 response with detailed error information
 * 
 * VALIDATION SOURCES:
 * - Query parameters (for GET requests)
 * - Request body (for POST/PUT requests)
 * - URL parameters when needed
 */
export function validateRequest(schema: z.ZodSchema<any>, source: 'body' | 'query' | 'params' = 'query') {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      let dataToValidate: any;
      
      switch (source) {
        case 'body':
          dataToValidate = req.body;
          break;
        case 'params':
          dataToValidate = req.params;
          break;
        case 'query':
        default:
          dataToValidate = req.query;
          break;
      }
      
      const result = schema.safeParse(dataToValidate);
      
      if (!result.success) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          error: 'VALIDATION_ERROR',
          details: result.error.errors.map(e => ({
            path: e.path.join('.'),
            message: e.message,
            received: e.received
          }))
        });
      }
      
      // Attach validated data to request
      (req as any).validatedData = result.data;
      next();
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Validate query parameters specifically (common for content endpoints)
 * 
 * SHORTHAND FUNCTION:
 * Instead of validateRequest(schema, 'query'), you can use validateQuery(schema)
 */
export function validateQuery(schema: z.ZodSchema<any>) {
  return validateRequest(schema, 'query');
}

/**
 * Validate request body specifically (for content creation/updates)
 * 
 * SHORTHAND FUNCTION:
 * Instead of validateRequest(schema, 'body'), you can use validateBody(schema)
 */
export function validateBody(schema: z.ZodSchema<any>) {
  return validateRequest(schema, 'body');
}

/**
 * Validate URL parameters specifically (for content ID validation)
 * 
 * SHORTHAND FUNCTION:
 * Instead of validateRequest(schema, 'params'), you can use validateParams(schema)
 */
export function validateParams(schema: z.ZodSchema<any>) {
  return validateRequest(schema, 'params');
}
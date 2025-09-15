/**
 * Comprehensive Validation System for Netflix-like Streaming Platform
 * 
 * This module provides validation schemas and utilities using Zod for:
 * - User registration and authentication
 * - Content management and metadata
 * - Subscription and payment data
 * - Search and filtering parameters
 * - Profile and preference settings
 * 
 * All validation schemas include proper error messages and type inference
 */

import { z } from 'zod';
import { VALIDATION } from './constants';

// ================================================================================================
// COMMON VALIDATION SCHEMAS
// ================================================================================================

/**
 * Common string validations used throughout the application
 */
export const commonValidations = {
  // Email validation with domain blacklist check
  email: z
    .string()
    .email('Invalid email format')
    .max(VALIDATION.EMAIL.MAX_LENGTH, 'Email too long')
    .refine(
      (email) => {
        const domain = email.split('@')[1];
        return !VALIDATION.EMAIL.DOMAINS_BLACKLIST.includes(domain);
      },
      'This email provider is not allowed'
    ),

  // Strong password validation
  password: z
    .string()
    .min(VALIDATION.PASSWORD.MIN_LENGTH, `Password must be at least ${VALIDATION.PASSWORD.MIN_LENGTH} characters`)
    .max(VALIDATION.PASSWORD.MAX_LENGTH, `Password must be at most ${VALIDATION.PASSWORD.MAX_LENGTH} characters`)
    .refine((password) => {
      const checks = [
        VALIDATION.PASSWORD.REQUIRE_UPPERCASE && /[A-Z]/.test(password),
        VALIDATION.PASSWORD.REQUIRE_LOWERCASE && /[a-z]/.test(password),
        VALIDATION.PASSWORD.REQUIRE_NUMBERS && /\d/.test(password),
        VALIDATION.PASSWORD.REQUIRE_SYMBOLS && /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password),
      ];
      return checks.every(Boolean);
    }, 'Password must contain uppercase, lowercase, numbers, and symbols'),

  // Username validation
  username: z
    .string()
    .min(VALIDATION.USERNAME.MIN_LENGTH, `Username must be at least ${VALIDATION.USERNAME.MIN_LENGTH} characters`)
    .max(VALIDATION.USERNAME.MAX_LENGTH, `Username must be at most ${VALIDATION.USERNAME.MAX_LENGTH} characters`)
    .regex(VALIDATION.USERNAME.ALLOWED_CHARACTERS, 'Username can only contain letters, numbers, underscores, and hyphens'),

  // Cuid validation for IDs
  cuid: z.string().cuid('Invalid ID format'),

  // Pagination parameters
  pagination: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  }),

  // Date range validation
  dateRange: z.object({
    startDate: z.coerce.date().optional(),
    endDate: z.coerce.date().optional(),
  }).refine((data) => {
    if (data.startDate && data.endDate) {
      return data.startDate <= data.endDate;
    }
    return true;
  }, 'Start date must be before end date'),
};

// ================================================================================================
// USER AND AUTHENTICATION SCHEMAS
// ================================================================================================

/**
 * User registration validation
 */
export const userRegistrationSchema = z.object({
  email: commonValidations.email,
  password: commonValidations.password,
  firstName: z.string().min(1, 'First name is required').max(50, 'First name too long'),
  lastName: z.string().min(1, 'Last name is required').max(50, 'Last name too long'),
  dateOfBirth: z.coerce.date().optional(),
  country: z.string().min(2).max(2).optional(), // ISO country code
  acceptTerms: z.boolean().refine((val) => val === true, 'You must accept the terms and conditions'),
});

/**
 * User login validation
 */
export const userLoginSchema = z.object({
  email: commonValidations.email,
  password: z.string().min(1, 'Password is required'),
  rememberMe: z.boolean().default(false),
  deviceInfo: z.object({
    deviceName: z.string().min(1, 'Device name is required'),
    deviceType: z.enum(['WEB', 'MOBILE', 'TV', 'TABLET', 'DESKTOP', 'GAMING_CONSOLE']),
    userAgent: z.string().optional(),
  }).optional(),
});

/**
 * Password reset request validation
 */
export const passwordResetRequestSchema = z.object({
  email: commonValidations.email,
});

/**
 * Password reset confirmation validation
 */
export const passwordResetConfirmSchema = z.object({
  token: z.string().min(1, 'Reset token is required'),
  newPassword: commonValidations.password,
  confirmPassword: z.string(),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

/**
 * Change password validation
 */
export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: commonValidations.password,
  confirmPassword: z.string(),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: 'New passwords do not match',
  path: ['confirmPassword'],
});

// ================================================================================================
// USER PROFILE SCHEMAS
// ================================================================================================

/**
 * User profile update validation
 */
export const userProfileUpdateSchema = z.object({
  firstName: z.string().min(1).max(50).optional(),
  lastName: z.string().min(1).max(50).optional(),
  avatar: z.string().url().optional(),
  bio: z.string().max(500).optional(),
  dateOfBirth: z.coerce.date().optional(),
  country: z.string().min(2).max(2).optional(),
  language: z.string().min(2).max(5).default('en'),
  timezone: z.string().optional(),
});

/**
 * User preferences update validation
 */
export const userPreferencesSchema = z.object({
  preferredGenres: z.array(z.string()).max(10).optional(),
  contentRating: z.enum(['GENERAL', 'PARENTAL', 'PARENTAL_13', 'RESTRICTED', 'MATURE']).default('GENERAL'),
  autoplayNext: z.boolean().default(true),
  autoplayPreviews: z.boolean().default(true),
  subtitleLanguage: z.string().default('off'),
  audioLanguage: z.string().default('original'),
  videoQuality: z.enum(['AUTO', 'SD_480P', 'HD_720P', 'FHD_1080P', 'UHD_4K', 'HDR']).default('AUTO'),
  maturityLevel: z.enum(['ALL', 'KIDS', 'TEEN', 'MATURE']).default('ALL'),
  parentalPin: z.string().length(4).regex(/^\d{4}$/).optional(),
  profilePrivacy: z.enum(['PUBLIC', 'FRIENDS', 'PRIVATE']).default('PRIVATE'),
  activityPrivacy: z.enum(['PUBLIC', 'FRIENDS', 'PRIVATE']).default('FRIENDS'),
  allowRecommendations: z.boolean().default(true),
});

// ================================================================================================
// CONTENT SCHEMAS
// ================================================================================================

/**
 * Content creation/update validation
 */
export const contentSchema = z.object({
  title: z.string()
    .min(VALIDATION.CONTENT.TITLE.MIN_LENGTH)
    .max(VALIDATION.CONTENT.TITLE.MAX_LENGTH),
  originalTitle: z.string().max(255).optional(),
  description: z.string()
    .min(VALIDATION.CONTENT.DESCRIPTION.MIN_LENGTH)
    .max(VALIDATION.CONTENT.DESCRIPTION.MAX_LENGTH),
  synopsis: z.string().max(2000).optional(),
  tagline: z.string().max(200).optional(),
  type: z.enum(['MOVIE', 'TV_SHOW', 'DOCUMENTARY', 'ANIMATED', 'STAND_UP', 'REALITY_SHOW', 'MINI_SERIES', 'SHORT']),
  genres: z.array(z.string()).min(1, 'At least one genre is required').max(5),
  tags: z.array(z.string().max(VALIDATION.CONTENT.TAGS.MAX_LENGTH)).max(VALIDATION.CONTENT.TAGS.MAX_COUNT).optional(),
  releaseDate: z.coerce.date(),
  productionYear: z.number().int().min(1900).max(new Date().getFullYear() + 5),
  country: z.array(z.string().min(2).max(2)), // ISO country codes
  language: z.string().min(2).max(5),
  originalLanguage: z.string().min(2).max(5),
  contentRating: z.enum(['GENERAL', 'PARENTAL', 'PARENTAL_13', 'RESTRICTED', 'MATURE']),
  maturityLevel: z.enum(['ALL', 'KIDS', 'TEEN', 'MATURE']),
  duration: z.number().int().min(1).optional(), // For movies in minutes
  videoQuality: z.array(z.enum(['SD_480P', 'HD_720P', 'FHD_1080P', 'UHD_4K', 'HDR'])).min(1),
  audioFormats: z.array(z.string()).optional(),
  subtitleLanguages: z.array(z.string()).optional(),
  aspectRatio: z.string().optional(),
  posterUrl: z.string().url(),
  backdropUrl: z.string().url().optional(),
  logoUrl: z.string().url().optional(),
  thumbnails: z.array(z.string().url()).optional(),
  trailerUrl: z.string().url().optional(),
  teaserUrl: z.string().url().optional(),
  // TV Show specific
  totalSeasons: z.number().int().min(1).optional(),
  totalEpisodes: z.number().int().min(1).optional(),
  episodeRuntime: z.number().int().min(1).optional(),
  status: z.enum(['COMING_SOON', 'RELEASED', 'ENDED', 'CANCELLED', 'IN_PRODUCTION']).default('RELEASED'),
  // Movie specific
  videoUrl: z.string().url().optional(),
  budget: z.number().int().min(0).optional(),
  revenue: z.number().int().min(0).optional(),
  // Availability
  availableCountries: z.array(z.string().min(2).max(2)).optional(),
  blockedCountries: z.array(z.string().min(2).max(2)).optional(),
  availableFrom: z.coerce.date().optional(),
  availableUntil: z.coerce.date().optional(),
});

/**
 * Season creation validation
 */
export const seasonSchema = z.object({
  contentId: commonValidations.cuid,
  seasonNumber: z.number().int().min(1),
  title: z.string().max(255).optional(),
  description: z.string().max(1000).optional(),
  releaseDate: z.coerce.date().optional(),
  posterUrl: z.string().url().optional(),
  trailerUrl: z.string().url().optional(),
});

/**
 * Episode creation validation
 */
export const episodeSchema = z.object({
  seasonId: commonValidations.cuid,
  episodeNumber: z.number().int().min(1),
  title: z.string().min(1).max(255),
  description: z.string().max(1000).optional(),
  duration: z.number().int().min(1), // Duration in minutes
  releaseDate: z.coerce.date().optional(),
  airDate: z.coerce.date().optional(),
  videoUrl: z.string().url(),
  thumbnailUrl: z.string().url().optional(),
  guestStars: z.array(z.string()).optional(),
  directors: z.array(z.string()).optional(),
  writers: z.array(z.string()).optional(),
});

/**
 * Person (actor, director, etc.) validation
 */
export const personSchema = z.object({
  name: z.string().min(1).max(255),
  bio: z.string().max(2000).optional(),
  dateOfBirth: z.coerce.date().optional(),
  dateOfDeath: z.coerce.date().optional(),
  placeOfBirth: z.string().max(255).optional(),
  nationality: z.string().min(2).max(2).optional(),
  profileImage: z.string().url().optional(),
  knownFor: z.string().max(100).optional(),
  awards: z.array(z.string()).optional(),
  imdbId: z.string().optional(),
  tmdbId: z.string().optional(),
  instagramUrl: z.string().url().optional(),
  twitterUrl: z.string().url().optional(),
});

// ================================================================================================
// SEARCH AND FILTERING SCHEMAS
// ================================================================================================

/**
 * Content search validation
 */
export const contentSearchSchema = z.object({
  query: z.string().min(1).max(100),
  type: z.enum(['MOVIE', 'TV_SHOW', 'DOCUMENTARY', 'ANIMATED', 'STAND_UP', 'REALITY_SHOW', 'MINI_SERIES', 'SHORT']).optional(),
  genres: z.array(z.string()).optional(),
  releaseYear: z.number().int().min(1900).max(new Date().getFullYear() + 5).optional(),
  contentRating: z.enum(['GENERAL', 'PARENTAL', 'PARENTAL_13', 'RESTRICTED', 'MATURE']).optional(),
  language: z.string().min(2).max(5).optional(),
  sortBy: z.enum(['relevance', 'release_date', 'rating', 'popularity', 'title']).default('relevance'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
  ...commonValidations.pagination.shape,
});

/**
 * Browse content validation
 */
export const browseContentSchema = z.object({
  type: z.enum(['MOVIE', 'TV_SHOW', 'DOCUMENTARY', 'ANIMATED', 'STAND_UP', 'REALITY_SHOW', 'MINI_SERIES', 'SHORT']).optional(),
  genres: z.array(z.string()).optional(),
  releaseYear: z.number().int().min(1900).max(new Date().getFullYear() + 5).optional(),
  contentRating: z.enum(['GENERAL', 'PARENTAL', 'PARENTAL_13', 'RESTRICTED', 'MATURE']).optional(),
  language: z.string().min(2).max(5).optional(),
  featured: z.boolean().optional(),
  trending: z.boolean().optional(),
  sortBy: z.enum(['release_date', 'rating', 'popularity', 'title', 'created_at']).default('popularity'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
  ...commonValidations.pagination.shape,
});

// ================================================================================================
// INTERACTION SCHEMAS
// ================================================================================================

/**
 * Rating validation
 */
export const ratingSchema = z.object({
  contentId: commonValidations.cuid.optional(),
  episodeId: commonValidations.cuid.optional(),
  rating: z.number().int().min(1).max(5),
}).refine((data) => {
  return !!(data.contentId || data.episodeId);
}, {
  message: 'Either contentId or episodeId must be provided',
  path: ['contentId'],
});

/**
 * Review validation
 */
export const reviewSchema = z.object({
  contentId: commonValidations.cuid,
  title: z.string().min(1).max(200),
  body: z.string().min(10).max(2000),
  rating: z.number().int().min(1).max(5),
});

/**
 * Comment validation
 */
export const commentSchema = z.object({
  reviewId: commonValidations.cuid.optional(),
  parentId: commonValidations.cuid.optional(),
  content: z.string().min(1).max(1000),
}).refine((data) => {
  return !!(data.reviewId || data.parentId);
}, {
  message: 'Either reviewId or parentId must be provided',
});

/**
 * Watch progress validation
 */
export const watchProgressSchema = z.object({
  contentId: commonValidations.cuid.optional(),
  episodeId: commonValidations.cuid.optional(),
  progress: z.number().int().min(0), // Progress in seconds
  totalDuration: z.number().int().min(1), // Total duration in seconds
}).refine((data) => {
  return !!(data.contentId || data.episodeId);
}, {
  message: 'Either contentId or episodeId must be provided',
}).refine((data) => {
  return data.progress <= data.totalDuration;
}, {
  message: 'Progress cannot exceed total duration',
  path: ['progress'],
});

/**
 * List creation validation
 */
export const listSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  isPublic: z.boolean().default(false),
  isCollaborative: z.boolean().default(false),
});

/**
 * List item validation
 */
export const listItemSchema = z.object({
  listId: commonValidations.cuid,
  contentId: commonValidations.cuid,
  note: z.string().max(200).optional(),
});

// ================================================================================================
// SUBSCRIPTION SCHEMAS
// ================================================================================================

/**
 * Subscription creation/update validation
 */
export const subscriptionSchema = z.object({
  plan: z.enum(['FREE', 'BASIC', 'STANDARD', 'PREMIUM', 'FAMILY']),
  paymentMethodId: z.string().optional(), // Stripe payment method ID
});

/**
 * Payment method validation
 */
export const paymentMethodSchema = z.object({
  type: z.enum(['card', 'bank_account', 'paypal']),
  // Card details (handled by Stripe on frontend, we just validate the token)
  paymentMethodId: z.string().min(1),
});

// ================================================================================================
// ADMIN SCHEMAS
// ================================================================================================

/**
 * User management validation (admin only)
 */
export const adminUserUpdateSchema = z.object({
  role: z.enum(['USER', 'ADMIN', 'MODERATOR', 'CONTENT_MANAGER', 'SUPPORT']).optional(),
  isActive: z.boolean().optional(),
  isSuspended: z.boolean().optional(),
  suspendedReason: z.string().max(500).optional(),
});

/**
 * Content moderation validation
 */
export const contentModerationSchema = z.object({
  isActive: z.boolean().optional(),
  isBlocked: z.boolean().optional(),
  approvalStatus: z.enum(['PENDING', 'APPROVED', 'REJECTED', 'UNDER_REVIEW']).optional(),
  moderationNotes: z.string().max(1000).optional(),
});

// ================================================================================================
// STREAMING SCHEMAS
// ================================================================================================

/**
 * Start streaming session validation
 */
export const streamingSessionSchema = z.object({
  contentId: commonValidations.cuid.optional(),
  episodeId: commonValidations.cuid.optional(),
  quality: z.enum(['AUTO', 'SD_480P', 'HD_720P', 'FHD_1080P', 'UHD_4K', 'HDR']).default('AUTO'),
  deviceInfo: z.object({
    deviceType: z.enum(['WEB', 'MOBILE', 'TV', 'TABLET', 'DESKTOP', 'GAMING_CONSOLE']),
    userAgent: z.string().optional(),
    ipAddress: z.string().ip().optional(),
  }),
}).refine((data) => {
  return !!(data.contentId || data.episodeId);
}, {
  message: 'Either contentId or episodeId must be provided',
});

/**
 * Download request validation
 */
export const downloadRequestSchema = z.object({
  contentId: commonValidations.cuid,
  quality: z.enum(['SD_480P', 'HD_720P', 'FHD_1080P']).default('HD_720P'),
});

// ================================================================================================
// VALIDATION UTILITIES
// ================================================================================================

/**
 * Generic validation function that returns typed results
 */
export function validateData<T>(schema: z.ZodSchema<T>, data: unknown): {
  success: boolean;
  data?: T;
  errors?: string[];
} {
  try {
    const result = schema.parse(data);
    return {
      success: true,
      data: result,
    };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        success: false,
        errors: error.errors.map(err => `${err.path.join('.')}: ${err.message}`),
      };
    }
    return {
      success: false,
      errors: ['Unknown validation error'],
    };
  }
}

/**
 * Safe parse function that returns the parsed data or throws a validation error
 */
export function safeValidate<T>(schema: z.ZodSchema<T>, data: unknown): T {
  const result = validateData(schema, data);
  if (!result.success) {
    throw new Error(`Validation failed: ${result.errors?.join(', ')}`);
  }
  return result.data!;
}

/**
 * Middleware helper to validate request body
 */
export function createValidationMiddleware<T>(schema: z.ZodSchema<T>) {
  return (req: any, res: any, next: any) => {
    const result = validateData(schema, req.body);
    if (!result.success) {
      return res.status(400).json({
        success: false,
        error: {
          type: 'ValidationError',
          message: 'Invalid input data',
          details: result.errors,
        },
      });
    }
    req.validatedData = result.data;
    next();
  };
}

// Export type definitions for TypeScript inference
export type UserRegistration = z.infer<typeof userRegistrationSchema>;
export type UserLogin = z.infer<typeof userLoginSchema>;
export type UserProfileUpdate = z.infer<typeof userProfileUpdateSchema>;
export type UserPreferences = z.infer<typeof userPreferencesSchema>;
export type ContentData = z.infer<typeof contentSchema>;
export type SeasonData = z.infer<typeof seasonSchema>;
export type EpisodeData = z.infer<typeof episodeSchema>;
export type PersonData = z.infer<typeof personSchema>;
export type ContentSearch = z.infer<typeof contentSearchSchema>;
export type BrowseContent = z.infer<typeof browseContentSchema>;
export type RatingData = z.infer<typeof ratingSchema>;
export type ReviewData = z.infer<typeof reviewSchema>;
export type CommentData = z.infer<typeof commentSchema>;
export type WatchProgressData = z.infer<typeof watchProgressSchema>;
export type ListData = z.infer<typeof listSchema>;
export type ListItemData = z.infer<typeof listItemSchema>;
export type SubscriptionData = z.infer<typeof subscriptionSchema>;
export type StreamingSession = z.infer<typeof streamingSessionSchema>;
export type DownloadRequest = z.infer<typeof downloadRequestSchema>;
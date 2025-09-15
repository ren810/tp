/**
 * User Validation Schemas for Netflix-like Streaming Platform
 * 
 * WHAT ARE VALIDATION SCHEMAS:
 * - They define the expected structure and validation rules for data
 * - They prevent invalid data from entering your system
 * - They provide clear error messages when validation fails
 * - They enforce type safety and data integrity
 * 
 * HOW ZOD WORKS:
 * - Zod is a TypeScript-first schema validation library
 * - It validates data structure and types
 * - Creates TypeScript types from schema definitions
 * - Provides detailed error messages
 * 
 * This file defines schemas for:
 * - User profile updates
 * - User preferences
 * - Viewing progress tracking
 * - User device management
 */

import { z } from 'zod';
import { userProfileUpdateSchema, userPreferencesSchema, watchProgressSchema } from './validation';

/**
 * Schemas for user-related operations organized by function
 */
export const userValidation = {
  /**
   * User profile update validation schema
   * 
   * WHAT THIS VALIDATES:
   * - User's basic profile information (name, bio, etc.)
   * - Personal details (birthdate, location, etc.)
   * - Profile image/avatar URL
   */
  updateProfile: userProfileUpdateSchema,

  /**
   * User preferences validation schema
   * 
   * WHAT THIS VALIDATES:
   * - Content viewing preferences
   * - Video and audio quality settings
   * - Subtitle and language preferences
   * - Autoplay settings
   * - Content filtering preferences
   */
  updatePreferences: userPreferencesSchema,

  /**
   * Watch progress validation schema
   * 
   * WHAT THIS VALIDATES:
   * - Content or episode ID being watched
   * - Current position in seconds
   * - Total duration of content
   * - Ensures progress <= total duration
   */
  watchProgress: watchProgressSchema,

  /**
   * Schema for adding a device
   * 
   * WHAT THIS VALIDATES:
   * - Device name, type, and unique identifier
   * - User agent information
   * - Login IP address
   * - Push notification token (optional)
   */
  addDevice: z.object({
    deviceName: z.string().min(1, 'Device name is required').max(100),
    deviceType: z.enum(['WEB', 'MOBILE', 'TV', 'TABLET', 'DESKTOP', 'GAMING_CONSOLE']),
    deviceIdentifier: z.string().min(1, 'Device identifier is required'),
    userAgent: z.string().optional(),
    ipAddress: z.string().optional(),
    pushToken: z.string().optional(),
  }),

  /**
   * Schema for updating a device
   * 
   * WHAT THIS VALIDATES:
   * - Device name and push token can be updated
   * - Last active timestamp is automatically updated
   */
  updateDevice: z.object({
    deviceId: z.string().min(1, 'Device ID is required'),
    deviceName: z.string().min(1).max(100).optional(),
    pushToken: z.string().optional(),
    isActive: z.boolean().optional(),
  }),

  /**
   * List creation validation schema
   * 
   * WHAT THIS VALIDATES:
   * - Custom lists created by users (e.g., "My Horror Movies")
   * - List name and description
   * - Privacy settings
   */
  createList: z.object({
    name: z.string().min(1, 'List name is required').max(100),
    description: z.string().max(500).optional(),
    isPublic: z.boolean().default(false),
    isCollaborative: z.boolean().default(false),
  }),
  
  /**
   * Add content to a list validation schema
   * 
   * WHAT THIS VALIDATES:
   * - List ID to add content to
   * - Content ID being added
   * - Optional note about why it was added
   */
  addToList: z.object({
    listId: z.string().min(1, 'List ID is required'),
    contentId: z.string().min(1, 'Content ID is required'),
    note: z.string().max(200).optional(),
  }),

  /**
   * Notification preferences validation schema
   * 
   * WHAT THIS VALIDATES:
   * - What types of notifications the user wants to receive
   * - How they want to receive them (email, push, in-app)
   */
  notificationPreferences: z.object({
    newReleases: z.boolean().default(true),
    recommendations: z.boolean().default(true),
    accountUpdates: z.boolean().default(true),
    marketing: z.boolean().default(false),
    watchlistUpdates: z.boolean().default(true),
    emailNotifications: z.boolean().default(true),
    pushNotifications: z.boolean().default(true),
    inAppNotifications: z.boolean().default(true),
  }),

  /**
   * User activity validation schema
   * 
   * WHAT THIS VALIDATES:
   * - Activities like rating, reviewing, commenting
   * - Social interactions with other users
   */
  userActivity: z.object({
    activityType: z.enum([
      'RATING', 
      'REVIEW', 
      'COMMENT', 
      'WATCH', 
      'FOLLOW', 
      'LIST_CREATED',
      'LIST_UPDATED'
    ]),
    contentId: z.string().optional(),
    episodeId: z.string().optional(),
    targetUserId: z.string().optional(),
    listId: z.string().optional(),
    details: z.record(z.any()).optional(),
    privacyLevel: z.enum(['PUBLIC', 'FRIENDS', 'PRIVATE']).default('PUBLIC'),
  }),

  /**
   * User search history validation schema
   * 
   * WHAT THIS VALIDATES:
   * - Search query text
   * - Filters applied to search
   * - Whether to save to history
   */
  searchHistory: z.object({
    query: z.string().min(1).max(100),
    filters: z.record(z.any()).optional(),
    saveToHistory: z.boolean().default(true),
  }),
};

/**
 * Export type definitions for TypeScript inference
 * This allows using these types throughout the application
 */
export type UpdateProfileData = z.infer<typeof userValidation.updateProfile>;
export type UpdatePreferencesData = z.infer<typeof userValidation.updatePreferences>;
export type WatchProgressData = z.infer<typeof userValidation.watchProgress>;
export type AddDeviceData = z.infer<typeof userValidation.addDevice>;
export type UpdateDeviceData = z.infer<typeof userValidation.updateDevice>;
export type CreateListData = z.infer<typeof userValidation.createList>;
export type AddToListData = z.infer<typeof userValidation.addToList>;
export type NotificationPreferencesData = z.infer<typeof userValidation.notificationPreferences>;
export type UserActivityData = z.infer<typeof userValidation.userActivity>;
export type SearchHistoryData = z.infer<typeof userValidation.searchHistory>;

/**
 * Export a middleware helper for Express to validate request bodies
 * This makes it easy to validate requests in routes
 */
import { Request, Response, NextFunction } from 'express';

/**
 * Validate request middleware factory
 * 
 * HOW TO USE:
 * router.post('/users/profile', validateRequest(userValidation.updateProfile), controller.updateProfile);
 * 
 * WHAT IT DOES:
 * 1. Takes a zod schema
 * 2. Returns middleware that validates request.body against that schema
 * 3. If valid, attaches validated data to req.validatedData
 * 4. If invalid, sends 400 response with error details
 */
export function validateRequest(schema: z.ZodSchema<any>) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = schema.safeParse(req.body);
      
      if (!result.success) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          error: 'VALIDATION_ERROR',
          details: result.error.errors.map(e => ({
            path: e.path.join('.'),
            message: e.message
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
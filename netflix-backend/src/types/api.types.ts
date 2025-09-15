import { Request } from 'express';
import { User, UserRole } from '@prisma/client';

/**
 * Extended Request interface with authenticated user
 */
export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: UserRole;
    isActive: boolean;
    subscriptionStatus?: string;
    deviceId?: string;
  };
  deviceInfo?: {
    deviceId: string;
    deviceType: string;
    userAgent: string;
    ipAddress: string;
  };
}

/**
 * Pagination query parameters
 */
export interface PaginationQuery {
  page?: string | number;
  limit?: string | number;
  offset?: string | number;
}

/**
 * Sorting query parameters
 */
export interface SortQuery {
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

/**
 * Search and filter query parameters
 */
export interface SearchQuery extends PaginationQuery, SortQuery {
  q?: string; // search query
  search?: string; // alternative search parameter
}

/**
 * Content filter parameters
 */
export interface ContentFilters extends SearchQuery {
  genre?: string | string[];
  type?: string; // movie, tv_show, documentary, etc.
  year?: string | number;
  rating?: string; // content rating
  maturityLevel?: string;
  language?: string;
  country?: string;
  featured?: boolean | string;
  trending?: boolean | string;
  minRating?: string | number;
  maxRating?: string | number;
}

/**
 * User preferences for content filtering
 */
export interface UserContentPreferences {
  preferredGenres: string[];
  contentRating: string;
  language: string;
  subtitleLanguage: string;
  audioLanguage: string;
  videoQuality: string;
  autoplayNext: boolean;
  autoplayPreviews: boolean;
  maturityLevel: string;
}

/**
 * Streaming session data
 */
export interface StreamingSession {
  id: string;
  userId: string;
  contentId: string;
  episodeId?: string;
  deviceId: string;
  deviceType: string;
  quality: string;
  startTime: Date;
  lastHeartbeat: Date;
  progress: number; // in seconds
  totalDuration: number; // in seconds
  ipAddress: string;
  location?: string;
}

/**
 * Recommendation request parameters
 */
export interface RecommendationParams {
  type?: 'collaborative' | 'content-based' | 'trending' | 'similar' | 'personalized';
  contentId?: string; // for similar content recommendations
  genre?: string; // for genre-based recommendations
  limit?: number;
  excludeWatched?: boolean;
  includeReason?: boolean;
}

/**
 * Analytics event data
 */
export interface AnalyticsEvent {
  eventType: string;
  userId?: string;
  sessionId?: string;
  contentId?: string;
  episodeId?: string;
  deviceId?: string;
  data: Record<string, any>;
  timestamp: Date;
  ipAddress: string;
  userAgent: string;
  location?: {
    country: string;
    region?: string;
    city?: string;
  };
}

/**
 * Upload file metadata
 */
export interface UploadedFile {
  fieldname: string;
  originalname: string;
  encoding: string;
  mimetype: string;
  size: number;
  destination?: string;
  filename?: string;
  path?: string;
  buffer?: Buffer;
  url?: string; // For cloud storage URLs
  publicId?: string; // For Cloudinary public ID
}

/**
 * Social activity data
 */
export interface ActivityData {
  type: 'watched' | 'rated' | 'reviewed' | 'followed' | 'created_list' | 'liked';
  userId: string;
  entityType?: string;
  entityId?: string;
  description: string;
  metadata?: Record<string, any>;
  isPublic: boolean;
}

/**
 * Notification data
 */
export interface NotificationData {
  type: string;
  userId: string;
  title: string;
  message: string;
  data?: Record<string, any>;
  isRead: boolean;
  readAt?: Date;
}

/**
 * JWT Token payload
 */
export interface JWTPayload {
  userId: string;
  email: string;
  role: UserRole;
  deviceId: string;
  sessionId: string;
  iat?: number;
  exp?: number;
}

/**
 * Refresh token payload
 */
export interface RefreshTokenPayload {
  userId: string;
  sessionId: string;
  deviceId: string;
  iat?: number;
  exp?: number;
}

/**
 * Authentication response data
 */
export interface AuthResponse {
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: UserRole;
    isActive: boolean;
    emailVerified: boolean;
    subscription?: {
      plan: string;
      status: string;
      expiresAt?: Date;
    };
  };
  tokens: {
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
  };
}

/**
 * Content metadata for API responses
 */
export interface ContentMetadata {
  id: string;
  title: string;
  originalTitle?: string;
  description: string;
  type: string;
  releaseDate: Date;
  duration?: number;
  genres: Array<{ id: string; name: string }>;
  cast?: Array<{ id: string; name: string; character: string }>;
  rating?: number;
  contentRating: string;
  maturityLevel: string;
  posterUrl: string;
  backdropUrl?: string;
  trailerUrl?: string;
  availability: {
    countries: string[];
    availableFrom?: Date;
    availableUntil?: Date;
  };
  stats: {
    viewCount: number;
    averageRating?: number;
    popularity: number;
  };
}

/**
 * User profile data for API responses
 */
export interface UserProfileData {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  avatar?: string;
  bio?: string;
  dateOfBirth?: Date;
  country?: string;
  language: string;
  preferences: UserContentPreferences;
  stats: {
    totalWatchTime: number;
    totalContent: number;
    favoriteGenres: string[];
    joinedDate: Date;
  };
  subscription?: {
    plan: string;
    status: string;
    startDate: Date;
    endDate?: Date;
    features: string[];
  };
}

/**
 * Admin dashboard statistics
 */
export interface AdminStats {
  users: {
    total: number;
    active: number;
    newToday: number;
    newThisWeek: number;
    newThisMonth: number;
  };
  content: {
    total: number;
    movies: number;
    tvShows: number;
    episodes: number;
    newThisWeek: number;
  };
  streaming: {
    activeSessions: number;
    totalHoursWatched: number;
    popularContent: Array<{ id: string; title: string; viewCount: number }>;
  };
  revenue: {
    thisMonth: number;
    lastMonth: number;
    growth: number;
    subscriptions: {
      basic: number;
      standard: number;
      premium: number;
    };
  };
  system: {
    uptime: number;
    cpuUsage: number;
    memoryUsage: number;
    diskUsage: number;
    responseTime: number;
  };
}

/**
 * Rate limiting configuration
 */
export interface RateLimitConfig {
  windowMs: number;
  max: number;
  message?: string;
  standardHeaders?: boolean;
  legacyHeaders?: boolean;
  skipSuccessfulRequests?: boolean;
  skipFailedRequests?: boolean;
}

/**
 * Cache configuration
 */
export interface CacheConfig {
  ttl: number; // time to live in seconds
  key: string;
  tags?: string[];
  invalidateOn?: string[];
}

/**
 * Email template data
 */
export interface EmailTemplateData {
  to: string;
  subject: string;
  template: string;
  data: Record<string, any>;
  from?: string;
  replyTo?: string;
}

/**
 * Webhook payload data
 */
export interface WebhookPayload {
  event: string;
  data: Record<string, any>;
  timestamp: Date;
  signature?: string;
  source: string;
}

/**
 * Export all types for easy importing
 */
export type {
  AuthenticatedRequest,
  PaginationQuery,
  SortQuery,
  SearchQuery,
  ContentFilters,
  UserContentPreferences,
  StreamingSession,
  RecommendationParams,
  AnalyticsEvent,
  UploadedFile,
  ActivityData,
  NotificationData,
  JWTPayload,
  RefreshTokenPayload,
  AuthResponse,
  ContentMetadata,
  UserProfileData,
  AdminStats,
  RateLimitConfig,
  CacheConfig,
  EmailTemplateData,
  WebhookPayload
};
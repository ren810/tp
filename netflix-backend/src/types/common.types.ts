/**
 * Common Type Definitions for Netflix-like Streaming Platform
 * 
 * This module contains shared type definitions used throughout the application:
 * - API response types
 * - Pagination types
 * - Common interfaces
 * - Utility types
 * - Extended Request/Response types
 */

import { Request, Response } from 'express';
import { JwtPayload } from 'jsonwebtoken';

// ================================================================================================
// API RESPONSE TYPES
// ================================================================================================

/**
 * Standard API response format
 */
export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  error?: ApiError;
  meta?: ResponseMeta;
  timestamp: string;
}

/**
 * API error format
 */
export interface ApiError {
  type: string;
  message: string;
  code: number;
  details?: any;
  path?: string;
  method?: string;
  timestamp: string;
}

/**
 * Response metadata (pagination, timestamps, etc.)
 */
export interface ResponseMeta {
  pagination?: PaginationMeta;
  total?: number;
  count?: number;
  executionTime?: number;
  requestId?: string;
}

/**
 * Pagination metadata
 */
export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  nextPage?: number;
  previousPage?: number;
}

/**
 * Paginated response type
 */
export interface PaginatedResponse<T> {
  data: T[];
  pagination: PaginationMeta;
}

// ================================================================================================
// REQUEST AND RESPONSE EXTENSIONS
// ================================================================================================

/**
 * Extended Express Request with custom properties
 */
export interface CustomRequest extends Request {
  user?: AuthenticatedUser;
  validatedData?: any;
  requestId?: string;
  startTime?: number;
  ipAddress?: string;
  userAgent?: string;
  deviceInfo?: DeviceInfo;
}

/**
 * Extended Express Response with helper methods
 */
export interface CustomResponse extends Response {
  success: (data?: any, message?: string, meta?: ResponseMeta) => Response;
  error: (error: any, statusCode?: number) => Response;
  paginated: <T>(data: T[], pagination: PaginationMeta, message?: string) => Response;
}

/**
 * Authenticated user information from JWT token
 */
export interface AuthenticatedUser {
  id: string;
  email: string;
  role: UserRole;
  subscriptionPlan?: SubscriptionPlan;
  subscriptionStatus?: SubscriptionStatus;
  deviceId?: string;
  sessionId?: string;
  permissions?: string[];
}

/**
 * Device information from request
 */
export interface DeviceInfo {
  deviceId: string;
  deviceName: string;
  deviceType: DeviceType;
  userAgent?: string;
  ipAddress?: string;
  country?: string;
  platform?: string;
  browser?: string;
  version?: string;
}

// ================================================================================================
// SEARCH AND FILTERING TYPES
// ================================================================================================

/**
 * Generic search parameters
 */
export interface SearchParams {
  query?: string;
  filters?: Record<string, any>;
  sort?: SortOptions;
  pagination?: PaginationParams;
}

/**
 * Sorting options
 */
export interface SortOptions {
  field: string;
  order: 'asc' | 'desc';
}

/**
 * Pagination parameters
 */
export interface PaginationParams {
  page: number;
  limit: number;
  offset?: number;
}

/**
 * Search result with score
 */
export interface SearchResult<T> {
  item: T;
  score: number;
  highlights?: string[];
  source?: string;
}

// ================================================================================================
// CONTENT TYPES
// ================================================================================================

/**
 * Content summary for listings
 */
export interface ContentSummary {
  id: string;
  title: string;
  type: ContentType;
  posterUrl: string;
  duration?: number;
  releaseDate: Date;
  contentRating: ContentRating;
  genres: string[];
  averageRating?: number;
  isInWatchlist?: boolean;
  isFavorite?: boolean;
  watchProgress?: number;
}

/**
 * Season summary
 */
export interface SeasonSummary {
  id: string;
  seasonNumber: number;
  title?: string;
  posterUrl?: string;
  episodeCount: number;
  releaseDate?: Date;
  watchProgress?: {
    totalEpisodes: number;
    watchedEpisodes: number;
    inProgressEpisodes: number;
  };
}

/**
 * Episode summary
 */
export interface EpisodeSummary {
  id: string;
  episodeNumber: number;
  title: string;
  duration: number;
  thumbnailUrl?: string;
  description?: string;
  releaseDate?: Date;
  isWatched?: boolean;
  watchProgress?: number;
}

// ================================================================================================
// USER TYPES
// ================================================================================================

/**
 * User profile summary
 */
export interface UserProfile {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  avatar?: string;
  role: UserRole;
  isActive: boolean;
  emailVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * User preferences
 */
export interface UserPreferences {
  language: string;
  timezone?: string;
  preferredGenres: string[];
  contentRating: ContentRating;
  autoplayNext: boolean;
  autoplayPreviews: boolean;
  subtitleLanguage: string;
  audioLanguage: string;
  videoQuality: VideoQuality;
  maturityLevel: MaturityLevel;
  profilePrivacy: PrivacyLevel;
  activityPrivacy: PrivacyLevel;
  allowRecommendations: boolean;
}

/**
 * User statistics
 */
export interface UserStats {
  totalWatchTime: number; // in minutes
  totalContent: number;
  totalMovies: number;
  totalTVShows: number;
  totalEpisodes: number;
  favoriteGenres: string[];
  averageSessionTime: number;
  peakWatchingHour?: number;
  joinedDate: Date;
  streakDays: number;
}

// ================================================================================================
// STREAMING TYPES
// ================================================================================================

/**
 * Streaming session information
 */
export interface StreamingSession {
  id: string;
  userId: string;
  contentId?: string;
  episodeId?: string;
  deviceId: string;
  quality: VideoQuality;
  startTime: Date;
  endTime?: Date;
  duration: number; // in seconds
  bufferingTime: number; // in seconds
  bandwidth: number; // in kbps
  isActive: boolean;
}

/**
 * Video manifest for adaptive streaming
 */
export interface VideoManifest {
  contentId: string;
  duration: number;
  formats: VideoFormat[];
  subtitles: SubtitleTrack[];
  chapters?: Chapter[];
  thumbnailVtt?: string;
}

/**
 * Video format options
 */
export interface VideoFormat {
  quality: VideoQuality;
  resolution: string;
  bitrate: number;
  codec: string;
  url: string;
  fileSize: number;
}

/**
 * Subtitle track
 */
export interface SubtitleTrack {
  language: string;
  label: string;
  url: string;
  isDefault: boolean;
}

/**
 * Video chapter
 */
export interface Chapter {
  title: string;
  startTime: number; // in seconds
  endTime: number; // in seconds
  thumbnailUrl?: string;
}

// ================================================================================================
// RECOMMENDATION TYPES
// ================================================================================================

/**
 * Content recommendation
 */
export interface ContentRecommendation {
  contentId: string;
  score: number;
  reason: string;
  algorithm: string;
  metadata?: Record<string, any>;
}

/**
 * Recommendation collection
 */
export interface RecommendationCollection {
  id: string;
  title: string;
  type: RecommendationType;
  items: ContentSummary[];
  refreshedAt: Date;
  expiresAt?: Date;
}

// ================================================================================================
// ANALYTICS TYPES
// ================================================================================================

/**
 * Analytics event
 */
export interface AnalyticsEvent {
  userId: string;
  eventType: string;
  eventData: Record<string, any>;
  timestamp: Date;
  sessionId?: string;
  deviceId?: string;
  ipAddress?: string;
  userAgent?: string;
}

/**
 * Content analytics
 */
export interface ContentAnalytics {
  contentId: string;
  totalViews: number;
  totalWatchTime: number; // in minutes
  averageWatchTime: number; // in minutes
  completionRate: number; // percentage
  dropOffPoints: number[]; // timestamps where users commonly stop
  ratingDistribution: Record<number, number>; // rating -> count
  demographicBreakdown: {
    ageGroups: Record<string, number>;
    countries: Record<string, number>;
    devices: Record<string, number>;
  };
}

// ================================================================================================
// NOTIFICATION TYPES
// ================================================================================================

/**
 * Notification
 */
export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  data?: Record<string, any>;
  isRead: boolean;
  readAt?: Date;
  createdAt: Date;
  expiresAt?: Date;
}

/**
 * Notification preferences
 */
export interface NotificationPreferences {
  email: boolean;
  push: boolean;
  inApp: boolean;
  types: {
    newEpisode: boolean;
    newSeason: boolean;
    recommendations: boolean;
    socialActivity: boolean;
    subscriptionUpdates: boolean;
    systemNotifications: boolean;
  };
}

// ================================================================================================
// SUBSCRIPTION TYPES
// ================================================================================================

/**
 * Subscription details
 */
export interface SubscriptionDetails {
  id: string;
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
  startDate: Date;
  endDate?: Date;
  currentPeriodStart: Date;
  currentPeriodEnd: Date;
  autoRenew: boolean;
  price: number;
  currency: string;
  features: {
    simultaneousStreams: number;
    downloadLimit: number;
    videoQuality: VideoQuality[];
    supportedDevices: DeviceType[];
    adsSupported: boolean;
    offlineViewing: boolean;
    familyProfiles: number;
  };
}

// ================================================================================================
// ENUM TYPES (from Prisma schema)
// ================================================================================================

export enum UserRole {
  USER = 'USER',
  ADMIN = 'ADMIN',
  MODERATOR = 'MODERATOR',
  CONTENT_MANAGER = 'CONTENT_MANAGER',
  SUPPORT = 'SUPPORT',
}

export enum SubscriptionPlan {
  FREE = 'FREE',
  BASIC = 'BASIC',
  STANDARD = 'STANDARD',
  PREMIUM = 'PREMIUM',
  FAMILY = 'FAMILY',
}

export enum SubscriptionStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  CANCELLED = 'CANCELLED',
  SUSPENDED = 'SUSPENDED',
  PENDING = 'PENDING',
  TRIAL = 'TRIAL',
}

export enum ContentType {
  MOVIE = 'MOVIE',
  TV_SHOW = 'TV_SHOW',
  DOCUMENTARY = 'DOCUMENTARY',
  ANIMATED = 'ANIMATED',
  STAND_UP = 'STAND_UP',
  REALITY_SHOW = 'REALITY_SHOW',
  MINI_SERIES = 'MINI_SERIES',
  SHORT = 'SHORT',
}

export enum ContentRating {
  GENERAL = 'GENERAL',
  PARENTAL = 'PARENTAL',
  PARENTAL_13 = 'PARENTAL_13',
  RESTRICTED = 'RESTRICTED',
  MATURE = 'MATURE',
}

export enum MaturityLevel {
  ALL = 'ALL',
  KIDS = 'KIDS',
  TEEN = 'TEEN',
  MATURE = 'MATURE',
}

export enum VideoQuality {
  AUTO = 'AUTO',
  SD_480P = 'SD_480P',
  HD_720P = 'HD_720P',
  FHD_1080P = 'FHD_1080P',
  UHD_4K = 'UHD_4K',
  HDR = 'HDR',
}

export enum DeviceType {
  WEB = 'WEB',
  MOBILE = 'MOBILE',
  TV = 'TV',
  TABLET = 'TABLET',
  DESKTOP = 'DESKTOP',
  GAMING_CONSOLE = 'GAMING_CONSOLE',
}

export enum PrivacyLevel {
  PUBLIC = 'PUBLIC',
  FRIENDS = 'FRIENDS',
  PRIVATE = 'PRIVATE',
}

export enum NotificationType {
  NEW_EPISODE = 'NEW_EPISODE',
  NEW_SEASON = 'NEW_SEASON',
  RECOMMENDATION = 'RECOMMENDATION',
  FOLLOW = 'FOLLOW',
  LIKE = 'LIKE',
  COMMENT = 'COMMENT',
  SUBSCRIPTION = 'SUBSCRIPTION',
  SYSTEM = 'SYSTEM',
}

export enum RecommendationType {
  COLLABORATIVE = 'COLLABORATIVE',
  CONTENT_BASED = 'CONTENT_BASED',
  TRENDING = 'TRENDING',
  SIMILAR = 'SIMILAR',
  PERSONALIZED = 'PERSONALIZED',
}

// ================================================================================================
// UTILITY TYPES
// ================================================================================================

/**
 * Make all properties optional
 */
export type Partial<T> = {
  [P in keyof T]?: T[P];
};

/**
 * Make specific properties optional
 */
export type PartialBy<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;

/**
 * Make specific properties required
 */
export type RequiredBy<T, K extends keyof T> = T & Required<Pick<T, K>>;

/**
 * Extract keys with specific value type
 */
export type KeysOfType<T, U> = {
  [K in keyof T]: T[K] extends U ? K : never;
}[keyof T];

/**
 * Create a type with only specific keys
 */
export type Only<T, K extends keyof T> = Pick<T, K> & {
  [P in Exclude<keyof T, K>]?: never;
};

/**
 * JWT payload interface
 */
export interface JwtTokenPayload extends JwtPayload {
  userId: string;
  email: string;
  role: UserRole;
  deviceId?: string;
  sessionId?: string;
  subscriptionPlan?: SubscriptionPlan;
  subscriptionStatus?: SubscriptionStatus;
}

/**
 * File upload information
 */
export interface FileUpload {
  fieldname: string;
  originalname: string;
  encoding: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
  destination?: string;
  filename?: string;
  path?: string;
  url?: string;
}

/**
 * Geolocation information
 */
export interface GeolocationData {
  country: string;
  countryCode: string;
  region: string;
  city: string;
  latitude: number;
  longitude: number;
  timezone: string;
  isp?: string;
}

/**
 * Cache key generator function type
 */
export type CacheKeyFunction = (...args: any[]) => string;

/**
 * Event handler function type
 */
export type EventHandler<T = any> = (data: T) => void | Promise<void>;

/**
 * Middleware function type
 */
export type MiddlewareFunction = (
  req: CustomRequest,
  res: CustomResponse,
  next: Function
) => void | Promise<void>;

/**
 * Service method return type with error handling
 */
export type ServiceResult<T> = {
  success: boolean;
  data?: T;
  error?: string;
  code?: number;
};

/**
 * Database transaction type
 */
export type DatabaseTransaction = any; // This would be the actual Prisma transaction type

/**
 * Email template data
 */
export interface EmailTemplateData {
  to: string;
  subject: string;
  template: string;
  data: Record<string, any>;
  attachments?: EmailAttachment[];
}

/**
 * Email attachment
 */
export interface EmailAttachment {
  filename: string;
  content: string | Buffer;
  encoding?: string;
  contentType?: string;
  cid?: string;
}

/**
 * Queue job data
 */
export interface QueueJobData {
  id: string;
  type: string;
  data: Record<string, any>;
  options?: {
    delay?: number;
    attempts?: number;
    removeOnComplete?: boolean | number;
    removeOnFail?: boolean | number;
  };
}

/**
 * Health check result
 */
export interface HealthCheckResult {
  status: 'healthy' | 'unhealthy' | 'degraded';
  services: Record<string, {
    status: 'healthy' | 'unhealthy';
    responseTime?: number;
    error?: string;
    lastCheck: Date;
  }>;
  uptime: number;
  version: string;
  environment: string;
}

/**
 * Rate limit information
 */
export interface RateLimitInfo {
  limit: number;
  remaining: number;
  reset: Date;
  retryAfter?: number;
}
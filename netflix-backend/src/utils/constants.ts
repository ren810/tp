/**
 * Application Constants for Netflix-like Streaming Platform
 * 
 * This file contains all the constants used throughout the application:
 * - Subscription plans and limits
 * - Content types and ratings
 * - Security configurations
 * - API response formats
 * - Cache keys and timeouts
 * - External service configurations
 */

// ================================================================================================
// SUBSCRIPTION PLANS AND LIMITS
// ================================================================================================

export const SUBSCRIPTION_PLANS = {
  FREE: {
    name: 'Free',
    price: 0,
    currency: 'USD',
    features: {
      simultaneousStreams: 1,
      downloadLimit: 0,
      videoQuality: ['SD_480P'],
      supportedDevices: ['WEB', 'MOBILE'],
      adsSupported: true,
      offlineViewing: false,
      familyProfiles: 1,
    },
  },
  BASIC: {
    name: 'Basic',
    price: 8.99,
    currency: 'USD',
    features: {
      simultaneousStreams: 1,
      downloadLimit: 5,
      videoQuality: ['SD_480P', 'HD_720P'],
      supportedDevices: ['WEB', 'MOBILE', 'TABLET'],
      adsSupported: false,
      offlineViewing: true,
      familyProfiles: 2,
    },
  },
  STANDARD: {
    name: 'Standard',
    price: 13.99,
    currency: 'USD',
    features: {
      simultaneousStreams: 2,
      downloadLimit: 15,
      videoQuality: ['SD_480P', 'HD_720P', 'FHD_1080P'],
      supportedDevices: ['WEB', 'MOBILE', 'TABLET', 'TV'],
      adsSupported: false,
      offlineViewing: true,
      familyProfiles: 4,
    },
  },
  PREMIUM: {
    name: 'Premium',
    price: 17.99,
    currency: 'USD',
    features: {
      simultaneousStreams: 4,
      downloadLimit: 50,
      videoQuality: ['SD_480P', 'HD_720P', 'FHD_1080P', 'UHD_4K', 'HDR'],
      supportedDevices: ['WEB', 'MOBILE', 'TABLET', 'TV', 'DESKTOP', 'GAMING_CONSOLE'],
      adsSupported: false,
      offlineViewing: true,
      familyProfiles: 6,
    },
  },
  FAMILY: {
    name: 'Family',
    price: 19.99,
    currency: 'USD',
    features: {
      simultaneousStreams: 6,
      downloadLimit: 100,
      videoQuality: ['SD_480P', 'HD_720P', 'FHD_1080P', 'UHD_4K'],
      supportedDevices: ['WEB', 'MOBILE', 'TABLET', 'TV', 'DESKTOP'],
      adsSupported: false,
      offlineViewing: true,
      familyProfiles: 8,
      parentalControls: true,
    },
  },
} as const;

// ================================================================================================
// CONTENT CONFIGURATION
// ================================================================================================

export const CONTENT_TYPES = {
  MOVIE: 'Movie',
  TV_SHOW: 'TV Show',
  DOCUMENTARY: 'Documentary',
  ANIMATED: 'Animated',
  STAND_UP: 'Stand-up Comedy',
  REALITY_SHOW: 'Reality Show',
  MINI_SERIES: 'Mini Series',
  SHORT: 'Short Film',
} as const;

export const CONTENT_RATINGS = {
  GENERAL: { code: 'G', description: 'General Audiences', minAge: 0 },
  PARENTAL: { code: 'PG', description: 'Parental Guidance Suggested', minAge: 0 },
  PARENTAL_13: { code: 'PG-13', description: 'Parents Strongly Cautioned', minAge: 13 },
  RESTRICTED: { code: 'R', description: 'Restricted', minAge: 17 },
  MATURE: { code: 'NC-17', description: 'Adults Only', minAge: 18 },
} as const;

export const MATURITY_LEVELS = {
  ALL: { name: 'All Ages', minAge: 0, icon: '🌟' },
  KIDS: { name: 'Kids', minAge: 0, maxAge: 12, icon: '👶' },
  TEEN: { name: 'Teen', minAge: 13, maxAge: 17, icon: '🧑' },
  MATURE: { name: 'Mature', minAge: 18, icon: '🔞' },
} as const;

export const VIDEO_QUALITY_SPECS = {
  AUTO: { name: 'Auto', resolution: 'Variable', bitrate: 'Variable', fileSize: 'Variable' },
  SD_480P: { name: '480p', resolution: '854x480', bitrate: '1.5 Mbps', fileSize: '~700MB/hour' },
  HD_720P: { name: '720p', resolution: '1280x720', bitrate: '3 Mbps', fileSize: '~1.3GB/hour' },
  FHD_1080P: { name: '1080p', resolution: '1920x1080', bitrate: '5 Mbps', fileSize: '~2.3GB/hour' },
  UHD_4K: { name: '4K', resolution: '3840x2160', bitrate: '15 Mbps', fileSize: '~7GB/hour' },
  HDR: { name: '4K HDR', resolution: '3840x2160', bitrate: '25 Mbps', fileSize: '~11GB/hour' },
} as const;

// ================================================================================================
// SECURITY CONFIGURATION
// ================================================================================================

export const SECURITY = {
  JWT: {
    ACCESS_TOKEN_EXPIRY: '15m',
    REFRESH_TOKEN_EXPIRY: '7d',
    RESET_TOKEN_EXPIRY: '1h',
    EMAIL_VERIFY_TOKEN_EXPIRY: '24h',
    ALGORITHM: 'HS256',
  },
  BCRYPT: {
    SALT_ROUNDS: 12,
  },
  RATE_LIMITING: {
    GENERAL_API: {
      windowMs: 15 * 60 * 1000, // 15 minutes
      max: 100, // Maximum requests per window
    },
    AUTH_API: {
      windowMs: 15 * 60 * 1000, // 15 minutes
      max: 5, // More strict for auth endpoints
    },
    STREAMING_API: {
      windowMs: 60 * 1000, // 1 minute
      max: 30, // Allow frequent streaming requests
    },
    SEARCH_API: {
      windowMs: 60 * 1000, // 1 minute
      max: 20, // Reasonable search limit
    },
  },
  SESSION: {
    MAX_DEVICES_PER_USER: 10,
    SESSION_TIMEOUT: 24 * 60 * 60 * 1000, // 24 hours
    CLEANUP_INTERVAL: 60 * 60 * 1000, // 1 hour
  },
} as const;

// ================================================================================================
// CACHE CONFIGURATION
// ================================================================================================

export const CACHE_KEYS = {
  USER_PROFILE: (userId: string) => `user:profile:${userId}`,
  USER_SUBSCRIPTION: (userId: string) => `user:subscription:${userId}`,
  CONTENT_DETAILS: (contentId: string) => `content:${contentId}`,
  CONTENT_TRENDING: 'content:trending',
  CONTENT_NEW_RELEASES: 'content:new-releases',
  CONTENT_TOP_RATED: 'content:top-rated',
  GENRE_LIST: 'genres:list',
  RECOMMENDATIONS: (userId: string) => `recommendations:${userId}`,
  WATCH_PROGRESS: (userId: string, contentId: string) => `progress:${userId}:${contentId}`,
  SEARCH_RESULTS: (query: string) => `search:${Buffer.from(query).toString('base64')}`,
  ANALYTICS_DASHBOARD: 'analytics:dashboard',
  CONTENT_ANALYTICS: (contentId: string) => `analytics:content:${contentId}`,
} as const;

export const CACHE_TTL = {
  SHORT: 5 * 60, // 5 minutes
  MEDIUM: 30 * 60, // 30 minutes
  LONG: 2 * 60 * 60, // 2 hours
  VERY_LONG: 24 * 60 * 60, // 24 hours
  USER_DATA: 15 * 60, // 15 minutes
  CONTENT_DATA: 60 * 60, // 1 hour
  TRENDING_DATA: 30 * 60, // 30 minutes
  SEARCH_RESULTS: 10 * 60, // 10 minutes
  ANALYTICS_DATA: 5 * 60, // 5 minutes
} as const;

// ================================================================================================
// API RESPONSE FORMATS
// ================================================================================================

export const API_RESPONSE = {
  SUCCESS: {
    STATUS: 'success',
    CODE: 200,
  },
  CREATED: {
    STATUS: 'created',
    CODE: 201,
  },
  NO_CONTENT: {
    STATUS: 'no_content',
    CODE: 204,
  },
  ERROR: {
    STATUS: 'error',
  },
} as const;

export const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100,
  MIN_LIMIT: 1,
} as const;

// ================================================================================================
// STREAMING CONFIGURATION
// ================================================================================================

export const STREAMING = {
  CHUNK_SIZE: 1024 * 1024, // 1MB chunks
  BUFFER_SIZE: 5 * 1024 * 1024, // 5MB buffer
  MAX_CONCURRENT_STREAMS: {
    FREE: 1,
    BASIC: 1,
    STANDARD: 2,
    PREMIUM: 4,
    FAMILY: 6,
  },
  SUPPORTED_FORMATS: ['mp4', 'webm', 'mkv', 'avi'],
  SUPPORTED_CODECS: ['h264', 'h265', 'vp9', 'av1'],
  ADAPTIVE_BITRATE_SEGMENTS: [
    { quality: 'SD_480P', bitrate: 1500 },
    { quality: 'HD_720P', bitrate: 3000 },
    { quality: 'FHD_1080P', bitrate: 5000 },
    { quality: 'UHD_4K', bitrate: 15000 },
  ],
} as const;

// ================================================================================================
// RECOMMENDATION ENGINE
// ================================================================================================

export const RECOMMENDATIONS = {
  ALGORITHMS: {
    COLLABORATIVE_FILTERING: 'collaborative_filtering',
    CONTENT_BASED: 'content_based',
    HYBRID: 'hybrid',
    TRENDING: 'trending',
    POPULARITY: 'popularity',
  },
  WEIGHTS: {
    VIEWING_HISTORY: 0.4,
    RATINGS: 0.3,
    GENRE_PREFERENCE: 0.2,
    TRENDING: 0.1,
  },
  TYPES: {
    PERSONAL: 'personal',
    TRENDING: 'trending',
    NEW_RELEASES: 'new_releases',
    BECAUSE_YOU_WATCHED: 'because_you_watched',
    TOP_PICKS: 'top_picks',
    CONTINUE_WATCHING: 'continue_watching',
  },
  REFRESH_INTERVAL: 6 * 60 * 60 * 1000, // 6 hours
} as const;

// ================================================================================================
// NOTIFICATION TYPES
// ================================================================================================

export const NOTIFICATIONS = {
  TYPES: {
    NEW_EPISODE: { title: 'New Episode Available', priority: 'high' },
    NEW_SEASON: { title: 'New Season Released', priority: 'high' },
    RECOMMENDATION: { title: 'Recommended for You', priority: 'medium' },
    FOLLOW: { title: 'New Follower', priority: 'low' },
    LIKE: { title: 'Someone Liked Your Review', priority: 'low' },
    COMMENT: { title: 'New Comment on Your Review', priority: 'medium' },
    SUBSCRIPTION: { title: 'Subscription Update', priority: 'high' },
    SYSTEM: { title: 'System Notification', priority: 'high' },
  },
  CHANNELS: ['email', 'push', 'in_app'],
  BATCH_SIZE: 100,
  RETRY_ATTEMPTS: 3,
} as const;

// ================================================================================================
// ANALYTICS CONFIGURATION
// ================================================================================================

export const ANALYTICS = {
  EVENTS: {
    CONTENT_VIEW: 'content_view',
    CONTENT_COMPLETE: 'content_complete',
    SEARCH_QUERY: 'search_query',
    USER_SIGNUP: 'user_signup',
    USER_LOGIN: 'user_login',
    SUBSCRIPTION_UPGRADE: 'subscription_upgrade',
    CONTENT_RATING: 'content_rating',
    CONTENT_REVIEW: 'content_review',
    SOCIAL_INTERACTION: 'social_interaction',
  },
  RETENTION_PERIODS: {
    RAW_EVENTS: 30, // days
    AGGREGATED_DAILY: 365, // days
    AGGREGATED_MONTHLY: 1095, // 3 years
  },
  BATCH_SIZE: 1000,
  FLUSH_INTERVAL: 60 * 1000, // 1 minute
} as const;

// ================================================================================================
// FILE UPLOAD CONFIGURATION
// ================================================================================================

export const UPLOAD = {
  LIMITS: {
    FILE_SIZE: 100 * 1024 * 1024, // 100MB
    FILES_COUNT: 10,
  },
  ALLOWED_MIME_TYPES: {
    IMAGES: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
    VIDEOS: ['video/mp4', 'video/webm', 'video/mkv'],
    DOCUMENTS: ['application/pdf', 'text/plain'],
  },
  DESTINATIONS: {
    AVATARS: 'avatars/',
    CONTENT_POSTERS: 'content/posters/',
    CONTENT_BACKDROPS: 'content/backdrops/',
    CONTENT_LOGOS: 'content/logos/',
    CONTENT_VIDEOS: 'content/videos/',
  },
} as const;

// ================================================================================================
// EXTERNAL SERVICES
// ================================================================================================

export const EXTERNAL_SERVICES = {
  TMDB: {
    BASE_URL: 'https://api.themoviedb.org/3',
    TIMEOUT: 10000,
    RATE_LIMIT: {
      REQUESTS_PER_SECOND: 4,
      REQUESTS_PER_DAY: 1000000,
    },
  },
  STRIPE: {
    WEBHOOK_TOLERANCE: 300, // 5 minutes
    RETRY_ATTEMPTS: 3,
  },
  EMAIL_SERVICE: {
    BATCH_SIZE: 50,
    RETRY_ATTEMPTS: 3,
    TIMEOUT: 30000,
  },
  ELASTICSEARCH: {
    TIMEOUT: 30000,
    INDEX_PREFIX: 'netflix_clone',
    INDICES: {
      CONTENT: 'content',
      USERS: 'users',
      ANALYTICS: 'analytics',
    },
  },
} as const;

// ================================================================================================
// CONTENT COLLECTIONS
// ================================================================================================

export const COLLECTIONS = {
  TRENDING: {
    name: 'Trending Now',
    slug: 'trending-now',
    refreshInterval: 30 * 60 * 1000, // 30 minutes
    maxItems: 20,
  },
  NEW_RELEASES: {
    name: 'New Releases',
    slug: 'new-releases',
    refreshInterval: 60 * 60 * 1000, // 1 hour
    maxItems: 50,
    daysBack: 30,
  },
  TOP_RATED: {
    name: 'Top Rated',
    slug: 'top-rated',
    refreshInterval: 24 * 60 * 60 * 1000, // 24 hours
    maxItems: 100,
    minRating: 4.0,
  },
  CONTINUE_WATCHING: {
    name: 'Continue Watching',
    slug: 'continue-watching',
    refreshInterval: 5 * 60 * 1000, // 5 minutes
    maxItems: 10,
  },
} as const;

// ================================================================================================
// VALIDATION RULES
// ================================================================================================

export const VALIDATION = {
  PASSWORD: {
    MIN_LENGTH: 8,
    MAX_LENGTH: 128,
    REQUIRE_UPPERCASE: true,
    REQUIRE_LOWERCASE: true,
    REQUIRE_NUMBERS: true,
    REQUIRE_SYMBOLS: true,
  },
  EMAIL: {
    MAX_LENGTH: 254,
    DOMAINS_BLACKLIST: ['tempmail.org', '10minutemail.com'],
  },
  USERNAME: {
    MIN_LENGTH: 3,
    MAX_LENGTH: 30,
    ALLOWED_CHARACTERS: /^[a-zA-Z0-9_-]+$/,
  },
  CONTENT: {
    TITLE: {
      MIN_LENGTH: 1,
      MAX_LENGTH: 255,
    },
    DESCRIPTION: {
      MIN_LENGTH: 10,
      MAX_LENGTH: 2000,
    },
    TAGS: {
      MAX_COUNT: 20,
      MAX_LENGTH: 50,
    },
  },
} as const;

// ================================================================================================
// DEVICE TYPES
// ================================================================================================

export const DEVICE_TYPES = {
  WEB: { name: 'Web Browser', capabilities: ['streaming', 'download'] },
  MOBILE: { name: 'Mobile App', capabilities: ['streaming', 'download', 'offline'] },
  TV: { name: 'Smart TV', capabilities: ['streaming'] },
  TABLET: { name: 'Tablet', capabilities: ['streaming', 'download', 'offline'] },
  DESKTOP: { name: 'Desktop App', capabilities: ['streaming', 'download'] },
  GAMING_CONSOLE: { name: 'Gaming Console', capabilities: ['streaming'] },
} as const;

// ================================================================================================
// TIME CONSTANTS
// ================================================================================================

export const TIME = {
  SECOND: 1000,
  MINUTE: 60 * 1000,
  HOUR: 60 * 60 * 1000,
  DAY: 24 * 60 * 60 * 1000,
  WEEK: 7 * 24 * 60 * 60 * 1000,
  MONTH: 30 * 24 * 60 * 60 * 1000,
  YEAR: 365 * 24 * 60 * 60 * 1000,
} as const;

// ================================================================================================
// ERROR CODES
// ================================================================================================

export const ERROR_CODES = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  AUTHENTICATION_ERROR: 'AUTHENTICATION_ERROR',
  AUTHORIZATION_ERROR: 'AUTHORIZATION_ERROR',
  NOT_FOUND_ERROR: 'NOT_FOUND_ERROR',
  CONFLICT_ERROR: 'CONFLICT_ERROR',
  RATE_LIMIT_ERROR: 'RATE_LIMIT_ERROR',
  SUBSCRIPTION_ERROR: 'SUBSCRIPTION_ERROR',
  STREAMING_ERROR: 'STREAMING_ERROR',
  EXTERNAL_SERVICE_ERROR: 'EXTERNAL_SERVICE_ERROR',
  DATABASE_ERROR: 'DATABASE_ERROR',
} as const;
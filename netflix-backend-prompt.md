# Comprehensive Netflix-Like Streaming Platform Backend - Warp AI Prompt

Create a **complete, enterprise-grade Netflix-like streaming platform backend** using **TypeScript**, **Express.js**, **Prisma ORM**, **PostgreSQL**, and **Node.js**. This should be a production-ready application with extensive features, detailed code comments explaining every concept, and professional architecture.

## 📁 Advanced Project Structure

```
netflix-backend/
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts
├── src/
│   ├── config/
│   │   ├── database.ts          # Prisma client configuration
│   │   ├── redis.ts             # Redis cache configuration
│   │   ├── cloudinary.ts        # Media upload configuration
│   │   ├── stripe.ts            # Payment gateway configuration
│   │   ├── elasticsearch.ts     # Search engine configuration
│   │   └── socket.ts            # Real-time features configuration
│   ├── controllers/
│   │   ├── auth.controller.ts
│   │   ├── user.controller.ts
│   │   ├── admin.controller.ts
│   │   ├── content.controller.ts
│   │   ├── subscription.controller.ts
│   │   ├── recommendation.controller.ts
│   │   ├── social.controller.ts
│   │   ├── analytics.controller.ts
│   │   └── streaming.controller.ts
│   ├── middleware/
│   │   ├── auth.middleware.ts
│   │   ├── admin.middleware.ts
│   │   ├── subscription.middleware.ts
│   │   ├── rateLimit.middleware.ts
│   │   ├── validation.middleware.ts
│   │   ├── upload.middleware.ts
│   │   ├── cache.middleware.ts
│   │   └── analytics.middleware.ts
│   ├── models/            # Prisma models (defined in schema.prisma)
│   ├── routes/
│   │   ├── auth.routes.ts
│   │   ├── user.routes.ts
│   │   ├── admin.routes.ts
│   │   ├── content.routes.ts
│   │   ├── subscription.routes.ts
│   │   ├── social.routes.ts
│   │   ├── streaming.routes.ts
│   │   └── analytics.routes.ts
│   ├── services/
│   │   ├── auth.service.ts
│   │   ├── email.service.ts
│   │   ├── payment.service.ts
│   │   ├── recommendation.service.ts
│   │   ├── search.service.ts
│   │   ├── notification.service.ts
│   │   ├── analytics.service.ts
│   │   ├── streaming.service.ts
│   │   └── ai.service.ts
│   ├── utils/
│   │   ├── validation.ts
│   │   ├── helpers.ts
│   │   ├── constants.ts
│   │   ├── encryption.ts
│   │   ├── logger.ts
│   │   └── errors.ts
│   ├── types/
│   │   ├── user.types.ts
│   │   ├── content.types.ts
│   │   ├── subscription.types.ts
│   │   ├── analytics.types.ts
│   │   └── common.types.ts
│   ├── jobs/              # Background jobs
│   │   ├── recommendation.job.ts
│   │   ├── analytics.job.ts
│   │   └── cleanup.job.ts
│   └── app.ts
├── package.json
├── tsconfig.json
├── docker-compose.yml
└── .env.example
```

## 🗄️ Comprehensive Prisma Schema (prisma/schema.prisma)

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// User management with comprehensive profile system
model User {
  id        String   @id @default(cuid())
  email     String   @unique
  password  String   // Hashed password for security
  firstName String
  lastName  String
  role      UserRole @default(USER)
  
  // Subscription and billing information
  subscription   Subscription?
  subscriptionId String?       @unique
  
  // User profile and preferences
  profile UserProfile?
  
  // Content interaction tracking
  watchHistory     WatchHistory[]
  watchProgress    WatchProgress[]
  ratings          Rating[]
  reviews          Review[]
  favorites        Favorite[]
  watchlist        Watchlist[]
  downloads        Download[]
  
  // Social features
  following        Follow[] @relation("Follower")
  followers        Follow[] @relation("Following")
  lists            List[]
  comments         Comment[]
  likes            Like[]
  
  // Notifications and activity
  notifications    Notification[]
  activities       Activity[]
  
  // Device and session management
  devices          Device[]
  sessions         Session[]
  
  // Analytics and tracking
  viewingStats     ViewingStats?
  recommendations  Recommendation[]
  
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  
  @@map("users")
}

// Detailed user profile with Netflix-like personalization
model UserProfile {
  id     String @id @default(cuid())
  user   User   @relation(fields: [userId], references: [id], onDelete: Cascade)
  userId String @unique
  
  // Personal information
  avatar          String?
  bio             String?
  dateOfBirth     DateTime?
  country         String?
  language        String   @default("en")
  
  // Viewing preferences - crucial for Netflix-like experience
  preferredGenres    String[] // Array of preferred genres
  contentRating      ContentRating @default(GENERAL)
  autoplayNext       Boolean  @default(true)
  autoplayPreviews   Boolean  @default(true)
  subtitleLanguage   String   @default("off")
  audioLanguage      String   @default("original")
  videoQuality       VideoQuality @default(AUTO)
  
  // Parental controls
  maturityLevel      MaturityLevel @default(ALL)
  parentalPin        String?
  
  // Privacy settings
  profilePrivacy     PrivacyLevel @default(PRIVATE)
  activityPrivacy    PrivacyLevel @default(FRIENDS)
  
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  
  @@map("user_profiles")
}

// Flexible subscription system supporting multiple tiers
model Subscription {
  id     String @id @default(cuid())
  user   User   @relation(fields: [userId], references: [id], onDelete: Cascade)
  userId String @unique
  
  plan           SubscriptionPlan
  status         SubscriptionStatus
  startDate      DateTime
  endDate        DateTime?
  autoRenew      Boolean @default(true)
  
  // Payment tracking
  stripeCustomerId     String?
  stripeSubscriptionId String?
  currentPeriodStart   DateTime
  currentPeriodEnd     DateTime
  
  // Usage tracking
  simultaneousStreams  Int @default(1)
  usedStreams         Int @default(0)
  downloadLimit       Int @default(0)
  usedDownloads       Int @default(0)
  
  // Billing history
  payments PaymentHistory[]
  
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  
  @@map("subscriptions")
}

// Main content model - flexible for movies and TV shows
model Content {
  id String @id @default(cuid())
  
  // Basic information
  title             String
  originalTitle     String?
  slug              String  @unique // For SEO-friendly URLs
  description       String
  synopsis          String? // Longer description
  
  // Content classification
  type              ContentType
  genres            Genre[]
  tags              String[] // Flexible tagging system
  
  // Release and production info
  releaseDate       DateTime
  productionYear    Int
  country           String[]
  language          String
  originalLanguage  String
  
  // Cast and crew - supporting rich metadata
  directors         Person[] @relation("ContentDirectors")
  writers           Person[] @relation("ContentWriters")
  producers         Person[] @relation("ContentProducers")
  cast              CastMember[]
  
  // Content ratings and certifications
  contentRating     ContentRating
  maturityLevel     MaturityLevel
  imdbRating        Float?
  tmdbRating        Float?
  rottenTomatoesRating Float?
  
  // Technical specifications
  duration          Int? // For movies in minutes
  videoQuality      VideoQuality[]
  audioFormats      String[]
  subtitleLanguages String[]
  
  // Media assets
  posterUrl         String
  backdropUrl       String?
  logoUrl           String?
  thumbnails        String[] // Multiple thumbnail options
  trailerUrl        String?
  teaserUrl         String?
  
  // TV Show specific fields
  totalSeasons      Int?
  totalEpisodes     Int?
  status            ContentStatus @default(RELEASED)
  seasons           Season[]
  
  // Movie specific fields
  videoUrl          String? // Direct video URL for movies
  
  // Analytics and engagement
  viewCount         BigInt   @default(0)
  popularity        Float    @default(0.0)
  trending          Boolean  @default(false)
  featured          Boolean  @default(false)
  
  // User interactions
  ratings           Rating[]
  reviews           Review[]
  favorites         Favorite[]
  watchHistory      WatchHistory[]
  watchProgress     WatchProgress[]
  watchlist         Watchlist[]
  downloads         Download[]
  comments          Comment[]
  likes             Like[]
  
  // Content relationships
  collections       Collection[]
  recommendations   ContentRecommendation[]
  
  // Admin and moderation
  isActive          Boolean  @default(true)
  isBlocked         Boolean  @default(false)
  moderationNotes   String?
  
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  
  @@map("content")
}

// Season model for TV shows
model Season {
  id        String  @id @default(cuid())
  content   Content @relation(fields: [contentId], references: [id], onDelete: Cascade)
  contentId String
  
  seasonNumber  Int
  title         String?
  description   String?
  releaseDate   DateTime?
  posterUrl     String?
  
  episodes Episode[]
  
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  
  @@unique([contentId, seasonNumber])
  @@map("seasons")
}

// Episode model with detailed metadata
model Episode {
  id       String @id @default(cuid())
  season   Season @relation(fields: [seasonId], references: [id], onDelete: Cascade)
  seasonId String
  
  episodeNumber Int
  title         String
  description   String?
  duration      Int // Duration in minutes
  releaseDate   DateTime?
  
  // Media assets
  videoUrl      String
  thumbnailUrl  String?
  
  // Guest stars and crew (can be different per episode)
  guestStars    String[]
  directors     String[]
  writers       String[]
  
  // User interactions
  watchHistory  WatchHistory[]
  watchProgress WatchProgress[]
  ratings       Rating[]
  
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  
  @@unique([seasonId, episodeNumber])
  @@map("episodes")
}

// Person model for actors, directors, etc.
model Person {
  id   String @id @default(cuid())
  name String
  slug String @unique
  bio  String?
  
  // Personal information
  dateOfBirth   DateTime?
  placeOfBirth  String?
  profileImage  String?
  
  // Career information
  knownFor      String? // Actor, Director, Producer, etc.
  
  // Content relationships
  directedContent  Content[] @relation("ContentDirectors")
  writtenContent   Content[] @relation("ContentWriters")
  producedContent  Content[] @relation("ContentProducers")
  castRoles        CastMember[]
  
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  
  @@map("people")
}

// Cast member with role information
model CastMember {
  id        String  @id @default(cuid())
  content   Content @relation(fields: [contentId], references: [id], onDelete: Cascade)
  contentId String
  person    Person  @relation(fields: [personId], references: [id], onDelete: Cascade)
  personId  String
  
  character String
  order     Int // Billing order
  
  @@unique([contentId, personId])
  @@map("cast_members")
}

// Genre system with hierarchical support
model Genre {
  id          String    @id @default(cuid())
  name        String    @unique
  slug        String    @unique
  description String?
  
  // Hierarchical genre support
  parent   Genre?  @relation("GenreHierarchy", fields: [parentId], references: [id])
  parentId String?
  children Genre[] @relation("GenreHierarchy")
  
  content Content[]
  
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  
  @@map("genres")
}

// Collection system (like Netflix collections)
model Collection {
  id          String @id @default(cuid())
  name        String
  slug        String @unique
  description String?
  
  type        CollectionType
  isPublic    Boolean @default(true)
  isFeatured  Boolean @default(false)
  
  content     Content[]
  
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  
  @@map("collections")
}

// Watch history with detailed tracking
model WatchHistory {
  id        String   @id @default(cuid())
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  userId    String
  content   Content? @relation(fields: [contentId], references: [id], onDelete: Cascade)
  contentId String?
  episode   Episode? @relation(fields: [episodeId], references: [id], onDelete: Cascade)
  episodeId String?
  
  // Viewing details
  watchedAt       DateTime @default(now())
  watchDuration   Int      // Time watched in seconds
  totalDuration   Int      // Total content duration
  completedWatch  Boolean  @default(false)
  
  // Device and session info
  device          String?
  ipAddress       String?
  userAgent       String?
  
  @@map("watch_history")
}

// Watch progress for resume functionality
model WatchProgress {
  id        String   @id @default(cuid())
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  userId    String
  content   Content? @relation(fields: [contentId], references: [id], onDelete: Cascade)
  contentId String?
  episode   Episode? @relation(fields: [episodeId], references: [id], onDelete: Cascade)
  episodeId String?
  
  progress      Int      // Progress in seconds
  totalDuration Int      // Total duration
  lastWatched   DateTime @default(now())
  
  @@unique([userId, contentId])
  @@unique([userId, episodeId])
  @@map("watch_progress")
}

// Rating system
model Rating {
  id        String   @id @default(cuid())
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  userId    String
  content   Content? @relation(fields: [contentId], references: [id], onDelete: Cascade)
  contentId String?
  episode   Episode? @relation(fields: [episodeId], references: [id], onDelete: Cascade)
  episodeId String?
  
  rating    Int // 1-5 stars
  
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  
  @@unique([userId, contentId])
  @@unique([userId, episodeId])
  @@map("ratings")
}

// Review system with moderation
model Review {
  id        String  @id @default(cuid())
  user      User    @relation(fields: [userId], references: [id], onDelete: Cascade)
  userId    String
  content   Content @relation(fields: [contentId], references: [id], onDelete: Cascade)
  contentId String
  
  title     String
  body      String
  rating    Int // 1-5 stars
  
  // Moderation
  isApproved Boolean @default(false)
  isFlagged  Boolean @default(false)
  
  // Engagement
  likes     Like[]
  comments  Comment[]
  
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  
  @@map("reviews")
}

// Social features - Follow system
model Follow {
  id          String @id @default(cuid())
  follower    User   @relation("Follower", fields: [followerId], references: [id], onDelete: Cascade)
  followerId  String
  following   User   @relation("Following", fields: [followingId], references: [id], onDelete: Cascade)
  followingId String
  
  createdAt DateTime @default(now())
  
  @@unique([followerId, followingId])
  @@map("follows")
}

// User-created lists
model List {
  id          String @id @default(cuid())
  user        User   @relation(fields: [userId], references: [id], onDelete: Cascade)
  userId      String
  
  name        String
  description String?
  isPublic    Boolean @default(false)
  
  items       ListItem[]
  
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  
  @@map("lists")
}

model ListItem {
  id        String  @id @default(cuid())
  list      List    @relation(fields: [listId], references: [id], onDelete: Cascade)
  listId    String
  content   Content @relation(fields: [contentId], references: [id], onDelete: Cascade)
  contentId String
  
  order     Int
  note      String?
  
  createdAt DateTime @default(now())
  
  @@unique([listId, contentId])
  @@map("list_items")
}

// Enhanced enums for comprehensive classification
enum UserRole {
  USER
  ADMIN
  MODERATOR
  CONTENT_MANAGER
}

enum SubscriptionPlan {
  FREE
  BASIC
  STANDARD
  PREMIUM
  FAMILY
}

enum SubscriptionStatus {
  ACTIVE
  INACTIVE
  CANCELLED
  SUSPENDED
  PENDING
}

enum ContentType {
  MOVIE
  TV_SHOW
  DOCUMENTARY
  ANIMATED
  STAND_UP
  REALITY_SHOW
  MINI_SERIES
}

enum ContentRating {
  GENERAL      // G
  PARENTAL     // PG
  PARENTAL_13  // PG-13
  RESTRICTED   // R
  MATURE       // NC-17
}

enum MaturityLevel {
  ALL
  KIDS
  TEEN
  MATURE
}

enum VideoQuality {
  AUTO
  SD_480P
  HD_720P
  FHD_1080P
  UHD_4K
  HDR
}

enum ContentStatus {
  COMING_SOON
  RELEASED
  ENDED
  CANCELLED
}

enum CollectionType {
  TRENDING
  NEW_RELEASES
  TOP_RATED
  GENRE_BASED
  CURATED
  CONTINUE_WATCHING
}

enum PrivacyLevel {
  PUBLIC
  FRIENDS
  PRIVATE
}

// Additional models for comprehensive Netflix-like features would continue...
```

## 🔧 Express App Configuration (src/app.ts)

```typescript
import express, { Express, Request, Response, NextFunction } from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import rateLimit from 'express-rate-limit';

// Import configurations
import { connectDB } from './config/database';
import { connectRedis } from './config/redis';
import { initializeCloudinary } from './config/cloudinary';

// Import routes
import authRoutes from './routes/auth.routes';
import userRoutes from './routes/user.routes';
import contentRoutes from './routes/content.routes';
import adminRoutes from './routes/admin.routes';

// Import middleware
import { errorHandler } from './middleware/error.middleware';
import { notFound } from './middleware/notFound.middleware';
import { logger } from './utils/logger';

/**
 * Express Application Setup
 * Configures all middleware, security measures, and routes for the Netflix-like streaming platform
 */
const app: Express = express();

// Trust proxy for accurate client IP (important for rate limiting and analytics)
app.set('trust proxy', 1);

/**
 * Security Middleware Configuration
 * These middleware protect against common web vulnerabilities
 */

// Helmet: Sets various HTTP headers to secure the app
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      // Allow video streaming from our CDN and trusted sources
      'media-src': ["'self'", 'https://cdn.netflix-clone.com', 'https://cloudinary.com'],
      // Allow images from multiple sources for movie posters, avatars, etc.
      'img-src': ["'self'", 'data:', 'https://*.cloudinary.com', 'https://image.tmdb.org'],
    },
  },
}));

// Rate limiting to prevent abuse
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: {
    error: 'Too many requests from this IP, please try again later.',
  },
  standardHeaders: true, // Return rate limit info in headers
  legacyHeaders: false,
});
app.use('/api/', limiter);

// Compression middleware to reduce response size
app.use(compression());

// HTTP request logger - logs all incoming requests for monitoring
app.use(morgan('combined', {
  stream: { write: (message) => logger.info(message.trim()) }
}));

/**
 * CORS Configuration
 * Essential for frontend-backend communication
 */
app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:3000",
  credentials: true, // Allow cookies and authorization headers
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type', 
    'Authorization', 
    'X-Requested-With',
    'X-User-Agent', // For device detection
    'X-Stream-Quality' // For video quality preferences
  ]
}));

/**
 * Body Parsing Middleware
 * Handles different types of request data
 */
app.use(cookieParser()); // Parse cookies for authentication
app.use(express.json({ 
  limit: '10mb' // Allow larger payloads for content uploads
}));
app.use(express.urlencoded({ 
  extended: true, 
  limit: '10mb' 
}));

/**
 * API Routes Configuration
 * All routes are prefixed with /api for clear API structure
 */
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/content', contentRoutes);
app.use('/api/admin', adminRoutes);

/**
 * Health Check Endpoint
 * Essential for monitoring and load balancers
 */
app.get('/health', (req: Request, res: Response) => {
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV,
  });
});

/**
 * Error Handling Middleware
 * Must be defined after all routes
 */
app.use(notFound); // Handle 404 errors
app.use(errorHandler); // Handle all other errors

/**
 * Application Initialization
 * Start all services and connections
 */
const initializeApp = async (): Promise<void> => {
  try {
    // Initialize database connection
    await connectDB();
    logger.info('Database connected successfully');

    // Initialize Redis for caching
    await connectRedis();
    logger.info('Redis connected successfully');

    // Initialize Cloudinary for media storage
    await initializeCloudinary();
    logger.info('Cloudinary initialized successfully');

    // Start the server
    const PORT = process.env.PORT || 5000;
    app.listen(PORT, () => {
      logger.info(`Netflix Clone Backend running on port ${PORT}`);
      logger.info(`Environment: ${process.env.NODE_ENV}`);
    });

  } catch (error) {
    logger.error('Failed to initialize application:', error);
    process.exit(1); // Exit if critical services fail to start
  }
};

// Handle unhandled promise rejections
process.on('unhandledRejection', (err: Error) => {
  logger.error('Unhandled Promise Rejection:', err);
  process.exit(1);
});

// Handle uncaught exceptions
process.on('uncaughtException', (err: Error) => {
  logger.error('Uncaught Exception:', err);
  process.exit(1);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received. Shutting down gracefully...');
  process.exit(0);
});

export default app;

// Initialize the application if this file is run directly
if (require.main === module) {
  initializeApp();
}
```

## 🎯 Netflix-Specific Advanced Features

### 1. **Smart Recommendation System**
```typescript
/**
 * AI-Powered Recommendation Service
 * Uses collaborative filtering, content-based filtering, and viewing patterns
 * to suggest personalized content like Netflix's recommendation algorithm
 */
class RecommendationService {
  // Collaborative filtering: "Users like you also watched..."
  // Content-based filtering: Based on genres, actors, directors
  // Trending analysis: Popular content in user's region/demographic
  // Watch time analysis: Complete vs partial viewing patterns
  // Social recommendations: Based on friends' activity
}
```

### 2. **Advanced Content Management**
```typescript
/**
 * Content Management Features:
 * - Multi-language support with subtitles
 * - Multiple video quality options (480p to 4K)
 * - A/B testing for thumbnails
 * - Content scheduling (release dates, regional availability)
 * - Age-appropriate content filtering
 * - Parental controls with PIN protection
 */
```

### 3. **Comprehensive Analytics**
```typescript
/**
 * Analytics Dashboard (Admin):
 * - Real-time viewing statistics
 * - Content performance metrics
 * - User engagement analytics
 * - Revenue and subscription analytics
 * - Geographic viewing patterns
 * - Device usage statistics
 * - Drop-off rate analysis
 */
```

### 4. **Social Features**
```typescript
/**
 * Social Netflix-like Features:
 * - User profiles and following system
 * - Shared watchlists and recommendations
 * - Comments and reviews on content
 * - Social viewing parties (watch together)
 * - Activity feeds showing what friends watched
 * - Public and private lists
 */
```

### 5. **Advanced Streaming Features**
```typescript
/**
 * Streaming Technology:
 * - Adaptive bitrate streaming
 * - Offline download capabilities
 * - Multiple device synchronization
 * - Resume watching across devices
 * - Simultaneous stream limits
 * - Bandwidth optimization
 */
```

## 💾 Key API Endpoints with Full Functionality

### Authentication & User Management
- `POST /api/auth/register` - User registration with email verification
- `POST /api/auth/login` - Login with device tracking
- `POST /api/auth/logout` - Secure logout with session cleanup
- `POST /api/auth/refresh-token` - JWT token refresh
- `GET /api/users/profile` - Get detailed user profile
- `PUT /api/users/profile` - Update profile with preferences
- `POST /api/users/change-password` - Password change with validation
- `GET /api/users/devices` - List all logged-in devices
- `DELETE /api/users/devices/:id` - Remote device logout

### Content Discovery & Management
- `GET /api/content/browse` - Browse content with advanced filters
- `GET /api/content/search` - Elasticsearch-powered search
- `GET /api/content/trending` - Real-time trending content
- `GET /api/content/recommendations` - Personalized recommendations
- `GET /api/content/:id/similar` - Similar content suggestions
- `POST /api/content/:id/rate` - Rate content (1-5 stars)
- `POST /api/content/:id/review` - Write detailed reviews
- `GET /api/content/:id/reviews` - Get paginated reviews

### Streaming & Progress
- `POST /api/streaming/start/:contentId` - Initialize streaming session
- `PUT /api/streaming/progress` - Update watch progress
- `POST /api/streaming/complete` - Mark content as watched
- `GET /api/streaming/resume` - Get resumable content
- `POST /api/streaming/download/:contentId` - Queue for offline download

### Subscription & Billing
- `GET /api/subscription/plans` - Available subscription plans
- `POST /api/subscription/upgrade` - Upgrade subscription
- `POST /api/subscription/cancel` - Cancel subscription
- `GET /api/subscription/billing-history` - Payment history
- `POST /api/subscription/payment-method` - Update payment method

### Admin Panel Features
- `GET /api/admin/dashboard` - Admin dashboard statistics
- `POST /api/admin/content` - Add new content with metadata
- `PUT /api/admin/content/:id` - Update content information
- `DELETE /api/admin/content/:id` - Remove content
- `GET /api/admin/users` - User management with pagination
- `PUT /api/admin/users/:id/subscription` - Manage user subscriptions
- `GET /api/admin/analytics` - Comprehensive platform analytics

## 🔐 Advanced Security Implementation

```typescript
/**
 * Multi-Layer Security System:
 * 
 * 1. Authentication:
 *    - JWT tokens with short expiry (15 minutes)
 *    - Refresh tokens with rotation
 *    - HTTP-only cookies for token storage
 *    - Device fingerprinting for security
 * 
 * 2. Authorization:
 *    - Role-based access control (RBAC)
 *    - Subscription-based feature access
 *    - Content geo-blocking support
 *    - Parental control enforcement
 * 
 * 3. Data Protection:
 *    - Password hashing with bcrypt (12 rounds)
 *    - Personal data encryption at rest
 *    - HTTPS enforcement
 *    - Input sanitization and validation
 * 
 * 4. Rate Limiting:
 *    - API rate limiting per endpoint
 *    - Streaming bandwidth limits
 *    - Download quotas per subscription
 *    - Login attempt limiting
 */
```

## 📊 Performance & Scalability Features

```typescript
/**
 * High-Performance Architecture:
 * 
 * 1. Caching Strategy:
 *    - Redis for session storage
 *    -
# Netflix-like Streaming Platform Backend

A comprehensive, production-ready backend for a Netflix-like streaming platform built with Node.js, TypeScript, Express, Prisma, PostgreSQL, and Redis.

## 🎯 Project Overview

This is a complete backend implementation for a modern streaming platform that includes all the features you'd expect from a service like Netflix:

- **User Management & Authentication** with JWT and role-based access control
- **Content Management System** for movies, TV shows, documentaries with metadata
- **Streaming Services** with progress tracking and resume functionality  
- **AI-Powered Recommendation System** using collaborative and content-based filtering
- **Social Features** including reviews, ratings, user lists, and follow system
- **Admin Panel** with comprehensive platform management tools
- **Advanced Security** with rate limiting, caching, and analytics
- **Scalable Architecture** designed for high-traffic production environments

## 🏗️ Architecture Overview

### Technology Stack

- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js with comprehensive middleware
- **Database**: PostgreSQL with Prisma ORM
- **Cache**: Redis for session management and performance
- **File Storage**: Cloudinary for media uploads
- **Authentication**: JWT with refresh tokens
- **Security**: Rate limiting, input validation, file scanning
- **Analytics**: Real-time tracking with batch processing

### Project Structure

```
netflix-backend/
├── src/
│   ├── config/          # Database, Redis, Cloudinary configurations
│   ├── controllers/     # HTTP request handlers
│   ├── services/        # Business logic layer
│   ├── routes/          # API route definitions
│   ├── middleware/      # Custom middleware (auth, rate limiting, etc.)
│   ├── utils/           # Helper functions and utilities
│   ├── types/           # TypeScript type definitions
│   └── app.ts           # Express app configuration
├── prisma/              # Database schema and migrations
├── uploads/             # Local file storage (development)
├── package.json         # Dependencies and scripts
└── README.md            # This file
```

## 🚀 Features

### 1. Authentication & User Management

#### JWT-Based Authentication
- **Secure JWT tokens** with refresh token rotation
- **Role-based access control** (User, Admin, Content Manager)
- **Device tracking** and session management
- **Password security** with bcrypt hashing and validation
- **Email verification** and password reset functionality

#### User Profiles & Preferences
- **Personal profiles** with avatars and preferences
- **Content filtering** by age ratings and languages
- **Viewing preferences** and accessibility settings
- **Multiple device support** with session management
- **Privacy controls** and data management

**Key Files:**
- `src/services/auth.service.ts` - Authentication business logic
- `src/controllers/auth.controller.ts` - Auth HTTP handlers
- `src/routes/auth.routes.ts` - Authentication endpoints
- `src/middleware/auth.middleware.ts` - JWT verification and role checks

### 2. Content Management System

#### Comprehensive Content Database
- **Multiple content types**: Movies, TV Shows, Documentaries, Series
- **Rich metadata**: Cast, crew, genres, ratings, descriptions
- **Multi-language support** with subtitles and audio tracks
- **Content versioning** and approval workflows
- **Search and filtering** with Elasticsearch-ready queries

#### Content Discovery
- **Advanced search** with filters and sorting
- **Genre-based browsing** with dynamic categories
- **Content recommendations** integrated with AI engine
- **Recently added** and trending content sections
- **Watchlist and favorites** management

**Key Files:**
- `src/services/content.service.ts` - Content management logic
- `src/controllers/content.controller.ts` - Content HTTP handlers
- `src/routes/content.routes.ts` - Content API endpoints
- `prisma/schema.prisma` - Database schema definitions

### 3. Streaming & Progress Tracking

#### Video Streaming Services
- **Secure streaming URLs** with token-based access
- **Multi-quality streaming** with adaptive bitrate support
- **Progress tracking** with automatic resume functionality
- **Watch history** and viewing analytics
- **Concurrent stream limits** based on subscription tiers

#### Advanced Playback Features
- **Resume watching** from last position
- **Skip intro/credits** functionality
- **Subtitle and audio track** selection
- **Playback speed control** and quality settings
- **Offline viewing** preparation (metadata)

**Key Files:**
- `src/services/streaming.service.ts` - Streaming business logic
- `src/controllers/streaming.controller.ts` - Streaming HTTP handlers
- `src/routes/streaming.routes.ts` - Streaming API endpoints

### 4. AI-Powered Recommendation System

#### Machine Learning Algorithms
- **Content-Based Filtering**: Recommends similar content based on user preferences
- **Collaborative Filtering**: "Users who liked X also liked Y" approach
- **Hybrid Approach**: Combines multiple recommendation strategies
- **Trending Boost**: Incorporates popular content into recommendations
- **Diversity Algorithm**: Prevents filter bubbles and ensures content variety

#### Personalization Features
- **Learning from behavior**: Tracks user interactions and preferences
- **Real-time updates**: Recommendations improve as users interact
- **Feedback system**: Users can like/dislike recommendations
- **Genre preferences**: Considers user's genre preferences
- **Viewing history analysis**: Analyzes completion rates and engagement

**Key Files:**
- `src/services/recommendation.service.ts` - AI recommendation algorithms
- `src/controllers/recommendation.controller.ts` - Recommendation HTTP handlers
- `src/routes/recommendation.routes.ts` - Recommendation API endpoints

### 5. Social Features

#### Community Engagement
- **Follow System**: Users can follow each other for content discovery
- **Reviews & Ratings**: Detailed reviews with 5-star rating system
- **User Lists**: Create and share custom content lists
- **Comments**: Comment on reviews and content
- **Activity Feed**: Social timeline of friend activities

#### Social Discovery
- **Friend recommendations**: Discover content through social connections
- **Popular among friends**: See what friends are watching
- **Social proof**: Reviews and ratings from followed users
- **List sharing**: Share and follow interesting content lists
- **Community discussions**: Engage with other users about content

**Key Files:**
- `src/services/social.service.ts` - Social features business logic
- `src/controllers/social.controller.ts` - Social HTTP handlers
- `src/routes/social.routes.ts` - Social API endpoints

### 6. Admin Panel & Management

#### Platform Administration
- **User Management**: View, moderate, and manage all users
- **Content Moderation**: Approve/reject content submissions
- **Analytics Dashboard**: Comprehensive platform metrics
- **System Monitoring**: Health checks and performance monitoring
- **Bulk Operations**: Efficient mass operations on users and content

#### Business Intelligence
- **Real-time Analytics**: User engagement and content performance
- **Revenue Tracking**: Subscription and billing analytics
- **Content Performance**: View counts, ratings, and engagement metrics
- **User Behavior**: Activity patterns and usage statistics
- **System Health**: Performance metrics and error tracking

**Key Files:**
- `src/services/admin.service.ts` - Admin business logic
- `src/controllers/admin.controller.ts` - Admin HTTP handlers
- `src/routes/admin.routes.ts` - Admin API endpoints

### 7. Security & Middleware

#### Comprehensive Security
- **Rate Limiting**: Distributed rate limiting with Redis
- **Input Validation**: Comprehensive validation and sanitization
- **File Upload Security**: Virus scanning and validation
- **Authentication**: JWT with refresh token rotation
- **Authorization**: Role-based access control throughout

#### Performance Optimization
- **Caching**: Multi-layer caching with Redis
- **Analytics**: Real-time metrics and batch processing
- **File Handling**: Secure upload with cloud storage integration
- **Database Optimization**: Efficient queries with Prisma

**Key Files:**
- `src/middleware/rateLimit.middleware.ts` - Rate limiting implementation
- `src/middleware/upload.middleware.ts` - File upload handling
- `src/middleware/cache.middleware.ts` - Response caching
- `src/middleware/analytics.middleware.ts` - Analytics tracking

## 📊 Database Schema

### Core Models

#### Users & Authentication
- **User**: Basic user information and authentication
- **UserProfile**: Extended user information and preferences
- **UserDevice**: Device tracking for security
- **UserSession**: Session management and tracking

#### Content Management
- **Content**: Movies, TV shows, documentaries
- **Genre**: Content categorization
- **Person**: Actors, directors, producers
- **Cast**: Relationships between content and people
- **ContentRating**: Age ratings and content advisory

#### Streaming & Progress
- **WatchHistory**: User viewing history and progress
- **StreamingSession**: Active streaming sessions
- **Subscription**: User subscription information
- **SubscriptionPlan**: Available subscription tiers

#### Social Features
- **Review**: User reviews and ratings
- **Comment**: Comments on reviews and content
- **Follow**: User follow relationships
- **UserList**: Custom user-created lists
- **ListItem**: Items in user lists
- **Activity**: Social activity feed

#### System Management
- **AdminAuditLog**: Audit trail of admin actions
- **AnalyticsEvent**: User behavior and system metrics
- **RecommendationFeedback**: Learning from user feedback

## 🔧 API Endpoints

### Authentication Endpoints
```http
POST /api/auth/register          # User registration
POST /api/auth/login             # User login
POST /api/auth/refresh           # Refresh JWT token
POST /api/auth/logout            # User logout
POST /api/auth/forgot-password   # Password reset request
POST /api/auth/reset-password    # Password reset confirmation
GET  /api/auth/verify-email      # Email verification
```

### User Management Endpoints
```http
GET    /api/users/profile        # Get user profile
PUT    /api/users/profile        # Update user profile
GET    /api/users/preferences    # Get user preferences
PUT    /api/users/preferences    # Update user preferences
GET    /api/users/devices        # Get user devices
DELETE /api/users/devices/:id    # Remove device
PUT    /api/users/password       # Change password
```

### Content Endpoints
```http
GET    /api/content              # Get content list with filters
GET    /api/content/:id          # Get specific content details
GET    /api/content/search       # Search content
GET    /api/content/genres       # Get available genres
GET    /api/content/trending     # Get trending content
GET    /api/content/:id/similar  # Get similar content
POST   /api/content              # Create new content (Admin/CM)
PUT    /api/content/:id          # Update content (Admin/CM)
DELETE /api/content/:id          # Delete content (Admin)
```

### Streaming Endpoints
```http
POST   /api/streaming/start      # Start streaming session
PUT    /api/streaming/progress   # Update watch progress
POST   /api/streaming/end        # End streaming session
GET    /api/streaming/sessions   # Get active sessions
GET    /api/streaming/history    # Get watch history
DELETE /api/streaming/session/:id # Force end session
```

### Recommendation Endpoints
```http
GET    /api/recommendations      # Get personalized recommendations
POST   /api/recommendations/feedback # Record recommendation feedback
GET    /api/recommendations/trending # Get trending recommendations
GET    /api/recommendations/similar/:contentId # Get similar content
GET    /api/recommendations/genres/:genre # Get genre recommendations
```

### Social Endpoints
```http
POST   /api/social/follow/:userId     # Follow a user
DELETE /api/social/unfollow/:userId   # Unfollow a user
GET    /api/social/followers/:userId  # Get user followers
GET    /api/social/following/:userId  # Get users being followed
POST   /api/social/reviews            # Create content review
GET    /api/social/reviews/:contentId # Get content reviews
POST   /api/social/comments           # Add comment
POST   /api/social/lists              # Create user list
POST   /api/social/lists/:id/items    # Add item to list
GET    /api/social/activity           # Get activity feed
```

### Admin Endpoints
```http
GET    /api/admin/users                    # Get all users
POST   /api/admin/users/:id/moderate       # Moderate user
GET    /api/admin/content                  # Content dashboard
POST   /api/admin/content/:id/moderate     # Moderate content
GET    /api/admin/analytics                # Platform analytics
GET    /api/admin/system/health            # System health
POST   /api/admin/users/bulk               # Bulk user operations
GET    /api/admin/users/:id/export         # Export user data
GET    /api/admin/audit-logs               # Admin audit logs
```

## 🛡️ Security Features

### Authentication & Authorization
- **JWT Tokens**: Secure token-based authentication
- **Refresh Tokens**: Automatic token rotation for security
- **Role-Based Access**: Different permissions for different user types
- **Session Management**: Secure session handling with device tracking
- **Password Security**: Bcrypt hashing with complexity requirements

### Rate Limiting
- **Distributed Limiting**: Redis-based rate limiting across servers
- **Role-Based Limits**: Different limits for different user roles
- **Endpoint-Specific**: Custom limits for different API endpoints
- **IP & User Limiting**: Protection against both anonymous and authenticated abuse

### Input Security
- **Validation**: Comprehensive input validation and type checking
- **Sanitization**: XSS and injection attack prevention
- **File Upload Security**: Virus scanning and file type validation
- **Path Traversal Protection**: Secure file handling

### Data Protection
- **Encryption**: Sensitive data encryption at rest and in transit
- **GDPR Compliance**: User data export and deletion capabilities
- **Audit Logging**: Complete audit trail of all system actions
- **Privacy Controls**: User privacy settings and data management

## 📈 Performance Features

### Caching Strategy
- **Multi-Layer Caching**: Response caching, data caching, and query caching
- **Redis Integration**: Distributed caching across server instances
- **User-Specific Caching**: Personalized cache keys for better performance
- **Tag-Based Invalidation**: Efficient cache invalidation strategies

### Database Optimization
- **Prisma ORM**: Type-safe database queries with optimization
- **Connection Pooling**: Efficient database connection management
- **Query Optimization**: Indexed queries and efficient data retrieval
- **Migration System**: Safe database schema evolution

### Analytics & Monitoring
- **Real-Time Analytics**: Live metrics and performance monitoring
- **Batch Processing**: Efficient analytics data processing
- **Performance Tracking**: Response times and resource usage monitoring
- **Error Tracking**: Comprehensive error logging and alerting

## 🚀 Getting Started

### Prerequisites
- Node.js (v16 or higher)
- PostgreSQL (v13 or higher)
- Redis (v6 or higher)
- npm or yarn package manager

### Environment Variables
Create a `.env` file in the root directory:

```env
# Database
DATABASE_URL="postgresql://username:password@localhost:5432/netflix_db"

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=your_redis_password

# JWT
JWT_SECRET=your-super-secret-jwt-key
JWT_REFRESH_SECRET=your-refresh-secret-key
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# Cloudinary (for file uploads)
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Email (for notifications)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASSWORD=your_email_password

# Server
PORT=3000
NODE_ENV=development

# Security
BCRYPT_ROUNDS=12
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Analytics
ANALYTICS_BATCH_SIZE=100
ANALYTICS_BATCH_TIMEOUT=30000
```

### Installation & Setup

1. **Clone and Install Dependencies**
```bash
cd netflix-backend
npm install
```

2. **Database Setup**
```bash
# Generate Prisma client
npx prisma generate

# Run database migrations
npx prisma migrate deploy

# Seed database (optional)
npx prisma db seed
```

3. **Start Development Server**
```bash
# Development mode with hot reload
npm run dev

# Production mode
npm run build
npm start
```

4. **Verify Installation**
```bash
# Check server health
curl http://localhost:3000/api/health

# Check database connection
curl http://localhost:3000/api/health/db

# Check Redis connection
curl http://localhost:3000/api/health/redis
```

## 📋 Available Scripts

```bash
npm run dev         # Start development server with hot reload
npm run build       # Build production bundle
npm start           # Start production server
npm run test        # Run test suite
npm run lint        # Run ESLint
npm run format      # Format code with Prettier
npm run db:migrate  # Run database migrations
npm run db:seed     # Seed database with sample data
npm run db:reset    # Reset database (development only)
npm run logs        # View application logs
```

## 🧪 Testing

### Test Categories
- **Unit Tests**: Individual function and service testing
- **Integration Tests**: API endpoint and database testing
- **Security Tests**: Authentication and authorization testing
- **Performance Tests**: Load testing and optimization validation

### Running Tests
```bash
# Run all tests
npm test

# Run specific test suites
npm run test:unit
npm run test:integration
npm run test:security
npm run test:performance

# Run tests with coverage
npm run test:coverage
```

## 🔍 Monitoring & Logging

### Application Monitoring
- **Health Checks**: Database, Redis, and service health monitoring
- **Performance Metrics**: Response times, throughput, and error rates
- **Resource Monitoring**: Memory usage, CPU utilization, and disk space
- **Alert System**: Automated alerts for critical issues

### Logging Strategy
- **Structured Logging**: JSON-formatted logs with consistent structure
- **Log Levels**: Debug, Info, Warn, Error with appropriate filtering
- **Request Tracing**: Complete request lifecycle tracking
- **Error Tracking**: Comprehensive error logging with stack traces

## 🚀 Deployment

### Production Considerations
- **Environment Configuration**: Secure environment variable management
- **Database Scaling**: Connection pooling and read replicas
- **Caching Strategy**: Redis clustering for high availability
- **File Storage**: Cloudinary configuration for media uploads
- **Load Balancing**: Multiple server instances with load balancing
- **Security**: HTTPS, security headers, and firewall configuration

### Docker Support
```bash
# Build Docker image
docker build -t netflix-backend .

# Run with Docker Compose
docker-compose up -d

# Scale services
docker-compose up -d --scale api=3
```

## 🤝 Contributing

### Development Guidelines
1. Follow TypeScript best practices and maintain type safety
2. Write comprehensive tests for new features
3. Use consistent code formatting with Prettier
4. Follow semantic commit message conventions
5. Update documentation for any API changes

### Code Quality Standards
- **TypeScript**: Strict type checking enabled
- **ESLint**: Configured with recommended rules
- **Prettier**: Consistent code formatting
- **Husky**: Pre-commit hooks for quality checks

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙋‍♂️ Support

For questions, issues, or contributions:
- Open an issue on GitHub
- Check the documentation
- Review the API endpoints
- Examine the test cases for usage examples

---

## 🎉 Features Highlights

### ✅ Production Ready
- Enterprise-grade security and performance
- Comprehensive error handling and logging
- Scalable architecture with caching and optimization
- Complete test coverage and documentation

### ✅ Netflix-like Features
- AI-powered personalized recommendations
- Social features and community engagement
- Advanced search and content discovery
- Streaming with progress tracking
- Admin panel with comprehensive management tools

### ✅ Modern Technology Stack
- TypeScript for type safety and developer experience
- Express.js with comprehensive middleware
- PostgreSQL with Prisma ORM for robust data management
- Redis for caching and session management
- Cloudinary for media uploads and optimization

### ✅ Developer Experience
- Hot reload development environment
- Comprehensive API documentation
- Type-safe database queries
- Automated testing and quality checks
- Docker support for easy deployment

This backend provides a solid foundation for building a modern streaming platform with all the features users expect from services like Netflix, while maintaining the flexibility to customize and extend functionality as needed.
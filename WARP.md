# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Project Overview

This is a full-stack Netflix clone application with two main components:
- **Backend**: Node.js/TypeScript Netflix-like streaming platform API with Express.js, Prisma ORM, and SQLite database
- **Frontend**: React/TypeScript application using Vite, shadcn/ui components, TailwindCSS, and Redux Toolkit

## Architecture Overview

### Backend Architecture (`netflix-backend/`)
The backend follows a layered architecture with clear separation of concerns:

- **Database Layer**: Prisma ORM with SQLite (development) - comprehensive schema with 20+ models for users, content, streaming, social features, and analytics
- **Service Layer**: Business logic organized by domain (auth, content, streaming, recommendations, social)
- **Controller Layer**: HTTP request/response handling with standardized JSON responses
- **Middleware Layer**: Authentication, rate limiting, security, validation, and error handling
- **API Routes**: RESTful endpoints organized by feature domain

Key backend features:
- JWT authentication with refresh tokens
- Role-based access control (USER, ADMIN, MODERATOR, CONTENT_MANAGER)
- Content management system with movies, TV shows, seasons, and episodes
- Watch progress tracking and resume functionality
- AI-powered recommendation system
- Social features (reviews, ratings, follows, user lists)
- Admin panel with comprehensive platform management

### Frontend Architecture (`frontend/`)
The frontend uses modern React patterns with:

- **Component Architecture**: shadcn/ui components with custom styling
- **State Management**: Redux Toolkit for global state, React Query for server state
- **Routing**: React Router with protected routes
- **Styling**: TailwindCSS with custom design system and Netflix-like dark theme
- **Build Tool**: Vite for fast development and optimized builds

## Development Commands

### Starting the Full Application
```powershell
# Start both backend and frontend servers
.\start-dev.ps1
```
This PowerShell script starts:
- Backend server on http://localhost:3000
- Frontend server on http://localhost:5173

### Backend Development (`netflix-backend/`)
```bash
# Install dependencies
npm install

# Development server with hot reload
npm run dev

# Production build and start
npm run build
npm start

# Database operations
npm run db:generate    # Generate Prisma client
npm run db:push       # Push schema changes to database
npm run db:migrate    # Run database migrations
npm run db:seed       # Seed database with sample data
npm run db:studio     # Open Prisma Studio (database GUI)

# Testing
npm test              # Run Jest test suite
npm run test:watch    # Run tests in watch mode
npm run test:coverage # Run tests with coverage report

# Code quality
npm run lint          # Run ESLint
npm run lint:fix      # Fix ESLint issues automatically
npm run format        # Format code with Prettier

# Simple server start (alternative)
node scripts/start-simple-server.js
```

### Frontend Development (`frontend/`)
```bash
# Install dependencies
npm install

# Development server
npm run dev           # Start Vite dev server on port 8080

# Production build
npm run build         # Build for production
npm run build:dev     # Build in development mode

# Code quality
npm run lint          # Run ESLint
npm run preview       # Preview production build locally
```

### Testing the Backend
```bash
# Run comprehensive backend tests
node scripts/test-everything.js

# Test specific API endpoints
node scripts/test-api.js
```

## Database Schema Overview

The backend uses a comprehensive database schema with key models:

### User Management
- `User`: Core user data with authentication
- `UserProfile`: Extended profile with preferences and privacy settings
- `Device` & `Session`: Device tracking and session management

### Content System
- `Content`: Movies, TV shows, documentaries with rich metadata
- `Season` & `Episode`: TV show structure with detailed episode information
- `Person`: Actors, directors, crew with relationships to content
- `Genre`: Hierarchical genre system with parent-child relationships

### User Interactions
- `WatchHistory` & `WatchProgress`: Viewing tracking and resume functionality
- `Rating` & `Review`: User feedback system with moderation
- `Favorite` & `Watchlist`: User content collections
- `Follow`: Social following system between users

### Social Features
- `List` & `ListItem`: User-created content lists
- `Comment` & `Like`: Social engagement on reviews and content
- `Activity`: Social activity feed tracking
- `Notification`: User notification system

## Key API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login with JWT tokens
- `POST /api/auth/refresh` - Refresh JWT tokens
- `POST /api/auth/logout` - Secure logout

### Content Discovery
- `GET /api/content` - Browse content with filtering
- `GET /api/content/search` - Search content
- `GET /api/content/trending` - Trending content
- `GET /api/content/featured` - Featured content
- `GET /api/content/:id` - Get specific content details
- `GET /api/content/:id/seasons` - Get TV show seasons
- `GET /api/genres` - Available genres

### User Interactions
- `GET /api/user/profile` - User profile (authenticated)
- `GET /api/user/favorites` - User favorites
- `GET /api/user/watchlist` - User watchlist
- `GET /api/user/watch-history` - Watch history
- `POST /api/user/watch-progress` - Update watch progress
- `GET /api/user/continue-watching` - Resume watching content
- `POST /api/content/:id/rate` - Rate content
- `POST /api/content/:id/review` - Write review

### Health Checks
- `GET /health` - Server health status
- `GET /health/db` - Database connection health
- `GET /api` - API information

## Environment Configuration

### Backend Environment Variables
Required in `netflix-backend/.env`:
```
DATABASE_URL="file:./dev.db"
JWT_SECRET=your-jwt-secret-key
JWT_REFRESH_SECRET=your-refresh-secret-key
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d
BCRYPT_ROUNDS=10
NODE_ENV=development
PORT=3000
CORS_ORIGIN="http://localhost:3000,http://localhost:5173"
```

### Frontend Configuration
The frontend is configured to:
- Run on port 8080 (configurable in `vite.config.ts`)
- Use path aliases (`@/` points to `src/`)
- Connect to backend API at http://localhost:3000

## Development Workflow

### Adding New Features
1. **Backend**: Add database models in `prisma/schema.prisma`, then run migrations
2. **Backend**: Create services in `src/services/`, controllers in `src/controllers/`, and routes in `src/routes/`
3. **Frontend**: Create React components using shadcn/ui patterns and integrate with Redux/React Query
4. **Testing**: Add tests for new endpoints and functionality

### Database Changes
Always use Prisma migrations for schema changes:
1. Modify `prisma/schema.prisma`
2. Run `npm run db:migrate` to create migration
3. Test changes thoroughly before production

### Code Quality Standards
- TypeScript strict mode enabled
- ESLint and Prettier configured for consistent formatting
- Comprehensive error handling with standardized JSON responses
- Authentication required for user-specific endpoints
- Input validation and sanitization on all endpoints

## Security Considerations
- JWT tokens with short expiry and refresh token rotation
- Password hashing with bcrypt
- Rate limiting to prevent abuse
- CORS configured for specific origins
- Input validation and XSS protection
- SQL injection prevention through Prisma ORM

## Testing Strategy
- Jest test suite for backend unit and integration tests
- API endpoint testing with comprehensive test scripts
- Database operations testing
- Authentication flow testing
- Error handling verification

## Production Deployment Notes
- Switch from SQLite to PostgreSQL for production
- Configure Redis for caching and session management
- Set up proper environment variables and secrets management
- Enable HTTPS and additional security headers
- Configure monitoring and logging
- Set up CI/CD pipeline for automated testing and deployment
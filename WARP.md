# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Project Overview

This is a complete Netflix clone with both frontend and backend components. The frontend is a React TypeScript application built with Vite, shadcn/ui, and Tailwind CSS. The backend is a Node.js Express API with Prisma ORM and Cloudinary integration for media storage.

### Architecture

- **Frontend** (`frontend/`): React + TypeScript + Vite + shadcn/ui + Tailwind CSS
- **Backend** (`netflix-backend/`): Node.js + Express + Prisma + SQLite/PostgreSQL + Cloudinary
- **Authentication**: JWT-based with multiple user profiles
- **Media Storage**: All videos/images stored on Cloudinary CDN
- **Database**: Relational database with comprehensive content management

## Development Commands

### Frontend Development
```bash
# Navigate to frontend
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Lint code
npm run lint

# Preview production build
npm run preview
```

### Backend Development
```bash
# Navigate to backend
cd netflix-backend

# Install dependencies
npm install

# Start development server (with auto-reload)
npm run dev

# Start production server
npm start

# Database operations
npm run db:generate    # Generate Prisma client
npm run db:migrate     # Run database migrations  
npm run db:seed        # Seed with sample data
npm run db:reset       # Reset database
npm run db:studio      # Open Prisma Studio
```

### Testing Single Components
```bash
# Test backend API endpoints
curl http://localhost:5000/health
curl http://localhost:5000/api/auth/me

# Test frontend components
npm run dev  # Then navigate to specific routes
```

## Key Architecture Patterns

### Backend API Structure
- **RESTful API** with consistent JSON responses
- **JWT Authentication** with role-based access control
- **Middleware Chain**: auth → profile selection → controller → response
- **Error Handling**: Global error middleware with standardized responses
- **File Uploads**: Multer + Cloudinary integration for media storage

### Frontend State Management
- **React Context** for user authentication and profile state
- **Custom Hooks** for API calls and data fetching
- **Component Composition** using shadcn/ui primitives
- **Responsive Design** with Tailwind CSS utilities

### Database Design
The database follows a hierarchical content structure:
- Users have multiple Profiles (up to 4)
- Content is either Movies (single video) or Series (seasons → episodes)
- User interactions tracked via WatchHistory, MyList, and Likes
- Content filtered by age rating for kids profiles

## Integration Points

### API Base Configuration
The frontend should connect to the backend at:
- **Development**: `http://localhost:5000`
- **Production**: Set via environment variable

### Authentication Flow
1. User logs in → receives JWT token
2. User selects profile → profile ID sent in headers (`x-profile-id`)
3. All protected routes require both JWT and profile selection
4. Admin users have access to admin-only endpoints

### Content Streaming
- Videos streamed directly from Cloudinary URLs
- Progress tracking saved every 10 seconds
- Content marked complete at 90% progress
- Kids profiles automatically filter by age rating (G, PG only)

### File Upload Process (Admin)
1. Admin uploads video/image files via multipart form data
2. Files automatically uploaded to Cloudinary
3. Cloudinary URLs stored in database
4. Old files cleaned up when content updated/deleted

## Important Configuration

### Environment Variables
**Backend** (`.env`):
```
DATABASE_URL="file:./dev.db"
JWT_SECRET="your-secret-key"
CLOUDINARY_CLOUD_NAME="your-cloud-name"
CLOUDINARY_API_KEY="your-api-key" 
CLOUDINARY_API_SECRET="your-api-secret"
EMAIL_USER="your-gmail@gmail.com"
EMAIL_PASS="your-app-password"
PORT=5000
FRONTEND_URL="http://localhost:5173"
```

**Frontend** (create `.env` if needed):
```
VITE_API_URL=http://localhost:5000
```

### Default Login Credentials
After seeding the database:
- **Admin**: `admin@netflix.com` / `admin123`
- **Test User**: `user1@test.com` / `user1123`

## Content Management Workflow

### Adding Movies (Admin)
1. Upload video file (MP4/MOV/AVI, max 2GB)
2. Upload thumbnail image (auto-resized to 500x750px)
3. Optional: Upload banner image (auto-resized to 1920x1080px)
4. Fill metadata: title, description, genre, year, age rating, cast, director

### Adding Series (Admin)
1. Create series with thumbnail/banner and metadata
2. Add seasons to the series
3. Add episodes to each season (with individual videos/thumbnails)

### User Features Integration
- **My List**: Users can add/remove movies and series
- **Continue Watching**: Shows incomplete content with progress bars
- **Recommendations**: Based on viewing history and likes
- **Search**: Full-text search across titles, descriptions, cast, directors

## Security Considerations

### Authentication
- JWT tokens expire after 7 days
- Passwords hashed with bcrypt (12 salt rounds)
- Rate limiting applied to all endpoints
- CORS configured for frontend domain only

### Authorization
- Profile ownership validated on all user actions
- Admin routes protected with role-based middleware
- Kids profiles automatically filter content by age rating
- File upload limited to admin users only

### Data Protection
- User passwords never exposed in API responses
- Cloudinary URLs are public but files auto-optimized
- Database uses prepared statements (Prisma ORM)
- Input validation on all endpoints

## Troubleshooting

### Common Issues
1. **Database connection errors**: Run `npm run db:generate` and `npm run db:migrate`
2. **Cloudinary upload fails**: Check environment variables and file size limits
3. **JWT token invalid**: Ensure proper token storage and header formatting
4. **CORS errors**: Verify frontend URL in backend CORS configuration
5. **Profile required errors**: Ensure profile ID sent in request headers

### Development Tips
- Use Prisma Studio (`npm run db:studio`) to inspect database
- Backend logs all database queries in development mode
- Frontend dev server supports hot reload for rapid iteration
- Use browser dev tools to inspect JWT tokens and API responses

## Frontend Integration Guidelines

### API Client Setup
```typescript
// Configure axios with base URL and auth interceptors
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000'
});

// Add JWT token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});
```

### State Management
```typescript
// User context for authentication state
const useAuth = () => {
  // Handle login/logout/profile selection
};

// Profile context for active profile
const useProfile = () => {
  // Handle profile switching and kids filtering
};
```

### Content Display
- Use existing shadcn/ui components and Tailwind styles
- Implement video player with progress tracking
- Add loading states for all API calls  
- Handle error states gracefully
- Maintain responsive design across devices

This architecture enables a full-featured Netflix-like streaming platform with proper content management, user profiles, viewing history, and administrative capabilities.
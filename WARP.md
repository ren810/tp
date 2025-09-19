# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Project Overview

This is a Netflix-style streaming service frontend built with React, TypeScript, and Vite. The application provides a complete streaming platform interface with authentication, content browsing, video playback, user profiles, and admin management capabilities.

## Common Development Commands

### Development Server
```bash
cd frontend
npm run dev           # Start development server on http://localhost:8080
```

### Build Commands
```bash
cd frontend
npm run build         # Production build
npm run build:dev     # Development build
npm run preview       # Preview production build
```

### Code Quality
```bash
cd frontend
npm run lint          # Run ESLint
```

### Package Management
```bash
cd frontend
npm install           # Install dependencies
npm update            # Update dependencies
```

## Architecture Overview

### State Management Architecture
The application uses a **hybrid state management approach**:

- **Redux Toolkit (RTK)** for global application state
- **RTK Query** for server state and API caching
- **React Context** for authentication and user session management
- **React Hook Form** with Zod validation for form state

#### Store Structure
```
store/
├── index.ts              # Store configuration
├── slices/
│   ├── authSlice.ts     # Authentication state
│   ├── contentSlice.ts  # Content-related state  
│   ├── streamingSlice.ts # Video playback state
│   └── uiSlice.ts       # UI preferences and state
└── api/
    └── netflixApi.ts    # RTK Query API slice
```

### API Layer Architecture
The application uses a **service-oriented API architecture** with automatic token management:

- **Base API Client** (`lib/netflixApiService.ts`) - Centralized axios instance with interceptors
- **Automatic Token Refresh** - Built-in JWT token refresh handling
- **Type-Safe API Methods** - Full TypeScript coverage for all API calls
- **Error Handling** - Standardized error responses and user feedback

#### API Services Structure
```typescript
netflixApiService = {
  auth: { login, register, logout, refreshToken },
  content: { search, browse, getFeatured, getTrending },
  movies: { getAll, getById, getTrending, search },
  series: { getAll, getById, getSeasons, getEpisodes },
  user: { getProfile, getMyList, updateWatchProgress },
  admin: { getStats, addMovie, addSeries, manageContent },
  streaming: { startSession, updateProgress, endSession }
}
```

### Authentication Flow
The authentication system implements **JWT-based authentication with refresh tokens**:

1. **Login Process**: Email/password → JWT access token + refresh token
2. **Token Storage**: Access tokens in cookies (1hr), refresh tokens (7 days)
3. **Auto-Refresh**: Automatic token refresh on 401 responses
4. **Route Protection**: HOC-based route protection with role checking
5. **Context Integration**: Authentication state available throughout app

### Component Architecture

#### UI Components
Built with **shadcn/ui** components providing:
- Consistent design system with CSS variables
- Dark mode support via `next-themes`
- Fully customizable via `tailwind.config.ts`
- Accessible by default (Radix UI primitives)

#### Page Architecture
```
pages/
├── HomePage.tsx         # Main dashboard/hero
├── BrowsePage.tsx      # Content browsing with filters
├── SearchPage.tsx      # Search functionality
├── WatchPage.tsx       # Video player interface
├── ProfilePage.tsx     # User profile management
├── AdminDashboard.tsx  # Content management (admin)
└── Auth/               # Authentication pages
```

#### Key Component Patterns
- **Protected Routes** - Authentication and role-based access control
- **Media Carousels** - Reusable content display components
- **Form Management** - React Hook Form with Zod validation
- **Modal Management** - Dialog-based overlays for forms and actions

### Routing Strategy
Uses **React Router v6** with:
- **Protected Routes** - Authentication required
- **Public Routes** - Redirect authenticated users
- **Admin Routes** - Role-based access control
- **Dynamic Routes** - Content ID-based routing (`/watch/:id`)

### Environment Configuration
The application expects these environment variables:
```bash
VITE_API_URL=http://localhost:5000/api  # Backend API URL
```

## Content Management System

### Admin Interface
Admins can manage content through:
- **Movie Management** - Add, edit, delete movies with file uploads
- **Series Management** - Manage series, seasons, and episodes
- **User Management** - View and manage user accounts
- **Analytics Dashboard** - Content and user statistics

### Content Types
The system supports:
- **Movies** - Single video files with metadata
- **Series** - Multi-season shows with episodes
- **Mixed Content** - Unified browsing experience

## Development Guidelines

### Working with Forms
All forms use React Hook Form with Zod validation:
```typescript
const form = useForm<FormData>({
  resolver: zodResolver(formSchema),
  defaultValues: { /* defaults */ }
});
```

### API Integration
Always use the centralized API service:
```typescript
import { netflixApiService } from '@/lib/netflixApiService';

// Use specific API methods
const movies = await netflixApiService.movies.getTrending();
const user = await netflixApiService.user.getProfile();
```

### State Updates
For global state, use Redux actions:
```typescript
import { useDispatch } from 'react-redux';
import { setCredentials } from '@/store/slices/authSlice';

const dispatch = useDispatch();
dispatch(setCredentials({ user, accessToken, refreshToken }));
```

### Component Development
- Use **TypeScript** with proper interface definitions
- Follow **shadcn/ui** patterns for consistent styling
- Implement **loading states** and **error handling**
- Use **custom hooks** for reusable logic

### File Upload Handling
For admin content upload:
- Use `FormData` for file uploads
- Handle video, thumbnail, and banner files
- Provide upload progress feedback
- Validate file types and sizes

### Testing Single Components
To test individual components during development:
```bash
cd frontend
npm run dev
# Navigate to specific routes like /admin, /browse, /profile
```

## Common Issues and Solutions

### Authentication Issues
- Check browser cookies for valid tokens
- Verify API_URL environment variable
- Ensure backend server is running
- Check network tab for 401 responses

### Build Issues
- Clear `node_modules` and reinstall dependencies
- Check TypeScript errors: `npx tsc --noEmit`
- Verify all imports use correct paths with `@/` alias

### Styling Issues
- Check CSS variable definitions in `index.css`
- Verify Tailwind classes are working
- Use browser dev tools to inspect computed styles
- Ensure dark mode classes are properly applied

## Performance Considerations

The application is optimized with:
- **Code Splitting** - Route-based lazy loading
- **Image Optimization** - Lazy loading and responsive images
- **API Caching** - RTK Query automatic caching
- **Bundle Optimization** - Vite's built-in optimizations

## Security Implementation

- **XSS Protection** - Content Security Policy headers needed
- **CSRF Protection** - SameSite cookie configuration
- **Input Validation** - Zod schemas on all forms
- **Route Protection** - Authentication and role checks
- **Token Security** - Automatic token refresh and cleanup
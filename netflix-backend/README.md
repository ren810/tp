# Netflix Clone Backend API

A complete Netflix-like streaming platform backend built with Node.js, Express, Prisma, and Cloudinary.

## 🚀 Features

- **Authentication & Authorization**: JWT-based auth with role-based access control
- **User Profiles**: Multiple profiles per account with kids profile filtering
- **Content Management**: Movies and TV series with seasons and episodes
- **Streaming**: Video streaming via Cloudinary CDN
- **User Features**: My List, Watch History, Continue Watching, Likes/Dislikes
- **Admin Panel**: Complete CRUD operations for content management
- **Media Storage**: All videos and images stored on Cloudinary
- **Search & Discovery**: Advanced search with filtering and recommendations

## 🛠 Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: SQLite (development) / PostgreSQL (production)
- **ORM**: Prisma
- **Authentication**: JWT
- **Media Storage**: Cloudinary
- **Email**: Nodemailer
- **Security**: Helmet, CORS, Rate Limiting
- **File Upload**: Multer with Cloudinary integration

## 📋 Prerequisites

- Node.js (v18 or higher)
- npm or yarn
- Cloudinary account for media storage
- Gmail account for email notifications (or other SMTP)

## 🔧 Installation & Setup

1. **Clone and install dependencies**
   ```bash
   cd netflix-backend
   npm install
   ```

2. **Environment Configuration**
   Copy `.env.example` to `.env` and fill in your credentials:
   ```bash
   cp .env.example .env
   ```

   Update the following variables in `.env`:
   - `CLOUDINARY_CLOUD_NAME`: Your Cloudinary cloud name
   - `CLOUDINARY_API_KEY`: Your Cloudinary API key  
   - `CLOUDINARY_API_SECRET`: Your Cloudinary API secret
   - `EMAIL_USER`: Your Gmail address
   - `EMAIL_PASS`: Your Gmail app password
   - `JWT_SECRET`: A secure random string

3. **Database Setup**
   ```bash
   # Generate Prisma client
   npm run db:generate
   
   # Run database migrations
   npm run db:migrate
   
   # Seed the database with sample data
   npm run db:seed
   ```

4. **Start the server**
   ```bash
   # Development mode
   npm run dev
   
   # Production mode
   npm start
   ```

The API will be available at `http://localhost:5000`

## 📊 Database Schema

### Core Models
- **User**: Authentication and account management
- **Profile**: Multiple profiles per user account
- **Movie**: Individual movies with metadata
- **Series**: TV series with seasons and episodes
- **Season**: Groups episodes within a series
- **Episode**: Individual episodes with video content
- **Genre**: Content categorization
- **WatchHistory**: User viewing progress tracking
- **MyList**: User's personal content list
- **Like**: User ratings for content

## 🔐 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `POST /api/auth/forgot-password` - Request password reset
- `POST /api/auth/reset-password` - Reset password with token
- `GET /api/auth/me` - Get current user info
- `POST /api/auth/refresh-token` - Refresh access token

### Content (Public)
- `GET /api/movies` - Get movies with pagination/filters
- `GET /api/movies/:id` - Get single movie details
- `GET /api/movies/trending` - Get trending movies
- `GET /api/movies/genre/:genre` - Movies by genre
- `GET /api/movies/search?q=term` - Search movies
- `GET /api/series` - Get all series
- `GET /api/series/:id` - Get series with seasons
- `GET /api/series/:id/season/:seasonId` - Get season with episodes
- `GET /api/content/new` - New releases

### User Features (Protected)
- `GET /api/user/mylist` - Get user's My List
- `POST /api/user/mylist/add` - Add to My List
- `DELETE /api/user/mylist/:contentId` - Remove from My List
- `GET /api/user/continue-watching` - Continue watching list
- `POST /api/user/watch-progress` - Update viewing progress
- `GET /api/user/history` - Full watch history
- `POST /api/user/like/:contentId` - Like/dislike content
- `GET /api/user/recommendations` - Personalized recommendations

### Profile Management (Protected)
- `GET /api/profiles` - Get user's profiles
- `POST /api/profiles` - Create new profile
- `PUT /api/profiles/:id` - Update profile
- `DELETE /api/profiles/:id` - Delete profile
- `POST /api/profiles/switch/:id` - Switch active profile

### Admin Panel (Admin Only)
- `GET /api/admin/stats` - Platform statistics
- `GET /api/admin/users` - Get all users
- `DELETE /api/admin/users/:id` - Delete user
- `POST /api/admin/movies` - Add new movie (with file upload)
- `PUT /api/admin/movies/:id` - Update movie
- `DELETE /api/admin/movies/:id` - Delete movie
- `POST /api/admin/series` - Create series
- `POST /api/admin/series/:id/season` - Add season
- `POST /api/admin/season/:id/episode` - Add episode

## 📁 Project Structure

```
netflix-backend/
├── prisma/
│   ├── schema.prisma      # Database schema
│   └── seed.js           # Database seeding script
├── src/
│   ├── config/
│   │   ├── database.js   # Prisma client configuration
│   │   └── cloudinary.js # Cloudinary setup & multer config
│   ├── controllers/
│   │   ├── authController.js     # Authentication logic
│   │   ├── profileController.js  # Profile management
│   │   ├── movieController.js    # Movie operations
│   │   ├── seriesController.js   # Series operations
│   │   ├── userController.js     # User features (My List, etc.)
│   │   └── adminController.js    # Admin operations
│   ├── middleware/
│   │   ├── auth.js              # JWT authentication
│   │   ├── admin.js             # Admin authorization
│   │   └── errorHandler.js      # Global error handling
│   ├── routes/
│   │   └── authRoutes.js        # Authentication routes
│   ├── utils/
│   │   ├── jwt.js               # JWT utilities
│   │   ├── email.js             # Email sending
│   │   └── helpers.js           # Common helper functions
│   └── app.js                   # Express app configuration
├── .env                         # Environment variables
├── server.js                    # Server entry point
└── package.json
```

## 🗃️ Sample Data

The seed script creates:
- **Admin User**: `admin@netflix.com` / `admin123`
- **Test Users**: `user1@test.com` / `user1123` (and user2, user3)
- **5 Sample Movies**: Action, Drama, Horror, Kids, Sci-Fi content
- **3 Sample Series**: With multiple seasons and episodes each
- **10 Genres**: Action, Comedy, Drama, Horror, etc.
- **Sample User Data**: My List entries, watch history, likes

## 🔒 Security Features

- **Helmet.js**: Security headers
- **CORS**: Configurable cross-origin requests
- **Rate Limiting**: API request throttling
- **JWT**: Secure token-based authentication
- **Password Hashing**: bcrypt with salt rounds
- **Input Validation**: Request data sanitization
- **Error Handling**: Secure error responses

## 📤 File Upload

The API supports file uploads for:
- **Movie Videos**: Up to 2GB MP4/MOV/AVI/MKV
- **Thumbnails**: Auto-resized to 500x750px
- **Banners**: Auto-resized to 1920x1080px
- **Profile Avatars**: Standard image formats

All files are stored on Cloudinary with automatic optimization.

## 🎯 Key Features Implemented

### Content Filtering
- **Kids Profiles**: Automatically filter content by age rating (G, PG only)
- **Age Ratings**: G, PG, PG-13, R, NC-17 classification system

### Viewing Experience
- **Progress Tracking**: Save viewing position every few seconds
- **Continue Watching**: Resume from last position
- **Auto-completion**: Mark as complete at 90% progress
- **View Counting**: Track popularity metrics

### Personalization
- **My List**: Personal content curation
- **Recommendations**: Based on viewing history and likes
- **Multiple Profiles**: Up to 4 profiles per account
- **Search History**: Contextual search results

### Admin Capabilities
- **Content Management**: Full CRUD for movies/series/episodes
- **User Management**: View and manage user accounts
- **Analytics**: Platform usage statistics
- **Media Upload**: Direct file upload to Cloudinary

## 🚀 Production Deployment

1. **Environment**: Set `NODE_ENV=production`
2. **Database**: Switch to PostgreSQL in production
3. **Cloudinary**: Configure production upload presets
4. **SSL**: Enable HTTPS for secure file uploads
5. **Process Manager**: Use PM2 or similar for process management

## 🧪 Testing

```bash
# Check API health
curl http://localhost:5000/health

# Test authentication
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@netflix.com","password":"admin123"}'
```

## 📝 API Response Format

All API responses follow this structure:
```json
{
  "success": true,
  "message": "Operation successful",
  "data": { ... },
  "meta": { 
    "pagination": { ... }
  }
}
```

Error responses:
```json
{
  "success": false,
  "message": "Error description",
  "statusCode": 400,
  "data": null
}
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

**🎬 Happy Streaming!**
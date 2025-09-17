# 🎬 Netflix Clone - Full Stack Setup Guide

## 🚀 Quick Start (1-Click Setup)

**For Windows PowerShell:**
```powershell
# Run this command in the exam directory
.\start-all.ps1
```

This will automatically start both backend and frontend services!

## 📋 Manual Setup Instructions

### 1. Backend Setup

```bash
cd netflix-backend

# Install dependencies
npm install

# Setup database
npm run db:generate
npm run db:migrate
npm run db:seed

# Start backend
npm run dev
```

**Backend will run on:** `http://localhost:5000`

### 2. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start frontend
npm run dev
```

**Frontend will run on:** `http://localhost:5173`

## 🌐 Application URLs

- **Main App:** http://localhost:5173
- **Admin Dashboard:** http://localhost:5173/admin
- **API Health Check:** http://localhost:5000/health
- **API Documentation:** http://localhost:5000 (JSON response)

## 🔧 Configuration

### Backend Configuration (netflix-backend/.env)
```env
# Database
DATABASE_URL="your-postgresql-connection-string"

# JWT
JWT_SECRET="your-super-secret-jwt-key"
JWT_EXPIRES_IN="7d"

# Cloudinary (for file uploads)
CLOUDINARY_CLOUD_NAME="your-cloudinary-cloud-name"
CLOUDINARY_API_KEY="your-cloudinary-api-key"  
CLOUDINARY_API_SECRET="your-cloudinary-api-secret"

# Server
PORT=5000
NODE_ENV="development"

# Frontend URL (for CORS)
FRONTEND_URL="http://localhost:5173"
```

### Frontend Configuration (frontend/.env)
```env
VITE_API_URL=http://localhost:5000/api
```

## 🗃️ Database Setup

The backend uses **PostgreSQL with Prisma ORM**. The database includes:

- **Users** with authentication
- **Profiles** (multiple per user)
- **Movies** with full metadata
- **Series** with seasons and episodes  
- **Watch History** and progress tracking
- **My List** functionality
- **Likes/Dislikes** system
- **Admin** capabilities

### Seed Data
After running `npm run db:seed`, you'll have:
- **Admin user:** `admin@netflix.com` / `admin123`
- **Test users:** `user1@test.com` / `user1123`
- Sample movies and series with real metadata

## 🎯 Key Features Implemented

### ✅ Backend Features
- **Complete Admin Panel:** Add/Edit/Delete movies, series, episodes
- **User Authentication:** JWT with refresh tokens
- **File Upload:** Cloudinary integration for videos/images
- **Search & Filtering:** Advanced content discovery
- **User Profiles:** Multiple profiles per account, kids filtering
- **Watch Progress:** Continue watching functionality
- **My List:** Personal content curation
- **Recommendations:** Based on viewing history

### ✅ Frontend Features  
- **Real API Integration:** All data fetched from backend
- **Search:** Live search with dropdown results
- **Dynamic Content:** Movies and series from database
- **Admin Dashboard:** Content management interface
- **Authentication:** Login/Register forms
- **Responsive Design:** Works on all devices

## 🔍 Testing the Integration

### 1. Test API Connection
```bash
curl http://localhost:5000/health
```

### 2. Test Authentication
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@netflix.com","password":"admin123"}'
```

### 3. Test Movie Endpoints
```bash
curl http://localhost:5000/api/movies
```

## 🐛 Troubleshooting

### Port Already in Use
```bash
# Kill process on port 5000
npx kill-port 5000

# Kill process on port 5173  
npx kill-port 5173
```

### Database Connection Issues
1. Check your `DATABASE_URL` in `.env`
2. Make sure PostgreSQL is running
3. Run `npm run db:migrate` to apply schema

### CORS Issues
Make sure `FRONTEND_URL` in backend `.env` matches your frontend URL

### File Upload Issues
Configure Cloudinary credentials in backend `.env`

## 🔐 Admin Access

**Default Admin Credentials:**
- Email: `admin@netflix.com`
- Password: `admin123`

**Admin Features:**
- View platform statistics
- Manage all movies and series
- Add new content with file uploads
- Manage users
- Delete content

## 📱 User Features

**For Regular Users:**
- Browse movies and series
- Search content
- Add to My List
- Track watch progress
- Multiple profiles
- Kids profile filtering

## 🚀 Deployment Notes

### Production Checklist
- [ ] Change JWT_SECRET to a secure random string
- [ ] Update database to production PostgreSQL
- [ ] Configure Cloudinary for production
- [ ] Set NODE_ENV=production
- [ ] Enable HTTPS
- [ ] Configure proper CORS origins

## 🆘 Support

If you encounter any issues:

1. **Check that both services are running**
2. **Verify API URL configuration** 
3. **Check browser console** for errors
4. **Check server logs** for API issues
5. **Test API endpoints directly** with curl/Postman

---

**🎬 Enjoy your Netflix clone!** 

The application now has full backend integration with real data, admin capabilities, and all the features of a modern streaming platform.
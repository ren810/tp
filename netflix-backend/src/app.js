import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';

// Load environment variables
dotenv.config();

// Initialize Prisma
const prisma = new PrismaClient();

// JWT utility functions
const generateToken = (userId) => {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET is not defined');
  return jwt.sign({ userId }, secret, {
    expiresIn: process.env.JWT_EXPIRES_IN || '15m',
  });
};

const generateRefreshToken = (userId) => {
  const secret = process.env.JWT_REFRESH_SECRET;
  if (!secret) throw new Error('JWT_REFRESH_SECRET is not defined');
  return jwt.sign({ userId }, secret, {
    expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  });
};

// Middleware to verify JWT token
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Access token required',
    });
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    return res.status(500).json({
      success: false,
      message: 'JWT configuration error',
    });
  }

  try {
    const decoded = jwt.verify(token, secret);
    req.userId = decoded.userId;
    next();
  } catch (error) {
    return res.status(403).json({
      success: false,
      message: 'Invalid or expired token',
    });
  }
};

/**
 * Clean Netflix Backend Application
 */
class NetflixApp {
  constructor() {
    this.app = express();
    this.port = parseInt(process.env.PORT || '3000');
    
    this.initializeMiddlewares();
    this.initializeRoutes();
    this.initializeErrorHandling();
  }

  initializeMiddlewares() {
    // Security middleware
    this.app.use(helmet());
    this.app.use(cors({
      origin: process.env.CORS_ORIGIN?.split(',') || ['http://localhost:3000', 'http://localhost:5173'],
      credentials: true
    }));

    // Request logging
    this.app.use(morgan('dev'));

    // Body parsing
    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true }));
    this.app.use(cookieParser());

    // Response compression
    this.app.use(compression());

    // Basic rate limiting
    const limiter = rateLimit({
      windowMs: 15 * 60 * 1000, // 15 minutes
      max: 100, // limit each IP to 100 requests per windowMs
      message: 'Too many requests from this IP'
    });
    this.app.use(limiter);
  }

  initializeRoutes() {
    // Health check endpoints
    this.app.get('/health', this.healthCheck.bind(this));
    this.app.get('/health/db', this.databaseHealthCheck.bind(this));
    
    // API info endpoint
    this.app.get('/api', this.apiInfo.bind(this));

    // Authentication routes
    this.app.post('/api/auth/register', this.register.bind(this));
    this.app.post('/api/auth/login', this.login.bind(this));
    this.app.post('/api/auth/refresh', this.refreshToken.bind(this));
    this.app.post('/api/auth/logout', authenticateToken, this.logout.bind(this));
    
    // User routes
    this.app.get('/api/user/profile', authenticateToken, this.getUserProfile.bind(this));
    this.app.put('/api/user/profile', authenticateToken, this.updateUserProfile.bind(this));
    this.app.get('/api/user/preferences', authenticateToken, this.getUserPreferences.bind(this));
    this.app.put('/api/user/preferences', authenticateToken, this.updateUserPreferences.bind(this));

    // Content routes
    this.app.get('/api/content', this.getContent.bind(this));
    this.app.get('/api/content/featured', this.getFeaturedContent.bind(this));
    this.app.get('/api/content/trending', this.getTrendingContent.bind(this));
    this.app.get('/api/content/search', this.searchContent.bind(this));
    this.app.get('/api/content/:id', this.getContentById.bind(this));
    this.app.get('/api/content/:id/seasons', this.getContentSeasons.bind(this));
    this.app.get('/api/content/:id/episodes', this.getContentEpisodes.bind(this));

    // User interaction routes - WATCH HISTORY FUNCTIONALITY AS REQUESTED
    this.app.get('/api/user/favorites', authenticateToken, this.getUserFavorites.bind(this));
    this.app.post('/api/user/favorites', authenticateToken, this.addToFavorites.bind(this));
    this.app.delete('/api/user/favorites/:contentId', authenticateToken, this.removeFromFavorites.bind(this));
    
    this.app.get('/api/user/watchlist', authenticateToken, this.getUserWatchlist.bind(this));
    this.app.post('/api/user/watchlist', authenticateToken, this.addToWatchlist.bind(this));
    this.app.delete('/api/user/watchlist/:contentId', authenticateToken, this.removeFromWatchlist.bind(this));
    
    // WATCH HISTORY ROUTES - Core functionality you requested
    this.app.get('/api/user/watch-history', authenticateToken, this.getWatchHistory.bind(this));
    this.app.post('/api/user/watch-progress', authenticateToken, this.updateWatchProgress.bind(this));
    this.app.get('/api/user/continue-watching', authenticateToken, this.getContinueWatching.bind(this));

    // Rating and review routes
    this.app.post('/api/content/:id/rate', authenticateToken, this.rateContent.bind(this));
    this.app.get('/api/content/:id/reviews', this.getContentReviews.bind(this));
    this.app.post('/api/content/:id/review', authenticateToken, this.createReview.bind(this));

    // Genre routes
    this.app.get('/api/genres', this.getGenres.bind(this));
    this.app.get('/api/genres/:id/content', this.getContentByGenre.bind(this));

    // Recommendation routes
    this.app.get('/api/user/recommendations', authenticateToken, this.getUserRecommendations.bind(this));

    // Admin routes (seed data)
    this.app.post('/api/admin/seed', this.seedData.bind(this));

    // Catch-all route
    this.app.all('*', (req, res) => {
      res.status(404).json({
        success: false,
        message: `Route ${req.originalUrl} not found`,
        data: null
      });
    });
  }

  // Health check methods
  healthCheck(_req, res) {
    res.status(200).json({
      success: true,
      message: 'Netflix Backend is healthy and running! 🚀',
      data: {
        status: 'OK',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        environment: process.env.NODE_ENV || 'development',
        features: [
          'User Authentication',
          'Watch History Tracking',
          'Content Management', 
          'Favorites & Watchlist',
          'Recommendations'
        ]
      }
    });
  }

  async databaseHealthCheck(_req, res) {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.status(200).json({
        success: true,
        message: 'Database connection is healthy',
        data: { status: 'connected', database: 'SQLite' }
      });
    } catch (error) {
      res.status(503).json({
        success: false,
        message: 'Database connection failed',
        data: { status: 'disconnected' }
      });
    }
  }

  apiInfo(_req, res) {
    res.status(200).json({
      success: true,
      message: '🎬 Netflix Backend API',
      data: {
        title: 'Netflix-like Streaming Platform API',
        version: '1.0.0',
        description: 'Complete backend with authentication, content management, watch history tracking, and user interactions',
        endpoints: {
          auth: '/api/auth/* - User registration, login, token refresh',
          user: '/api/user/* - Profile, preferences, favorites, watchlist',
          content: '/api/content/* - Movies, shows, seasons, episodes',
          watchHistory: '/api/user/watch-history - Track viewing progress',
          continueWatching: '/api/user/continue-watching - Resume watching',
          genres: '/api/genres/* - Content categories',
          admin: '/api/admin/seed - Populate sample data'
        }
      }
    });
  }

  // Authentication methods
  async register(req, res) {
    try {
      const { email, password, firstName, lastName } = req.body;

      // Validation
      if (!email || !password || !firstName || !lastName) {
        return res.status(400).json({
          success: false,
          message: 'All fields are required: email, password, firstName, lastName',
        });
      }

      // Check if user already exists
      const existingUser = await prisma.user.findUnique({
        where: { email },
      });

      if (existingUser) {
        return res.status(409).json({
          success: false,
          message: 'User already exists with this email',
        });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, parseInt(process.env.BCRYPT_ROUNDS || '10'));

      // Create user with profile
      const user = await prisma.user.create({
        data: {
          email,
          password: hashedPassword,
          firstName,
          lastName,
          profile: {
            create: {}
          }
        },
        include: {
          profile: true,
        },
      });

      // Generate tokens
      const accessToken = generateToken(user.id);
      const refreshToken = generateRefreshToken(user.id);

      res.status(201).json({
        success: true,
        message: 'User registered successfully! Welcome to Netflix! 🎬',
        data: {
          user: {
            id: user.id,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            profile: user.profile,
          },
          tokens: {
            accessToken,
            refreshToken,
          },
        },
      });
    } catch (error) {
      console.error('Registration error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to register user',
        error: error.message || 'Unknown error',
      });
    }
  }

  async login(req, res) {
    try {
      const { email, password } = req.body;

      // Validation
      if (!email || !password) {
        return res.status(400).json({
          success: false,
          message: 'Email and password are required',
        });
      }

      // Find user
      const user = await prisma.user.findUnique({
        where: { email },
        include: { profile: true },
      });

      if (!user || !await bcrypt.compare(password, user.password)) {
        return res.status(401).json({
          success: false,
          message: 'Invalid email or password',
        });
      }

      // Check if user is active
      if (!user.isActive) {
        return res.status(403).json({
          success: false,
          message: 'Account is deactivated',
        });
      }

      // Generate tokens
      const accessToken = generateToken(user.id);
      const refreshToken = generateRefreshToken(user.id);

      res.status(200).json({
        success: true,
        message: `Welcome back, ${user.firstName}! 🎉`,
        data: {
          user: {
            id: user.id,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            profile: user.profile,
          },
          tokens: {
            accessToken,
            refreshToken,
          },
        },
      });
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({
        success: false,
        message: 'Login failed',
        error: error.message || 'Unknown error',
      });
    }
  }

  async refreshToken(req, res) {
    try {
      const { refreshToken } = req.body;

      if (!refreshToken) {
        return res.status(401).json({
          success: false,
          message: 'Refresh token required',
        });
      }

      const secret = process.env.JWT_REFRESH_SECRET;
      if (!secret) {
        return res.status(500).json({
          success: false,
          message: 'JWT configuration error',
        });
      }

      try {
        const decoded = jwt.verify(refreshToken, secret);
        const newAccessToken = generateToken(decoded.userId);
        const newRefreshToken = generateRefreshToken(decoded.userId);

        res.status(200).json({
          success: true,
          message: 'Tokens refreshed successfully',
          data: {
            tokens: {
              accessToken: newAccessToken,
              refreshToken: newRefreshToken,
            },
          },
        });
      } catch (jwtError) {
        return res.status(403).json({
          success: false,
          message: 'Invalid refresh token',
        });
      }
    } catch (error) {
      console.error('Token refresh error:', error);
      res.status(500).json({
        success: false,
        message: 'Token refresh failed',
        error: error.message || 'Unknown error',
      });
    }
  }

  async logout(_req, res) {
    res.status(200).json({
      success: true,
      message: 'Logged out successfully! See you soon! 👋',
    });
  }

  // User profile methods
  async getUserProfile(req, res) {
    try {
      const user = await prisma.user.findUnique({
        where: { id: req.userId },
        include: {
          profile: true,
          viewingStats: true,
        },
      });

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found',
        });
      }

      res.status(200).json({
        success: true,
        message: 'User profile retrieved successfully',
        data: {
          user: {
            id: user.id,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            profile: user.profile,
            viewingStats: user.viewingStats,
          },
        },
      });
    } catch (error) {
      console.error('Get user profile error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve user profile',
        error: error.message || 'Unknown error',
      });
    }
  }

  async updateUserProfile(req, res) {
    try {
      const { firstName, lastName, avatar, bio, country, language } = req.body;

      const updatedUser = await prisma.user.update({
        where: { id: req.userId },
        data: {
          ...(firstName && { firstName }),
          ...(lastName && { lastName }),
        },
        include: { profile: true },
      });

      if (avatar || bio || country || language) {
        await prisma.userProfile.update({
          where: { userId: req.userId },
          data: {
            ...(avatar && { avatar }),
            ...(bio && { bio }),
            ...(country && { country }),
            ...(language && { language }),
          },
        });
      }

      res.status(200).json({
        success: true,
        message: 'Profile updated successfully',
        data: { user: updatedUser },
      });
    } catch (error) {
      console.error('Update profile error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update profile',
        error: error.message || 'Unknown error',
      });
    }
  }

  async getUserPreferences(req, res) {
    try {
      const profile = await prisma.userProfile.findUnique({
        where: { userId: req.userId },
      });

      res.status(200).json({
        success: true,
        message: 'User preferences retrieved successfully',
        data: { preferences: profile },
      });
    } catch (error) {
      console.error('Get preferences error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve preferences',
        error: error.message || 'Unknown error',
      });
    }
  }

  async updateUserPreferences(req, res) {
    try {
      const {
        preferredGenres,
        contentRating,
        autoplayNext,
        autoplayPreviews,
        subtitleLanguage,
        audioLanguage,
        videoQuality,
        maturityLevel,
      } = req.body;

      const updatedProfile = await prisma.userProfile.update({
        where: { userId: req.userId },
        data: {
          ...(preferredGenres && { preferredGenres }),
          ...(contentRating && { contentRating }),
          ...(autoplayNext !== undefined && { autoplayNext }),
          ...(autoplayPreviews !== undefined && { autoplayPreviews }),
          ...(subtitleLanguage && { subtitleLanguage }),
          ...(audioLanguage && { audioLanguage }),
          ...(videoQuality && { videoQuality }),
          ...(maturityLevel && { maturityLevel }),
        },
      });

      res.status(200).json({
        success: true,
        message: 'Preferences updated successfully',
        data: { preferences: updatedProfile },
      });
    } catch (error) {
      console.error('Update preferences error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update preferences',
        error: error.message || 'Unknown error',
      });
    }
  }

  // Content methods
  async getContent(req, res) {
    try {
      const { page = 1, limit = 20, type } = req.query;
      const skip = (Number(page) - 1) * Number(limit);

      const where = {
        isActive: true,
        ...(type && { type }),
      };

      const content = await prisma.content.findMany({
        where,
        select: {
          id: true,
          title: true,
          description: true,
          type: true,
          releaseDate: true,
          posterUrl: true,
          backdropUrl: true,
          trending: true,
          featured: true,
          viewCount: true,
          imdbRating: true,
          duration: true,
          contentRating: true,
        },
        skip,
        take: Number(limit),
        orderBy: { popularity: 'desc' },
      });

      const total = await prisma.content.count({ where });

      res.status(200).json({
        success: true,
        message: 'Content retrieved successfully',
        data: {
          content,
          pagination: {
            page: Number(page),
            limit: Number(limit),
            total,
            totalPages: Math.ceil(total / Number(limit)),
          },
        },
      });
    } catch (error) {
      console.error('Get content error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve content',
        error: error.message || 'Unknown error',
      });
    }
  }

  async getFeaturedContent(_req, res) {
    try {
      const featured = await prisma.content.findMany({
        where: {
          isActive: true,
          featured: true,
        },
        select: {
          id: true,
          title: true,
          description: true,
          type: true,
          posterUrl: true,
          backdropUrl: true,
          trailerUrl: true,
          imdbRating: true,
          contentRating: true,
        },
        take: 10,
        orderBy: { popularity: 'desc' },
      });

      res.status(200).json({
        success: true,
        message: 'Featured content retrieved successfully',
        data: { featured },
      });
    } catch (error) {
      console.error('Get featured content error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve featured content',
        error: error.message || 'Unknown error',
      });
    }
  }

  async getTrendingContent(_req, res) {
    try {
      const trending = await prisma.content.findMany({
        where: {
          isActive: true,
          trending: true,
        },
        select: {
          id: true,
          title: true,
          description: true,
          type: true,
          posterUrl: true,
          backdropUrl: true,
          viewCount: true,
          weeklyViews: true,
          imdbRating: true,
        },
        take: 20,
        orderBy: { weeklyViews: 'desc' },
      });

      res.status(200).json({
        success: true,
        message: 'Trending content retrieved successfully',
        data: { trending },
      });
    } catch (error) {
      console.error('Get trending content error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve trending content',
        error: error.message || 'Unknown error',
      });
    }
  }

  async searchContent(req, res) {
    try {
      const { q, page = 1, limit = 20 } = req.query;
      
      if (!q) {
        return res.status(400).json({
          success: false,
          message: 'Search query is required',
        });
      }

      const skip = (Number(page) - 1) * Number(limit);

      const content = await prisma.content.findMany({
        where: {
          isActive: true,
          OR: [
            { title: { contains: q } },
            { description: { contains: q } },
          ],
        },
        select: {
          id: true,
          title: true,
          description: true,
          type: true,
          releaseDate: true,
          posterUrl: true,
          backdropUrl: true,
          imdbRating: true,
          contentRating: true,
        },
        skip,
        take: Number(limit),
        orderBy: { popularity: 'desc' },
      });

      res.status(200).json({
        success: true,
        message: `Found ${content.length} results for "${q}"`,
        data: {
          content,
          query: q,
          pagination: {
            page: Number(page),
            limit: Number(limit),
          },
        },
      });
    } catch (error) {
      console.error('Search content error:', error);
      res.status(500).json({
        success: false,
        message: 'Search failed',
        error: error.message || 'Unknown error',
      });
    }
  }

  async getContentById(req, res) {
    try {
      const { id } = req.params;

      const content = await prisma.content.findUnique({
        where: { id },
        include: {
          seasons: {
            include: {
              episodes: true,
            },
          },
          ratings: {
            select: {
              rating: true,
            },
          },
          reviews: {
            select: {
              id: true,
              title: true,
              body: true,
              rating: true,
              user: {
                select: {
                  firstName: true,
                  lastName: true,
                },
              },
              createdAt: true,
            },
            where: {
              isApproved: true,
            },
            take: 5,
            orderBy: { createdAt: 'desc' },
          },
        },
      });

      if (!content) {
        return res.status(404).json({
          success: false,
          message: 'Content not found',
        });
      }

      // Calculate average rating
      const avgRating = content.ratings.length > 0 
        ? content.ratings.reduce((sum, r) => sum + r.rating, 0) / content.ratings.length 
        : null;

      res.status(200).json({
        success: true,
        message: 'Content retrieved successfully',
        data: {
          content: {
            ...content,
            averageRating: avgRating,
            ratingCount: content.ratings.length,
          },
        },
      });
    } catch (error) {
      console.error('Get content by ID error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve content',
        error: error.message || 'Unknown error',
      });
    }
  }

  // WATCH HISTORY FUNCTIONALITY - The core feature you requested
  async getWatchHistory(req, res) {
    try {
      const { page = 1, limit = 20 } = req.query;
      const skip = (Number(page) - 1) * Number(limit);

      const history = await prisma.watchHistory.findMany({
        where: { userId: req.userId },
        include: {
          content: {
            select: {
              id: true,
              title: true,
              type: true,
              posterUrl: true,
              duration: true,
            },
          },
          episode: {
            select: {
              id: true,
              title: true,
              episodeNumber: true,
              season: {
                select: {
                  seasonNumber: true,
                },
              },
            },
          },
        },
        skip,
        take: Number(limit),
        orderBy: { watchedAt: 'desc' },
      });

      res.status(200).json({
        success: true,
        message: `Watch history retrieved successfully (${history.length} items)`,
        data: { history },
      });
    } catch (error) {
      console.error('Get watch history error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve watch history',
        error: error.message || 'Unknown error',
      });
    }
  }

  async updateWatchProgress(req, res) {
    try {
      const { contentId, episodeId, progress, totalDuration } = req.body;

      if (!contentId || progress === undefined || totalDuration === undefined) {
        return res.status(400).json({
          success: false,
          message: 'contentId, progress, and totalDuration are required',
        });
      }

      // Create watch history entry
      await prisma.watchHistory.create({
        data: {
          userId: req.userId,
          contentId,
          episodeId,
          watchDuration: progress,
          totalDuration,
          completedWatch: progress >= totalDuration * 0.9, // 90% completion threshold
          watchPercentage: (progress / totalDuration) * 100,
        },
      });

      // Update or create watch progress
      const progressData = {
        userId: req.userId,
        progress,
        totalDuration,
        lastWatched: new Date(),
        ...(contentId && { contentId }),
        ...(episodeId && { episodeId }),
      };

      const whereClause = contentId 
        ? { userId_contentId: { userId: req.userId, contentId } }
        : { userId_episodeId: { userId: req.userId, episodeId } };

      await prisma.watchProgress.upsert({
        where: whereClause,
        update: progressData,
        create: progressData,
      });

      res.status(200).json({
        success: true,
        message: 'Watch progress updated successfully! 📺',
      });
    } catch (error) {
      console.error('Update watch progress error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update watch progress',
        error: error.message || 'Unknown error',
      });
    }
  }

  async getContinueWatching(req, res) {
    try {
      const continueWatching = await prisma.watchProgress.findMany({
        where: {
          userId: req.userId,
          progress: { gt: 0 }, // Has some progress
        },
        include: {
          content: {
            select: {
              id: true,
              title: true,
              type: true,
              posterUrl: true,
              backdropUrl: true,
            },
          },
          episode: {
            select: {
              id: true,
              title: true,
              episodeNumber: true,
              season: {
                select: {
                  seasonNumber: true,
                  content: {
                    select: {
                      id: true,
                      title: true,
                      posterUrl: true,
                    },
                  },
                },
              },
            },
          },
        },
        orderBy: { lastWatched: 'desc' },
        take: 10,
      });

      res.status(200).json({
        success: true,
        message: `Continue watching: ${continueWatching.length} items ready to resume`,
        data: { continueWatching },
      });
    } catch (error) {
      console.error('Get continue watching error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve continue watching',
        error: error.message || 'Unknown error',
      });
    }
  }

  // Favorites methods
  async getUserFavorites(req, res) {
    try {
      const favorites = await prisma.favorite.findMany({
        where: { userId: req.userId },
        include: {
          content: {
            select: {
              id: true,
              title: true,
              description: true,
              type: true,
              posterUrl: true,
              backdropUrl: true,
              imdbRating: true,
              contentRating: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      });

      res.status(200).json({
        success: true,
        message: `${favorites.length} favorites retrieved successfully`,
        data: { favorites: favorites.map(f => f.content) },
      });
    } catch (error) {
      console.error('Get favorites error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve favorites',
        error: error.message || 'Unknown error',
      });
    }
  }

  async addToFavorites(req, res) {
    try {
      const { contentId } = req.body;

      if (!contentId) {
        return res.status(400).json({
          success: false,
          message: 'contentId is required',
        });
      }

      // Check if already in favorites
      const existing = await prisma.favorite.findUnique({
        where: {
          userId_contentId: {
            userId: req.userId,
            contentId,
          },
        },
      });

      if (existing) {
        return res.status(409).json({
          success: false,
          message: 'Content already in favorites',
        });
      }

      const favorite = await prisma.favorite.create({
        data: {
          userId: req.userId,
          contentId,
        },
        include: {
          content: true,
        },
      });

      res.status(201).json({
        success: true,
        message: 'Added to favorites successfully! ❤️',
        data: { favorite },
      });
    } catch (error) {
      console.error('Add to favorites error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to add to favorites',
        error: error.message || 'Unknown error',
      });
    }
  }

  async removeFromFavorites(req, res) {
    try {
      const { contentId } = req.params;

      await prisma.favorite.delete({
        where: {
          userId_contentId: {
            userId: req.userId,
            contentId,
          },
        },
      });

      res.status(200).json({
        success: true,
        message: 'Removed from favorites successfully',
      });
    } catch (error) {
      console.error('Remove from favorites error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to remove from favorites',
        error: error.message || 'Unknown error',
      });
    }
  }

  // Watchlist methods
  async getUserWatchlist(req, res) {
    try {
      const watchlist = await prisma.watchlist.findMany({
        where: { userId: req.userId },
        include: {
          content: {
            select: {
              id: true,
              title: true,
              description: true,
              type: true,
              posterUrl: true,
              backdropUrl: true,
              imdbRating: true,
              contentRating: true,
            },
          },
        },
        orderBy: { priority: 'desc' },
      });

      res.status(200).json({
        success: true,
        message: `${watchlist.length} items in watchlist`,
        data: { watchlist: watchlist.map(w => w.content) },
      });
    } catch (error) {
      console.error('Get watchlist error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve watchlist',
        error: error.message || 'Unknown error',
      });
    }
  }

  async addToWatchlist(req, res) {
    try {
      const { contentId, priority = 0 } = req.body;

      if (!contentId) {
        return res.status(400).json({
          success: false,
          message: 'contentId is required',
        });
      }

      // Check if already in watchlist
      const existing = await prisma.watchlist.findUnique({
        where: {
          userId_contentId: {
            userId: req.userId,
            contentId,
          },
        },
      });

      if (existing) {
        return res.status(409).json({
          success: false,
          message: 'Content already in watchlist',
        });
      }

      const watchlistItem = await prisma.watchlist.create({
        data: {
          userId: req.userId,
          contentId,
          priority,
        },
        include: {
          content: true,
        },
      });

      res.status(201).json({
        success: true,
        message: 'Added to watchlist successfully! 📋',
        data: { watchlistItem },
      });
    } catch (error) {
      console.error('Add to watchlist error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to add to watchlist',
        error: error.message || 'Unknown error',
      });
    }
  }

  async removeFromWatchlist(req, res) {
    try {
      const { contentId } = req.params;

      await prisma.watchlist.delete({
        where: {
          userId_contentId: {
            userId: req.userId,
            contentId,
          },
        },
      });

      res.status(200).json({
        success: true,
        message: 'Removed from watchlist successfully',
      });
    } catch (error) {
      console.error('Remove from watchlist error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to remove from watchlist',
        error: error.message || 'Unknown error',
      });
    }
  }

  // Rating methods
  async rateContent(req, res) {
    try {
      const { id } = req.params;
      const { rating } = req.body;

      if (!rating || rating < 1 || rating > 5) {
        return res.status(400).json({
          success: false,
          message: 'Rating must be between 1 and 5',
        });
      }

      await prisma.rating.upsert({
        where: {
          userId_contentId: {
            userId: req.userId,
            contentId: id,
          },
        },
        update: { rating },
        create: {
          userId: req.userId,
          contentId: id,
          rating,
        },
      });

      res.status(200).json({
        success: true,
        message: `Content rated ${rating}/5 stars! ⭐`,
      });
    } catch (error) {
      console.error('Rate content error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to rate content',
        error: error.message || 'Unknown error',
      });
    }
  }

  // Review methods
  async getContentReviews(req, res) {
    try {
      const { id } = req.params;
      const { page = 1, limit = 10 } = req.query;
      const skip = (Number(page) - 1) * Number(limit);

      const reviews = await prisma.review.findMany({
        where: {
          contentId: id,
          isApproved: true,
        },
        include: {
          user: {
            select: {
              firstName: true,
              lastName: true,
              profile: {
                select: {
                  avatar: true,
                },
              },
            },
          },
        },
        skip,
        take: Number(limit),
        orderBy: { createdAt: 'desc' },
      });

      res.status(200).json({
        success: true,
        message: `${reviews.length} reviews retrieved successfully`,
        data: { reviews },
      });
    } catch (error) {
      console.error('Get reviews error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve reviews',
        error: error.message || 'Unknown error',
      });
    }
  }

  async createReview(req, res) {
    try {
      const { id } = req.params;
      const { title, body, rating } = req.body;

      if (!title || !body) {
        return res.status(400).json({
          success: false,
          message: 'Title and body are required for review',
        });
      }

      const review = await prisma.review.create({
        data: {
          userId: req.userId,
          contentId: id,
          title,
          body,
          rating: rating || null,
        },
      });

      res.status(201).json({
        success: true,
        message: 'Review created successfully! 📝',
        data: { review },
      });
    } catch (error) {
      console.error('Create review error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to create review',
        error: error.message || 'Unknown error',
      });
    }
  }

  // Genre methods
  async getGenres(_req, res) {
    try {
      const genres = await prisma.genre.findMany({
        select: {
          id: true,
          name: true,
          slug: true,
          description: true,
        },
        orderBy: { name: 'asc' },
      });

      res.status(200).json({
        success: true,
        message: `${genres.length} genres retrieved successfully`,
        data: { genres },
      });
    } catch (error) {
      console.error('Get genres error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve genres',
        error: error.message || 'Unknown error',
      });
    }
  }

  async getContentByGenre(req, res) {
    try {
      const { page = 1, limit = 20 } = req.query;
      const skip = (Number(page) - 1) * Number(limit);

      // For now, we'll just return all content since we don't have genre relationships
      // In a real app, you'd have a content-genre relationship table
      const content = await prisma.content.findMany({
        where: { isActive: true },
        select: {
          id: true,
          title: true,
          description: true,
          type: true,
          posterUrl: true,
          backdropUrl: true,
          imdbRating: true,
          contentRating: true,
        },
        skip,
        take: Number(limit),
        orderBy: { popularity: 'desc' },
      });

      res.status(200).json({
        success: true,
        message: 'Genre content retrieved successfully',
        data: { content },
      });
    } catch (error) {
      console.error('Get content by genre error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve genre content',
        error: error.message || 'Unknown error',
      });
    }
  }

  // Recommendations
  async getUserRecommendations(req, res) {
    try {
      // Get content similar to user's preferences
      const recommendations = await prisma.content.findMany({
        where: {
          isActive: true,
          featured: true, // Simple recommendation logic
        },
        select: {
          id: true,
          title: true,
          description: true,
          type: true,
          posterUrl: true,
          backdropUrl: true,
          imdbRating: true,
        },
        take: 15,
        orderBy: { popularity: 'desc' },
      });

      res.status(200).json({
        success: true,
        message: `${recommendations.length} recommendations generated for you! 🎯`,
        data: { recommendations },
      });
    } catch (error) {
      console.error('Get recommendations error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve recommendations',
        error: error.message || 'Unknown error',
      });
    }
  }

  // Additional utility methods
  async getContentSeasons(req, res) {
    try {
      const { id } = req.params;

      const seasons = await prisma.season.findMany({
        where: { contentId: id },
        include: {
          episodes: {
            select: {
              id: true,
              episodeNumber: true,
              title: true,
              description: true,
              duration: true,
              thumbnailUrl: true,
            },
          },
        },
        orderBy: { seasonNumber: 'asc' },
      });

      res.status(200).json({
        success: true,
        message: `${seasons.length} seasons retrieved successfully`,
        data: { seasons },
      });
    } catch (error) {
      console.error('Get seasons error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve seasons',
        error: error.message || 'Unknown error',
      });
    }
  }

  async getContentEpisodes(req, res) {
    try {
      const { id } = req.params;
      const { season } = req.query;

      const episodes = await prisma.episode.findMany({
        where: {
          season: {
            contentId: id,
            ...(season && { seasonNumber: Number(season) }),
          },
        },
        include: {
          season: {
            select: {
              seasonNumber: true,
            },
          },
        },
        orderBy: [
          { season: { seasonNumber: 'asc' } },
          { episodeNumber: 'asc' },
        ],
      });

      res.status(200).json({
        success: true,
        message: `${episodes.length} episodes retrieved successfully`,
        data: { episodes },
      });
    } catch (error) {
      console.error('Get episodes error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve episodes',
        error: error.message || 'Unknown error',
      });
    }
  }

  // Seed data method
  async seedData(_req, res) {
    try {
      console.log('🌱 Starting to seed data...');
      
      // Create sample genres
      const genres = await Promise.all([
        prisma.genre.upsert({
          where: { slug: 'action' },
          update: {},
          create: { name: 'Action', slug: 'action', description: 'Action movies and shows' }
        }),
        prisma.genre.upsert({
          where: { slug: 'drama' },
          update: {},
          create: { name: 'Drama', slug: 'drama', description: 'Drama movies and shows' }
        }),
        prisma.genre.upsert({
          where: { slug: 'comedy' },
          update: {},
          create: { name: 'Comedy', slug: 'comedy', description: 'Comedy movies and shows' }
        }),
        prisma.genre.upsert({
          where: { slug: 'sci-fi' },
          update: {},
          create: { name: 'Sci-Fi', slug: 'sci-fi', description: 'Science fiction content' }
        }),
        prisma.genre.upsert({
          where: { slug: 'horror' },
          update: {},
          create: { name: 'Horror', slug: 'horror', description: 'Horror movies and shows' }
        })
      ]);

      // Create sample content
      const movies = [
        {
          title: 'The Matrix',
          slug: 'the-matrix',
          description: 'A computer programmer discovers a mysterious world beyond reality.',
          type: 'MOVIE',
          releaseDate: new Date('1999-03-31'),
          productionYear: 1999,
          language: 'en',
          originalLanguage: 'en',
          contentRating: 'R',
          maturityLevel: 'MATURE',
          duration: 136,
          posterUrl: 'https://via.placeholder.com/300x450/000/fff?text=The+Matrix',
          backdropUrl: 'https://via.placeholder.com/1920x1080/000/fff?text=The+Matrix+Backdrop',
          videoUrl: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4',
          imdbRating: 8.7,
          featured: true,
          trending: true,
        },
        {
          title: 'Inception',
          slug: 'inception',
          description: 'A thief who steals corporate secrets through dream-sharing technology.',
          type: 'MOVIE',
          releaseDate: new Date('2010-07-16'),
          productionYear: 2010,
          language: 'en',
          originalLanguage: 'en',
          contentRating: 'PG-13',
          maturityLevel: 'TEEN',
          duration: 148,
          posterUrl: 'https://via.placeholder.com/300x450/000/fff?text=Inception',
          backdropUrl: 'https://via.placeholder.com/1920x1080/000/fff?text=Inception+Backdrop',
          videoUrl: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4',
          imdbRating: 8.8,
          featured: true,
          trending: true,
        }
      ];

      const createdMovies = await Promise.all(
        movies.map(movie => 
          prisma.content.upsert({
            where: { slug: movie.slug },
            update: movie,
            create: movie
          })
        )
      );

      // Create a sample TV show with seasons and episodes
      const tvShow = await prisma.content.upsert({
        where: { slug: 'breaking-bad' },
        update: {},
        create: {
          title: 'Breaking Bad',
          slug: 'breaking-bad',
          description: 'A high school chemistry teacher turned methamphetamine producer.',
          type: 'TV_SHOW',
          releaseDate: new Date('2008-01-20'),
          productionYear: 2008,
          language: 'en',
          originalLanguage: 'en',
          contentRating: 'TV-MA',
          maturityLevel: 'MATURE',
          totalSeasons: 5,
          totalEpisodes: 62,
          episodeRuntime: 47,
          posterUrl: 'https://via.placeholder.com/300x450/000/fff?text=Breaking+Bad',
          backdropUrl: 'https://via.placeholder.com/1920x1080/000/fff?text=Breaking+Bad+Backdrop',
          imdbRating: 9.5,
          featured: true,
          trending: true,
        }
      });

      // Create season 1
      const season1 = await prisma.season.upsert({
        where: { 
          contentId_seasonNumber: {
            contentId: tvShow.id,
            seasonNumber: 1
          }
        },
        update: {},
        create: {
          contentId: tvShow.id,
          seasonNumber: 1,
          title: 'Season 1',
          description: 'The first season of Breaking Bad',
          releaseDate: new Date('2008-01-20'),
          posterUrl: 'https://via.placeholder.com/300x450/000/fff?text=Breaking+Bad+S1',
        }
      });

      // Create sample episodes for season 1
      const episodes = [
        {
          seasonId: season1.id,
          episodeNumber: 1,
          title: 'Pilot',
          description: 'Walter White, a struggling high school chemistry teacher, is diagnosed with lung cancer.',
          duration: 58,
          releaseDate: new Date('2008-01-20'),
          videoUrl: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4',
          thumbnailUrl: 'https://via.placeholder.com/320x180/000/fff?text=BB+S1E1',
        },
        {
          seasonId: season1.id,
          episodeNumber: 2,
          title: 'Cat\'s in the Bag...',
          description: 'Walt and Jesse attempt to tie up loose ends.',
          duration: 48,
          releaseDate: new Date('2008-01-27'),
          videoUrl: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4',
          thumbnailUrl: 'https://via.placeholder.com/320x180/000/fff?text=BB+S1E2',
        }
      ];

      await Promise.all(
        episodes.map(episode =>
          prisma.episode.upsert({
            where: {
              seasonId_episodeNumber: {
                seasonId: episode.seasonId,
                episodeNumber: episode.episodeNumber
              }
            },
            update: episode,
            create: episode
          })
        )
      );

      console.log('✅ Seed data created successfully!');
      
      res.status(201).json({
        success: true,
        message: '🎉 Sample data created successfully! Your Netflix backend is ready to go!',
        data: {
          genres: genres.length,
          movies: createdMovies.length,
          tvShows: 1,
          seasons: 1,
          episodes: episodes.length,
        },
      });
    } catch (error) {
      console.error('Seed data error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to seed data',
        error: error.message || 'Unknown error',
      });
    }
  }

  initializeErrorHandling() {
    // Global error handler
    this.app.use((error, _req, res, _next) => {
      console.error('❌ Global Error Handler:', error);

      const statusCode = error.statusCode || 500;
      const message = error.message || 'Internal Server Error';

      res.status(statusCode).json({
        success: false,
        message,
        ...(process.env.NODE_ENV === 'development' && { stack: error.stack })
      });
    });
  }

  async start() {
    try {
      // Test database connection
      await prisma.$connect();
      console.log('✅ Database connected successfully');

      // Start the server
      this.app.listen(this.port, () => {
        console.log('\n🎬 ===================================');
        console.log('🚀 Netflix Backend Server Started!');
        console.log('🎬 ===================================');
        console.log(`📡 Server running on port ${this.port}`);
        console.log(`🌐 Environment: ${process.env.NODE_ENV || 'development'}`);
        console.log('\n📋 Available Endpoints:');
        console.log(`📊 Health check: http://localhost:${this.port}/health`);
        console.log(`📚 API info: http://localhost:${this.port}/api`);
        console.log(`🔐 Auth: http://localhost:${this.port}/api/auth/*`);
        console.log(`👤 User: http://localhost:${this.port}/api/user/*`);
        console.log(`🎬 Content: http://localhost:${this.port}/api/content/*`);
        console.log(`📺 Watch History: http://localhost:${this.port}/api/user/watch-history`);
        console.log(`▶️ Continue Watching: http://localhost:${this.port}/api/user/continue-watching`);
        console.log(`🌱 Seed Data: POST http://localhost:${this.port}/api/admin/seed`);
        console.log('🎬 ===================================\n');
      });

    } catch (error) {
      console.error('❌ Failed to start server:', error);
      process.exit(1);
    }
  }

  async shutdown() {
    try {
      await prisma.$disconnect();
      console.log('✅ Database disconnected');
      process.exit(0);
    } catch (error) {
      console.error('❌ Error during shutdown:', error);
      process.exit(1);
    }
  }
}

// Create and start the application
const app = new NetflixApp();

// Handle graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  app.shutdown();
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully');
  app.shutdown();
});

// Start the server if this file is run directly
// For ES modules, we check if this file is the entry point
if (import.meta.url === `file://${process.argv[1]}` || process.argv[1].endsWith('app.js')) {
  app.start().catch((error) => {
    console.error('Failed to start application:', error);
    process.exit(1);
  });
}

export default app;
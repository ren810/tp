import express, { Application, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import slowDown from 'express-slow-down';
import mongoSanitize from 'express-mongo-sanitize';
import xss from 'xss';
import hpp from 'hpp';
import dotenv from 'dotenv';
import path from 'path';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';

// Import configuration
import { connectDatabase, prisma } from '@/config/database';
import { connectRedis } from '@/config/redis';

// Import middleware
import { authMiddleware } from '@/middleware/auth.middleware';
import { rateLimitMiddleware } from '@/middleware/rateLimit.middleware';
import { cacheMiddleware } from '@/middleware/cache.middleware';
import { analyticsMiddleware } from '@/middleware/analytics.middleware';
import { uploadMiddleware } from '@/middleware/upload.middleware';

// Import routes
import authRoutes from '@/routes/auth.routes';
import userRoutes from '@/routes/user.routes';
import contentRoutes from '@/routes/content.routes';
import streamingRoutes from '@/routes/streaming.routes';
import recommendationRoutes from '@/routes/recommendation.routes';
import adminRoutes from '@/routes/admin.routes';

// Import utilities and types
import { logger } from '@/utils/logger';
import { ApiError } from '@/utils/apiError';
import { ApiResponse } from '@/utils/apiResponse';

// Load environment variables
dotenv.config();

/**
 * Netflix-like Streaming Platform Backend Application
 * 
 * This is the main Express application that sets up:
 * - Security middleware and headers
 * - Rate limiting and DDoS protection
 * - Authentication and authorization
 * - Caching and performance optimization
 * - Analytics and monitoring
 * - API routes and error handling
 * - Real-time features with Socket.IO
 */
class NetflixBackendApp {
  public app: Application;
  public server: any;
  public io: SocketIOServer;
  private port: number;

  constructor() {
    this.app = express();
    this.port = parseInt(process.env.PORT || '3000');
    
    // Initialize the application
    this.initializeMiddlewares();
    this.initializeRoutes();
    this.initializeErrorHandling();
    this.initializeSocketIO();
  }

  /**
   * Initialize all middleware in the correct order
   * Order is important for proper functionality and security
   */
  private initializeMiddlewares(): void {
    // Trust proxy for correct IP addresses behind load balancers
    this.app.set('trust proxy', 1);

    // Security middleware - must be early in the chain
    this.app.use(helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
          scriptSrc: ["'self'"],
          objectSrc: ["'none'"],
          upgradeInsecureRequests: [],
        },
      },
      hsts: {
        maxAge: 31536000,
        includeSubDomains: true,
        preload: true
      }
    }));

    // CORS configuration for cross-origin requests
    this.app.use(cors({
      origin: (origin, callback) => {
        const allowedOrigins = process.env.CORS_ORIGIN?.split(',') || ['http://localhost:3000'];
        if (!origin || allowedOrigins.includes(origin)) {
          callback(null, true);
        } else {
          callback(new Error('Not allowed by CORS'));
        }
      },
      credentials: true,
      optionsSuccessStatus: 200,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept', 'Origin']
    }));

    // Request logging with Morgan
    this.app.use(morgan(process.env.LOG_FORMAT || 'combined', {
      stream: {
        write: (message: string) => {
          logger.info(message.trim());
        }
      }
    }));

    // Body parsing middleware
    this.app.use(express.json({ 
      limit: '10mb',
      verify: (req: any, res, buf) => {
        req.rawBody = buf;
      }
    }));
    this.app.use(express.urlencoded({ 
      extended: true, 
      limit: '10mb' 
    }));
    this.app.use(cookieParser());

    // Compression middleware for response optimization
    this.app.use(compression({
      filter: (req, res) => {
        if (req.headers['x-no-compression']) {
          return false;
        }
        return compression.filter(req, res);
      },
      threshold: 1024 // Only compress responses larger than 1KB
    }));

    // Security sanitization middleware
    this.app.use(mongoSanitize()); // Prevent NoSQL injection attacks
    this.app.use(hpp()); // Prevent HTTP Parameter Pollution attacks
    
    // XSS protection middleware
    this.app.use((req: Request, res: Response, next: NextFunction) => {
      if (req.body && typeof req.body === 'object') {
        for (const key in req.body) {
          if (typeof req.body[key] === 'string') {
            req.body[key] = xss(req.body[key]);
          }
        }
      }
      next();
    });

    // Rate limiting configuration
    const limiter = rateLimit({
      windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'), // 15 minutes
      max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100'),
      message: {
        error: 'Too many requests from this IP, please try again later.',
        retryAfter: '15 minutes'
      },
      standardHeaders: true,
      legacyHeaders: false,
      skip: (req) => {
        // Skip rate limiting for health checks
        return req.path === '/health' || req.path === '/api/health';
      }
    });

    // Speed limiting to slow down repeated requests
    const speedLimiter = slowDown({
      windowMs: 15 * 60 * 1000, // 15 minutes
      delayAfter: 50, // Allow 50 requests per window without delay
      delayMs: 500 // Add 500ms delay per request after delayAfter
    });

    this.app.use(limiter);
    this.app.use(speedLimiter);

    // Custom rate limiting middleware for different endpoints
    this.app.use('/api/auth', rateLimitMiddleware.auth);
    this.app.use('/api/upload', rateLimitMiddleware.upload);
    this.app.use('/api/search', rateLimitMiddleware.search);

    // Analytics middleware for tracking user behavior
    this.app.use(analyticsMiddleware.trackRequest);

    // Cache middleware for performance optimization
    this.app.use(cacheMiddleware.init);

    // Static file serving for uploads (in development)
    if (process.env.NODE_ENV === 'development') {
      this.app.use('/uploads', express.static(path.join(__dirname, '../uploads')));
    }
  }

  /**
   * Initialize all API routes with proper prefixing
   */
  private initializeRoutes(): void {
    const apiPrefix = `/api/${process.env.API_VERSION || 'v1'}`;

    // Health check endpoints (before auth middleware)
    this.app.get('/health', (req: Request, res: Response) => {
      res.status(200).json(
        new ApiResponse(200, {
          status: 'OK',
          timestamp: new Date().toISOString(),
          uptime: process.uptime(),
          environment: process.env.NODE_ENV,
          version: process.env.npm_package_version || '1.0.0'
        }, 'Service is healthy')
      );
    });

    // Database health check
    this.app.get('/health/db', async (req: Request, res: Response) => {
      try {
        await prisma.$queryRaw`SELECT 1`;
        res.status(200).json(
          new ApiResponse(200, { status: 'connected' }, 'Database connection is healthy')
        );
      } catch (error) {
        res.status(503).json(
          new ApiResponse(503, { status: 'disconnected' }, 'Database connection failed')
        );
      }
    });

    // Redis health check
    this.app.get('/health/redis', async (req: Request, res: Response) => {
      try {
        const redis = await connectRedis();
        await redis.ping();
        res.status(200).json(
          new ApiResponse(200, { status: 'connected' }, 'Redis connection is healthy')
        );
      } catch (error) {
        res.status(503).json(
          new ApiResponse(503, { status: 'disconnected' }, 'Redis connection failed')
        );
      }
    });

    // API Routes - mounted with version prefix
    this.app.use(`${apiPrefix}/auth`, authRoutes);
    this.app.use(`${apiPrefix}/users`, userRoutes);
    this.app.use(`${apiPrefix}/content`, contentRoutes);
    this.app.use(`${apiPrefix}/streaming`, streamingRoutes);
    this.app.use(`${apiPrefix}/recommendations`, recommendationRoutes);
    this.app.use(`${apiPrefix}/admin`, adminRoutes);

    // API documentation route (in development)
    if (process.env.NODE_ENV === 'development') {
      this.app.get('/api', (req: Request, res: Response) => {
        res.status(200).json(
          new ApiResponse(200, {
            title: 'Netflix-like Streaming Platform API',
            version: process.env.API_VERSION || 'v1',
            description: 'Comprehensive streaming platform backend with user management, content streaming, and social features',
            endpoints: {
              auth: `${apiPrefix}/auth`,
              users: `${apiPrefix}/users`,
              content: `${apiPrefix}/content`,
              streaming: `${apiPrefix}/streaming`,
              recommendations: `${apiPrefix}/recommendations`,
              admin: `${apiPrefix}/admin`
            },
            documentation: '/api-docs',
            health: '/health'
          }, 'API Information')
        );
      });
    }

    // Catch-all route for undefined endpoints
    this.app.all('*', (req: Request, res: Response) => {
      const error = new ApiError(404, `Route ${req.originalUrl} not found`);
      res.status(404).json(
        new ApiResponse(404, null, error.message)
      );
    });
  }

  /**
   * Initialize comprehensive error handling
   */
  private initializeErrorHandling(): void {
    // Global error handler
    this.app.use((error: any, req: Request, res: Response, next: NextFunction) => {
      let statusCode = 500;
      let message = 'Internal Server Error';
      let stack = undefined;

      // Handle different types of errors
      if (error instanceof ApiError) {
        statusCode = error.statusCode;
        message = error.message;
      } else if (error.name === 'ValidationError') {
        statusCode = 400;
        message = 'Validation Error';
      } else if (error.name === 'CastError') {
        statusCode = 400;
        message = 'Invalid ID format';
      } else if (error.code === 'P2002') {
        // Prisma unique constraint violation
        statusCode = 400;
        message = 'Duplicate entry found';
      } else if (error.code === 'P2025') {
        // Prisma record not found
        statusCode = 404;
        message = 'Resource not found';
      }

      // Include stack trace in development
      if (process.env.NODE_ENV === 'development') {
        stack = error.stack;
      }

      // Log error for monitoring
      logger.error('API Error:', {
        error: message,
        statusCode,
        path: req.path,
        method: req.method,
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        stack: error.stack
      });

      // Send error response
      res.status(statusCode).json(
        new ApiResponse(statusCode, null, message, stack)
      );
    });

    // Handle unhandled promise rejections
    process.on('unhandledRejection', (reason: any) => {
      logger.error('Unhandled Rejection:', reason);
      // Graceful shutdown
      this.server.close(() => {
        process.exit(1);
      });
    });

    // Handle uncaught exceptions
    process.on('uncaughtException', (error: Error) => {
      logger.error('Uncaught Exception:', error);
      process.exit(1);
    });

    // Graceful shutdown handling
    process.on('SIGTERM', () => {
      logger.info('SIGTERM received, shutting down gracefully');
      this.server.close(() => {
        logger.info('Process terminated');
        process.exit(0);
      });
    });

    process.on('SIGINT', () => {
      logger.info('SIGINT received, shutting down gracefully');
      this.server.close(() => {
        logger.info('Process terminated');
        process.exit(0);
      });
    });
  }

  /**
   * Initialize Socket.IO for real-time features
   */
  private initializeSocketIO(): void {
    this.server = createServer(this.app);
    
    this.io = new SocketIOServer(this.server, {
      cors: {
        origin: process.env.CORS_ORIGIN?.split(',') || ['http://localhost:3000'],
        methods: ['GET', 'POST'],
        credentials: true
      },
      transports: ['websocket', 'polling']
    });

    // Socket.IO middleware for authentication
    this.io.use(async (socket, next) => {
      try {
        const token = socket.handshake.auth.token;
        if (!token) {
          throw new Error('No authentication token provided');
        }
        
        // Verify token and attach user to socket
        // This would use your auth middleware logic
        next();
      } catch (error: any) {
        next(new Error('Authentication failed'));
      }
    });

    // Handle socket connections
    this.io.on('connection', (socket) => {
      logger.info(`User connected: ${socket.id}`);

      // Join user to their personal room for notifications
      socket.on('join-user-room', (userId: string) => {
        socket.join(`user-${userId}`);
        logger.info(`User ${userId} joined their room`);
      });

      // Handle streaming room joining
      socket.on('join-streaming-room', (contentId: string) => {
        socket.join(`streaming-${contentId}`);
        logger.info(`User joined streaming room for content ${contentId}`);
      });

      // Handle real-time progress updates
      socket.on('progress-update', (data) => {
        socket.to(`streaming-${data.contentId}`).emit('user-progress', data);
      });

      // Handle live chat for content
      socket.on('chat-message', (data) => {
        socket.to(`streaming-${data.contentId}`).emit('chat-message', {
          ...data,
          timestamp: new Date().toISOString()
        });
      });

      // Handle disconnection
      socket.on('disconnect', () => {
        logger.info(`User disconnected: ${socket.id}`);
      });
    });
  }

  /**
   * Start the server and initialize database connections
   */
  public async start(): Promise<void> {
    try {
      // Initialize database connection
      await connectDatabase();
      logger.info('Database connected successfully');

      // Initialize Redis connection
      await connectRedis();
      logger.info('Redis connected successfully');

      // Start the server
      this.server.listen(this.port, () => {
        logger.info(`🚀 Netflix Backend Server running on port ${this.port}`);
        logger.info(`📡 Environment: ${process.env.NODE_ENV}`);
        logger.info(`📊 Health check: http://localhost:${this.port}/health`);
        logger.info(`📚 API Base: http://localhost:${this.port}/api/v1`);
        
        if (process.env.NODE_ENV === 'development') {
          logger.info(`📖 API Docs: http://localhost:${this.port}/api`);
        }
      });

    } catch (error) {
      logger.error('Failed to start server:', error);
      process.exit(1);
    }
  }

  /**
   * Graceful shutdown
   */
  public async shutdown(): Promise<void> {
    try {
      logger.info('Shutting down server gracefully...');
      
      // Close database connections
      await prisma.$disconnect();
      logger.info('Database disconnected');

      // Close server
      this.server.close(() => {
        logger.info('Server closed');
        process.exit(0);
      });
    } catch (error) {
      logger.error('Error during shutdown:', error);
      process.exit(1);
    }
  }
}

// Create and export the application instance
const netflixApp = new NetflixBackendApp();

// Start the server if this file is run directly
if (require.main === module) {
  netflixApp.start().catch((error) => {
    logger.error('Failed to start application:', error);
    process.exit(1);
  });
}

export default netflixApp;
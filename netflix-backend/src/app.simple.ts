import express, { Application, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';

// Load environment variables
dotenv.config();

// Initialize Prisma
const prisma = new PrismaClient();

/**
 * Simple Netflix Backend Application for Testing
 */
class SimpleNetflixApp {
  public app: Application;
  private port: number;

  constructor() {
    this.app = express();
    this.port = parseInt(process.env.PORT || '3000');
    
    this.initializeMiddlewares();
    this.initializeRoutes();
    this.initializeErrorHandling();
  }

  private initializeMiddlewares(): void {
    // Security middleware
    this.app.use(helmet());
    this.app.use(cors({
      origin: process.env.CORS_ORIGIN?.split(',') || ['http://localhost:3000'],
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

  private initializeRoutes(): void {
    // Health check endpoints
    this.app.get('/health', (_req: Request, res: Response) => {
      res.status(200).json({
        success: true,
        message: 'Server is healthy',
        data: {
          status: 'OK',
          timestamp: new Date().toISOString(),
          uptime: process.uptime(),
          environment: process.env.NODE_ENV || 'development'
        }
      });
    });

    // Database health check
    this.app.get('/health/db', async (_req: Request, res: Response) => {
      try {
        await prisma.$queryRaw`SELECT 1`;
        res.status(200).json({
          success: true,
          message: 'Database connection is healthy',
          data: { status: 'connected' }
        });
      } catch (error) {
        res.status(503).json({
          success: false,
          message: 'Database connection failed',
          data: { status: 'disconnected' }
        });
      }
    });

    // API info endpoint
    this.app.get('/api', (_req: Request, res: Response) => {
      res.status(200).json({
        success: true,
        message: 'Netflix Backend API',
        data: {
          title: 'Netflix-like Streaming Platform API',
          version: '1.0.0',
          description: 'Simple version for testing',
          health: '/health',
          database: '/health/db'
        }
      });
    });

    // Basic user endpoints (simplified)
    this.app.get('/api/users', async (_req: Request, res: Response) => {
      try {
        const users = await prisma.user.findMany({
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            role: true,
            isActive: true,
            createdAt: true
          }
        });

        res.status(200).json({
          success: true,
          message: 'Users retrieved successfully',
          data: users
        });
      } catch (error) {
        res.status(500).json({
          success: false,
          message: 'Failed to retrieve users',
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    });

    // Basic content endpoints (simplified)
    this.app.get('/api/content', async (_req: Request, res: Response) => {
      try {
        const content = await prisma.content.findMany({
          select: {
            id: true,
            title: true,
            description: true,
            type: true,
            releaseDate: true,
            posterUrl: true,
            trending: true,
            featured: true
          },
          take: 20 // Limit to first 20 items
        });

        res.status(200).json({
          success: true,
          message: 'Content retrieved successfully',
          data: content
        });
      } catch (error) {
        res.status(500).json({
          success: false,
          message: 'Failed to retrieve content',
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    });

    // Test data creation endpoint
    this.app.post('/api/test/seed', async (_req: Request, res: Response) => {
      try {
        // Create a test user
        const testUser = await prisma.user.create({
          data: {
            email: `test${Date.now()}@example.com`,
            password: 'hashedpassword123', // In real app, this would be bcrypt hashed
            firstName: 'Test',
            lastName: 'User',
            role: 'USER'
          }
        });

        // Create test content
        const testContent = await prisma.content.create({
          data: {
            title: `Test Movie ${Date.now()}`,
            slug: `test-movie-${Date.now()}`,
            description: 'A test movie for development purposes',
            type: 'MOVIE',
            releaseDate: new Date(),
            productionYear: 2023,
            language: 'en',
            originalLanguage: 'en',
            contentRating: 'GENERAL',
            maturityLevel: 'ALL',
            posterUrl: 'https://via.placeholder.com/400x600/0000FF/FFFFFF?text=Test+Movie'
          }
        });

        res.status(201).json({
          success: true,
          message: 'Test data created successfully',
          data: {
            user: testUser,
            content: testContent
          }
        });
      } catch (error) {
        res.status(500).json({
          success: false,
          message: 'Failed to create test data',
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    });

    // Catch-all route
    this.app.all('*', (req: Request, res: Response) => {
      res.status(404).json({
        success: false,
        message: `Route ${req.originalUrl} not found`,
        data: null
      });
    });
  }

  private initializeErrorHandling(): void {
    // Global error handler
    this.app.use((error: any, _req: Request, res: Response, _next: NextFunction) => {
      console.error('Global Error Handler:', error);

      const statusCode = error.statusCode || 500;
      const message = error.message || 'Internal Server Error';

      res.status(statusCode).json({
        success: false,
        message,
        ...(process.env.NODE_ENV === 'development' && { stack: error.stack })
      });
    });
  }

  public async start(): Promise<void> {
    try {
      // Test database connection
      await prisma.$connect();
      console.log('✅ Database connected successfully');

      // Start the server
      this.app.listen(this.port, () => {
        console.log(`🚀 Simple Netflix Backend running on port ${this.port}`);
        console.log(`📊 Health check: http://localhost:${this.port}/health`);
        console.log(`📚 API info: http://localhost:${this.port}/api`);
        console.log(`📋 Environment: ${process.env.NODE_ENV || 'development'}`);
      });

    } catch (error) {
      console.error('❌ Failed to start server:', error);
      process.exit(1);
    }
  }

  public async shutdown(): Promise<void> {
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
const app = new SimpleNetflixApp();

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
if (require.main === module) {
  app.start().catch((error) => {
    console.error('Failed to start application:', error);
    process.exit(1);
  });
}

export default app;
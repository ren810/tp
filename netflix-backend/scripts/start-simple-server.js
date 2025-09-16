// Simple Netflix Backend Server for testing
// This is a JavaScript version to avoid TypeScript compilation issues

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const { PrismaClient } = require('@prisma/client');

require('dotenv').config();

// Initialize Prisma
const prisma = new PrismaClient();

// Create Express app
const app = express();
const port = parseInt(process.env.PORT) || 3000;

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.CORS_ORIGIN?.split(',') || ['http://localhost:3000'],
  credentials: true
}));
app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(compression());

// Basic rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP'
});
app.use(limiter);

// Routes
app.get('/health', (req, res) => {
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

app.get('/health/db', async (req, res) => {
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

app.get('/api', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Netflix Backend API',
    data: {
      title: 'Netflix-like Streaming Platform API',
      version: '1.0.0',
      description: 'Simple version for testing',
      health: '/health',
      database: '/health/db',
      endpoints: {
        users: '/api/users',
        content: '/api/content',
        testSeed: '/api/test/seed'
      }
    }
  });
});

app.get('/api/users', async (req, res) => {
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
      data: users,
      count: users.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve users',
      error: error.message
    });
  }
});

app.get('/api/content', async (req, res) => {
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
      take: 20
    });

    res.status(200).json({
      success: true,
      message: 'Content retrieved successfully',
      data: content,
      count: content.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve content',
      error: error.message
    });
  }
});

// Featured content endpoint
app.get('/api/content/featured', async (req, res) => {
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
      take: parseInt(req.query.limit) || 10,
      orderBy: { popularity: 'desc' },
    });

    res.status(200).json({
      success: true,
      message: 'Featured content retrieved successfully',
      data: { featured },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve featured content',
      error: error.message,
    });
  }
});

// Trending content endpoint
app.get('/api/content/trending', async (req, res) => {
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
      take: parseInt(req.query.limit) || 20,
      orderBy: { weeklyViews: 'desc' },
    });

    res.status(200).json({
      success: true,
      message: 'Trending content retrieved successfully',
      data: { trending },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve trending content',
      error: error.message,
    });
  }
});

// Genres endpoint
app.get('/api/genres', async (req, res) => {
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
      message: 'Genres retrieved successfully',
      data: { genres },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve genres',
      error: error.message,
    });
  }
});

app.post('/api/test/seed', async (req, res) => {
  try {
    // Create a test user
    const testUser = await prisma.user.create({
      data: {
        email: `test${Date.now()}@example.com`,
        password: 'hashedpassword123',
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
      error: error.message
    });
  }
});

// Catch-all route
app.all('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`,
    data: null
  });
});

// Error handler
app.use((error, req, res, next) => {
  console.error('Global Error Handler:', error);

  const statusCode = error.statusCode || 500;
  const message = error.message || 'Internal Server Error';

  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: error.stack })
  });
});

// Start server
async function startServer() {
  try {
    // Test database connection
    await prisma.$connect();
    console.log('✅ Database connected successfully');

    // Start the server
    app.listen(port, () => {
      console.log('');
      console.log('🚀 Simple Netflix Backend Server Started!');
      console.log('==========================================');
      console.log(`📡 Port: ${port}`);
      console.log(`📊 Health: http://localhost:${port}/health`);
      console.log(`📚 API Info: http://localhost:${port}/api`);
      console.log(`👥 Users: http://localhost:${port}/api/users`);
      console.log(`🎬 Content: http://localhost:${port}/api/content`);
      console.log(`📋 Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log('==========================================');
      console.log('Press Ctrl+C to stop the server');
      console.log('');
    });

  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully');
  await prisma.$disconnect();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('\\nSIGINT received, shutting down gracefully');
  await prisma.$disconnect();
  console.log('✅ Database disconnected');
  process.exit(0);
});

// Start the server
startServer();
/**
 * Database Configuration for Netflix-like Streaming Platform
 * 
 * This module provides Prisma client configuration and connection management:
 * - Singleton Prisma client instance
 * - Connection pooling and optimization
 * - Query logging and monitoring
 * - Database health checks
 * - Transaction management utilities
 */

import { PrismaClient } from '@prisma/client';
import { Logger } from '../utils/logger';

/**
 * Prisma client singleton instance
 * Uses connection pooling and optimized settings for production
 */
let prisma: PrismaClient | null = null;

/**
 * Prisma client configuration based on environment
 */
const prismaConfig = {
  // Logging configuration
  log: [
    { level: 'query' as const, emit: 'event' as const },
    { level: 'error' as const, emit: 'stdout' as const },
    { level: 'warn' as const, emit: 'stdout' as const },
  ],
  
  // Error formatting for better debugging
  errorFormat: 'pretty' as const,
};

/**
 * Database connection options for different environments
 */
const getConnectionOptions = () => {
  const isProduction = process.env.NODE_ENV === 'production';
  
  return {
    // Connection pool settings
    connectionLimit: isProduction ? 20 : 5,
    
    // Query timeout in milliseconds
    queryTimeout: 30000,
    
    // Connection timeout in milliseconds
    connectionTimeout: 10000,
    
    // Enable query logging in development
    enableQueryLogging: !isProduction,
    
    // Enable slow query logging
    slowQueryThreshold: isProduction ? 1000 : 500,
  };
};

/**
 * Create and configure Prisma client instance
 */
function createPrismaClient(): PrismaClient {
  const options = getConnectionOptions();
  
  const client = new PrismaClient({
    ...prismaConfig,
    datasources: {
      db: {
        url: process.env.DATABASE_URL || 'file:./dev.db',
      },
    },
  });

  // Query event logging for monitoring and debugging
  if (options.enableQueryLogging) {
    client.$on('query', (event) => {
      const duration = event.duration;
      const query = event.query;
      const params = event.params;
      
      // Log slow queries
      if (duration > options.slowQueryThreshold) {
        Logger.warn('Slow database query detected', {
          duration,
          query,
          params,
          category: 'database_performance',
        });
      } else {
        Logger.database('query', 'database', duration, {
          query: query.substring(0, 200), // Truncate long queries
          params,
        });
      }
    });
  }

  // Error event logging
  client.$on('error' as never, (event: any) => {
    Logger.error('Database error occurred', event, {
      category: 'database_error',
    });
  });

  return client;
}

/**
 * Get or create Prisma client instance (Singleton pattern)
 */
export function getPrismaClient(): PrismaClient {
  if (!prisma) {
    prisma = createPrismaClient();
    Logger.info('Prisma client initialized', {
      environment: process.env.NODE_ENV,
      databaseUrl: process.env.DATABASE_URL ? 'configured' : 'missing',
    });
  }
  
  return prisma;
}

/**
 * Connect to the database and perform initial setup
 */
export async function connectDB(): Promise<void> {
  try {
    const client = getPrismaClient();
    
    // Test the connection
    await client.$connect();
    
    // Perform a simple query to verify database accessibility
    await client.$queryRaw`SELECT 1 as test`;
    
    Logger.info('Database connected successfully', {
      timestamp: new Date().toISOString(),
    });
    
    // Set up connection monitoring
    setupConnectionMonitoring(client);
    
  } catch (error) {
    Logger.error('Failed to connect to database', error, {
      databaseUrl: process.env.DATABASE_URL ? 'configured' : 'missing',
    });
    throw error;
  }
}

/**
 * Disconnect from the database gracefully
 */
export async function disconnectDB(): Promise<void> {
  if (prisma) {
    try {
      await prisma.$disconnect();
      prisma = null;
      Logger.info('Database disconnected successfully');
    } catch (error) {
      Logger.error('Error disconnecting from database', error);
      throw error;
    }
  }
}

/**
 * Check database health and connectivity
 */
export async function checkDatabaseHealth(): Promise<{
  status: 'healthy' | 'unhealthy';
  responseTime: number;
  error?: string;
}> {
  const startTime = Date.now();
  
  try {
    const client = getPrismaClient();
    
    // Perform a simple health check query
    await client.$queryRaw`SELECT 1 as health_check`;
    
    const responseTime = Date.now() - startTime;
    
    return {
      status: 'healthy',
      responseTime,
    };
    
  } catch (error) {
    const responseTime = Date.now() - startTime;
    const errorMessage = error instanceof Error ? error.message : 'Unknown database error';
    
    Logger.error('Database health check failed', error);
    
    return {
      status: 'unhealthy',
      responseTime,
      error: errorMessage,
    };
  }
}

/**
 * Set up database connection monitoring
 */
function setupConnectionMonitoring(client: PrismaClient): void {
  // Monitor connection pool status periodically
  setInterval(async () => {
    try {
      const startTime = Date.now();
      await client.$queryRaw`SELECT 1`;
      const responseTime = Date.now() - startTime;
      
      if (responseTime > 1000) {
        Logger.warn('Database response time high', {
          responseTime,
          category: 'database_performance',
        });
      }
    } catch (error) {
      Logger.error('Database connection monitoring failed', error, {
        category: 'database_connection',
      });
    }
  }, 60000); // Check every minute
}

/**
 * Execute a database transaction with error handling
 * TODO: Fix transaction type issues
 */
// export async function executeTransaction<T>(
//   operation: (client: PrismaClient) => Promise<T>
// ): Promise<T> {
//   const client = getPrismaClient();
  
//   try {
//     Logger.debug('Starting database transaction');
//     const startTime = Date.now();
    
//     const result = await client.$transaction(async () => {
//       return await operation(client);
//     });
    
//     const duration = Date.now() - startTime;
//     Logger.debug('Database transaction completed', {
//       duration,
//       category: 'database_transaction',
//     });
    
//     return result;
    
//   } catch (error) {
//     Logger.error('Database transaction failed', error, {
//       category: 'database_transaction',
//     });
//     throw error;
//   }
// }

/**
 * Execute a query with retry logic for transient failures
 */
export async function executeWithRetry<T>(
  operation: () => Promise<T>,
  maxRetries: number = 3,
  retryDelay: number = 1000
): Promise<T> {
  let lastError: Error | null = null;
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error instanceof Error ? error : new Error('Unknown error');
      
      // Don't retry on certain types of errors
      if (isNonRetryableError(lastError)) {
        throw lastError;
      }
      
      if (attempt === maxRetries) {
        Logger.error('Database operation failed after all retries', lastError, {
          attempts: maxRetries,
          category: 'database_retry',
        });
        break;
      }
      
      Logger.warn('Database operation failed, retrying', {
        attempt,
        maxRetries,
        error: lastError.message,
        category: 'database_retry',
      });
      
      // Wait before retrying with exponential backoff
      await new Promise(resolve => setTimeout(resolve, retryDelay * attempt));
    }
  }
  
  throw lastError;
}

/**
 * Check if an error should not be retried
 */
function isNonRetryableError(error: Error): boolean {
  const nonRetryablePatterns = [
    'unique constraint',
    'foreign key constraint',
    'check constraint',
    'not null constraint',
    'invalid input',
    'permission denied',
  ];
  
  const errorMessage = error.message.toLowerCase();
  return nonRetryablePatterns.some(pattern => errorMessage.includes(pattern));
}

/**
 * Get database statistics and metrics
 */
export async function getDatabaseMetrics(): Promise<{
  connectionCount: number;
  activeQueries: number;
  slowQueries: number;
  uptime: number;
}> {
  try {
    const client = getPrismaClient();
    
    // These queries would work with PostgreSQL
    // Adjust for other database systems as needed
    const connectionStats = await client.$queryRaw`
      SELECT count(*) as connection_count 
      FROM pg_stat_activity 
      WHERE state = 'active'
    ` as any[];
    
    const slowQueryStats = await client.$queryRaw`
      SELECT count(*) as slow_query_count 
      FROM pg_stat_statements 
      WHERE mean_time > 1000
    ` as any[];
    
    return {
      connectionCount: parseInt(connectionStats[0]?.connection_count || '0'),
      activeQueries: parseInt(connectionStats[0]?.connection_count || '0'),
      slowQueries: parseInt(slowQueryStats[0]?.slow_query_count || '0'),
      uptime: process.uptime(),
    };
    
  } catch (error) {
    Logger.error('Failed to get database metrics', error);
    
    return {
      connectionCount: 0,
      activeQueries: 0,
      slowQueries: 0,
      uptime: process.uptime(),
    };
  }
}

/**
 * Optimize database performance by running maintenance tasks
 */
export async function optimizeDatabase(): Promise<void> {
  try {
    const client = getPrismaClient();
    
    Logger.info('Starting database optimization');
    
    // Analyze tables for better query planning (PostgreSQL specific)
    await client.$executeRaw`ANALYZE`;
    
    // Update table statistics
    await client.$executeRaw`VACUUM ANALYZE`;
    
    Logger.info('Database optimization completed');
    
  } catch (error) {
    Logger.error('Database optimization failed', error);
    throw error;
  }
}

/**
 * Clean up old data based on retention policies
 */
export async function cleanupOldData(): Promise<void> {
  try {
    const client = getPrismaClient();
    
    Logger.info('Starting database cleanup');
    
    // Clean up old sessions (older than 30 days)
    const oldSessionsDeleted = await client.session.deleteMany({
      where: {
        createdAt: {
          lt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
        },
        isActive: false,
      },
    });
    
    // Clean up old analytics events (older than 90 days)
    const oldEventsDeleted = await client.activity.deleteMany({
      where: {
        createdAt: {
          lt: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000),
        },
      },
    });
    
    // Clean up expired notifications (older than 7 days)
    const expiredNotificationsDeleted = await client.notification.deleteMany({
      where: {
        createdAt: {
          lt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        },
        isRead: true,
      },
    });
    
    Logger.info('Database cleanup completed', {
      oldSessionsDeleted: oldSessionsDeleted.count,
      oldEventsDeleted: oldEventsDeleted.count,
      expiredNotificationsDeleted: expiredNotificationsDeleted.count,
    });
    
  } catch (error) {
    Logger.error('Database cleanup failed', error);
    throw error;
  }
}

// Export the Prisma client instance for direct use
export const db = getPrismaClient();

// Export default for convenience
export default db;
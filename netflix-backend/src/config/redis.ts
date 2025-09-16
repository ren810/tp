/**
 * Redis Configuration for Netflix-like Streaming Platform
 * 
 * WHY WE USE REDIS:
 * - Fast in-memory caching to reduce database load
 * - Store user sessions for quick authentication checks  
 * - Cache frequently accessed data like trending content
 * - Store temporary data like OTP codes and password reset tokens
 * 
 * HOW IT WORKS:
 * - Redis stores data as key-value pairs in memory
 * - Much faster than database queries (microseconds vs milliseconds)
 * - Data has TTL (Time To Live) so it automatically expires
 * - Helps our app respond faster to user requests
 */

import Redis from 'ioredis';
import { Logger } from '../utils/logger';

// This will hold our Redis connection
let redisClient: Redis | null = null;

/**
 * Redis Configuration Options
 * 
 * WHY THESE SETTINGS:
 * - host: Where Redis server is running (localhost for development)
 * - port: Standard Redis port is 6379
 * - retryDelayOnFailover: Wait time before reconnecting if Redis goes down
 * - maxRetriesPerRequest: How many times to retry a failed command
 * - lazyConnect: Don't connect immediately, wait for first command
 */
const redisConfig = {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  password: process.env.REDIS_PASSWORD || undefined,
  db: parseInt(process.env.REDIS_DB || '0'), // Redis database number (0-15)
  
  // Connection settings
  connectTimeout: 10000, // 10 seconds to connect
  lazyConnect: true, // Don't connect until we actually use it
  
  // Retry settings - what to do if Redis fails
  retryDelayOnFailover: 100, // Wait 100ms before retrying
  maxRetriesPerRequest: 3, // Try each command 3 times before giving up
  
  // Keep connection alive
  keepAlive: 30000, // Send ping every 30 seconds
};

/**
 * Create and configure Redis client
 * 
 * HOW IT WORKS:
 * 1. Create new Redis connection with our config
 * 2. Set up event listeners to log what happens
 * 3. Handle connection errors gracefully
 * 4. Return the configured client
 */
function createRedisClient(): Redis {
  // Create the Redis connection
  const client = new Redis(redisConfig);

  // CONNECT EVENT: Fires when Redis connects successfully
  client.on('connect', () => {
    Logger.info('Redis client connecting...', {
      host: redisConfig.host,
      port: redisConfig.port,
      category: 'redis_connection'
    });
  });

  // READY EVENT: Fires when Redis is ready to accept commands
  client.on('ready', () => {
    Logger.info('Redis client connected and ready', {
      category: 'redis_connection'
    });
  });

  // ERROR EVENT: Fires when something goes wrong
  client.on('error', (error: Error) => {
    Logger.error('Redis connection error', error, {
      category: 'redis_error'
    });
  });

  // CLOSE EVENT: Fires when connection closes
  client.on('close', () => {
    Logger.warn('Redis connection closed', {
      category: 'redis_connection'
    });
  });

  // RECONNECTING EVENT: Fires when trying to reconnect
  client.on('reconnecting', (delay: number) => {
    Logger.info('Redis client reconnecting', {
      delay,
      category: 'redis_connection'
    });
  });

  return client;
}

/**
 * Get or create Redis client (Singleton pattern)
 * 
 * WHY SINGLETON:
 * - We only want one Redis connection in our entire app
 * - Creating multiple connections wastes memory and connections
 * - Singleton ensures we reuse the same connection everywhere
 * 
 * HOW IT WORKS:
 * - First time: creates new client and stores it
 * - Later times: returns the stored client
 */
export function getRedisClient(): Redis {
  if (!redisClient) {
    redisClient = createRedisClient();
    Logger.info('Redis client initialized');
  }
  
  return redisClient;
}

/**
 * Connect to Redis server
 * 
 * WHY WE DO THIS:
 * - Test if Redis is working before starting our app
 * - Fail fast if Redis is down (better than failing later)
 * 
 * HOW IT WORKS:
 * 1. Get the Redis client
 * 2. Try to connect to Redis server
 * 3. Test with a simple ping command
 * 4. Log success or throw error
 */
export async function connectRedis(): Promise<void> {
  try {
    const client = getRedisClient();
    
    // Try to connect to Redis
    await client.connect();
    
    // Test the connection with a ping
    const pong = await client.ping();
    
    if (pong === 'PONG') {
      Logger.info('Redis connected successfully', {
        response: pong,
        category: 'redis_connection'
      });
    } else {
      throw new Error('Redis ping failed');
    }
    
  } catch (error) {
    Logger.error('Failed to connect to Redis', error, {
      host: redisConfig.host,
      port: redisConfig.port
    });
    throw error;
  }
}

/**
 * Disconnect from Redis gracefully
 * 
 * WHY WE DO THIS:
 * - Clean up resources when app shuts down
 * - Prevent connection leaks
 * 
 * HOW IT WORKS:
 * - Close the Redis connection
 * - Clear our stored client reference
 * - Log what happened
 */
export async function disconnectRedis(): Promise<void> {
  if (redisClient) {
    try {
      await redisClient.quit(); // Graceful shutdown
      redisClient = null;
      Logger.info('Redis disconnected successfully');
    } catch (error) {
      Logger.error('Error disconnecting from Redis', error);
      throw error;
    }
  }
}

/**
 * Cache Helper Functions
 * 
 * WHY WE NEED THESE:
 * - Simple functions to store and get data from Redis
 * - Hide Redis complexity from the rest of our app
 * - Add error handling and logging
 */

/**
 * Store data in Redis cache
 * 
 * PARAMETERS:
 * - key: unique identifier for the data
 * - value: the data to store (gets converted to JSON)
 * - ttl: how long to keep it (in seconds)
 * 
 * HOW IT WORKS:
 * 1. Convert data to JSON string
 * 2. Store in Redis with expiration time
 * 3. Log success or handle errors
 */
export async function setCache(
  key: string, 
  value: any, 
  ttl: number = 3600 // Default: 1 hour
): Promise<boolean> {
  try {
    const client = getRedisClient();
    
    // Convert value to JSON string for storage
    const jsonValue = JSON.stringify(value);
    
    // Store in Redis with TTL (Time To Live)
    await client.setex(key, ttl, jsonValue);
    
    Logger.debug('Data cached successfully', {
      key,
      ttl,
      category: 'redis_cache'
    });
    
    return true;
  } catch (error) {
    Logger.error('Failed to set cache', error, {
      key,
      category: 'redis_cache'
    });
    return false;
  }
}

/**
 * Get data from Redis cache
 * 
 * PARAMETERS:
 * - key: identifier of the data we want
 * 
 * RETURNS:
 * - The stored data (parsed from JSON) or null if not found
 * 
 * HOW IT WORKS:
 * 1. Ask Redis for data with this key
 * 2. If found, parse JSON back to object
 * 3. If not found or error, return null
 */
export async function getCache<T = any>(key: string): Promise<T | null> {
  try {
    const client = getRedisClient();
    
    // Get the JSON string from Redis
    const cachedValue = await client.get(key);
    
    if (cachedValue) {
      // Parse JSON back to object
      const parsedValue = JSON.parse(cachedValue);
      
      Logger.debug('Cache hit', {
        key,
        category: 'redis_cache'
      });
      
      return parsedValue;
    }
    
    Logger.debug('Cache miss', {
      key,
      category: 'redis_cache'
    });
    
    return null;
  } catch (error) {
    Logger.error('Failed to get cache', error, {
      key,
      category: 'redis_cache'
    });
    return null;
  }
}

/**
 * Delete data from Redis cache
 * 
 * WHY WE NEED THIS:
 * - Remove outdated data immediately
 * - Clear user sessions when they logout
 * - Clean up temporary data
 */
export async function deleteCache(key: string): Promise<boolean> {
  try {
    const client = getRedisClient();
    
    // Delete the key from Redis
    const deleted = await client.del(key);
    
    Logger.debug('Cache deleted', {
      key,
      deleted: deleted > 0,
      category: 'redis_cache'
    });
    
    return deleted > 0;
  } catch (error) {
    Logger.error('Failed to delete cache', error, {
      key,
      category: 'redis_cache'
    });
    return false;
  }
}

/**
 * Check if Redis is healthy and responsive
 * 
 * WHY WE DO THIS:
 * - Monitor Redis performance
 * - Health checks for system monitoring
 * - Know when Redis is having problems
 * 
 * HOW IT WORKS:
 * 1. Record start time
 * 2. Send ping command to Redis
 * 3. Measure response time
 * 4. Return health status
 */
export async function checkRedisHealth(): Promise<{
  status: 'healthy' | 'unhealthy';
  responseTime: number;
  error?: string;
}> {
  const startTime = Date.now();
  
  try {
    const client = getRedisClient();
    
    // Test Redis with ping command
    const pong = await client.ping();
    const responseTime = Date.now() - startTime;
    
    if (pong === 'PONG') {
      return {
        status: 'healthy',
        responseTime
      };
    } else {
      return {
        status: 'unhealthy',
        responseTime,
        error: 'Redis ping returned unexpected response'
      };
    }
    
  } catch (error) {
    const responseTime = Date.now() - startTime;
    const errorMessage = error instanceof Error ? error.message : 'Unknown Redis error';
    
    Logger.error('Redis health check failed', error);
    
    return {
      status: 'unhealthy',
      responseTime,
      error: errorMessage
    };
  }
}

/**
 * Clear all data from Redis
 * 
 * WARNING: This deletes EVERYTHING in Redis!
 * Only use for development/testing
 */
export async function clearAllCache(): Promise<boolean> {
  try {
    const client = getRedisClient();
    
    // FLUSHDB deletes all data in current database
    await client.flushdb();
    
    Logger.warn('All Redis cache cleared', {
      category: 'redis_cache'
    });
    
    return true;
  } catch (error) {
    Logger.error('Failed to clear Redis cache', error);
    return false;
  }
}

// Export the client for direct use if needed
export const redis = getRedisClient();

// Export as default for convenience
export default redis;
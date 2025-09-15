/**
 * Authentication Service for Netflix-like Streaming Platform
 * 
 * WHY WE NEED AUTHENTICATION:
 * - Identify users so they can access their personal content
 * - Protect user data and prevent unauthorized access
 * - Track what users watch for personalized recommendations
 * - Ensure only registered users can use the platform
 * 
 * HOW JWT AUTHENTICATION WORKS:
 * 1. User logs in with email/password
 * 2. Server creates a JWT token containing user info
 * 3. Token is sent back to user's browser/app
 * 4. For each request, user sends token in headers
 * 5. Server verifies token to identify the user
 * 
 * JWT BENEFITS:
 * - Stateless: No need to store sessions in database
 * - Secure: Tokens are signed and can't be tampered with
 * - Fast: No database lookup needed to verify user
 * - Scalable: Works across multiple servers
 */

import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import Logger from '../utils/logger';
import { generateSecureToken } from '../utils/helpers';
import { setCache, getCache, deleteCache } from '../config/redis';
import { 
  AuthenticationError, 
  ValidationError, 
  AccountError,
  TokenError 
} from '../utils/errors';
import { JwtTokenPayload } from '../types/common.types';

/**
 * Authentication Service Class
 * 
 * WHY A CLASS:
 * - Groups related authentication functions together
 * - Easy to test and maintain
 * - Can be extended or replaced easily
 * - Follows object-oriented programming principles
 */
export class AuthService {
  private db: PrismaClient;

  // JWT Configuration
  // WHY THESE VALUES:
  // - ACCESS_TOKEN_SECRET: Used to sign and verify JWT tokens
  // - REFRESH_TOKEN_SECRET: Different secret for refresh tokens (more secure)
  // - ACCESS_TOKEN_EXPIRY: Short expiry for security (15 minutes)
  // - REFRESH_TOKEN_EXPIRY: Longer expiry so users don't have to login often (7 days)
  private readonly JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || 'access-secret-key';
  private readonly JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'refresh-secret-key';
  private readonly ACCESS_TOKEN_EXPIRY = '15m'; // 15 minutes
  private readonly REFRESH_TOKEN_EXPIRY = '7d';  // 7 days

  constructor(db: PrismaClient) {
    this.db = db;
  }

  /**
   * Register a new user
   * 
   * WHY WE DO THIS:
   * - Create new user account in database
   * - Hash password for security (never store plain passwords)
   * - Send email verification to confirm real email address
   * 
   * HOW IT WORKS:
   * 1. Check if email already exists (prevent duplicates)
   * 2. Hash the password using bcrypt
   * 3. Create user record in database
   * 4. Generate email verification token
   * 5. Return success (email sending would be separate)
   */
  async register(userData: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    dateOfBirth?: Date;
    country?: string;
  }) {
    try {
      Logger.info('Starting user registration', { 
        email: userData.email,
        category: 'auth_register' 
      });

      // STEP 1: Check if user already exists
      // WHY: Prevent duplicate accounts and give clear error message
      const existingUser = await this.db.user.findUnique({
        where: { email: userData.email }
      });

      if (existingUser) {
        throw new ValidationError(
          'An account with this email already exists',
          'email',
          userData.email
        );
      }

      // STEP 2: Hash the password
      // WHY HASH: Storing plain passwords is dangerous if database is compromised
      // BCRYPT: Industry standard for password hashing, very secure
      const saltRounds = 12; // Higher number = more secure but slower
      const hashedPassword = await bcrypt.hash(userData.password, saltRounds);

      // STEP 3: Generate email verification token
      // WHY: Ensure user owns the email address they registered with
      const emailVerifyToken = generateSecureToken();

      // STEP 4: Create user in database
      const user = await this.db.user.create({
        data: {
          email: userData.email,
          password: hashedPassword, // Store hashed password, never plain text
          firstName: userData.firstName,
          lastName: userData.lastName,
          emailVerifyToken: emailVerifyToken,
          emailVerified: false, // User must verify email before full access
          
          // Create basic user profile
          profile: {
            create: {
              dateOfBirth: userData.dateOfBirth,
              country: userData.country,
              language: 'en', // Default language
              // All other profile fields use defaults from schema
            }
          }
        },
        // Include profile in response
        include: {
          profile: true
        }
      });

      Logger.info('User registered successfully', {
        userId: user.id,
        email: user.email,
        category: 'auth_register'
      });

      // Return user data (without sensitive information)
      return {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        emailVerified: user.emailVerified,
        emailVerifyToken: emailVerifyToken, // Frontend will use this to send verification email
        createdAt: user.createdAt
      };

    } catch (error) {
      Logger.error('User registration failed', error, {
        email: userData.email,
        category: 'auth_register'
      });
      throw error;
    }
  }

  /**
   * Login user with email and password
   * 
   * WHY WE DO THIS:
   * - Verify user credentials (email + password)
   * - Create JWT tokens for authenticated requests
   * - Track login activity for security
   * 
   * HOW IT WORKS:
   * 1. Find user by email
   * 2. Compare password with stored hash
   * 3. Check account status (active, verified, etc.)
   * 4. Generate JWT access and refresh tokens
   * 5. Store refresh token in database and cache
   * 6. Return tokens and user info
   */
  async login(loginData: {
    email: string;
    password: string;
    deviceInfo?: {
      deviceName: string;
      deviceType: string;
      userAgent?: string;
    };
  }) {
    try {
      Logger.info('User login attempt', { 
        email: loginData.email,
        deviceType: loginData.deviceInfo?.deviceType,
        category: 'auth_login' 
      });

      // STEP 1: Find user by email
      const user = await this.db.user.findUnique({
        where: { email: loginData.email },
        include: {
          profile: true, // Include user profile data
        }
      });

      // Check if user exists
      if (!user) {
        Logger.security('Login attempt with non-existent email', {
          email: loginData.email,
          category: 'auth_security'
        });
        throw new AuthenticationError('Invalid email or password');
      }

      // STEP 2: Verify password
      // bcrypt.compare() safely compares plain password with hashed password
      const isPasswordValid = await bcrypt.compare(loginData.password, user.password);
      
      if (!isPasswordValid) {
        Logger.security('Login attempt with wrong password', {
          userId: user.id,
          email: user.email,
          category: 'auth_security'
        });
        throw new AuthenticationError('Invalid email or password');
      }

      // STEP 3: Check account status
      if (!user.isActive) {
        throw new AccountError('Account is deactivated', 'DEACTIVATED', user.id);
      }

      if (user.isSuspended) {
        throw new AccountError(
          `Account is suspended: ${user.suspendedReason || 'No reason provided'}`,
          'SUSPENDED',
          user.id
        );
      }

      // STEP 4: Create or update device record
      // WHY: Track which devices user logs in from for security
      let device = null;
      if (loginData.deviceInfo) {
        device = await this.db.device.upsert({
          where: {
            deviceId: `${user.id}-${loginData.deviceInfo.deviceName}` // Unique device ID
          },
          update: {
            lastActive: new Date(),
            userAgent: loginData.deviceInfo.userAgent,
            isActive: true
          },
          create: {
            deviceId: `${user.id}-${loginData.deviceInfo.deviceName}`,
            deviceName: loginData.deviceInfo.deviceName,
            deviceType: loginData.deviceInfo.deviceType as any,
            userAgent: loginData.deviceInfo.userAgent || '',
            userId: user.id,
            lastActive: new Date(),
            isActive: true
          }
        });
      }

      // STEP 5: Generate JWT tokens
      const tokens = await this.generateTokens(user, device?.id);

      // STEP 6: Create session record
      // WHY: Track active sessions for security and device management
      const session = await this.db.session.create({
        data: {
          userId: user.id,
          deviceId: device?.id || 'unknown',
          sessionToken: tokens.accessToken,
          refreshToken: tokens.refreshToken,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
          lastActive: new Date(),
          isActive: true
        }
      });

      // STEP 7: Cache user session for fast access
      const sessionKey = `session:${user.id}:${session.id}`;
      await setCache(sessionKey, {
        userId: user.id,
        email: user.email,
        role: user.role,
        sessionId: session.id,
        deviceId: device?.id
      }, 15 * 60); // Cache for 15 minutes

      Logger.info('User logged in successfully', {
        userId: user.id,
        email: user.email,
        deviceId: device?.id,
        sessionId: session.id,
        category: 'auth_login'
      });

      // Return login response (no sensitive data)
      return {
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.role,
          emailVerified: user.emailVerified,
          isActive: user.isActive,
          profile: user.profile
        },
        tokens: {
          accessToken: tokens.accessToken,
          refreshToken: tokens.refreshToken,
          expiresIn: 15 * 60 // 15 minutes in seconds
        },
        session: {
          id: session.id,
          deviceId: device?.id,
          deviceName: device?.deviceName
        }
      };

    } catch (error) {
      Logger.error('User login failed', error, {
        email: loginData.email,
        category: 'auth_login'
      });
      throw error;
    }
  }

  /**
   * Logout user
   * 
   * WHY WE DO THIS:
   * - Invalidate user session for security
   * - Clean up tokens and cache
   * - Track logout activity
   * 
   * HOW IT WORKS:
   * 1. Find and deactivate session
   * 2. Remove cached session data
   * 3. Optionally deactivate device
   * 4. Log the logout event
   */
  async logout(userId: string, sessionId?: string, deactivateDevice: boolean = false) {
    try {
      Logger.info('User logout', { 
        userId,
        sessionId,
        deactivateDevice,
        category: 'auth_logout' 
      });

      // STEP 1: Deactivate session in database
      if (sessionId) {
        await this.db.session.update({
          where: { id: sessionId },
          data: { 
            isActive: false,
            lastActive: new Date()
          }
        });

        // STEP 2: Remove session from cache
        const sessionKey = `session:${userId}:${sessionId}`;
        await deleteCache(sessionKey);
      } else {
        // If no specific session, deactivate all sessions for user
        await this.db.session.updateMany({
          where: { userId, isActive: true },
          data: { 
            isActive: false,
            lastActive: new Date()
          }
        });

        // Clear all cached sessions for user
        // Note: In production, you'd want a more efficient way to do this
      }

      // STEP 3: Optionally deactivate device
      if (deactivateDevice && sessionId) {
        const session = await this.db.session.findUnique({
          where: { id: sessionId }
        });

        if (session?.deviceId) {
          await this.db.device.update({
            where: { id: session.deviceId },
            data: { isActive: false }
          });
        }
      }

      Logger.info('User logged out successfully', {
        userId,
        sessionId,
        category: 'auth_logout'
      });

      return { success: true, message: 'Logged out successfully' };

    } catch (error) {
      Logger.error('Logout failed', error, {
        userId,
        sessionId,
        category: 'auth_logout'
      });
      throw error;
    }
  }

  /**
   * Refresh access token using refresh token
   * 
   * WHY WE DO THIS:
   * - Access tokens expire quickly for security
   * - Refresh tokens last longer so users don't have to login often
   * - This provides seamless user experience with good security
   * 
   * HOW IT WORKS:
   * 1. Verify refresh token is valid and not expired
   * 2. Find associated session in database
   * 3. Generate new access token
   * 4. Update session with new token
   * 5. Return new access token
   */
  async refreshToken(refreshToken: string) {
    try {
      Logger.debug('Token refresh attempt', { category: 'auth_refresh' });

      // STEP 1: Verify refresh token
      let payload: JwtTokenPayload;
      try {
        payload = jwt.verify(refreshToken, this.JWT_REFRESH_SECRET) as JwtTokenPayload;
      } catch (error) {
        throw new TokenError('Invalid or expired refresh token', 'refresh_token');
      }

      // STEP 2: Find session in database
      const session = await this.db.session.findFirst({
        where: {
          refreshToken: refreshToken,
          isActive: true,
          userId: payload.userId
        },
        include: {
          user: {
            include: {
              profile: true
            }
          }
        }
      });

      if (!session) {
        throw new TokenError('Session not found or expired', 'refresh_token');
      }

      // STEP 3: Check if session is still valid
      if (session.expiresAt < new Date()) {
        // Session expired, deactivate it
        await this.db.session.update({
          where: { id: session.id },
          data: { isActive: false }
        });
        throw new TokenError('Session expired, please login again', 'refresh_token');
      }

      // STEP 4: Generate new access token
      const newTokens = await this.generateTokens(session.user, session.deviceId);

      // STEP 5: Update session with new tokens
      await this.db.session.update({
        where: { id: session.id },
        data: {
          sessionToken: newTokens.accessToken,
          refreshToken: newTokens.refreshToken, // Also rotate refresh token for security
          lastActive: new Date()
        }
      });

      // STEP 6: Update cached session
      const sessionKey = `session:${session.userId}:${session.id}`;
      await setCache(sessionKey, {
        userId: session.user.id,
        email: session.user.email,
        role: session.user.role,
        sessionId: session.id,
        deviceId: session.deviceId
      }, 15 * 60);

      Logger.debug('Token refreshed successfully', {
        userId: session.userId,
        sessionId: session.id,
        category: 'auth_refresh'
      });

      return {
        accessToken: newTokens.accessToken,
        refreshToken: newTokens.refreshToken,
        expiresIn: 15 * 60, // 15 minutes
        user: {
          id: session.user.id,
          email: session.user.email,
          firstName: session.user.firstName,
          lastName: session.user.lastName,
          role: session.user.role,
          profile: session.user.profile
        }
      };

    } catch (error) {
      Logger.error('Token refresh failed', error, { category: 'auth_refresh' });
      throw error;
    }
  }

  /**
   * Generate JWT access and refresh tokens
   * 
   * WHY PRIVATE METHOD:
   * - Used internally by login and refresh functions
   * - Keeps token generation logic in one place
   * - Easier to maintain and update
   * 
   * WHAT'S IN THE TOKEN:
   * - userId: Identify the user
   * - email: User's email
   * - role: User's role (USER, ADMIN, etc.)
   * - deviceId: Which device they're using
   * - sessionId: Which session this token belongs to
   */
  private async generateTokens(user: any, deviceId?: string) {
    // Data to include in JWT token
    const payload: JwtTokenPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
      deviceId: deviceId,
      // Don't include sessionId in token as it's not created yet
    };

    // Generate access token (short expiry for security)
    const accessToken = jwt.sign(
      payload,
      this.JWT_ACCESS_SECRET,
      { 
        expiresIn: this.ACCESS_TOKEN_EXPIRY,
        issuer: 'netflix-clone', // Who issued this token
        audience: 'netflix-clone-users' // Who this token is for
      }
    );

    // Generate refresh token (longer expiry for convenience)
    const refreshToken = jwt.sign(
      payload,
      this.JWT_REFRESH_SECRET,
      { 
        expiresIn: this.REFRESH_TOKEN_EXPIRY,
        issuer: 'netflix-clone',
        audience: 'netflix-clone-users'
      }
    );

    return {
      accessToken,
      refreshToken
    };
  }

  /**
   * Verify JWT access token
   * 
   * WHY WE NEED THIS:
   * - Middleware uses this to check if requests are authenticated
   * - Decode token to get user information
   * - Ensure token hasn't been tampered with
   * 
   * HOW IT WORKS:
   * 1. Use JWT library to verify token signature
   * 2. Check if token is expired
   * 3. Return decoded user information
   * 4. Throw error if anything is wrong
   */
  async verifyAccessToken(token: string): Promise<JwtTokenPayload> {
    try {
      // jwt.verify() checks:
      // - Token signature is valid (hasn't been tampered with)
      // - Token hasn't expired
      // - Token was signed with our secret key
      const payload = jwt.verify(token, this.JWT_ACCESS_SECRET) as JwtTokenPayload;
      
      return payload;
    } catch (error) {
      // Different types of token errors
      if (error instanceof jwt.TokenExpiredError) {
        throw new TokenError('Access token expired', 'access_token');
      } else if (error instanceof jwt.JsonWebTokenError) {
        throw new TokenError('Invalid access token', 'access_token');
      } else {
        throw new TokenError('Token verification failed', 'access_token');
      }
    }
  }

  /**
   * Get user's active sessions
   * 
   * WHY USEFUL:
   * - Users can see which devices they're logged in on
   * - Security feature to detect unauthorized access
   * - Allow users to logout from specific devices
   */
  async getUserSessions(userId: string) {
    try {
      const sessions = await this.db.session.findMany({
        where: {
          userId,
          isActive: true
        },
        include: {
          device: true // Include device information
        },
        orderBy: {
          lastActive: 'desc' // Most recent first
        }
      });

      return sessions.map(session => ({
        id: session.id,
        deviceName: session.device?.deviceName || 'Unknown Device',
        deviceType: session.device?.deviceType || 'UNKNOWN',
        lastActive: session.lastActive,
        createdAt: session.createdAt,
        current: false // Frontend can mark current session
      }));

    } catch (error) {
      Logger.error('Failed to get user sessions', error, {
        userId,
        category: 'auth_sessions'
      });
      throw error;
    }
  }

  /**
   * Logout from specific session
   * 
   * WHY USEFUL:
   * - User can logout from devices they're not using
   * - Security feature if device is lost/stolen
   * - Better control over active sessions
   */
  async logoutFromSession(userId: string, sessionId: string) {
    try {
      // Verify session belongs to user
      const session = await this.db.session.findFirst({
        where: {
          id: sessionId,
          userId: userId,
          isActive: true
        }
      });

      if (!session) {
        throw new ValidationError('Session not found or already inactive');
      }

      // Deactivate the session
      await this.logout(userId, sessionId);

      return { success: true, message: 'Logged out from device successfully' };

    } catch (error) {
      Logger.error('Failed to logout from session', error, {
        userId,
        sessionId,
        category: 'auth_sessions'
      });
      throw error;
    }
  }
}
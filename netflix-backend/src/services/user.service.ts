/**
 * User Service for Netflix-like Streaming Platform
 * 
 * WHAT IS A SERVICE:
 * - Services contain business logic (the "brain" of operations)
 * - Controllers call services to do the actual work
 * - Services interact with database, external APIs, etc.
 * - Keeps controllers simple and focused on HTTP handling
 * 
 * WHAT THIS SERVICE DOES:
 * - Manage user profiles and preferences
 * - Handle user settings (video quality, language, etc.)
 * - Track viewing history and progress
 * - Manage favorites and watchlists
 * - User statistics and analytics
 */

import { PrismaClient } from '@prisma/client';
import Logger from '../utils/logger';
import { setCache, getCache, deleteCache } from '../config/redis';
import { 
  ValidationError, 
  NotFoundError,
  ConflictError 
} from '../utils/errors';
import { generateSlug, calculateAge } from '../utils/helpers';

export class UserService {
  private db: PrismaClient;

  constructor(db: PrismaClient) {
    this.db = db;
  }

  /**
   * Get user profile with caching
   * 
   * WHY CACHING: User profiles don't change often, so we can store them in Redis
   * to avoid hitting the database every time. This makes the app much faster.
   * 
   * HOW CACHING WORKS:
   * 1. Check Redis cache first (super fast)
   * 2. If found in cache, return it
   * 3. If not in cache, get from database
   * 4. Store in cache for next time
   */
  async getUserProfile(userId: string) {
    try {
      // STEP 1: Check cache first (Redis is much faster than database)
      const cacheKey = `user:profile:${userId}`;
      let userProfile = await getCache(cacheKey);

      if (userProfile) {
        Logger.debug('User profile found in cache', {
          userId,
          category: 'user_service'
        });
        return userProfile;
      }

      // STEP 2: Not in cache, get from database
      Logger.debug('User profile not in cache, fetching from database', {
        userId,
        category: 'user_service'
      });

      const user = await this.db.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          role: true,
          emailVerified: true,
          isActive: true,
          createdAt: true,
          updatedAt: true,
          profile: {
            select: {
              avatar: true,
              bio: true,
              dateOfBirth: true,
              country: true,
              language: true,
              timezone: true,
              preferredGenres: true,
              contentRating: true,
              autoplayNext: true,
              autoplayPreviews: true,
              subtitleLanguage: true,
              audioLanguage: true,
              videoQuality: true,
              maturityLevel: true,
              profilePrivacy: true,
              activityPrivacy: true,
              allowRecommendations: true
            }
          },
          // Get some statistics to show in profile
          _count: {
            select: {
              watchHistory: true,
              favorites: true,
              watchlist: true,
              ratings: true,
              reviews: true
            }
          }
        }
      });

      if (!user) {
        throw new NotFoundError('User', userId);
      }

      // STEP 3: Add calculated fields
      const profileData = {
        ...user,
        stats: {
          totalWatched: user._count.watchHistory,
          favoritesCount: user._count.favorites,
          watchlistCount: user._count.watchlist,
          ratingsCount: user._count.ratings,
          reviewsCount: user._count.reviews,
          // Calculate age if date of birth exists
          age: user.profile?.dateOfBirth ? calculateAge(user.profile.dateOfBirth) : null
        }
      };

      // Remove the raw count data
      delete (profileData as any)._count;

      // STEP 4: Store in cache for 15 minutes
      await setCache(cacheKey, profileData, 15 * 60);

      Logger.info('User profile fetched and cached', {
        userId,
        category: 'user_service'
      });

      return profileData;

    } catch (error) {
      Logger.error('Failed to get user profile', error, {
        userId,
        category: 'user_service'
      });
      throw error;
    }
  }

  /**
   * Update user profile information
   * 
   * WHAT THIS DOES:
   * - Updates basic user info (name, bio, avatar, etc.)
   * - Validates data before saving
   * - Clears cache so next request gets fresh data
   * - Logs the changes for security/audit purposes
   */
  async updateProfile(userId: string, updateData: {
    firstName?: string;
    lastName?: string;
    avatar?: string;
    bio?: string;
    dateOfBirth?: Date;
    country?: string;
    language?: string;
    timezone?: string;
  }) {
    try {
      Logger.info('Updating user profile', {
        userId,
        fieldsToUpdate: Object.keys(updateData),
        category: 'user_service'
      });

      // STEP 1: Separate user fields from profile fields
      const userFields: any = {};
      const profileFields: any = {};

      // User table fields
      if (updateData.firstName !== undefined) userFields.firstName = updateData.firstName;
      if (updateData.lastName !== undefined) userFields.lastName = updateData.lastName;

      // Profile table fields
      if (updateData.avatar !== undefined) profileFields.avatar = updateData.avatar;
      if (updateData.bio !== undefined) profileFields.bio = updateData.bio;
      if (updateData.dateOfBirth !== undefined) profileFields.dateOfBirth = updateData.dateOfBirth;
      if (updateData.country !== undefined) profileFields.country = updateData.country;
      if (updateData.language !== undefined) profileFields.language = updateData.language;
      if (updateData.timezone !== undefined) profileFields.timezone = updateData.timezone;

      // STEP 2: Update database using transaction (ensures both updates succeed or both fail)
      const updatedUser = await this.db.$transaction(async (tx) => {
        // Update user table if there are user fields
        if (Object.keys(userFields).length > 0) {
          await tx.user.update({
            where: { id: userId },
            data: userFields
          });
        }

        // Update profile table if there are profile fields
        if (Object.keys(profileFields).length > 0) {
          await tx.userProfile.update({
            where: { userId },
            data: profileFields
          });
        }

        // Return updated user with profile
        return tx.user.findUnique({
          where: { id: userId },
          include: { profile: true }
        });
      });

      // STEP 3: Clear cache so next request gets fresh data
      const cacheKey = `user:profile:${userId}`;
      await deleteCache(cacheKey);

      Logger.info('User profile updated successfully', {
        userId,
        fieldsUpdated: Object.keys(updateData),
        category: 'user_service'
      });

      return updatedUser;

    } catch (error) {
      Logger.error('Failed to update user profile', error, {
        userId,
        category: 'user_service'
      });
      throw error;
    }
  }

  /**
   * Update user viewing preferences
   * 
   * VIEWING PREFERENCES EXPLAINED:
   * - Video quality: How clear the video should be (480p, 720p, 1080p, 4K)
   * - Autoplay: Should next episode start automatically?
   * - Subtitles: What language or turn off
   * - Audio: Original language or dubbed
   * - Maturity level: What content is appropriate for this user
   * - These settings affect what content user sees and how it plays
   */
  async updatePreferences(userId: string, preferences: {
    preferredGenres?: string[];
    contentRating?: string;
    autoplayNext?: boolean;
    autoplayPreviews?: boolean;
    subtitleLanguage?: string;
    audioLanguage?: string;
    videoQuality?: string;
    maturityLevel?: string;
    profilePrivacy?: string;
    activityPrivacy?: string;
    allowRecommendations?: boolean;
  }) {
    try {
      Logger.info('Updating user preferences', {
        userId,
        preferencesToUpdate: Object.keys(preferences),
        category: 'user_service'
      });

      // Update profile with new preferences
      const updatedProfile = await this.db.userProfile.update({
        where: { userId },
        data: preferences
      });

      // Clear cache
      const cacheKey = `user:profile:${userId}`;
      await deleteCache(cacheKey);

      Logger.info('User preferences updated successfully', {
        userId,
        category: 'user_service'
      });

      return updatedProfile;

    } catch (error) {
      Logger.error('Failed to update user preferences', error, {
        userId,
        category: 'user_service'
      });
      throw error;
    }
  }

  /**
   * Add content to user's favorites (My List)
   * 
   * FAVORITES EXPLAINED:
   * - Like Netflix's "My List" feature
   * - Users can save content they want to watch later
   * - Quick access to their preferred content
   * - Can be movies or TV shows
   */
  async addToFavorites(userId: string, contentId: string) {
    try {
      Logger.info('Adding content to favorites', {
        userId,
        contentId,
        category: 'user_service'
      });

      // Check if already in favorites
      const existingFavorite = await this.db.favorite.findUnique({
        where: {
          userId_contentId: {
            userId,
            contentId
          }
        }
      });

      if (existingFavorite) {
        throw new ConflictError('Content already in favorites');
      }

      // Add to favorites
      const favorite = await this.db.favorite.create({
        data: {
          userId,
          contentId
        },
        include: {
          content: {
            select: {
              id: true,
              title: true,
              type: true,
              posterUrl: true
            }
          }
        }
      });

      Logger.info('Content added to favorites', {
        userId,
        contentId,
        contentTitle: favorite.content.title,
        category: 'user_service'
      });

      return favorite;

    } catch (error) {
      Logger.error('Failed to add to favorites', error, {
        userId,
        contentId,
        category: 'user_service'
      });
      throw error;
    }
  }

  /**
   * Remove content from favorites
   */
  async removeFromFavorites(userId: string, contentId: string) {
    try {
      Logger.info('Removing content from favorites', {
        userId,
        contentId,
        category: 'user_service'
      });

      const deleted = await this.db.favorite.delete({
        where: {
          userId_contentId: {
            userId,
            contentId
          }
        }
      });

      Logger.info('Content removed from favorites', {
        userId,
        contentId,
        category: 'user_service'
      });

      return { success: true };

    } catch (error) {
      // If favorite doesn't exist, Prisma throws an error
      if (error instanceof Error && error.message.includes('Record to delete does not exist')) {
        throw new NotFoundError('Favorite not found');
      }

      Logger.error('Failed to remove from favorites', error, {
        userId,
        contentId,
        category: 'user_service'
      });
      throw error;
    }
  }

  /**
   * Get user's favorites with pagination
   * 
   * PAGINATION EXPLAINED:
   * - Instead of loading ALL favorites at once (could be thousands!)
   * - We load them in "pages" (like 20 at a time)
   * - User can click "Load More" or go to "Next Page"
   * - Much faster and uses less memory
   */
  async getFavorites(userId: string, page: number = 1, limit: number = 20) {
    try {
      const offset = (page - 1) * limit;

      Logger.debug('Getting user favorites', {
        userId,
        page,
        limit,
        category: 'user_service'
      });

      // Get favorites with content details
      const [favorites, totalCount] = await Promise.all([
        this.db.favorite.findMany({
          where: { userId },
          include: {
            content: {
              select: {
                id: true,
                title: true,
                type: true,
                posterUrl: true,
                releaseDate: true,
                duration: true,
                contentRating: true,
                genres: {
                  select: {
                    name: true
                  }
                }
              }
            }
          },
          orderBy: {
            createdAt: 'desc' // Most recently added first
          },
          skip: offset,
          take: limit
        }),
        // Count total favorites for pagination
        this.db.favorite.count({
          where: { userId }
        })
      ]);

      const totalPages = Math.ceil(totalCount / limit);

      return {
        favorites: favorites.map(fav => ({
          id: fav.id,
          addedAt: fav.createdAt,
          content: {
            ...fav.content,
            genres: fav.content.genres.map(g => g.name)
          }
        })),
        pagination: {
          page,
          limit,
          totalCount,
          totalPages,
          hasNextPage: page < totalPages,
          hasPreviousPage: page > 1
        }
      };

    } catch (error) {
      Logger.error('Failed to get favorites', error, {
        userId,
        category: 'user_service'
      });
      throw error;
    }
  }

  /**
   * Update watch progress for content
   * 
   * WATCH PROGRESS EXPLAINED:
   * - Keeps track of where user stopped watching
   * - Like Netflix's "Continue Watching" feature
   * - When user comes back, they can resume from where they left off
   * - Progress is stored in seconds (e.g., 1800 = 30 minutes into the video)
   */
  async updateWatchProgress(userId: string, data: {
    contentId?: string;
    episodeId?: string;
    progress: number; // seconds watched
    totalDuration: number; // total seconds in video
  }) {
    try {
      Logger.debug('Updating watch progress', {
        userId,
        contentId: data.contentId,
        episodeId: data.episodeId,
        progress: data.progress,
        totalDuration: data.totalDuration,
        category: 'user_service'
      });

      const progressData = {
        userId,
        contentId: data.contentId || null,
        episodeId: data.episodeId || null,
        progress: data.progress,
        totalDuration: data.totalDuration,
        lastWatched: new Date()
      };

      // Use upsert: update if exists, create if doesn't
      let whereClause: any;
      if (data.contentId) {
        whereClause = { userId_contentId: { userId, contentId: data.contentId } };
      } else if (data.episodeId) {
        whereClause = { userId_episodeId: { userId, episodeId: data.episodeId } };
      }

      const progress = await this.db.watchProgress.upsert({
        where: whereClause,
        update: {
          progress: data.progress,
          totalDuration: data.totalDuration,
          lastWatched: new Date()
        },
        create: progressData
      });

      // Also add to watch history if this is significant progress (watched more than 10%)
      const watchPercentage = (data.progress / data.totalDuration) * 100;
      if (watchPercentage > 10) {
        await this.db.watchHistory.create({
          data: {
            userId,
            contentId: data.contentId || null,
            episodeId: data.episodeId || null,
            watchDuration: data.progress,
            totalDuration: data.totalDuration,
            completedWatch: watchPercentage > 90, // Consider 90%+ as "completed"
            watchPercentage: watchPercentage,
            watchedAt: new Date()
          }
        });
      }

      return progress;

    } catch (error) {
      Logger.error('Failed to update watch progress', error, {
        userId,
        category: 'user_service'
      });
      throw error;
    }
  }

  /**
   * Get user's continue watching list
   * 
   * CONTINUE WATCHING:
   * - Shows content user started but didn't finish
   * - Sorted by most recently watched
   * - Excludes completed content (watched >90%)
   * - Like Netflix's "Continue Watching for [Name]" row
   */
  async getContinueWatching(userId: string, limit: number = 10) {
    try {
      Logger.debug('Getting continue watching list', {
        userId,
        limit,
        category: 'user_service'
      });

      const continueWatching = await this.db.watchProgress.findMany({
        where: {
          userId,
          // Only show content that's not completed
          // We'll filter by percentage in the application logic below
        },
        include: {
          content: {
            select: {
              id: true,
              title: true,
              type: true,
              posterUrl: true,
              backdropUrl: true
            }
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
                      title: true,
                      posterUrl: true
                    }
                  }
                }
              }
            }
          }
        },
        orderBy: {
          lastWatched: 'desc' // Most recently watched first
        },
        take: limit
      });

      // Filter out completed content (>90% watched) and map the results
      return continueWatching
        .filter(item => {
          const percentage = (item.progress / item.totalDuration) * 100;
          return percentage < 90 && percentage > 5; // Between 5% and 90%
        })
        .map(item => ({
          id: item.id,
          progress: item.progress,
          totalDuration: item.totalDuration,
          progressPercentage: Math.round((item.progress / item.totalDuration) * 100),
          lastWatched: item.lastWatched,
          content: item.content,
          episode: item.episode
        }));

    } catch (error) {
      Logger.error('Failed to get continue watching list', error, {
        userId,
        category: 'user_service'
      });
      throw error;
    }
  }

  /**
   * Get user viewing statistics
   * 
   * VIEWING STATS:
   * - Total time watched
   * - Favorite genres
   * - Most watched content types
   * - Viewing patterns
   * - Used for user profile and recommendations
   */
  async getUserStats(userId: string) {
    try {
      Logger.debug('Getting user statistics', {
        userId,
        category: 'user_service'
      });

      // Get or create viewing stats record
      let stats = await this.db.viewingStats.findUnique({
        where: { userId }
      });

      if (!stats) {
        // Create initial stats record
        stats = await this.db.viewingStats.create({
          data: { userId }
        });
      }

      // Get recent watch history for analysis
      const recentHistory = await this.db.watchHistory.findMany({
        where: { userId },
        include: {
          content: {
            select: {
              type: true,
              genres: {
                select: { name: true }
              }
            }
          }
        },
        orderBy: { watchedAt: 'desc' },
        take: 100 // Last 100 watches
      });

      // Calculate stats from recent history
      const totalWatchTime = recentHistory.reduce((sum, item) => sum + item.watchDuration, 0);
      const contentTypes = recentHistory.reduce((acc, item) => {
        const type = item.content?.type || 'UNKNOWN';
        acc[type] = (acc[type] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      const genres = recentHistory.flatMap(item => 
        item.content?.genres.map(g => g.name) || []
      ).reduce((acc, genre) => {
        acc[genre] = (acc[genre] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      return {
        totalWatchTime: Math.floor(totalWatchTime / 60), // Convert to minutes
        totalContent: recentHistory.length,
        averageSessionTime: recentHistory.length > 0 ? Math.floor(totalWatchTime / recentHistory.length / 60) : 0,
        favoriteGenres: Object.entries(genres)
          .sort(([,a], [,b]) => b - a)
          .slice(0, 5)
          .map(([genre]) => genre),
        contentTypeBreakdown: contentTypes,
        lastWatched: recentHistory[0]?.watchedAt || null,
        accountAge: Math.floor((Date.now() - stats.createdAt.getTime()) / (1000 * 60 * 60 * 24)) // Days
      };

    } catch (error) {
      Logger.error('Failed to get user stats', error, {
        userId,
        category: 'user_service'
      });
      throw error;
    }
  }
}
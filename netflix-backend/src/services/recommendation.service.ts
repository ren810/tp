/**
 * Recommendation Service for Netflix-like Streaming Platform
 * 
 * WHAT IS A RECOMMENDATION SYSTEM:
 * - AI-powered system that suggests content to users
 * - Uses machine learning algorithms to predict user preferences
 * - Combines multiple approaches for better accuracy
 * - Learns from user behavior and improves over time
 * 
 * RECOMMENDATION ALGORITHMS USED:
 * 1. Content-Based Filtering: Recommends similar content to what user liked
 * 2. Collaborative Filtering: Recommends based on similar users' preferences
 * 3. Hybrid Approach: Combines both methods for better results
 * 4. Trending Boost: Adds weight to popular/trending content
 * 5. Diversity Algorithm: Prevents filter bubbles and ensures variety
 * 
 * HOW IT WORKS:
 * - Analyzes user's viewing history and ratings
 * - Finds patterns in user preferences
 * - Compares with similar users and content
 * - Generates personalized recommendations
 * - Continuously learns and improves from feedback
 */

import { PrismaClient } from '@prisma/client';
import Logger from '../utils/logger';
import { setCache, getCache, deleteCache } from '../config/redis';
import { 
  ValidationError, 
  NotFoundError 
} from '../utils/errors';
import { 
  calculateJaccardSimilarity, 
  calculateCosineSimilarity,
  shuffleArray 
} from '../utils/helpers';

export class RecommendationService {
  private db: PrismaClient;

  constructor(db: PrismaClient) {
    this.db = db;
  }

  /**
   * Generate personalized recommendations for a user
   * 
   * RECOMMENDATION ENGINE STEPS:
   * 1. Get user's viewing history and preferences
   * 2. Find similar users (collaborative filtering)
   * 3. Find similar content (content-based filtering)
   * 4. Calculate recommendation scores
   * 5. Add trending boost and diversity
   * 6. Return top recommendations
   */
  async getPersonalizedRecommendations(params: {
    userId: string;
    limit?: number;
    contentTypes?: string[];
    excludeWatched?: boolean;
    includeGenres?: string[];
    excludeGenres?: string[];
    minRating?: number;
    diversityWeight?: number;
  }) {
    try {
      const {
        userId,
        limit = 20,
        contentTypes,
        excludeWatched = true,
        includeGenres,
        excludeGenres,
        minRating = 0,
        diversityWeight = 0.3
      } = params;

      Logger.debug('Generating personalized recommendations', {
        userId,
        limit,
        contentTypes,
        excludeWatched,
        category: 'recommendation_service'
      });

      // Check cache first
      const cacheKey = `recommendations:${userId}:${JSON.stringify(params)}`;
      let recommendations = await getCache(cacheKey);

      if (!recommendations) {
        // STEP 1: Get user profile and preferences
        const userProfile = await this.getUserProfile(userId);
        if (!userProfile) {
          throw new NotFoundError('User profile', userId);
        }

        // STEP 2: Get user's interaction history
        const userHistory = await this.getUserInteractionHistory(userId);

        // STEP 3: Generate recommendations using hybrid approach
        const [
          contentBasedRecs,
          collaborativeRecs,
          trendingRecs
        ] = await Promise.all([
          this.getContentBasedRecommendations(userProfile, userHistory, limit),
          this.getCollaborativeRecommendations(userProfile, userHistory, limit),
          this.getTrendingRecommendations(userProfile, Math.floor(limit * 0.3))
        ]);

        // STEP 4: Combine and score recommendations
        const combinedRecs = this.combineRecommendations([
          { recommendations: contentBasedRecs, weight: 0.4 },
          { recommendations: collaborativeRecs, weight: 0.4 },
          { recommendations: trendingRecs, weight: 0.2 }
        ]);

        // STEP 5: Apply filters
        let filteredRecs = await this.applyFilters(combinedRecs, {
          userId,
          contentTypes,
          excludeWatched,
          includeGenres,
          excludeGenres,
          minRating
        });

        // STEP 6: Apply diversity algorithm
        if (diversityWeight > 0) {
          filteredRecs = this.applyDiversityAlgorithm(filteredRecs, diversityWeight);
        }

        // STEP 7: Take top recommendations
        recommendations = filteredRecs.slice(0, limit);

        // Cache for 2 hours
        await setCache(cacheKey, recommendations, 2 * 60 * 60);

        Logger.info('Personalized recommendations generated', {
          userId,
          recommendationCount: recommendations.length,
          sources: {
            contentBased: contentBasedRecs.length,
            collaborative: collaborativeRecs.length,
            trending: trendingRecs.length
          },
          category: 'recommendation_service'
        });
      }

      return recommendations;

    } catch (error) {
      Logger.error('Failed to generate personalized recommendations', error, {
        userId: params.userId,
        category: 'recommendation_service'
      });
      throw error;
    }
  }

  /**
   * Content-Based Filtering
   * 
   * ALGORITHM EXPLANATION:
   * - Analyzes content features (genre, cast, director, etc.)
   * - Finds content similar to what user has liked
   * - Uses similarity metrics (Jaccard, Cosine) to score
   * - Recommends highly similar content
   */
  private async getContentBasedRecommendations(
    userProfile: any,
    userHistory: any,
    limit: number
  ): Promise<any[]> {
    try {
      Logger.debug('Generating content-based recommendations', {
        userId: userProfile.userId,
        historyCount: userHistory.watchHistory.length,
        category: 'recommendation_service'
      });

      // Get content user has liked (rated 4+ or watched >70%)
      const likedContent = [
        ...userHistory.highRatings.map((r: any) => r.content),
        ...userHistory.completedWatches.map((w: any) => w.content)
      ];

      if (likedContent.length === 0) {
        // Fallback to user's preferred genres
        return this.getGenreBasedRecommendations(userProfile.preferredGenres, limit);
      }

      // Extract features from liked content
      const userFeatures = this.extractContentFeatures(likedContent);

      // Get candidate content (excluding what user has already interacted with)
      const candidates = await this.getCandidateContent({
        excludeContentIds: userHistory.watchedContentIds,
        limit: limit * 3 // Get more candidates for better scoring
      });

      // Score each candidate based on similarity to user's preferences
      const scoredCandidates = candidates.map(content => {
        const contentFeatures = this.extractContentFeatures([content]);
        const similarity = this.calculateFeatureSimilarity(userFeatures, contentFeatures);
        
        return {
          ...content,
          recommendationScore: similarity,
          recommendationReason: 'Similar to content you liked',
          recommendationSource: 'content-based'
        };
      });

      // Sort by score and return top results
      return scoredCandidates
        .sort((a, b) => b.recommendationScore - a.recommendationScore)
        .slice(0, limit);

    } catch (error) {
      Logger.error('Content-based filtering failed', error, {
        userId: userProfile.userId,
        category: 'recommendation_service'
      });
      return [];
    }
  }

  /**
   * Collaborative Filtering
   * 
   * ALGORITHM EXPLANATION:
   * - Finds users with similar viewing patterns
   * - Analyzes what similar users have liked
   * - Recommends content liked by similar users
   * - "Users who liked X also liked Y" approach
   */
  private async getCollaborativeRecommendations(
    userProfile: any,
    userHistory: any,
    limit: number
  ): Promise<any[]> {
    try {
      Logger.debug('Generating collaborative filtering recommendations', {
        userId: userProfile.userId,
        category: 'recommendation_service'
      });

      // Find similar users based on viewing history and ratings
      const similarUsers = await this.findSimilarUsers(userProfile.userId, userHistory);

      if (similarUsers.length === 0) {
        Logger.debug('No similar users found, falling back to popular content', {
          userId: userProfile.userId,
          category: 'recommendation_service'
        });
        return this.getPopularContentRecommendations(limit);
      }

      // Get content liked by similar users
      const similarUsersContent = await this.getContentLikedBySimilarUsers(
        similarUsers,
        userHistory.watchedContentIds
      );

      // Score content based on how many similar users liked it and their similarity scores
      const scoredContent = similarUsersContent.map(item => {
        const score = item.similarUsers.reduce((sum: number, user: any) => {
          return sum + (user.similarityScore * (item.avgRating / 5));
        }, 0) / item.similarUsers.length;

        return {
          ...item.content,
          recommendationScore: score,
          recommendationReason: `${item.similarUsers.length} similar users liked this`,
          recommendationSource: 'collaborative',
          similarUsersCount: item.similarUsers.length
        };
      });

      return scoredContent
        .sort((a, b) => b.recommendationScore - a.recommendationScore)
        .slice(0, limit);

    } catch (error) {
      Logger.error('Collaborative filtering failed', error, {
        userId: userProfile.userId,
        category: 'recommendation_service'
      });
      return [];
    }
  }

  /**
   * Trending Recommendations
   * 
   * ALGORITHM EXPLANATION:
   * - Gets currently trending/popular content
   * - Filters based on user preferences
   * - Adds to recommendations to ensure discovery
   * - Prevents user from missing popular content
   */
  private async getTrendingRecommendations(
    userProfile: any,
    limit: number
  ): Promise<any[]> {
    try {
      Logger.debug('Getting trending recommendations', {
        userId: userProfile.userId,
        limit,
        category: 'recommendation_service'
      });

      // Get trending content from last 7 days
      const trendingContent = await this.db.content.findMany({
        where: {
          isActive: true,
          // Add trending criteria here (view count, recent ratings, etc.)
        },
        include: {
          genres: true,
          _count: {
            select: {
              watchHistory: true,
              ratings: true,
              favorites: true
            }
          }
        },
        orderBy: {
          createdAt: 'desc' // Fallback to recent content
        },
        take: limit * 2
      });

      // Filter based on user preferences
      const filteredTrending = trendingContent.filter(content => {
        // Check if content matches user's preferred genres
        const contentGenres = content.genres.map(g => g.name);
        const hasPreferredGenre = userProfile.preferredGenres?.some((genre: string) => 
          contentGenres.includes(genre)
        ) || true; // Include all if no preferences

        // Check content rating
        const contentRatingOrder = ['GENERAL', 'PARENTAL', 'PARENTAL_13', 'RESTRICTED', 'MATURE'];
        const userMaxRating = userProfile.contentRating || 'MATURE';
        const isAppropriate = contentRatingOrder.indexOf(content.contentRating || 'GENERAL') <= 
          contentRatingOrder.indexOf(userMaxRating);

        return hasPreferredGenre && isAppropriate;
      });

      // Calculate trending scores
      const scoredTrending = filteredTrending.map(content => {
        const viewCount = content._count.watchHistory;
        const ratingCount = content._count.ratings;
        const favoriteCount = content._count.favorites;

        // Simple trending score calculation
        const trendingScore = (viewCount * 1) + (ratingCount * 2) + (favoriteCount * 3);

        return {
          ...content,
          recommendationScore: trendingScore,
          recommendationReason: 'Currently trending',
          recommendationSource: 'trending',
          metrics: {
            views: viewCount,
            ratings: ratingCount,
            favorites: favoriteCount
          }
        };
      });

      return scoredTrending
        .sort((a, b) => b.recommendationScore - a.recommendationScore)
        .slice(0, limit);

    } catch (error) {
      Logger.error('Trending recommendations failed', error, {
        userId: userProfile.userId,
        category: 'recommendation_service'
      });
      return [];
    }
  }

  /**
   * Get user's interaction history for recommendations
   */
  private async getUserInteractionHistory(userId: string) {
    const [watchHistory, ratings, favorites] = await Promise.all([
      // Get recent watch history
      this.db.watchHistory.findMany({
        where: { 
          userId,
          watchPercentage: { gte: 30 } // Only content watched significantly
        },
        include: {
          content: {
            include: {
              genres: true,
              cast: {
                include: { person: true },
                take: 5
              }
            }
          }
        },
        orderBy: { watchedAt: 'desc' },
        take: 100
      }),

      // Get user ratings
      this.db.rating.findMany({
        where: { userId },
        include: {
          content: {
            include: {
              genres: true,
              cast: {
                include: { person: true },
                take: 5
              }
            }
          }
        },
        orderBy: { createdAt: 'desc' },
        take: 50
      }),

      // Get favorites
      this.db.favorite.findMany({
        where: { userId },
        include: {
          content: {
            include: {
              genres: true,
              cast: {
                include: { person: true },
                take: 5
              }
            }
          }
        },
        orderBy: { createdAt: 'desc' },
        take: 50
      })
    ]);

    // Process the data
    const watchedContentIds = new Set([
      ...watchHistory.map(w => w.contentId),
      ...ratings.map(r => r.contentId),
      ...favorites.map(f => f.contentId)
    ].filter(Boolean));

    const highRatings = ratings.filter(r => r.rating >= 4);
    const completedWatches = watchHistory.filter(w => w.watchPercentage >= 90);

    return {
      watchHistory,
      ratings,
      favorites,
      watchedContentIds: Array.from(watchedContentIds),
      highRatings,
      completedWatches
    };
  }

  /**
   * Get user profile with preferences
   */
  private async getUserProfile(userId: string) {
    const userProfile = await this.db.userProfile.findUnique({
      where: { userId },
      select: {
        userId: true,
        preferredGenres: true,
        contentRating: true,
        language: true,
        maturityLevel: true,
        allowRecommendations: true
      }
    });

    return userProfile;
  }

  /**
   * Extract features from content for similarity calculation
   */
  private extractContentFeatures(content: any[]) {
    const features = {
      genres: new Set<string>(),
      actors: new Set<string>(),
      directors: new Set<string>(),
      types: new Set<string>(),
      years: new Set<number>()
    };

    content.forEach(item => {
      // Add genres
      if (item.genres) {
        item.genres.forEach((genre: any) => {
          features.genres.add(genre.name);
        });
      }

      // Add cast
      if (item.cast) {
        item.cast.forEach((castMember: any) => {
          features.actors.add(castMember.person.name);
        });
      }

      // Add type
      if (item.type) {
        features.types.add(item.type);
      }

      // Add year
      if (item.productionYear) {
        features.years.add(item.productionYear);
      }
    });

    return {
      genres: Array.from(features.genres),
      actors: Array.from(features.actors),
      directors: Array.from(features.directors),
      types: Array.from(features.types),
      years: Array.from(features.years)
    };
  }

  /**
   * Calculate similarity between user features and content features
   */
  private calculateFeatureSimilarity(userFeatures: any, contentFeatures: any): number {
    let totalSimilarity = 0;
    let featureCount = 0;

    // Genre similarity (most important)
    if (userFeatures.genres.length > 0 && contentFeatures.genres.length > 0) {
      const genreSimilarity = calculateJaccardSimilarity(userFeatures.genres, contentFeatures.genres);
      totalSimilarity += genreSimilarity * 0.4;
      featureCount += 0.4;
    }

    // Actor similarity
    if (userFeatures.actors.length > 0 && contentFeatures.actors.length > 0) {
      const actorSimilarity = calculateJaccardSimilarity(userFeatures.actors, contentFeatures.actors);
      totalSimilarity += actorSimilarity * 0.3;
      featureCount += 0.3;
    }

    // Type similarity
    if (userFeatures.types.length > 0 && contentFeatures.types.length > 0) {
      const typeSimilarity = calculateJaccardSimilarity(userFeatures.types, contentFeatures.types);
      totalSimilarity += typeSimilarity * 0.2;
      featureCount += 0.2;
    }

    // Year similarity (less important)
    if (userFeatures.years.length > 0 && contentFeatures.years.length > 0) {
      const yearSimilarity = this.calculateYearSimilarity(userFeatures.years, contentFeatures.years);
      totalSimilarity += yearSimilarity * 0.1;
      featureCount += 0.1;
    }

    return featureCount > 0 ? totalSimilarity / featureCount : 0;
  }

  /**
   * Calculate year similarity (how close the years are)
   */
  private calculateYearSimilarity(userYears: number[], contentYears: number[]): number {
    const avgUserYear = userYears.reduce((sum, year) => sum + year, 0) / userYears.length;
    const avgContentYear = contentYears.reduce((sum, year) => sum + year, 0) / contentYears.length;
    
    // Similarity decreases as year difference increases
    const yearDiff = Math.abs(avgUserYear - avgContentYear);
    return Math.max(0, 1 - (yearDiff / 20)); // 20 year difference = 0 similarity
  }

  /**
   * Find users similar to the current user
   */
  private async findSimilarUsers(userId: string, userHistory: any): Promise<any[]> {
    // This is a simplified version - in production, you'd use more sophisticated algorithms
    // like matrix factorization, deep learning, etc.

    const userGenres = new Set(
      userHistory.highRatings.flatMap((r: any) => r.content.genres?.map((g: any) => g.name) || [])
    );

    const similarUsers = await this.db.user.findMany({
      where: {
        id: { not: userId },
        ratings: {
          some: {
            rating: { gte: 4 },
            content: {
              genres: {
                some: {
                  name: { in: Array.from(userGenres) }
                }
              }
            }
          }
        }
      },
      include: {
        ratings: {
          where: { rating: { gte: 4 } },
          include: {
            content: {
              include: { genres: true }
            }
          }
        }
      },
      take: 50
    });

    // Calculate similarity scores
    return similarUsers.map(user => {
      const userLikedGenres = new Set(
        user.ratings.flatMap(r => r.content.genres?.map(g => g.name) || [])
      );

      const similarity = calculateJaccardSimilarity(
        Array.from(userGenres),
        Array.from(userLikedGenres)
      );

      return {
        userId: user.id,
        similarityScore: similarity,
        commonGenres: Array.from(userGenres).filter(g => userLikedGenres.has(g))
      };
    })
    .filter(user => user.similarityScore > 0.1) // Only users with some similarity
    .sort((a, b) => b.similarityScore - a.similarityScore)
    .slice(0, 20); // Top 20 similar users
  }

  /**
   * Get content liked by similar users
   */
  private async getContentLikedBySimilarUsers(similarUsers: any[], excludeContentIds: string[]) {
    const userIds = similarUsers.map(u => u.userId);

    const likedContent = await this.db.rating.findMany({
      where: {
        userId: { in: userIds },
        rating: { gte: 4 },
        contentId: { notIn: excludeContentIds }
      },
      include: {
        content: {
          include: {
            genres: true,
            _count: {
              select: {
                ratings: true,
                watchHistory: true
              }
            }
          }
        }
      }
    });

    // Group by content and calculate metrics
    const contentMap = new Map();

    likedContent.forEach(rating => {
      const contentId = rating.contentId;
      if (!contentMap.has(contentId)) {
        contentMap.set(contentId, {
          content: rating.content,
          ratings: [],
          similarUsers: []
        });
      }

      const contentData = contentMap.get(contentId);
      contentData.ratings.push(rating.rating);
      
      const similarUser = similarUsers.find(u => u.userId === rating.userId);
      if (similarUser) {
        contentData.similarUsers.push(similarUser);
      }
    });

    // Convert to array and add calculated metrics
    return Array.from(contentMap.values()).map(item => ({
      content: item.content,
      avgRating: item.ratings.reduce((sum: number, r: number) => sum + r, 0) / item.ratings.length,
      ratingCount: item.ratings.length,
      similarUsers: item.similarUsers
    }))
    .filter(item => item.similarUsers.length >= 2) // At least 2 similar users liked it
    .sort((a, b) => b.avgRating - a.avgRating);
  }

  /**
   * Get candidate content for recommendations
   */
  private async getCandidateContent(params: {
    excludeContentIds: string[];
    limit: number;
  }) {
    return this.db.content.findMany({
      where: {
        isActive: true,
        id: { notIn: params.excludeContentIds }
      },
      include: {
        genres: true,
        cast: {
          include: { person: true },
          take: 5
        },
        _count: {
          select: {
            ratings: true,
            watchHistory: true,
            favorites: true
          }
        }
      },
      take: params.limit
    });
  }

  /**
   * Combine multiple recommendation sources with weights
   */
  private combineRecommendations(sources: Array<{
    recommendations: any[];
    weight: number;
  }>): any[] {
    const combinedMap = new Map();

    sources.forEach(source => {
      source.recommendations.forEach(rec => {
        const contentId = rec.id;
        if (!combinedMap.has(contentId)) {
          combinedMap.set(contentId, {
            ...rec,
            combinedScore: 0,
            sources: []
          });
        }

        const combined = combinedMap.get(contentId);
        combined.combinedScore += rec.recommendationScore * source.weight;
        combined.sources.push(rec.recommendationSource);
      });
    });

    return Array.from(combinedMap.values())
      .sort((a, b) => b.combinedScore - a.combinedScore);
  }

  /**
   * Apply filters to recommendations
   */
  private async applyFilters(recommendations: any[], filters: any) {
    let filtered = recommendations;

    // Content type filter
    if (filters.contentTypes?.length > 0) {
      filtered = filtered.filter(rec => filters.contentTypes.includes(rec.type));
    }

    // Genre filters
    if (filters.includeGenres?.length > 0) {
      filtered = filtered.filter(rec => {
        const contentGenres = rec.genres?.map((g: any) => g.name) || [];
        return filters.includeGenres.some((genre: string) => contentGenres.includes(genre));
      });
    }

    if (filters.excludeGenres?.length > 0) {
      filtered = filtered.filter(rec => {
        const contentGenres = rec.genres?.map((g: any) => g.name) || [];
        return !filters.excludeGenres.some((genre: string) => contentGenres.includes(genre));
      });
    }

    // Rating filter
    if (filters.minRating > 0) {
      filtered = filtered.filter(rec => (rec.averageRating || 0) >= filters.minRating);
    }

    return filtered;
  }

  /**
   * Apply diversity algorithm to prevent filter bubbles
   */
  private applyDiversityAlgorithm(recommendations: any[], diversityWeight: number): any[] {
    if (recommendations.length <= 3) return recommendations;

    const diversified = [];
    const usedGenres = new Set();
    const genreGroups = new Map();

    // Group by genre
    recommendations.forEach(rec => {
      const genres = rec.genres?.map((g: any) => g.name) || ['Unknown'];
      const primaryGenre = genres[0];
      
      if (!genreGroups.has(primaryGenre)) {
        genreGroups.set(primaryGenre, []);
      }
      genreGroups.get(primaryGenre).push(rec);
    });

    // Select diverse recommendations
    const totalSlots = recommendations.length;
    const diversitySlots = Math.floor(totalSlots * diversityWeight);
    const recommendationSlots = totalSlots - diversitySlots;

    // Add top recommendations
    diversified.push(...recommendations.slice(0, recommendationSlots));

    // Add diverse recommendations
    const genreEntries = Array.from(genreGroups.entries())
      .sort(([,a], [,b]) => b.length - a.length);

    let diversityCount = 0;
    for (const [genre, items] of genreEntries) {
      if (diversityCount >= diversitySlots) break;
      
      if (!diversified.find(d => d.genres?.some((g: any) => g.name === genre))) {
        const bestFromGenre = items[0];
        if (!diversified.find(d => d.id === bestFromGenre.id)) {
          diversified.push(bestFromGenre);
          diversityCount++;
        }
      }
    }

    return diversified;
  }

  /**
   * Get genre-based recommendations (fallback)
   */
  private async getGenreBasedRecommendations(preferredGenres: string[], limit: number) {
    if (!preferredGenres?.length) {
      return this.getPopularContentRecommendations(limit);
    }

    return this.db.content.findMany({
      where: {
        isActive: true,
        genres: {
          some: {
            name: { in: preferredGenres }
          }
        }
      },
      include: {
        genres: true,
        _count: {
          select: {
            ratings: true,
            watchHistory: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: limit
    });
  }

  /**
   * Get popular content recommendations (fallback)
   */
  private async getPopularContentRecommendations(limit: number) {
    return this.db.content.findMany({
      where: { isActive: true },
      include: {
        genres: true,
        _count: {
          select: {
            ratings: true,
            watchHistory: true,
            favorites: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc' // Fallback to recent content
      },
      take: limit
    });
  }

  /**
   * Record user feedback on recommendations
   * 
   * FEEDBACK LEARNING:
   * - When user interacts with recommended content
   * - Improves future recommendations
   * - Learns user preferences better
   */
  async recordRecommendationFeedback(params: {
    userId: string;
    contentId: string;
    action: 'view' | 'like' | 'dislike' | 'ignore' | 'watch';
    recommendationSource?: string;
    recommendationScore?: number;
  }) {
    try {
      Logger.debug('Recording recommendation feedback', {
        userId: params.userId,
        contentId: params.contentId,
        action: params.action,
        category: 'recommendation_service'
      });

      // Store feedback for learning
      await this.db.recommendationFeedback.create({
        data: {
          userId: params.userId,
          contentId: params.contentId,
          action: params.action,
          source: params.recommendationSource || 'unknown',
          score: params.recommendationScore || 0,
          createdAt: new Date()
        }
      });

      // Clear user's recommendation cache to refresh
      const cachePattern = `recommendations:${params.userId}:*`;
      await deleteCache(cachePattern);

      Logger.info('Recommendation feedback recorded', {
        userId: params.userId,
        action: params.action,
        category: 'recommendation_service'
      });

    } catch (error) {
      Logger.error('Failed to record recommendation feedback', error, {
        userId: params.userId,
        category: 'recommendation_service'
      });
      // Don't throw - feedback is not critical
    }
  }
}
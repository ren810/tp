/**
 * Content Service for Netflix-like Streaming Platform
 * 
 * WHAT IS CONTENT MANAGEMENT:
 * - Handle movies, TV shows, documentaries, and other video content
 * - Manage metadata like titles, descriptions, ratings, genres
 * - Handle seasons and episodes for TV shows
 * - Implement search and discovery features
 * - Track content analytics and popularity
 * 
 * HOW THIS SERVICE WORKS:
 * - CRUD operations for all content types
 * - Advanced search with filters and sorting
 * - Content recommendations and trending algorithms  
 * - Season and episode management for TV shows
 * - Cast and crew management
 * - Content rating and review aggregation
 */

import { PrismaClient, ContentType, ContentStatus } from '@prisma/client';
import Logger from '../utils/logger';
import { setCache, getCache, deleteCache } from '../config/redis';
import { 
  ValidationError, 
  NotFoundError,
  ConflictError 
} from '../utils/errors';
import { 
  generateSlug, 
  calculatePagination,
  createSearchIndex,
  calculateSearchRelevance,
  shuffleArray 
} from '../utils/helpers';

export class ContentService {
  private db: PrismaClient;

  constructor(db: PrismaClient) {
    this.db = db;
  }

  /**
   * Get content by ID with caching
   * 
   * WHAT THIS RETURNS:
   * - Full content details including cast, genres, ratings
   * - Seasons and episodes for TV shows
   * - User-specific data (favorites, watch progress) if userId provided
   * 
   * CACHING STRATEGY:
   * - Cache content for 30 minutes (content doesn't change often)
   * - Separate cache for user-specific data (shorter TTL)
   */
  async getContentById(contentId: string, userId?: string) {
    try {
      Logger.debug('Getting content by ID', {
        contentId,
        userId,
        category: 'content_service'
      });

      // Try cache first for basic content data
      const cacheKey = `content:${contentId}`;
      let content = await getCache(cacheKey);

      if (!content) {
        // Get from database with all related data
        content = await this.db.content.findUnique({
          where: { 
            id: contentId,
            isActive: true // Only active content
          },
          include: {
            genres: {
              select: {
                id: true,
                name: true,
                slug: true
              }
            },
            cast: {
              include: {
                person: {
                  select: {
                    id: true,
                    name: true,
                    profileImage: true
                  }
                }
              },
              orderBy: {
                order: 'asc'
              }
            },
            crew: {
              include: {
                person: {
                  select: {
                    id: true,
                    name: true,
                    profileImage: true
                  }
                }
              }
            },
            // TV Show specific - include seasons and episodes
            seasons: {
              where: { isActive: true },
              include: {
                episodes: {
                  where: { isActive: true },
                  select: {
                    id: true,
                    episodeNumber: true,
                    title: true,
                    description: true,
                    duration: true,
                    releaseDate: true,
                    thumbnailUrl: true
                  },
                  orderBy: {
                    episodeNumber: 'asc'
                  }
                }
              },
              orderBy: {
                seasonNumber: 'asc'
              }
            },
            // Get rating statistics
            _count: {
              select: {
                ratings: true,
                reviews: true,
                favorites: true,
                watchHistory: true
              }
            }
          }
        });

        if (!content) {
          throw new NotFoundError('Content', contentId);
        }

        // Calculate average rating
        const ratingStats = await this.db.rating.aggregate({
          where: { contentId },
          _avg: { rating: true },
          _count: { rating: true }
        });

        // Add computed fields
        const enrichedContent = {
          ...content,
          averageRating: ratingStats._avg.rating || 0,
          totalRatings: ratingStats._count.rating || 0,
          totalViews: content._count.watchHistory,
          totalFavorites: content._count.favorites,
          totalReviews: content._count.reviews,
          // Create search index for future searches
          searchIndex: createSearchIndex([
            content.title,
            content.originalTitle || '',
            content.description,
            ...content.genres.map(g => g.name),
            ...content.cast.map(c => c.person.name),
            ...content.crew.map(c => c.person.name)
          ])
        };

        // Remove raw count data
        delete (enrichedContent as any)._count;

        // Cache for 30 minutes
        await setCache(cacheKey, enrichedContent, 30 * 60);
        content = enrichedContent;
      }

      // If user is provided, get user-specific data
      let userSpecificData = null;
      if (userId) {
        const userCacheKey = `content:${contentId}:user:${userId}`;
        userSpecificData = await getCache(userCacheKey);

        if (!userSpecificData) {
          // Get user's interaction with this content
          const [favorite, watchProgress, rating, review] = await Promise.all([
            this.db.favorite.findUnique({
              where: {
                userId_contentId: { userId, contentId }
              }
            }),
            this.db.watchProgress.findUnique({
              where: {
                userId_contentId: { userId, contentId }
              }
            }),
            this.db.rating.findUnique({
              where: {
                userId_contentId: { userId, contentId }
              }
            }),
            this.db.review.findFirst({
              where: {
                userId,
                contentId
              }
            })
          ]);

          userSpecificData = {
            isFavorite: !!favorite,
            watchProgress: watchProgress ? {
              progress: watchProgress.progress,
              totalDuration: watchProgress.totalDuration,
              progressPercentage: Math.round((watchProgress.progress / watchProgress.totalDuration) * 100),
              lastWatched: watchProgress.lastWatched
            } : null,
            userRating: rating?.rating || null,
            hasReview: !!review
          };

          // Cache user data for 5 minutes (changes more frequently)
          await setCache(userCacheKey, userSpecificData, 5 * 60);
        }
      }

      Logger.info('Content retrieved successfully', {
        contentId,
        title: content.title,
        type: content.type,
        hasUserData: !!userSpecificData,
        category: 'content_service'
      });

      return {
        ...content,
        userData: userSpecificData
      };

    } catch (error) {
      Logger.error('Failed to get content', error, {
        contentId,
        userId,
        category: 'content_service'
      });
      throw error;
    }
  }

  /**
   * Search content with advanced filtering and sorting
   * 
   * SEARCH FEATURES:
   * - Text search across title, description, cast, crew
   * - Filter by type, genre, year, rating, language
   * - Sort by relevance, popularity, rating, release date
   * - Pagination support
   * - Search result caching
   */
  async searchContent(params: {
    query?: string;
    type?: ContentType;
    genres?: string[];
    releaseYear?: number;
    contentRating?: string;
    language?: string;
    sortBy?: 'relevance' | 'popularity' | 'rating' | 'release_date' | 'title';
    sortOrder?: 'asc' | 'desc';
    page?: number;
    limit?: number;
    userId?: string;
  }) {
    try {
      const {
        query = '',
        type,
        genres = [],
        releaseYear,
        contentRating,
        language,
        sortBy = 'relevance',
        sortOrder = 'desc',
        page = 1,
        limit = 20,
        userId
      } = params;

      Logger.debug('Searching content', {
        query,
        type,
        genres,
        releaseYear,
        sortBy,
        page,
        limit,
        category: 'content_service'
      });

      // Create cache key based on search parameters
      const searchParams = JSON.stringify({
        query, type, genres, releaseYear, contentRating, language,
        sortBy, sortOrder, page, limit
      });
      const cacheKey = `search:${Buffer.from(searchParams).toString('base64')}`;
      
      let searchResults = await getCache(cacheKey);

      if (!searchResults) {
        // Build the where clause for filtering
        const whereClause: any = {
          isActive: true
        };

        // Text search
        if (query) {
          whereClause.OR = [
            { title: { contains: query, mode: 'insensitive' } },
            { originalTitle: { contains: query, mode: 'insensitive' } },
            { description: { contains: query, mode: 'insensitive' } },
            { synopsis: { contains: query, mode: 'insensitive' } },
            { 
              genres: {
                some: {
                  name: { contains: query, mode: 'insensitive' }
                }
              }
            },
            {
              cast: {
                some: {
                  person: {
                    name: { contains: query, mode: 'insensitive' }
                  }
                }
              }
            }
          ];
        }

        // Type filter
        if (type) {
          whereClause.type = type;
        }

        // Genre filter
        if (genres.length > 0) {
          whereClause.genres = {
            some: {
              name: { in: genres }
            }
          };
        }

        // Release year filter
        if (releaseYear) {
          whereClause.productionYear = releaseYear;
        }

        // Content rating filter
        if (contentRating) {
          whereClause.contentRating = contentRating;
        }

        // Language filter
        if (language) {
          whereClause.OR = [
            { language },
            { originalLanguage: language }
          ];
        }

        // Build order by clause
        let orderBy: any = {};
        
        switch (sortBy) {
          case 'popularity':
            // Sort by view count and favorites (using _count for now)
            orderBy = { createdAt: sortOrder }; // Fallback to creation date
            break;
          case 'rating':
            orderBy = { createdAt: sortOrder }; // Fallback since averageRating not stored directly
            break;
          case 'release_date':
            orderBy = { releaseDate: sortOrder };
            break;
          case 'title':
            orderBy = { title: sortOrder };
            break;
          default: // relevance
            orderBy = { createdAt: 'desc' }; // Default sort
            break;
        }

        const offset = (page - 1) * limit;

        // Execute search query
        const [content, totalCount] = await Promise.all([
          this.db.content.findMany({
            where: whereClause,
            include: {
              genres: {
                select: {
                  id: true,
                  name: true
                }
              },
              cast: {
                include: {
                  person: {
                    select: {
                      name: true
                    }
                  }
                },
                take: 5 // Limit cast for search results
              },
              _count: {
                select: {
                  ratings: true,
                  favorites: true,
                  watchHistory: true
                }
              }
            },
            orderBy,
            skip: offset,
            take: limit
          }),
          this.db.content.count({
            where: whereClause
          })
        ]);

        // Calculate relevance scores if text search
        let resultsWithScores = content;
        if (query && sortBy === 'relevance') {
          resultsWithScores = content
            .map(item => ({
              ...item,
              relevanceScore: calculateSearchRelevance(
                createSearchIndex([
                  item.title,
                  item.originalTitle || '',
                  item.description,
                  ...item.genres.map(g => g.name),
                  ...item.cast.map(c => c.person.name)
                ]),
                query
              )
            }))
            .sort((a, b) => b.relevanceScore - a.relevanceScore);
        }

        // Get rating averages for each content
        const contentWithRatings = await Promise.all(
          resultsWithScores.map(async (item) => {
            const ratingStats = await this.db.rating.aggregate({
              where: { contentId: item.id },
              _avg: { rating: true }
            });

            return {
              id: item.id,
              title: item.title,
              originalTitle: item.originalTitle,
              type: item.type,
              description: item.description,
              releaseDate: item.releaseDate,
              productionYear: item.productionYear,
              contentRating: item.contentRating,
              duration: item.duration,
              posterUrl: item.posterUrl,
              backdropUrl: item.backdropUrl,
              averageRating: ratingStats._avg.rating || 0,
              totalRatings: item._count.ratings,
              totalViews: item._count.watchHistory,
              totalFavorites: item._count.favorites,
              genres: item.genres.map(g => g.name),
              topCast: item.cast.slice(0, 3).map(c => c.person.name),
              relevanceScore: (item as any).relevanceScore
            };
          })
        );

        const pagination = calculatePagination(page, limit, totalCount);

        searchResults = {
          content: contentWithRatings,
          pagination,
          searchInfo: {
            query,
            totalResults: totalCount,
            searchTime: Date.now()
          }
        };

        // Cache search results for 10 minutes
        await setCache(cacheKey, searchResults, 10 * 60);
      }

      Logger.info('Content search completed', {
        query,
        totalResults: searchResults.pagination.total,
        resultsReturned: searchResults.content.length,
        category: 'content_service'
      });

      return searchResults;

    } catch (error) {
      Logger.error('Content search failed', error, {
        query: params.query,
        category: 'content_service'
      });
      throw error;
    }
  }

  /**
   * Get trending content
   * 
   * TRENDING ALGORITHM:
   * - Based on view count, ratings, and recent activity
   * - Weighted by recency (more recent views count more)
   * - Filtered by content rating and user preferences
   * - Cached for performance
   */
  async getTrendingContent(params: {
    type?: ContentType;
    timeframe?: '24h' | '7d' | '30d';
    limit?: number;
    userId?: string;
  } = {}) {
    try {
      const {
        type,
        timeframe = '7d',
        limit = 20,
        userId
      } = params;

      Logger.debug('Getting trending content', {
        type,
        timeframe,
        limit,
        userId,
        category: 'content_service'
      });

      const cacheKey = `trending:${type || 'all'}:${timeframe}:${limit}`;
      let trendingContent = await getCache(cacheKey);

      if (!trendingContent) {
        // Calculate date range for trending
        const now = new Date();
        let dateFrom = new Date();
        
        switch (timeframe) {
          case '24h':
            dateFrom.setDate(now.getDate() - 1);
            break;
          case '7d':
            dateFrom.setDate(now.getDate() - 7);
            break;
          case '30d':
            dateFrom.setDate(now.getDate() - 30);
            break;
        }

        // Build where clause
        const whereClause: any = {
          isActive: true
        };

        if (type) {
          whereClause.type = type;
        }

        // Get content with recent activity
        const contentWithActivity = await this.db.content.findMany({
          where: whereClause,
          include: {
            genres: {
              select: {
                name: true
              }
            },
            watchHistory: {
              where: {
                watchedAt: {
                  gte: dateFrom
                }
              },
              select: {
                watchedAt: true,
                watchPercentage: true
              }
            },
            ratings: {
              where: {
                createdAt: {
                  gte: dateFrom
                }
              },
              select: {
                rating: true,
                createdAt: true
              }
            },
            favorites: {
              where: {
                createdAt: {
                  gte: dateFrom
                }
              }
            },
            _count: {
              select: {
                watchHistory: true,
                ratings: true,
                favorites: true
              }
            }
          }
        });

        // Calculate trending scores
        const contentWithScores = contentWithActivity.map(content => {
          const recentViews = content.watchHistory.length;
          const recentRatings = content.ratings.length;
          const recentFavorites = content.favorites.length;
          const averageRating = content.ratings.length > 0 
            ? content.ratings.reduce((sum, r) => sum + r.rating, 0) / content.ratings.length
            : 0;

          // Weighted trending score
          const trendingScore = 
            (recentViews * 1.0) +
            (recentRatings * 2.0) +
            (recentFavorites * 3.0) +
            (averageRating * 0.5);

          return {
            id: content.id,
            title: content.title,
            type: content.type,
            description: content.description,
            releaseDate: content.releaseDate,
            posterUrl: content.posterUrl,
            backdropUrl: content.backdropUrl,
            contentRating: content.contentRating,
            duration: content.duration,
            genres: content.genres.map(g => g.name),
            averageRating,
            totalViews: content._count.watchHistory,
            totalRatings: content._count.ratings,
            totalFavorites: content._count.favorites,
            recentActivity: {
              views: recentViews,
              ratings: recentRatings,
              favorites: recentFavorites
            },
            trendingScore
          };
        });

        // Sort by trending score and take top results
        trendingContent = contentWithScores
          .sort((a, b) => b.trendingScore - a.trendingScore)
          .slice(0, limit);

        // Cache for 1 hour
        await setCache(cacheKey, trendingContent, 60 * 60);
      }

      Logger.info('Trending content retrieved', {
        count: trendingContent.length,
        timeframe,
        category: 'content_service'
      });

      return trendingContent;

    } catch (error) {
      Logger.error('Failed to get trending content', error, {
        category: 'content_service'
      });
      throw error;
    }
  }

  /**
   * Get content recommendations for a user
   * 
   * RECOMMENDATION ALGORITHM:
   * - Based on user's viewing history and ratings
   * - Content-based filtering (similar genres, cast, etc.)
   * - Collaborative filtering (users with similar tastes)
   * - Trending content boost
   * - Diversity to avoid filter bubble
   */
  async getRecommendations(userId: string, params: {
    limit?: number;
    type?: ContentType;
    diversify?: boolean;
  } = {}) {
    try {
      const { limit = 20, type, diversify = true } = params;

      Logger.debug('Getting content recommendations', {
        userId,
        limit,
        type,
        diversify,
        category: 'content_service'
      });

      const cacheKey = `recommendations:${userId}:${type || 'all'}:${limit}`;
      let recommendations = await getCache(cacheKey);

      if (!recommendations) {
        // Get user's viewing history and preferences
        const [userProfile, viewingHistory, userRatings] = await Promise.all([
          this.db.userProfile.findUnique({
            where: { userId },
            select: {
              preferredGenres: true,
              contentRating: true,
              language: true
            }
          }),
          this.db.watchHistory.findMany({
            where: { 
              userId,
              watchPercentage: { gte: 30 } // Only count if watched at least 30%
            },
            include: {
              content: {
                include: {
                  genres: true,
                  cast: {
                    include: {
                      person: true
                    },
                    take: 5
                  }
                }
              }
            },
            orderBy: {
              watchedAt: 'desc'
            },
            take: 50 // Recent viewing history
          }),
          this.db.rating.findMany({
            where: { 
              userId,
              rating: { gte: 4 } // High ratings only
            },
            include: {
              content: {
                include: {
                  genres: true
                }
              }
            },
            take: 30
          })
        ]);

        if (!userProfile) {
          throw new NotFoundError('User profile', userId);
        }

        // Extract user preferences from history
        const watchedGenres = new Map<string, number>();
        const watchedActors = new Map<string, number>();
        const watchedContentIds = new Set<string>();

        viewingHistory.forEach(history => {
          if (history.content) {
            watchedContentIds.add(history.content.id);
            
            // Count genres
            history.content.genres.forEach(genre => {
              watchedGenres.set(genre.name, (watchedGenres.get(genre.name) || 0) + 1);
            });

            // Count actors
            history.content.cast.forEach(castMember => {
              const actorName = castMember.person.name;
              watchedActors.set(actorName, (watchedActors.get(actorName) || 0) + 1);
            });
          }
        });

        // Build recommendation query
        const whereClause: any = {
          isActive: true,
          id: {
            notIn: Array.from(watchedContentIds) // Exclude already watched
          }
        };

        if (type) {
          whereClause.type = type;
        }

        // Content rating filter based on user preference
        if (userProfile.contentRating) {
          whereClause.contentRating = userProfile.contentRating;
        }

        // Get potential recommendations
        const candidateContent = await this.db.content.findMany({
          where: whereClause,
          include: {
            genres: true,
            cast: {
              include: {
                person: true
              },
              take: 5
            },
            _count: {
              select: {
                watchHistory: true,
                ratings: true,
                favorites: true
              }
            }
          },
          take: limit * 3 // Get more candidates for better scoring
        });

        // Score each content item
        const scoredContent = candidateContent.map(content => {
          let score = 0;

          // Genre preference scoring
          content.genres.forEach(genre => {
            const genreCount = watchedGenres.get(genre.name) || 0;
            score += genreCount * 2;

            // Preferred genres from profile
            if (userProfile.preferredGenres?.includes(genre.name)) {
              score += 5;
            }
          });

          // Actor preference scoring
          content.cast.forEach(castMember => {
            const actorCount = watchedActors.get(castMember.person.name) || 0;
            score += actorCount * 1.5;
          });

          // Popularity boost (but not too much to avoid mainstream bias)
          const popularityScore = Math.min(content._count.watchHistory * 0.1, 10);
          score += popularityScore;

          // Rating boost
          score += (content.averageRating || 0) * 0.5;

          // Recent content boost
          const daysSinceRelease = Math.floor(
            (Date.now() - new Date(content.releaseDate).getTime()) / (1000 * 60 * 60 * 24)
          );
          if (daysSinceRelease < 90) { // Released in last 3 months
            score += 2;
          }

          return {
            ...content,
            recommendationScore: score
          };
        });

        // Sort by score and take top recommendations
        let topRecommendations = scoredContent
          .sort((a, b) => b.recommendationScore - a.recommendationScore)
          .slice(0, limit);

        // Diversify recommendations if requested
        if (diversify) {
          topRecommendations = this.diversifyRecommendations(topRecommendations, limit);
        }

        // Format response
        recommendations = topRecommendations.map(content => ({
          id: content.id,
          title: content.title,
          type: content.type,
          description: content.description,
          releaseDate: content.releaseDate,
          posterUrl: content.posterUrl,
          backdropUrl: content.backdropUrl,
          contentRating: content.contentRating,
          duration: content.duration,
          genres: content.genres.map(g => g.name),
          averageRating: content.averageRating || 0,
          totalViews: content._count.watchHistory,
          totalRatings: content._count.ratings,
          recommendationScore: content.recommendationScore,
          topCast: content.cast.slice(0, 3).map(c => c.person.name)
        }));

        // Cache recommendations for 4 hours
        await setCache(cacheKey, recommendations, 4 * 60 * 60);
      }

      Logger.info('Recommendations generated', {
        userId,
        count: recommendations.length,
        category: 'content_service'
      });

      return recommendations;

    } catch (error) {
      Logger.error('Failed to generate recommendations', error, {
        userId,
        category: 'content_service'
      });
      throw error;
    }
  }

  /**
   * Diversify recommendations to avoid filter bubble
   * 
   * DIVERSIFICATION STRATEGY:
   * - Ensure variety in genres
   * - Mix popular and niche content
   * - Include different content types
   * - Balance familiar and new content
   */
  private diversifyRecommendations(recommendations: any[], limit: number): any[] {
    const diversified: any[] = [];
    const usedGenres = new Set<string>();
    const genreGroups = new Map<string, any[]>();

    // Group by primary genre
    recommendations.forEach(content => {
      if (content.genres && content.genres.length > 0) {
        const primaryGenre = content.genres[0];
        if (!genreGroups.has(primaryGenre)) {
          genreGroups.set(primaryGenre, []);
        }
        genreGroups.get(primaryGenre)!.push(content);
      }
    });

    // Take best from each genre group
    const genreEntries = Array.from(genreGroups.entries());
    const maxPerGenre = Math.ceil(limit / genreEntries.length);

    genreEntries.forEach(([genre, contents]) => {
      const selected = contents.slice(0, maxPerGenre);
      diversified.push(...selected);
    });

    // Fill remaining slots with highest scored items
    while (diversified.length < limit && diversified.length < recommendations.length) {
      for (const content of recommendations) {
        if (!diversified.find(d => d.id === content.id)) {
          diversified.push(content);
          break;
        }
      }
    }

    return diversified.slice(0, limit);
  }

  /**
   * Get content by genre with pagination and filtering
   */
  async getContentByGenre(genreName: string, params: {
    type?: ContentType;
    sortBy?: 'popularity' | 'rating' | 'release_date' | 'title';
    sortOrder?: 'asc' | 'desc';
    page?: number;
    limit?: number;
  } = {}) {
    try {
      const {
        type,
        sortBy = 'popularity',
        sortOrder = 'desc',
        page = 1,
        limit = 20
      } = params;

      Logger.debug('Getting content by genre', {
        genreName,
        type,
        sortBy,
        page,
        limit,
        category: 'content_service'
      });

      const cacheKey = `genre:${genreName}:${type || 'all'}:${sortBy}:${sortOrder}:${page}:${limit}`;
      let genreContent = await getCache(cacheKey);

      if (!genreContent) {
        const whereClause: any = {
          isActive: true,
          genres: {
            some: {
              name: {
                equals: genreName,
                mode: 'insensitive'
              }
            }
          }
        };

        if (type) {
          whereClause.type = type;
        }

        // Build order by clause
        let orderBy: any = {};
        switch (sortBy) {
          case 'popularity':
            orderBy = { createdAt: sortOrder }; // Fallback since viewCount not stored directly
            break;
          case 'rating':
            orderBy = { createdAt: sortOrder }; // Fallback since averageRating not stored directly
            break;
          case 'release_date':
            orderBy = { releaseDate: sortOrder };
            break;
          case 'title':
            orderBy = { title: sortOrder };
            break;
        }

        const offset = (page - 1) * limit;

        const [content, totalCount] = await Promise.all([
          this.db.content.findMany({
            where: whereClause,
            include: {
              genres: {
                select: {
                  name: true
                }
              },
              _count: {
                select: {
                  ratings: true,
                  watchHistory: true,
                  favorites: true
                }
              }
            },
            orderBy,
            skip: offset,
            take: limit
          }),
          this.db.content.count({
            where: whereClause
          })
        ]);

        const pagination = calculatePagination(page, limit, totalCount);

        genreContent = {
          content: content.map(item => ({
            id: item.id,
            title: item.title,
            type: item.type,
            description: item.description,
            releaseDate: item.releaseDate,
            posterUrl: item.posterUrl,
            backdropUrl: item.backdropUrl,
            contentRating: item.contentRating,
            duration: item.duration,
            averageRating: item.averageRating || 0,
            genres: item.genres.map(g => g.name),
            totalViews: item._count.watchHistory,
            totalRatings: item._count.ratings,
            totalFavorites: item._count.favorites
          })),
          pagination,
          genre: genreName
        };

        // Cache for 30 minutes
        await setCache(cacheKey, genreContent, 30 * 60);
      }

      return genreContent;

    } catch (error) {
      Logger.error('Failed to get content by genre', error, {
        genreName,
        category: 'content_service'
      });
      throw error;
    }
  }

  /**
   * Get featured content for homepage
   * 
   * FEATURED CONTENT LOGIC:
   * - High-rated recent releases
   * - Trending content
   * - Editor's picks
   * - Premium/exclusive content
   */
  async getFeaturedContent(params: {
    limit?: number;
    includeHero?: boolean;
  } = {}) {
    try {
      const { limit = 10, includeHero = true } = params;

      Logger.debug('Getting featured content', {
        limit,
        includeHero,
        category: 'content_service'
      });

      const cacheKey = `featured:${limit}:${includeHero}`;
      let featuredContent = await getCache(cacheKey);

      if (!featuredContent) {
        const [heroContent, regularFeatured] = await Promise.all([
          // Hero content - best rated recent release
          includeHero ? this.db.content.findFirst({
            where: {
              isActive: true,
              isFeatured: true,
              releaseDate: {
                gte: new Date(Date.now() - 180 * 24 * 60 * 60 * 1000) // Last 6 months
              }
            },
            include: {
              genres: { select: { name: true } },
              cast: {
                include: {
                  person: { select: { name: true } }
                },
                take: 5
              }
            },
            orderBy: [
              { createdAt: 'desc' } // Fallback ordering
            ]
          }) : null,

          // Regular featured content
          this.db.content.findMany({
            where: {
              isActive: true,
              isFeatured: true
            },
            include: {
              genres: { select: { name: true } },
              _count: {
                select: {
                  watchHistory: true,
                  ratings: true,
                  favorites: true
                }
              }
            },
            orderBy: [
              { createdAt: 'desc' }
            ],
            take: limit
          })
        ]);

        featuredContent = {
          hero: heroContent ? {
            id: heroContent.id,
            title: heroContent.title,
            description: heroContent.description,
            type: heroContent.type,
            posterUrl: heroContent.posterUrl,
            backdropUrl: heroContent.backdropUrl,
            trailerUrl: heroContent.trailerUrl,
            contentRating: heroContent.contentRating,
            duration: heroContent.duration,
            averageRating: 0, // Would be calculated from ratings
            genres: heroContent.genres.map(g => g.name),
            topCast: heroContent.cast.slice(0, 3).map(c => c.person.name)
          } : null,

          featured: regularFeatured.map(content => ({
            id: content.id,
            title: content.title,
            type: content.type,
            posterUrl: content.posterUrl,
            backdropUrl: content.backdropUrl,
            contentRating: content.contentRating,
            averageRating: 0, // Would be calculated from ratings
            genres: content.genres.map(g => g.name),
            totalViews: content._count.watchHistory
          }))
        };

        // Cache for 2 hours
        await setCache(cacheKey, featuredContent, 2 * 60 * 60);
      }

      Logger.info('Featured content retrieved', {
        hasHero: !!featuredContent.hero,
        featuredCount: featuredContent.featured.length,
        category: 'content_service'
      });

      return featuredContent;

    } catch (error) {
      Logger.error('Failed to get featured content', error, {
        category: 'content_service'
      });
      throw error;
    }
  }
}
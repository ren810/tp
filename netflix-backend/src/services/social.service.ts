/**
 * Social Service for Netflix-like Streaming Platform
 * 
 * WHAT IS A SOCIAL SYSTEM:
 * - Enables users to connect and share content experiences
 * - Builds community around content consumption  
 * - Increases user engagement through social interactions
 * - Provides social proof and discovery mechanisms
 * - Creates network effects that retain users
 * 
 * SOCIAL FEATURES IMPLEMENTED:
 * 1. Follow System: Users can follow each other
 * 2. Reviews & Ratings: Users can review and rate content
 * 3. Comments: Users can comment on content and reviews
 * 4. User Lists: Users can create and share content lists
 * 5. Social Activity Feed: Track and display user activities
 * 6. Recommendations from Friends: Social-based recommendations
 * 
 * HOW SOCIAL FEATURES WORK:
 * - Users build social graphs by following others
 * - Activities are tracked and shared in feeds
 * - Content discovery happens through social connections
 * - Reviews and ratings provide social proof
 * - Lists enable content curation and sharing
 */

import { PrismaClient } from '@prisma/client';
import Logger from '../utils/logger';
import { setCache, getCache, deleteCache } from '../config/redis';
import { 
  ValidationError, 
  NotFoundError,
  UnauthorizedError,
  ConflictError 
} from '../utils/errors';
import { 
  sanitizeInput,
  validateEmail,
  calculatePaginationOffset 
} from '../utils/helpers';

export class SocialService {
  private db: PrismaClient;

  constructor(db: PrismaClient) {
    this.db = db;
  }

  // ===== FOLLOW SYSTEM =====

  /**
   * Follow a user
   * 
   * FOLLOW SYSTEM EXPLANATION:
   * - Users can follow others to see their activities
   * - Creates social connections and discovery paths
   * - Enables friend-based recommendations
   * - Builds user engagement and retention
   */
  async followUser(followerId: string, followeeId: string) {
    try {
      Logger.debug('Processing follow request', {
        followerId,
        followeeId,
        category: 'social_service'
      });

      // Prevent self-following
      if (followerId === followeeId) {
        throw new ValidationError('You cannot follow yourself');
      }

      // Check if followee exists
      const followee = await this.db.user.findUnique({
        where: { id: followeeId },
        select: { id: true, username: true, isActive: true }
      });

      if (!followee || !followee.isActive) {
        throw new NotFoundError('User', followeeId);
      }

      // Check if already following
      const existingFollow = await this.db.follow.findUnique({
        where: {
          followerId_followeeId: {
            followerId,
            followeeId
          }
        }
      });

      if (existingFollow) {
        throw new ConflictError('You are already following this user');
      }

      // Create follow relationship
      const follow = await this.db.follow.create({
        data: {
          followerId,
          followeeId,
          createdAt: new Date()
        },
        include: {
          followee: {
            select: {
              id: true,
              username: true,
              profile: {
                select: {
                  displayName: true,
                  avatar: true
                }
              }
            }
          }
        }
      });

      // Update follower/following counts
      await Promise.all([
        this.updateFollowerCount(followeeId, 1),
        this.updateFollowingCount(followerId, 1)
      ]);

      // Create activity record
      await this.createActivity({
        userId: followerId,
        type: 'FOLLOW',
        targetId: followeeId,
        targetType: 'USER',
        metadata: {
          username: followee.username
        }
      });

      // Clear relevant caches
      await Promise.all([
        deleteCache(`user:${followerId}:following`),
        deleteCache(`user:${followeeId}:followers`),
        deleteCache(`user:${followerId}:social_stats`),
        deleteCache(`user:${followeeId}:social_stats`)
      ]);

      Logger.info('User follow successful', {
        followerId,
        followeeId,
        category: 'social_service'
      });

      return {
        id: follow.id,
        followee: follow.followee,
        followedAt: follow.createdAt
      };

    } catch (error) {
      Logger.error('Failed to follow user', error, {
        followerId,
        followeeId,
        category: 'social_service'
      });
      throw error;
    }
  }

  /**
   * Unfollow a user
   */
  async unfollowUser(followerId: string, followeeId: string) {
    try {
      Logger.debug('Processing unfollow request', {
        followerId,
        followeeId,
        category: 'social_service'
      });

      // Find and delete follow relationship
      const follow = await this.db.follow.findUnique({
        where: {
          followerId_followeeId: {
            followerId,
            followeeId
          }
        }
      });

      if (!follow) {
        throw new NotFoundError('Follow relationship', `${followerId}-${followeeId}`);
      }

      await this.db.follow.delete({
        where: {
          followerId_followeeId: {
            followerId,
            followeeId
          }
        }
      });

      // Update follower/following counts
      await Promise.all([
        this.updateFollowerCount(followeeId, -1),
        this.updateFollowingCount(followerId, -1)
      ]);

      // Create activity record
      await this.createActivity({
        userId: followerId,
        type: 'UNFOLLOW',
        targetId: followeeId,
        targetType: 'USER',
        metadata: {}
      });

      // Clear relevant caches
      await Promise.all([
        deleteCache(`user:${followerId}:following`),
        deleteCache(`user:${followeeId}:followers`),
        deleteCache(`user:${followerId}:social_stats`),
        deleteCache(`user:${followeeId}:social_stats`)
      ]);

      Logger.info('User unfollow successful', {
        followerId,
        followeeId,
        category: 'social_service'
      });

      return { success: true };

    } catch (error) {
      Logger.error('Failed to unfollow user', error, {
        followerId,
        followeeId,
        category: 'social_service'
      });
      throw error;
    }
  }

  /**
   * Get user's followers
   */
  async getFollowers(userId: string, params: {
    page?: number;
    limit?: number;
    search?: string;
  } = {}) {
    try {
      const { page = 1, limit = 20, search } = params;
      const offset = calculatePaginationOffset(page, limit);

      Logger.debug('Getting user followers', {
        userId,
        page,
        limit,
        search,
        category: 'social_service'
      });

      // Check cache first
      const cacheKey = `user:${userId}:followers:${page}:${limit}:${search || ''}`;
      let followers = await getCache(cacheKey);

      if (!followers) {
        const whereClause: any = { followeeId: userId };
        
        if (search) {
          whereClause.follower = {
            OR: [
              { username: { contains: search, mode: 'insensitive' } },
              { 
                profile: {
                  displayName: { contains: search, mode: 'insensitive' }
                }
              }
            ]
          };
        }

        const [followerList, totalCount] = await Promise.all([
          this.db.follow.findMany({
            where: whereClause,
            include: {
              follower: {
                select: {
                  id: true,
                  username: true,
                  profile: {
                    select: {
                      displayName: true,
                      avatar: true,
                      bio: true
                    }
                  },
                  _count: {
                    select: {
                      followers: true,
                      following: true
                    }
                  }
                }
              }
            },
            orderBy: { createdAt: 'desc' },
            skip: offset,
            take: limit
          }),
          this.db.follow.count({ where: whereClause })
        ]);

        followers = {
          followers: followerList.map(f => ({
            id: f.follower.id,
            username: f.follower.username,
            displayName: f.follower.profile?.displayName,
            avatar: f.follower.profile?.avatar,
            bio: f.follower.profile?.bio,
            followersCount: f.follower._count.followers,
            followingCount: f.follower._count.following,
            followedAt: f.createdAt
          })),
          pagination: {
            page,
            limit,
            totalCount,
            totalPages: Math.ceil(totalCount / limit),
            hasNext: page * limit < totalCount,
            hasPrev: page > 1
          }
        };

        // Cache for 5 minutes
        await setCache(cacheKey, followers, 5 * 60);
      }

      return followers;

    } catch (error) {
      Logger.error('Failed to get followers', error, {
        userId,
        category: 'social_service'
      });
      throw error;
    }
  }

  /**
   * Get users that a user is following
   */
  async getFollowing(userId: string, params: {
    page?: number;
    limit?: number;
    search?: string;
  } = {}) {
    try {
      const { page = 1, limit = 20, search } = params;
      const offset = calculatePaginationOffset(page, limit);

      Logger.debug('Getting user following', {
        userId,
        page,
        limit,
        search,
        category: 'social_service'
      });

      // Check cache first
      const cacheKey = `user:${userId}:following:${page}:${limit}:${search || ''}`;
      let following = await getCache(cacheKey);

      if (!following) {
        const whereClause: any = { followerId: userId };
        
        if (search) {
          whereClause.followee = {
            OR: [
              { username: { contains: search, mode: 'insensitive' } },
              { 
                profile: {
                  displayName: { contains: search, mode: 'insensitive' }
                }
              }
            ]
          };
        }

        const [followingList, totalCount] = await Promise.all([
          this.db.follow.findMany({
            where: whereClause,
            include: {
              followee: {
                select: {
                  id: true,
                  username: true,
                  profile: {
                    select: {
                      displayName: true,
                      avatar: true,
                      bio: true
                    }
                  },
                  _count: {
                    select: {
                      followers: true,
                      following: true
                    }
                  }
                }
              }
            },
            orderBy: { createdAt: 'desc' },
            skip: offset,
            take: limit
          }),
          this.db.follow.count({ where: whereClause })
        ]);

        following = {
          following: followingList.map(f => ({
            id: f.followee.id,
            username: f.followee.username,
            displayName: f.followee.profile?.displayName,
            avatar: f.followee.profile?.avatar,
            bio: f.followee.profile?.bio,
            followersCount: f.followee._count.followers,
            followingCount: f.followee._count.following,
            followedAt: f.createdAt
          })),
          pagination: {
            page,
            limit,
            totalCount,
            totalPages: Math.ceil(totalCount / limit),
            hasNext: page * limit < totalCount,
            hasPrev: page > 1
          }
        };

        // Cache for 5 minutes
        await setCache(cacheKey, following, 5 * 60);
      }

      return following;

    } catch (error) {
      Logger.error('Failed to get following', error, {
        userId,
        category: 'social_service'
      });
      throw error;
    }
  }

  // ===== REVIEW SYSTEM =====

  /**
   * Create a content review
   * 
   * REVIEW SYSTEM EXPLANATION:
   * - Users can rate and review content they've watched
   * - Provides social proof and helps others discover quality content
   * - Reviews can be helpful for recommendation algorithms
   * - Users can interact with reviews through likes and comments
   */
  async createReview(params: {
    userId: string;
    contentId: string;
    rating: number;
    title?: string;
    content?: string;
    spoilerWarning?: boolean;
    isPublic?: boolean;
  }) {
    try {
      const {
        userId,
        contentId,
        rating,
        title,
        content,
        spoilerWarning = false,
        isPublic = true
      } = params;

      Logger.debug('Creating content review', {
        userId,
        contentId,
        rating,
        category: 'social_service'
      });

      // Validate rating
      if (rating < 1 || rating > 5) {
        throw new ValidationError('Rating must be between 1 and 5');
      }

      // Check if content exists
      const contentExists = await this.db.content.findUnique({
        where: { id: contentId },
        select: { id: true, title: true, isActive: true }
      });

      if (!contentExists || !contentExists.isActive) {
        throw new NotFoundError('Content', contentId);
      }

      // Check if user has already reviewed this content
      const existingReview = await this.db.review.findUnique({
        where: {
          userId_contentId: {
            userId,
            contentId
          }
        }
      });

      if (existingReview) {
        throw new ConflictError('You have already reviewed this content');
      }

      // Create the review
      const review = await this.db.review.create({
        data: {
          userId,
          contentId,
          rating,
          title: title ? sanitizeInput(title) : null,
          content: content ? sanitizeInput(content) : null,
          spoilerWarning,
          isPublic,
          createdAt: new Date()
        },
        include: {
          user: {
            select: {
              id: true,
              username: true,
              profile: {
                select: {
                  displayName: true,
                  avatar: true
                }
              }
            }
          },
          content: {
            select: {
              id: true,
              title: true,
              posterUrl: true
            }
          }
        }
      });

      // Update content rating average (this would typically be done in a background job)
      await this.updateContentRating(contentId);

      // Create activity record
      await this.createActivity({
        userId,
        type: 'REVIEW',
        targetId: contentId,
        targetType: 'CONTENT',
        metadata: {
          rating,
          contentTitle: contentExists.title,
          reviewTitle: title
        }
      });

      // Clear content rating cache
      await deleteCache(`content:${contentId}:reviews`);
      await deleteCache(`content:${contentId}:rating`);

      Logger.info('Review created successfully', {
        userId,
        contentId,
        reviewId: review.id,
        category: 'social_service'
      });

      return {
        id: review.id,
        rating: review.rating,
        title: review.title,
        content: review.content,
        spoilerWarning: review.spoilerWarning,
        isPublic: review.isPublic,
        createdAt: review.createdAt,
        user: review.user,
        contentInfo: review.content
      };

    } catch (error) {
      Logger.error('Failed to create review', error, {
        userId: params.userId,
        contentId: params.contentId,
        category: 'social_service'
      });
      throw error;
    }
  }

  /**
   * Get reviews for content
   */
  async getContentReviews(contentId: string, params: {
    page?: number;
    limit?: number;
    sortBy?: 'recent' | 'oldest' | 'rating_high' | 'rating_low' | 'helpful';
    minRating?: number;
    maxRating?: number;
    userId?: string; // For checking if user can see private reviews
  } = {}) {
    try {
      const {
        page = 1,
        limit = 10,
        sortBy = 'recent',
        minRating,
        maxRating,
        userId
      } = params;

      const offset = calculatePaginationOffset(page, limit);

      Logger.debug('Getting content reviews', {
        contentId,
        page,
        limit,
        sortBy,
        category: 'social_service'
      });

      // Build where clause
      const whereClause: any = {
        contentId,
        OR: [
          { isPublic: true },
          ...(userId ? [{ userId }] : []) // Include user's own reviews even if private
        ]
      };

      if (minRating) {
        whereClause.rating = { gte: minRating };
      }
      if (maxRating) {
        whereClause.rating = { 
          ...(whereClause.rating || {}),
          lte: maxRating 
        };
      }

      // Build order clause
      let orderBy: any = { createdAt: 'desc' };
      switch (sortBy) {
        case 'oldest':
          orderBy = { createdAt: 'asc' };
          break;
        case 'rating_high':
          orderBy = { rating: 'desc' };
          break;
        case 'rating_low':
          orderBy = { rating: 'asc' };
          break;
        case 'helpful':
          // This would require a helpfulness score calculation
          orderBy = { createdAt: 'desc' }; // Fallback to recent
          break;
      }

      const [reviews, totalCount] = await Promise.all([
        this.db.review.findMany({
          where: whereClause,
          include: {
            user: {
              select: {
                id: true,
                username: true,
                profile: {
                  select: {
                    displayName: true,
                    avatar: true
                  }
                }
              }
            },
            _count: {
              select: {
                likes: true,
                comments: true
              }
            }
          },
          orderBy,
          skip: offset,
          take: limit
        }),
        this.db.review.count({ where: whereClause })
      ]);

      return {
        reviews: reviews.map(review => ({
          id: review.id,
          rating: review.rating,
          title: review.title,
          content: review.content,
          spoilerWarning: review.spoilerWarning,
          createdAt: review.createdAt,
          updatedAt: review.updatedAt,
          user: review.user,
          likesCount: review._count.likes,
          commentsCount: review._count.comments
        })),
        pagination: {
          page,
          limit,
          totalCount,
          totalPages: Math.ceil(totalCount / limit),
          hasNext: page * limit < totalCount,
          hasPrev: page > 1
        }
      };

    } catch (error) {
      Logger.error('Failed to get content reviews', error, {
        contentId,
        category: 'social_service'
      });
      throw error;
    }
  }

  // ===== COMMENT SYSTEM =====

  /**
   * Add comment to a review
   * 
   * COMMENT SYSTEM EXPLANATION:
   * - Users can comment on reviews to discuss opinions
   * - Creates deeper engagement around content
   * - Enables community discussions
   * - Comments can be nested (replies to comments)
   */
  async addComment(params: {
    userId: string;
    reviewId?: string;
    contentId?: string;
    parentCommentId?: string;
    content: string;
  }) {
    try {
      const { userId, reviewId, contentId, parentCommentId, content } = params;

      Logger.debug('Adding comment', {
        userId,
        reviewId,
        contentId,
        parentCommentId,
        category: 'social_service'
      });

      // Validate that at least one target is provided
      if (!reviewId && !contentId) {
        throw new ValidationError('Either reviewId or contentId must be provided');
      }

      // Sanitize content
      const sanitizedContent = sanitizeInput(content);
      if (!sanitizedContent || sanitizedContent.trim().length === 0) {
        throw new ValidationError('Comment content cannot be empty');
      }

      // Validate target exists
      if (reviewId) {
        const review = await this.db.review.findUnique({
          where: { id: reviewId },
          select: { id: true, isPublic: true, content: { select: { title: true } } }
        });
        if (!review) {
          throw new NotFoundError('Review', reviewId);
        }
      }

      if (contentId) {
        const contentExists = await this.db.content.findUnique({
          where: { id: contentId },
          select: { id: true, title: true, isActive: true }
        });
        if (!contentExists || !contentExists.isActive) {
          throw new NotFoundError('Content', contentId);
        }
      }

      // Validate parent comment if provided
      if (parentCommentId) {
        const parentComment = await this.db.comment.findUnique({
          where: { id: parentCommentId },
          select: { id: true, reviewId: true, contentId: true }
        });
        if (!parentComment) {
          throw new NotFoundError('Parent comment', parentCommentId);
        }
        // Ensure parent comment is on the same target
        if (reviewId && parentComment.reviewId !== reviewId) {
          throw new ValidationError('Parent comment must be on the same review');
        }
        if (contentId && parentComment.contentId !== contentId) {
          throw new ValidationError('Parent comment must be on the same content');
        }
      }

      // Create the comment
      const comment = await this.db.comment.create({
        data: {
          userId,
          reviewId,
          contentId,
          parentCommentId,
          content: sanitizedContent,
          createdAt: new Date()
        },
        include: {
          user: {
            select: {
              id: true,
              username: true,
              profile: {
                select: {
                  displayName: true,
                  avatar: true
                }
              }
            }
          },
          _count: {
            select: {
              replies: true,
              likes: true
            }
          }
        }
      });

      // Create activity record
      const activityType = reviewId ? 'COMMENT_REVIEW' : 'COMMENT_CONTENT';
      const targetId = reviewId || contentId!;
      await this.createActivity({
        userId,
        type: activityType,
        targetId,
        targetType: reviewId ? 'REVIEW' : 'CONTENT',
        metadata: {
          commentId: comment.id,
          commentPreview: sanitizedContent.substring(0, 100)
        }
      });

      Logger.info('Comment added successfully', {
        userId,
        commentId: comment.id,
        targetType: reviewId ? 'review' : 'content',
        category: 'social_service'
      });

      return {
        id: comment.id,
        content: comment.content,
        createdAt: comment.createdAt,
        user: comment.user,
        repliesCount: comment._count.replies,
        likesCount: comment._count.likes,
        parentCommentId: comment.parentCommentId
      };

    } catch (error) {
      Logger.error('Failed to add comment', error, {
        userId: params.userId,
        category: 'social_service'
      });
      throw error;
    }
  }

  // ===== USER LISTS =====

  /**
   * Create a user list
   * 
   * USER LISTS EXPLANATION:
   * - Users can create custom lists of content (Watchlist, Favorites, etc.)
   * - Lists can be private or public for sharing
   * - Enables content curation and organization
   * - Other users can follow interesting lists
   */
  async createUserList(params: {
    userId: string;
    name: string;
    description?: string;
    isPublic?: boolean;
    isCollaborative?: boolean;
  }) {
    try {
      const {
        userId,
        name,
        description,
        isPublic = true,
        isCollaborative = false
      } = params;

      Logger.debug('Creating user list', {
        userId,
        name,
        isPublic,
        category: 'social_service'
      });

      // Sanitize inputs
      const sanitizedName = sanitizeInput(name);
      const sanitizedDescription = description ? sanitizeInput(description) : null;

      if (!sanitizedName || sanitizedName.trim().length === 0) {
        throw new ValidationError('List name cannot be empty');
      }

      // Check if user already has a list with this name
      const existingList = await this.db.userList.findFirst({
        where: {
          userId,
          name: sanitizedName
        }
      });

      if (existingList) {
        throw new ConflictError('You already have a list with this name');
      }

      // Create the list
      const userList = await this.db.userList.create({
        data: {
          userId,
          name: sanitizedName,
          description: sanitizedDescription,
          isPublic,
          isCollaborative,
          createdAt: new Date()
        },
        include: {
          user: {
            select: {
              id: true,
              username: true,
              profile: {
                select: {
                  displayName: true,
                  avatar: true
                }
              }
            }
          },
          _count: {
            select: {
              items: true,
              followers: true
            }
          }
        }
      });

      // Create activity record
      await this.createActivity({
        userId,
        type: 'CREATE_LIST',
        targetId: userList.id,
        targetType: 'LIST',
        metadata: {
          listName: sanitizedName,
          isPublic
        }
      });

      Logger.info('User list created successfully', {
        userId,
        listId: userList.id,
        name: sanitizedName,
        category: 'social_service'
      });

      return {
        id: userList.id,
        name: userList.name,
        description: userList.description,
        isPublic: userList.isPublic,
        isCollaborative: userList.isCollaborative,
        createdAt: userList.createdAt,
        user: userList.user,
        itemsCount: userList._count.items,
        followersCount: userList._count.followers
      };

    } catch (error) {
      Logger.error('Failed to create user list', error, {
        userId: params.userId,
        name: params.name,
        category: 'social_service'
      });
      throw error;
    }
  }

  /**
   * Add content to user list
   */
  async addToUserList(params: {
    userId: string;
    listId: string;
    contentId: string;
    note?: string;
  }) {
    try {
      const { userId, listId, contentId, note } = params;

      Logger.debug('Adding content to user list', {
        userId,
        listId,
        contentId,
        category: 'social_service'
      });

      // Verify list ownership or collaboration permission
      const userList = await this.db.userList.findUnique({
        where: { id: listId },
        include: {
          collaborators: {
            where: { userId },
            select: { canAdd: true }
          }
        }
      });

      if (!userList) {
        throw new NotFoundError('User list', listId);
      }

      const canAdd = userList.userId === userId || 
        (userList.isCollaborative && userList.collaborators.some(c => c.canAdd));

      if (!canAdd) {
        throw new UnauthorizedError('You do not have permission to add to this list');
      }

      // Check if content exists
      const content = await this.db.content.findUnique({
        where: { id: contentId },
        select: { id: true, title: true, isActive: true }
      });

      if (!content || !content.isActive) {
        throw new NotFoundError('Content', contentId);
      }

      // Check if content is already in the list
      const existingItem = await this.db.listItem.findUnique({
        where: {
          listId_contentId: {
            listId,
            contentId
          }
        }
      });

      if (existingItem) {
        throw new ConflictError('Content is already in this list');
      }

      // Add content to list
      const listItem = await this.db.listItem.create({
        data: {
          listId,
          contentId,
          addedById: userId,
          note: note ? sanitizeInput(note) : null,
          addedAt: new Date()
        },
        include: {
          content: {
            select: {
              id: true,
              title: true,
              type: true,
              posterUrl: true,
              releaseYear: true
            }
          }
        }
      });

      // Create activity record if adding to own list
      if (userList.userId === userId) {
        await this.createActivity({
          userId,
          type: 'ADD_TO_LIST',
          targetId: contentId,
          targetType: 'CONTENT',
          metadata: {
            listId,
            listName: userList.name,
            contentTitle: content.title
          }
        });
      }

      Logger.info('Content added to user list successfully', {
        userId,
        listId,
        contentId,
        itemId: listItem.id,
        category: 'social_service'
      });

      return {
        id: listItem.id,
        content: listItem.content,
        note: listItem.note,
        addedAt: listItem.addedAt,
        addedById: listItem.addedById
      };

    } catch (error) {
      Logger.error('Failed to add content to user list', error, {
        userId: params.userId,
        listId: params.listId,
        contentId: params.contentId,
        category: 'social_service'
      });
      throw error;
    }
  }

  // ===== ACTIVITY FEED =====

  /**
   * Get user's activity feed
   * 
   * ACTIVITY FEED EXPLANATION:
   * - Shows activities from users you follow
   * - Includes reviews, lists, follows, and other social actions
   * - Helps discover new content through social connections
   * - Creates engagement and community feeling
   */
  async getActivityFeed(userId: string, params: {
    page?: number;
    limit?: number;
    types?: string[];
  } = {}) {
    try {
      const { page = 1, limit = 20, types } = params;
      const offset = calculatePaginationOffset(page, limit);

      Logger.debug('Getting activity feed', {
        userId,
        page,
        limit,
        types,
        category: 'social_service'
      });

      // Get users that the current user is following
      const following = await this.db.follow.findMany({
        where: { followerId: userId },
        select: { followeeId: true }
      });

      const followingIds = following.map(f => f.followeeId);
      followingIds.push(userId); // Include user's own activities

      // Build where clause
      const whereClause: any = {
        userId: { in: followingIds }
      };

      if (types?.length) {
        whereClause.type = { in: types };
      }

      const [activities, totalCount] = await Promise.all([
        this.db.activity.findMany({
          where: whereClause,
          include: {
            user: {
              select: {
                id: true,
                username: true,
                profile: {
                  select: {
                    displayName: true,
                    avatar: true
                  }
                }
              }
            }
          },
          orderBy: { createdAt: 'desc' },
          skip: offset,
          take: limit
        }),
        this.db.activity.count({ where: whereClause })
      ]);

      return {
        activities: activities.map(activity => ({
          id: activity.id,
          type: activity.type,
          targetId: activity.targetId,
          targetType: activity.targetType,
          metadata: activity.metadata,
          createdAt: activity.createdAt,
          user: activity.user
        })),
        pagination: {
          page,
          limit,
          totalCount,
          totalPages: Math.ceil(totalCount / limit),
          hasNext: page * limit < totalCount,
          hasPrev: page > 1
        }
      };

    } catch (error) {
      Logger.error('Failed to get activity feed', error, {
        userId,
        category: 'social_service'
      });
      throw error;
    }
  }

  // ===== HELPER METHODS =====

  private async updateFollowerCount(userId: string, delta: number) {
    await this.db.user.update({
      where: { id: userId },
      data: {
        profile: {
          update: {
            followersCount: { increment: delta }
          }
        }
      }
    }).catch(() => {
      // Handle case where profile doesn't exist
      Logger.debug('Profile not found for follower count update', { userId });
    });
  }

  private async updateFollowingCount(userId: string, delta: number) {
    await this.db.user.update({
      where: { id: userId },
      data: {
        profile: {
          update: {
            followingCount: { increment: delta }
          }
        }
      }
    }).catch(() => {
      // Handle case where profile doesn't exist
      Logger.debug('Profile not found for following count update', { userId });
    });
  }

  private async updateContentRating(contentId: string) {
    const ratings = await this.db.review.findMany({
      where: { contentId },
      select: { rating: true }
    });

    if (ratings.length > 0) {
      const averageRating = ratings.reduce((sum, r) => sum + r.rating, 0) / ratings.length;
      await this.db.content.update({
        where: { id: contentId },
        data: { 
          averageRating,
          ratingCount: ratings.length
        }
      });
    }
  }

  private async createActivity(params: {
    userId: string;
    type: string;
    targetId: string;
    targetType: string;
    metadata: any;
  }) {
    try {
      await this.db.activity.create({
        data: {
          userId: params.userId,
          type: params.type,
          targetId: params.targetId,
          targetType: params.targetType,
          metadata: params.metadata,
          createdAt: new Date()
        }
      });
    } catch (error) {
      Logger.warn('Failed to create activity record', error, {
        userId: params.userId,
        type: params.type,
        category: 'social_service'
      });
      // Don't throw - activity creation shouldn't break main functionality
    }
  }
}
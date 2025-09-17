const prisma = require('../config/database');
const { createResponse, createErrorResponse, paginate, getPaginationInfo } = require('../utils/helpers');

// Get user's My List
const getMyList = async (req, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const { skip, take } = paginate(page, limit);

    const [myListItems, total] = await Promise.all([
      prisma.myList.findMany({
        where: { profileId: req.profileId },
        skip,
        take,
        orderBy: { addedAt: 'desc' },
        select: {
          id: true,
          addedAt: true,
          movie: {
            select: {
              id: true,
              title: true,
              description: true,
              thumbnailUrl: true,
              bannerUrl: true,
              duration: true,
              genre: true,
              year: true,
              ageRating: true,
              cast: true,
              director: true,
              views: true,
              createdAt: true
            }
          },
          series: {
            select: {
              id: true,
              title: true,
              description: true,
              thumbnailUrl: true,
              bannerUrl: true,
              genre: true,
              year: true,
              ageRating: true,
              cast: true,
              creator: true,
              createdAt: true,
              _count: {
                select: {
                  seasons: true
                }
              }
            }
          }
        }
      }),
      prisma.myList.count({
        where: { profileId: req.profileId }
      })
    ]);

    // Format the response to include content with type
    const formattedList = myListItems.map(item => {
      if (item.movie) {
        return {
          id: item.id,
          type: 'movie',
          addedAt: item.addedAt,
          content: {
            ...item.movie,
            cast: JSON.parse(item.movie.cast || '[]')
          }
        };
      } else if (item.series) {
        return {
          id: item.id,
          type: 'series',
          addedAt: item.addedAt,
          content: {
            ...item.series,
            cast: JSON.parse(item.series.cast || '[]'),
            seasonCount: item.series._count.seasons,
            _count: undefined
          }
        };
      }
      return null;
    }).filter(Boolean);

    const pagination = getPaginationInfo(total, page, limit);

    res.json(
      createResponse(true, 'My List retrieved successfully', formattedList, pagination)
    );

  } catch (error) {
    next(error);
  }
};

// Add content to My List
const addToMyList = async (req, res, next) => {
  try {
    const { contentId, contentType } = req.body;

    if (!contentId || !contentType) {
      return res.status(400).json(
        createErrorResponse('Content ID and content type are required')
      );
    }

    if (!['movie', 'series'].includes(contentType)) {
      return res.status(400).json(
        createErrorResponse('Content type must be either "movie" or "series"')
      );
    }

    // Check if content exists
    let content;
    if (contentType === 'movie') {
      content = await prisma.movie.findUnique({
        where: { id: contentId },
        select: { id: true, title: true }
      });
    } else {
      content = await prisma.series.findUnique({
        where: { id: contentId },
        select: { id: true, title: true }
      });
    }

    if (!content) {
      return res.status(404).json(
        createErrorResponse(`${contentType} not found`)
      );
    }

    // Check if already in list
    const existingItem = await prisma.myList.findFirst({
      where: {
        profileId: req.profileId,
        ...(contentType === 'movie' ? { movieId: contentId } : { seriesId: contentId })
      }
    });

    if (existingItem) {
      return res.status(400).json(
        createErrorResponse('Content already in your list')
      );
    }

    // Add to list
    const myListItem = await prisma.myList.create({
      data: {
        profileId: req.profileId,
        ...(contentType === 'movie' ? { movieId: contentId } : { seriesId: contentId })
      },
      select: {
        id: true,
        addedAt: true
      }
    });

    res.status(201).json(
      createResponse(true, 'Added to My List successfully', {
        ...myListItem,
        contentType,
        contentTitle: content.title
      })
    );

  } catch (error) {
    next(error);
  }
};

// Remove content from My List
const removeFromMyList = async (req, res, next) => {
  try {
    const { contentId } = req.params;
    const { contentType } = req.query;

    if (!contentType || !['movie', 'series'].includes(contentType)) {
      return res.status(400).json(
        createErrorResponse('Valid content type is required (movie or series)')
      );
    }

    const existingItem = await prisma.myList.findFirst({
      where: {
        profileId: req.profileId,
        ...(contentType === 'movie' ? { movieId: contentId } : { seriesId: contentId })
      }
    });

    if (!existingItem) {
      return res.status(404).json(
        createErrorResponse('Content not found in your list')
      );
    }

    await prisma.myList.delete({
      where: { id: existingItem.id }
    });

    res.json(
      createResponse(true, 'Removed from My List successfully')
    );

  } catch (error) {
    next(error);
  }
};

// Get continue watching (watch history with incomplete content)
const getContinueWatching = async (req, res, next) => {
  try {
    const { limit = 20 } = req.query;

    const watchHistory = await prisma.watchHistory.findMany({
      where: {
        profileId: req.profileId,
        completed: false,
        progress: { gt: 0 }
      },
      take: parseInt(limit),
      orderBy: { watchedAt: 'desc' },
      select: {
        id: true,
        progress: true,
        duration: true,
        watchedAt: true,
        movie: {
          select: {
            id: true,
            title: true,
            description: true,
            thumbnailUrl: true,
            bannerUrl: true,
            duration: true,
            genre: true,
            year: true,
            ageRating: true,
            cast: true,
            director: true
          }
        },
        episode: {
          select: {
            id: true,
            episodeNumber: true,
            title: true,
            description: true,
            thumbnailUrl: true,
            duration: true,
            season: {
              select: {
                id: true,
                seasonNumber: true,
                title: true,
                series: {
                  select: {
                    id: true,
                    title: true,
                    thumbnailUrl: true,
                    bannerUrl: true,
                    genre: true,
                    year: true,
                    ageRating: true
                  }
                }
              }
            }
          }
        }
      }
    });

    // Format the response
    const formattedHistory = watchHistory.map(item => {
      const progressPercentage = Math.round((item.progress / item.duration) * 100);

      if (item.movie) {
        return {
          id: item.id,
          type: 'movie',
          progress: item.progress,
          duration: item.duration,
          progressPercentage,
          watchedAt: item.watchedAt,
          content: {
            ...item.movie,
            cast: JSON.parse(item.movie.cast || '[]')
          }
        };
      } else if (item.episode) {
        return {
          id: item.id,
          type: 'episode',
          progress: item.progress,
          duration: item.duration,
          progressPercentage,
          watchedAt: item.watchedAt,
          content: {
            ...item.episode,
            series: item.episode.season.series
          }
        };
      }
      return null;
    }).filter(Boolean);

    res.json(
      createResponse(true, 'Continue watching retrieved successfully', formattedHistory)
    );

  } catch (error) {
    next(error);
  }
};

// Update watch progress
const updateWatchProgress = async (req, res, next) => {
  try {
    const { contentId, contentType, progress, duration } = req.body;

    if (!contentId || !contentType || progress === undefined || !duration) {
      return res.status(400).json(
        createErrorResponse('Content ID, content type, progress, and duration are required')
      );
    }

    if (!['movie', 'episode'].includes(contentType)) {
      return res.status(400).json(
        createErrorResponse('Content type must be either "movie" or "episode"')
      );
    }

    // Validate progress
    if (progress < 0 || progress > duration) {
      return res.status(400).json(
        createErrorResponse('Invalid progress value')
      );
    }

    // Check if content exists
    let content;
    if (contentType === 'movie') {
      content = await prisma.movie.findUnique({
        where: { id: contentId },
        select: { id: true }
      });
    } else {
      content = await prisma.episode.findUnique({
        where: { id: contentId },
        select: { id: true }
      });
    }

    if (!content) {
      return res.status(404).json(
        createErrorResponse(`${contentType} not found`)
      );
    }

    // Calculate if completed (90% or more)
    const completed = (progress / duration) >= 0.9;

    // Update or create watch history
    const watchHistory = await prisma.watchHistory.upsert({
      where: {
        ...(contentType === 'movie' 
          ? { profileId_movieId: { profileId: req.profileId, movieId: contentId } }
          : { profileId_episodeId: { profileId: req.profileId, episodeId: contentId } }
        )
      },
      update: {
        progress,
        duration,
        completed,
        watchedAt: new Date()
      },
      create: {
        profileId: req.profileId,
        progress,
        duration,
        completed,
        ...(contentType === 'movie' ? { movieId: contentId } : { episodeId: contentId })
      },
      select: {
        id: true,
        progress: true,
        duration: true,
        completed: true,
        watchedAt: true
      }
    });

    res.json(
      createResponse(true, 'Watch progress updated successfully', {
        ...watchHistory,
        progressPercentage: Math.round((progress / duration) * 100)
      })
    );

  } catch (error) {
    next(error);
  }
};

// Get full watch history
const getWatchHistory = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, completed } = req.query;
    const { skip, take } = paginate(page, limit);

    const where = { profileId: req.profileId };
    if (completed !== undefined) {
      where.completed = completed === 'true';
    }

    const [watchHistory, total] = await Promise.all([
      prisma.watchHistory.findMany({
        where,
        skip,
        take,
        orderBy: { watchedAt: 'desc' },
        select: {
          id: true,
          progress: true,
          duration: true,
          completed: true,
          watchedAt: true,
          movie: {
            select: {
              id: true,
              title: true,
              description: true,
              thumbnailUrl: true,
              duration: true,
              genre: true,
              year: true,
              ageRating: true,
              cast: true,
              director: true
            }
          },
          episode: {
            select: {
              id: true,
              episodeNumber: true,
              title: true,
              description: true,
              thumbnailUrl: true,
              duration: true,
              season: {
                select: {
                  id: true,
                  seasonNumber: true,
                  title: true,
                  series: {
                    select: {
                      id: true,
                      title: true,
                      thumbnailUrl: true,
                      genre: true,
                      year: true,
                      ageRating: true
                    }
                  }
                }
              }
            }
          }
        }
      }),
      prisma.watchHistory.count({ where })
    ]);

    // Format the response
    const formattedHistory = watchHistory.map(item => {
      const progressPercentage = Math.round((item.progress / item.duration) * 100);

      if (item.movie) {
        return {
          id: item.id,
          type: 'movie',
          progress: item.progress,
          duration: item.duration,
          progressPercentage,
          completed: item.completed,
          watchedAt: item.watchedAt,
          content: {
            ...item.movie,
            cast: JSON.parse(item.movie.cast || '[]')
          }
        };
      } else if (item.episode) {
        return {
          id: item.id,
          type: 'episode',
          progress: item.progress,
          duration: item.duration,
          progressPercentage,
          completed: item.completed,
          watchedAt: item.watchedAt,
          content: {
            ...item.episode,
            series: item.episode.season.series
          }
        };
      }
      return null;
    }).filter(Boolean);

    const pagination = getPaginationInfo(total, page, limit);

    res.json(
      createResponse(true, 'Watch history retrieved successfully', formattedHistory, pagination)
    );

  } catch (error) {
    next(error);
  }
};

// Like/Dislike content
const likeContent = async (req, res, next) => {
  try {
    const { contentId } = req.params;
    const { contentType, isLike } = req.body;

    if (!contentType || !['movie', 'series'].includes(contentType)) {
      return res.status(400).json(
        createErrorResponse('Valid content type is required (movie or series)')
      );
    }

    if (isLike === undefined) {
      return res.status(400).json(
        createErrorResponse('isLike is required (true for like, false for dislike)')
      );
    }

    // Check if content exists
    let content;
    if (contentType === 'movie') {
      content = await prisma.movie.findUnique({
        where: { id: contentId },
        select: { id: true, title: true }
      });
    } else {
      content = await prisma.series.findUnique({
        where: { id: contentId },
        select: { id: true, title: true }
      });
    }

    if (!content) {
      return res.status(404).json(
        createErrorResponse(`${contentType} not found`)
      );
    }

    // Update or create like
    const like = await prisma.like.upsert({
      where: {
        ...(contentType === 'movie'
          ? { profileId_movieId: { profileId: req.profileId, movieId: contentId } }
          : { profileId_seriesId: { profileId: req.profileId, seriesId: contentId } }
        )
      },
      update: {
        isLike: Boolean(isLike)
      },
      create: {
        profileId: req.profileId,
        isLike: Boolean(isLike),
        ...(contentType === 'movie' ? { movieId: contentId } : { seriesId: contentId })
      },
      select: {
        id: true,
        isLike: true,
        createdAt: true
      }
    });

    res.json(
      createResponse(true, `${isLike ? 'Liked' : 'Disliked'} successfully`, {
        ...like,
        contentType,
        contentTitle: content.title
      })
    );

  } catch (error) {
    next(error);
  }
};

// Remove like/dislike
const removeLike = async (req, res, next) => {
  try {
    const { contentId } = req.params;
    const { contentType } = req.query;

    if (!contentType || !['movie', 'series'].includes(contentType)) {
      return res.status(400).json(
        createErrorResponse('Valid content type is required (movie or series)')
      );
    }

    const existingLike = await prisma.like.findFirst({
      where: {
        profileId: req.profileId,
        ...(contentType === 'movie' ? { movieId: contentId } : { seriesId: contentId })
      }
    });

    if (!existingLike) {
      return res.status(404).json(
        createErrorResponse('Like/dislike not found')
      );
    }

    await prisma.like.delete({
      where: { id: existingLike.id }
    });

    res.json(
      createResponse(true, 'Like/dislike removed successfully')
    );

  } catch (error) {
    next(error);
  }
};

// Get recommendations based on likes and watch history
const getRecommendations = async (req, res, next) => {
  try {
    const { limit = 20 } = req.query;

    // Get user's liked genres and content
    const [likedMovies, likedSeries, watchHistory] = await Promise.all([
      prisma.like.findMany({
        where: {
          profileId: req.profileId,
          isLike: true,
          movieId: { not: null }
        },
        select: {
          movie: {
            select: {
              genre: true
            }
          }
        }
      }),
      prisma.like.findMany({
        where: {
          profileId: req.profileId,
          isLike: true,
          seriesId: { not: null }
        },
        select: {
          series: {
            select: {
              genre: true
            }
          }
        }
      }),
      prisma.watchHistory.findMany({
        where: {
          profileId: req.profileId,
          completed: true
        },
        select: {
          movie: {
            select: {
              genre: true
            }
          },
          episode: {
            select: {
              season: {
                select: {
                  series: {
                    select: {
                      genre: true
                    }
                  }
                }
              }
            }
          }
        }
      })
    ]);

    // Extract preferred genres
    const preferredGenres = new Set();
    
    likedMovies.forEach(item => {
      if (item.movie?.genre) preferredGenres.add(item.movie.genre);
    });
    
    likedSeries.forEach(item => {
      if (item.series?.genre) preferredGenres.add(item.series.genre);
    });
    
    watchHistory.forEach(item => {
      if (item.movie?.genre) preferredGenres.add(item.movie.genre);
      if (item.episode?.season?.series?.genre) {
        preferredGenres.add(item.episode.season.series.genre);
      }
    });

    const genresArray = Array.from(preferredGenres);
    
    if (genresArray.length === 0) {
      // If no preferences, return trending content
      const [trendingMovies, trendingSeries] = await Promise.all([
        prisma.movie.findMany({
          take: Math.ceil(parseInt(limit) / 2),
          orderBy: { views: 'desc' },
          select: {
            id: true,
            title: true,
            description: true,
            thumbnailUrl: true,
            bannerUrl: true,
            duration: true,
            genre: true,
            year: true,
            ageRating: true,
            cast: true,
            director: true,
            views: true
          }
        }),
        prisma.series.findMany({
          take: Math.floor(parseInt(limit) / 2),
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            title: true,
            description: true,
            thumbnailUrl: true,
            bannerUrl: true,
            genre: true,
            year: true,
            ageRating: true,
            cast: true,
            creator: true,
            _count: {
              select: {
                seasons: true
              }
            }
          }
        })
      ]);

      const recommendations = [
        ...trendingMovies.map(movie => ({
          type: 'movie',
          content: {
            ...movie,
            cast: JSON.parse(movie.cast || '[]')
          }
        })),
        ...trendingSeries.map(series => ({
          type: 'series',
          content: {
            ...series,
            cast: JSON.parse(series.cast || '[]'),
            seasonCount: series._count.seasons,
            _count: undefined
          }
        }))
      ];

      return res.json(
        createResponse(true, 'Recommendations retrieved successfully', recommendations)
      );
    }

    // Get recommendations based on preferred genres
    const [recommendedMovies, recommendedSeries] = await Promise.all([
      prisma.movie.findMany({
        where: {
          genre: { in: genresArray }
        },
        take: Math.ceil(parseInt(limit) / 2),
        orderBy: { views: 'desc' },
        select: {
          id: true,
          title: true,
          description: true,
          thumbnailUrl: true,
          bannerUrl: true,
          duration: true,
          genre: true,
          year: true,
          ageRating: true,
          cast: true,
          director: true,
          views: true
        }
      }),
      prisma.series.findMany({
        where: {
          genre: { in: genresArray }
        },
        take: Math.floor(parseInt(limit) / 2),
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          title: true,
          description: true,
          thumbnailUrl: true,
          bannerUrl: true,
          genre: true,
          year: true,
          ageRating: true,
          cast: true,
          creator: true,
          _count: {
            select: {
              seasons: true
            }
          }
        }
      })
    ]);

    const recommendations = [
      ...recommendedMovies.map(movie => ({
        type: 'movie',
        content: {
          ...movie,
          cast: JSON.parse(movie.cast || '[]')
        }
      })),
      ...recommendedSeries.map(series => ({
        type: 'series',
        content: {
          ...series,
          cast: JSON.parse(series.cast || '[]'),
          seasonCount: series._count.seasons,
          _count: undefined
        }
      }))
    ];

    res.json(
      createResponse(true, 'Recommendations retrieved successfully', recommendations)
    );

  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMyList,
  addToMyList,
  removeFromMyList,
  getContinueWatching,
  updateWatchProgress,
  getWatchHistory,
  likeContent,
  removeLike,
  getRecommendations
};
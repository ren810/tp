const prisma = require('../config/database');
const { createResponse, createErrorResponse, paginate, getPaginationInfo, extractPublicId } = require('../utils/helpers');
const { deleteFile } = require('../config/cloudinary');

// Get comprehensive platform statistics for dashboard
const getStats = async (req, res, next) => {
  try {
    const [
      totalUsers,
      totalProfiles,
      totalMovies,
      totalSeries,
      totalSeasons,
      totalEpisodes,
      totalWatchTime,
      topGenres,
      recentUsers,
      topMovies,
      topSeries,
      userGrowth,
      contentGrowth,
      watchHistoryCount,
      myListCount
    ] = await Promise.all([
      // Basic counts
      prisma.user.count(),
      prisma.profile.count(),
      prisma.movie.count(),
      prisma.series.count(),
      prisma.season.count(),
      prisma.episode.count(),
      
      // Watch time
      prisma.watchHistory.aggregate({
        _sum: { progress: true }
      }),
      
      // Top genres
      prisma.movie.groupBy({
        by: ['genre'],
        _count: { genre: true },
        orderBy: { _count: { genre: 'desc' } },
        take: 5
      }),
      
      // Recent users (last 7 days)
      prisma.user.count({
        where: {
          createdAt: {
            gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
          }
        }
      }),
      
      // Top movies by views
      prisma.movie.findMany({
        take: 10,
        orderBy: { views: 'desc' },
        select: {
          id: true,
          title: true,
          views: true,
          genre: true,
          year: true,
          thumbnailUrl: true
        }
      }),
      
      // Top series by total episode views
      prisma.series.findMany({
        take: 10,
        select: {
          id: true,
          title: true,
          genre: true,
          year: true,
          thumbnailUrl: true,
          seasons: {
            select: {
              episodes: {
                select: {
                  views: true
                }
              }
            }
          }
        }
      }),
      
      // User growth (last 30 days)
      prisma.user.groupBy({
        by: ['createdAt'],
        _count: { id: true },
        where: {
          createdAt: {
            gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
          }
        },
        orderBy: { createdAt: 'asc' }
      }),
      
      // Content growth (last 30 days)
      prisma.movie.groupBy({
        by: ['createdAt'],
        _count: { id: true },
        where: {
          createdAt: {
            gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
          }
        },
        orderBy: { createdAt: 'asc' }
      }),
      
      // Total watch history entries
      prisma.watchHistory.count(),
      
      // Total My List entries
      prisma.myList.count()
    ]);

    // Calculate series views
    const seriesWithViews = topSeries.map(series => ({
      ...series,
      totalViews: series.seasons.reduce((total, season) => {
        return total + season.episodes.reduce((episodeTotal, episode) => {
          return episodeTotal + episode.views;
        }, 0);
      }, 0),
      seasons: undefined
    })).sort((a, b) => b.totalViews - a.totalViews);

    const stats = {
      // Overview stats
      overview: {
        totalUsers,
        totalProfiles,
        totalContent: totalMovies + totalSeries,
        totalWatchTime: Math.round((totalWatchTime._sum.progress || 0) / 3600 * 100) / 100,
        recentUsers: recentUsers,
        watchHistoryCount,
        myListCount
      },
      
      // Detailed content stats
      content: {
        movies: totalMovies,
        series: totalSeries,
        seasons: totalSeasons,
        episodes: totalEpisodes,
        total: totalMovies + totalSeries
      },
      
      // User analytics
      users: {
        total: totalUsers,
        profiles: totalProfiles,
        averageProfilesPerUser: totalUsers > 0 ? Math.round((totalProfiles / totalUsers) * 100) / 100 : 0,
        recentSignups: recentUsers
      },
      
      // Engagement metrics
      engagement: {
        totalWatchTimeSeconds: totalWatchTime._sum.progress || 0,
        totalWatchTimeHours: Math.round((totalWatchTime._sum.progress || 0) / 3600 * 100) / 100,
        totalWatchSessions: watchHistoryCount,
        totalMyListItems: myListCount,
        averageWatchTimePerUser: totalUsers > 0 ? Math.round(((totalWatchTime._sum.progress || 0) / 3600) / totalUsers * 100) / 100 : 0
      },
      
      // Top content
      topContent: {
        movies: topMovies,
        series: seriesWithViews,
        genres: topGenres.map(genre => ({
          name: genre.genre,
          count: genre._count.genre
        }))
      },
      
      // Growth analytics
      analytics: {
        userGrowth: userGrowth.map(item => ({
          date: item.createdAt.toISOString().split('T')[0],
          count: item._count.id
        })),
        contentGrowth: contentGrowth.map(item => ({
          date: item.createdAt.toISOString().split('T')[0],
          count: item._count.id
        }))
      }
    };

    res.json(
      createResponse(true, 'Platform statistics retrieved successfully', stats)
    );

  } catch (error) {
    next(error);
  }
};

// Get all users (admin only)
const getUsers = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, search } = req.query;
    const { skip, take } = paginate(page, limit);

    const where = {};
    if (search) {
      where.email = { contains: search, mode: 'insensitive' };
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          isAdmin: true,
          createdAt: true,
          _count: {
            select: {
              profiles: true
            }
          }
        }
      }),
      prisma.user.count({ where })
    ]);

    const usersWithProfileCount = users.map(user => ({
      ...user,
      profileCount: user._count.profiles,
      _count: undefined
    }));

    const pagination = getPaginationInfo(total, page, limit);

    res.json(
      createResponse(true, 'Users retrieved successfully', usersWithProfileCount, pagination)
    );

  } catch (error) {
    next(error);
  }
};

// Delete user (admin only)
const deleteUser = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (id === req.user.id) {
      return res.status(400).json(
        createErrorResponse('Cannot delete your own account')
      );
    }

    const user = await prisma.user.findUnique({
      where: { id },
      select: { id: true, email: true, isAdmin: true }
    });

    if (!user) {
      return res.status(404).json(
        createErrorResponse('User not found')
      );
    }

    // Don't allow deleting other admin users
    if (user.isAdmin) {
      return res.status(403).json(
        createErrorResponse('Cannot delete admin users')
      );
    }

    // Delete user (profiles and related data will be cascade deleted)
    await prisma.user.delete({
      where: { id }
    });

    res.json(
      createResponse(true, 'User deleted successfully')
    );

  } catch (error) {
    next(error);
  }
};

// Add new movie
const addMovie = async (req, res, next) => {
  try {
    const {
      title,
      description,
      duration,
      genre,
      year,
      ageRating,
      cast,
      director
    } = req.body;

    // Validation
    if (!title || !description || !duration || !genre || !year || !ageRating || !director) {
      return res.status(400).json(
        createErrorResponse('All required fields must be provided')
      );
    }

    if (!req.files || !req.files.video || !req.files.thumbnail) {
      return res.status(400).json(
        createErrorResponse('Video and thumbnail files are required')
      );
    }

    // Validate cast (should be JSON array string)
    let parsedCast;
    try {
      parsedCast = JSON.parse(cast || '[]');
      if (!Array.isArray(parsedCast)) {
        throw new Error('Cast must be an array');
      }
    } catch (error) {
      return res.status(400).json(
        createErrorResponse('Cast must be a valid JSON array')
      );
    }

    // Get file URLs from Cloudinary uploads
    const videoUrl = req.files.video[0].path;
    const thumbnailUrl = req.files.thumbnail[0].path;
    const bannerUrl = req.files.banner ? req.files.banner[0].path : null;

    // Create movie
    const movie = await prisma.movie.create({
      data: {
        title: title.trim(),
        description: description.trim(),
        videoUrl,
        thumbnailUrl,
        bannerUrl,
        duration: parseInt(duration),
        genre: genre.trim(),
        year: parseInt(year),
        ageRating: ageRating.trim(),
        cast: JSON.stringify(parsedCast),
        director: director.trim()
      },
      select: {
        id: true,
        title: true,
        description: true,
        videoUrl: true,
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
    });

    // Parse cast for response
    const movieWithParsedCast = {
      ...movie,
      cast: JSON.parse(movie.cast)
    };

    res.status(201).json(
      createResponse(true, 'Movie added successfully', movieWithParsedCast)
    );

  } catch (error) {
    // If error occurs, clean up uploaded files
    if (req.files) {
      const filesToDelete = [];
      if (req.files.video) filesToDelete.push(...req.files.video);
      if (req.files.thumbnail) filesToDelete.push(...req.files.thumbnail);
      if (req.files.banner) filesToDelete.push(...req.files.banner);
      
      filesToDelete.forEach(async (file) => {
        try {
          const publicId = extractPublicId(file.path);
          if (publicId) {
            await deleteFile(publicId, file.resource_type || 'auto');
          }
        } catch (deleteError) {
          console.error('Error deleting uploaded file:', deleteError);
        }
      });
    }
    next(error);
  }
};

// Update movie
const updateMovie = async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      title,
      description,
      duration,
      genre,
      year,
      ageRating,
      cast,
      director
    } = req.body;

    const existingMovie = await prisma.movie.findUnique({
      where: { id }
    });

    if (!existingMovie) {
      return res.status(404).json(
        createErrorResponse('Movie not found')
      );
    }

    const updateData = {};

    // Update basic fields if provided
    if (title !== undefined) updateData.title = title.trim();
    if (description !== undefined) updateData.description = description.trim();
    if (duration !== undefined) updateData.duration = parseInt(duration);
    if (genre !== undefined) updateData.genre = genre.trim();
    if (year !== undefined) updateData.year = parseInt(year);
    if (ageRating !== undefined) updateData.ageRating = ageRating.trim();
    if (director !== undefined) updateData.director = director.trim();

    // Update cast if provided
    if (cast !== undefined) {
      try {
        const parsedCast = JSON.parse(cast);
        if (!Array.isArray(parsedCast)) {
          throw new Error('Cast must be an array');
        }
        updateData.cast = JSON.stringify(parsedCast);
      } catch (error) {
        return res.status(400).json(
          createErrorResponse('Cast must be a valid JSON array')
        );
      }
    }

    // Update files if provided
    if (req.files) {
      if (req.files.video && req.files.video[0]) {
        // Delete old video
        const oldVideoPublicId = extractPublicId(existingMovie.videoUrl);
        if (oldVideoPublicId) {
          try {
            await deleteFile(oldVideoPublicId, 'video');
          } catch (deleteError) {
            console.error('Error deleting old video:', deleteError);
          }
        }
        updateData.videoUrl = req.files.video[0].path;
      }

      if (req.files.thumbnail && req.files.thumbnail[0]) {
        // Delete old thumbnail
        const oldThumbnailPublicId = extractPublicId(existingMovie.thumbnailUrl);
        if (oldThumbnailPublicId) {
          try {
            await deleteFile(oldThumbnailPublicId, 'image');
          } catch (deleteError) {
            console.error('Error deleting old thumbnail:', deleteError);
          }
        }
        updateData.thumbnailUrl = req.files.thumbnail[0].path;
      }

      if (req.files.banner && req.files.banner[0]) {
        // Delete old banner if exists
        if (existingMovie.bannerUrl) {
          const oldBannerPublicId = extractPublicId(existingMovie.bannerUrl);
          if (oldBannerPublicId) {
            try {
              await deleteFile(oldBannerPublicId, 'image');
            } catch (deleteError) {
              console.error('Error deleting old banner:', deleteError);
            }
          }
        }
        updateData.bannerUrl = req.files.banner[0].path;
      }
    }

    // Update movie
    const updatedMovie = await prisma.movie.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        title: true,
        description: true,
        videoUrl: true,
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
    });

    const movieWithParsedCast = {
      ...updatedMovie,
      cast: JSON.parse(updatedMovie.cast)
    };

    res.json(
      createResponse(true, 'Movie updated successfully', movieWithParsedCast)
    );

  } catch (error) {
    next(error);
  }
};

// Delete movie
const deleteMovie = async (req, res, next) => {
  try {
    const { id } = req.params;

    const movie = await prisma.movie.findUnique({
      where: { id }
    });

    if (!movie) {
      return res.status(404).json(
        createErrorResponse('Movie not found')
      );
    }

    // Delete movie from database first
    await prisma.movie.delete({
      where: { id }
    });

    // Delete files from Cloudinary
    const filesToDelete = [
      { url: movie.videoUrl, resourceType: 'video' },
      { url: movie.thumbnailUrl, resourceType: 'image' },
      { url: movie.bannerUrl, resourceType: 'image' }
    ];

    filesToDelete.forEach(async (file) => {
      if (file.url) {
        try {
          const publicId = extractPublicId(file.url);
          if (publicId) {
            await deleteFile(publicId, file.resourceType);
          }
        } catch (deleteError) {
          console.error('Error deleting file from Cloudinary:', deleteError);
        }
      }
    });

    res.json(
      createResponse(true, 'Movie deleted successfully')
    );

  } catch (error) {
    next(error);
  }
};

// Add new series
const addSeries = async (req, res, next) => {
  try {
    const {
      title,
      description,
      genre,
      year,
      ageRating,
      cast,
      creator
    } = req.body;

    // Validation
    if (!title || !description || !genre || !year || !ageRating || !creator) {
      return res.status(400).json(
        createErrorResponse('All required fields must be provided')
      );
    }

    if (!req.files || !req.files.thumbnail) {
      return res.status(400).json(
        createErrorResponse('Thumbnail file is required')
      );
    }

    // Validate cast
    let parsedCast;
    try {
      parsedCast = JSON.parse(cast || '[]');
      if (!Array.isArray(parsedCast)) {
        throw new Error('Cast must be an array');
      }
    } catch (error) {
      return res.status(400).json(
        createErrorResponse('Cast must be a valid JSON array')
      );
    }

    const thumbnailUrl = req.files.thumbnail[0].path;
    const bannerUrl = req.files.banner ? req.files.banner[0].path : null;

    // Create series
    const series = await prisma.series.create({
      data: {
        title: title.trim(),
        description: description.trim(),
        thumbnailUrl,
        bannerUrl,
        genre: genre.trim(),
        year: parseInt(year),
        ageRating: ageRating.trim(),
        cast: JSON.stringify(parsedCast),
        creator: creator.trim()
      },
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
        createdAt: true
      }
    });

    const seriesWithParsedCast = {
      ...series,
      cast: JSON.parse(series.cast)
    };

    res.status(201).json(
      createResponse(true, 'Series added successfully', seriesWithParsedCast)
    );

  } catch (error) {
    // Clean up uploaded files on error
    if (req.files) {
      const filesToDelete = [];
      if (req.files.thumbnail) filesToDelete.push(...req.files.thumbnail);
      if (req.files.banner) filesToDelete.push(...req.files.banner);
      
      filesToDelete.forEach(async (file) => {
        try {
          const publicId = extractPublicId(file.path);
          if (publicId) {
            await deleteFile(publicId, 'image');
          }
        } catch (deleteError) {
          console.error('Error deleting uploaded file:', deleteError);
        }
      });
    }
    next(error);
  }
};

// Update series
const updateSeries = async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      title,
      description,
      genre,
      year,
      ageRating,
      cast,
      creator
    } = req.body;

    const existingSeries = await prisma.series.findUnique({
      where: { id }
    });

    if (!existingSeries) {
      return res.status(404).json(
        createErrorResponse('Series not found')
      );
    }

    const updateData = {};

    // Update basic fields if provided
    if (title !== undefined) updateData.title = title.trim();
    if (description !== undefined) updateData.description = description.trim();
    if (genre !== undefined) updateData.genre = genre.trim();
    if (year !== undefined) updateData.year = parseInt(year);
    if (ageRating !== undefined) updateData.ageRating = ageRating.trim();
    if (creator !== undefined) updateData.creator = creator.trim();

    // Update cast if provided
    if (cast !== undefined) {
      try {
        const parsedCast = JSON.parse(cast);
        if (!Array.isArray(parsedCast)) {
          throw new Error('Cast must be an array');
        }
        updateData.cast = JSON.stringify(parsedCast);
      } catch (error) {
        return res.status(400).json(
          createErrorResponse('Cast must be a valid JSON array')
        );
      }
    }

    // Update files if provided
    if (req.files) {
      if (req.files.thumbnail && req.files.thumbnail[0]) {
        const oldThumbnailPublicId = extractPublicId(existingSeries.thumbnailUrl);
        if (oldThumbnailPublicId) {
          try {
            await deleteFile(oldThumbnailPublicId, 'image');
          } catch (deleteError) {
            console.error('Error deleting old thumbnail:', deleteError);
          }
        }
        updateData.thumbnailUrl = req.files.thumbnail[0].path;
      }

      if (req.files.banner && req.files.banner[0]) {
        if (existingSeries.bannerUrl) {
          const oldBannerPublicId = extractPublicId(existingSeries.bannerUrl);
          if (oldBannerPublicId) {
            try {
              await deleteFile(oldBannerPublicId, 'image');
            } catch (deleteError) {
              console.error('Error deleting old banner:', deleteError);
            }
          }
        }
        updateData.bannerUrl = req.files.banner[0].path;
      }
    }

    // Update series
    const updatedSeries = await prisma.series.update({
      where: { id },
      data: updateData,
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
        createdAt: true
      }
    });

    const seriesWithParsedCast = {
      ...updatedSeries,
      cast: JSON.parse(updatedSeries.cast)
    };

    res.json(
      createResponse(true, 'Series updated successfully', seriesWithParsedCast)
    );

  } catch (error) {
    next(error);
  }
};

// Delete series
const deleteSeries = async (req, res, next) => {
  try {
    const { id } = req.params;

    const series = await prisma.series.findUnique({
      where: { id },
      include: {
        seasons: {
          include: {
            episodes: true
          }
        }
      }
    });

    if (!series) {
      return res.status(404).json(
        createErrorResponse('Series not found')
      );
    }

    // Collect all files to delete
    const filesToDelete = [
      { url: series.thumbnailUrl, resourceType: 'image' },
      { url: series.bannerUrl, resourceType: 'image' }
    ];

    // Add episode videos and thumbnails
    series.seasons.forEach(season => {
      season.episodes.forEach(episode => {
        filesToDelete.push(
          { url: episode.videoUrl, resourceType: 'video' },
          { url: episode.thumbnailUrl, resourceType: 'image' }
        );
      });
    });

    // Delete series from database first (will cascade delete seasons and episodes)
    await prisma.series.delete({
      where: { id }
    });

    // Delete files from Cloudinary
    filesToDelete.forEach(async (file) => {
      if (file.url) {
        try {
          const publicId = extractPublicId(file.url);
          if (publicId) {
            await deleteFile(publicId, file.resourceType);
          }
        } catch (deleteError) {
          console.error('Error deleting file from Cloudinary:', deleteError);
        }
      }
    });

    res.json(
      createResponse(true, 'Series deleted successfully')
    );

  } catch (error) {
    next(error);
  }
};

// Add season to series
const addSeason = async (req, res, next) => {
  try {
    const { id: seriesId } = req.params;
    const { seasonNumber, title, year } = req.body;

    if (!seasonNumber || !title || !year) {
      return res.status(400).json(
        createErrorResponse('Season number, title, and year are required')
      );
    }

    // Check if series exists
    const series = await prisma.series.findUnique({
      where: { id: seriesId },
      select: { id: true, title: true }
    });

    if (!series) {
      return res.status(404).json(
        createErrorResponse('Series not found')
      );
    }

    // Check if season number already exists
    const existingSeason = await prisma.season.findFirst({
      where: {
        seriesId,
        seasonNumber: parseInt(seasonNumber)
      }
    });

    if (existingSeason) {
      return res.status(400).json(
        createErrorResponse('Season number already exists for this series')
      );
    }

    // Create season
    const season = await prisma.season.create({
      data: {
        seriesId,
        seasonNumber: parseInt(seasonNumber),
        title: title.trim(),
        year: parseInt(year)
      },
      select: {
        id: true,
        seasonNumber: true,
        title: true,
        year: true,
        createdAt: true,
        series: {
          select: {
            id: true,
            title: true
          }
        }
      }
    });

    res.status(201).json(
      createResponse(true, 'Season added successfully', season)
    );

  } catch (error) {
    next(error);
  }
};

// Update season
const updateSeason = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { seasonNumber, title, year } = req.body;

    const existingSeason = await prisma.season.findUnique({
      where: { id },
      include: {
        series: {
          select: { id: true }
        }
      }
    });

    if (!existingSeason) {
      return res.status(404).json(
        createErrorResponse('Season not found')
      );
    }

    const updateData = {};
    if (title !== undefined) updateData.title = title.trim();
    if (year !== undefined) updateData.year = parseInt(year);

    // Check season number conflict if updating
    if (seasonNumber !== undefined) {
      const conflictSeason = await prisma.season.findFirst({
        where: {
          seriesId: existingSeason.series.id,
          seasonNumber: parseInt(seasonNumber),
          id: { not: id }
        }
      });

      if (conflictSeason) {
        return res.status(400).json(
          createErrorResponse('Season number already exists for this series')
        );
      }

      updateData.seasonNumber = parseInt(seasonNumber);
    }

    const updatedSeason = await prisma.season.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        seasonNumber: true,
        title: true,
        year: true,
        createdAt: true,
        series: {
          select: {
            id: true,
            title: true
          }
        }
      }
    });

    res.json(
      createResponse(true, 'Season updated successfully', updatedSeason)
    );

  } catch (error) {
    next(error);
  }
};

// Delete season
const deleteSeason = async (req, res, next) => {
  try {
    const { id } = req.params;

    const season = await prisma.season.findUnique({
      where: { id },
      include: {
        episodes: true
      }
    });

    if (!season) {
      return res.status(404).json(
        createErrorResponse('Season not found')
      );
    }

    // Collect episode files to delete
    const filesToDelete = [];
    season.episodes.forEach(episode => {
      filesToDelete.push(
        { url: episode.videoUrl, resourceType: 'video' },
        { url: episode.thumbnailUrl, resourceType: 'image' }
      );
    });

    // Delete season from database (will cascade delete episodes)
    await prisma.season.delete({
      where: { id }
    });

    // Delete files from Cloudinary
    filesToDelete.forEach(async (file) => {
      if (file.url) {
        try {
          const publicId = extractPublicId(file.url);
          if (publicId) {
            await deleteFile(publicId, file.resourceType);
          }
        } catch (deleteError) {
          console.error('Error deleting file from Cloudinary:', deleteError);
        }
      }
    });

    res.json(
      createResponse(true, 'Season deleted successfully')
    );

  } catch (error) {
    next(error);
  }
};

// Add episode to season
const addEpisode = async (req, res, next) => {
  try {
    const { id: seasonId } = req.params;
    const {
      episodeNumber,
      title,
      description,
      duration
    } = req.body;

    if (!episodeNumber || !title || !description || !duration) {
      return res.status(400).json(
        createErrorResponse('Episode number, title, description, and duration are required')
      );
    }

    if (!req.files || !req.files.video || !req.files.thumbnail) {
      return res.status(400).json(
        createErrorResponse('Video and thumbnail files are required')
      );
    }

    // Check if season exists
    const season = await prisma.season.findUnique({
      where: { id: seasonId },
      include: {
        series: {
          select: { id: true, title: true }
        }
      }
    });

    if (!season) {
      return res.status(404).json(
        createErrorResponse('Season not found')
      );
    }

    // Check if episode number already exists in this season
    const existingEpisode = await prisma.episode.findFirst({
      where: {
        seasonId,
        episodeNumber: parseInt(episodeNumber)
      }
    });

    if (existingEpisode) {
      return res.status(400).json(
        createErrorResponse('Episode number already exists in this season')
      );
    }

    const videoUrl = req.files.video[0].path;
    const thumbnailUrl = req.files.thumbnail[0].path;

    // Create episode
    const episode = await prisma.episode.create({
      data: {
        seasonId,
        episodeNumber: parseInt(episodeNumber),
        title: title.trim(),
        description: description.trim(),
        videoUrl,
        thumbnailUrl,
        duration: parseInt(duration)
      },
      select: {
        id: true,
        episodeNumber: true,
        title: true,
        description: true,
        videoUrl: true,
        thumbnailUrl: true,
        duration: true,
        views: true,
        createdAt: true,
        season: {
          select: {
            id: true,
            seasonNumber: true,
            title: true,
            series: {
              select: {
                id: true,
                title: true
              }
            }
          }
        }
      }
    });

    res.status(201).json(
      createResponse(true, 'Episode added successfully', episode)
    );

  } catch (error) {
    // Clean up uploaded files on error
    if (req.files) {
      const filesToDelete = [];
      if (req.files.video) filesToDelete.push(...req.files.video);
      if (req.files.thumbnail) filesToDelete.push(...req.files.thumbnail);
      
      filesToDelete.forEach(async (file) => {
        try {
          const publicId = extractPublicId(file.path);
          if (publicId) {
            await deleteFile(publicId, file.resource_type || 'auto');
          }
        } catch (deleteError) {
          console.error('Error deleting uploaded file:', deleteError);
        }
      });
    }
    next(error);
  }
};

// Update episode
const updateEpisode = async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      episodeNumber,
      title,
      description,
      duration
    } = req.body;

    const existingEpisode = await prisma.episode.findUnique({
      where: { id },
      include: {
        season: {
          select: { id: true }
        }
      }
    });

    if (!existingEpisode) {
      return res.status(404).json(
        createErrorResponse('Episode not found')
      );
    }

    const updateData = {};
    if (title !== undefined) updateData.title = title.trim();
    if (description !== undefined) updateData.description = description.trim();
    if (duration !== undefined) updateData.duration = parseInt(duration);

    // Check episode number conflict if updating
    if (episodeNumber !== undefined) {
      const conflictEpisode = await prisma.episode.findFirst({
        where: {
          seasonId: existingEpisode.season.id,
          episodeNumber: parseInt(episodeNumber),
          id: { not: id }
        }
      });

      if (conflictEpisode) {
        return res.status(400).json(
          createErrorResponse('Episode number already exists in this season')
        );
      }

      updateData.episodeNumber = parseInt(episodeNumber);
    }

    // Update files if provided
    if (req.files) {
      if (req.files.video && req.files.video[0]) {
        const oldVideoPublicId = extractPublicId(existingEpisode.videoUrl);
        if (oldVideoPublicId) {
          try {
            await deleteFile(oldVideoPublicId, 'video');
          } catch (deleteError) {
            console.error('Error deleting old video:', deleteError);
          }
        }
        updateData.videoUrl = req.files.video[0].path;
      }

      if (req.files.thumbnail && req.files.thumbnail[0]) {
        const oldThumbnailPublicId = extractPublicId(existingEpisode.thumbnailUrl);
        if (oldThumbnailPublicId) {
          try {
            await deleteFile(oldThumbnailPublicId, 'image');
          } catch (deleteError) {
            console.error('Error deleting old thumbnail:', deleteError);
          }
        }
        updateData.thumbnailUrl = req.files.thumbnail[0].path;
      }
    }

    const updatedEpisode = await prisma.episode.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        episodeNumber: true,
        title: true,
        description: true,
        videoUrl: true,
        thumbnailUrl: true,
        duration: true,
        views: true,
        createdAt: true,
        season: {
          select: {
            id: true,
            seasonNumber: true,
            title: true,
            series: {
              select: {
                id: true,
                title: true
              }
            }
          }
        }
      }
    });

    res.json(
      createResponse(true, 'Episode updated successfully', updatedEpisode)
    );

  } catch (error) {
    next(error);
  }
};

// Delete episode
const deleteEpisode = async (req, res, next) => {
  try {
    const { id } = req.params;

    const episode = await prisma.episode.findUnique({
      where: { id }
    });

    if (!episode) {
      return res.status(404).json(
        createErrorResponse('Episode not found')
      );
    }

    // Delete episode from database
    await prisma.episode.delete({
      where: { id }
    });

    // Delete files from Cloudinary
    const filesToDelete = [
      { url: episode.videoUrl, resourceType: 'video' },
      { url: episode.thumbnailUrl, resourceType: 'image' }
    ];

    filesToDelete.forEach(async (file) => {
      if (file.url) {
        try {
          const publicId = extractPublicId(file.url);
          if (publicId) {
            await deleteFile(publicId, file.resourceType);
          }
        } catch (deleteError) {
          console.error('Error deleting file from Cloudinary:', deleteError);
        }
      }
    });

    res.json(
      createResponse(true, 'Episode deleted successfully')
    );

  } catch (error) {
    next(error);
  }
};

// Get all genres
const getGenres = async (req, res, next) => {
  try {
    const genres = await prisma.genre.findMany({
      select: {
        id: true,
        name: true,
        _count: {
          select: {
            movies: true,
            series: true
          }
        }
      },
      orderBy: { name: 'asc' }
    });

    const genresWithCounts = genres.map(genre => ({
      ...genre,
      movieCount: genre._count.movies,
      seriesCount: genre._count.series,
      totalContent: genre._count.movies + genre._count.series,
      _count: undefined
    }));

    res.json(
      createResponse(true, 'Genres retrieved successfully', genresWithCounts)
    );

  } catch (error) {
    next(error);
  }
};

// Add genre
const addGenre = async (req, res, next) => {
  try {
    const { name } = req.body;

    if (!name || name.trim().length === 0) {
      return res.status(400).json(
        createErrorResponse('Genre name is required')
      );
    }

    // Check if genre already exists
    const existingGenre = await prisma.genre.findUnique({
      where: { name: name.trim() }
    });

    if (existingGenre) {
      return res.status(400).json(
        createErrorResponse('Genre already exists')
      );
    }

    const genre = await prisma.genre.create({
      data: { name: name.trim() },
      select: { id: true, name: true }
    });

    res.status(201).json(
      createResponse(true, 'Genre added successfully', genre)
    );

  } catch (error) {
    next(error);
  }
};

// Get all movies for admin
const getAllMovies = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, search } = req.query;
    const { skip, take } = paginate(page, limit);

    const where = {};
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { genre: { contains: search, mode: 'insensitive' } },
        { director: { contains: search, mode: 'insensitive' } }
      ];
    }

    const [movies, total] = await Promise.all([
      prisma.movie.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          title: true,
          description: true,
          videoUrl: true,
          thumbnailUrl: true,
          bannerUrl: true,
          duration: true,
          genre: true,
          year: true,
          ageRating: true,
          cast: true,
          director: true,
          views: true,
          createdAt: true,
          updatedAt: true
        }
      }),
      prisma.movie.count({ where })
    ]);

    const moviesWithParsedCast = movies.map(movie => ({
      ...movie,
      cast: JSON.parse(movie.cast || '[]')
    }));

    const pagination = getPaginationInfo(total, page, limit);

    res.json(
      createResponse(true, 'Movies retrieved successfully', moviesWithParsedCast, pagination)
    );

  } catch (error) {
    next(error);
  }
};

// Get all series for admin
const getAllSeries = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, search } = req.query;
    const { skip, take } = paginate(page, limit);

    const where = {};
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { genre: { contains: search, mode: 'insensitive' } },
        { creator: { contains: search, mode: 'insensitive' } }
      ];
    }

    const [series, total] = await Promise.all([
      prisma.series.findMany({
        where,
        skip,
        take,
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
          createdAt: true,
          updatedAt: true,
          _count: {
            select: {
              seasons: true
            }
          }
        }
      }),
      prisma.series.count({ where })
    ]);

    const seriesWithParsedData = series.map(serie => ({
      ...serie,
      cast: JSON.parse(serie.cast || '[]'),
      seasonCount: serie._count.seasons,
      _count: undefined
    }));

    const pagination = getPaginationInfo(total, page, limit);

    res.json(
      createResponse(true, 'Series retrieved successfully', seriesWithParsedData, pagination)
    );

  } catch (error) {
    next(error);
  }
};

// Get all seasons for admin
const getAllSeasons = async (req, res, next) => {
  try {
    const { seriesId, page = 1, limit = 50 } = req.query;
    const { skip, take } = paginate(page, limit);

    const where = {};
    if (seriesId) {
      where.seriesId = seriesId;
    }

    const [seasons, total] = await Promise.all([
      prisma.season.findMany({
        where,
        skip,
        take,
        orderBy: [{ seriesId: 'asc' }, { seasonNumber: 'asc' }],
        select: {
          id: true,
          seasonNumber: true,
          title: true,
          description: true,
          year: true,
          createdAt: true,
          updatedAt: true,
          series: {
            select: {
              id: true,
              title: true
            }
          },
          _count: {
            select: {
              episodes: true
            }
          }
        }
      }),
      prisma.season.count({ where })
    ]);

    const seasonsWithEpisodeCount = seasons.map(season => ({
      ...season,
      episodeCount: season._count.episodes,
      _count: undefined
    }));

    const pagination = getPaginationInfo(total, page, limit);

    res.json(
      createResponse(true, 'Seasons retrieved successfully', seasonsWithEpisodeCount, pagination)
    );

  } catch (error) {
    next(error);
  }
};

// Get all episodes for admin
const getAllEpisodes = async (req, res, next) => {
  try {
    const { seasonId, seriesId, page = 1, limit = 50 } = req.query;
    const { skip, take } = paginate(page, limit);

    const where = {};
    if (seasonId) {
      where.seasonId = seasonId;
    } else if (seriesId) {
      where.season = {
        seriesId: seriesId
      };
    }

    const [episodes, total] = await Promise.all([
      prisma.episode.findMany({
        where,
        skip,
        take,
        orderBy: [{ seasonId: 'asc' }, { episodeNumber: 'asc' }],
        select: {
          id: true,
          episodeNumber: true,
          title: true,
          description: true,
          videoUrl: true,
          thumbnailUrl: true,
          duration: true,
          views: true,
          createdAt: true,
          updatedAt: true,
          season: {
            select: {
              id: true,
              seasonNumber: true,
              title: true,
              series: {
                select: {
                  id: true,
                  title: true
                }
              }
            }
          }
        }
      }),
      prisma.episode.count({ where })
    ]);

    const pagination = getPaginationInfo(total, page, limit);

    res.json(
      createResponse(true, 'Episodes retrieved successfully', episodes, pagination)
    );

  } catch (error) {
    next(error);
  }
};

module.exports = {
  getStats,
  getUsers,
  deleteUser,
  addMovie,
  updateMovie,
  deleteMovie,
  getAllMovies,
  addSeries,
  updateSeries,
  deleteSeries,
  getAllSeries,
  addSeason,
  updateSeason,
  deleteSeason,
  getAllSeasons,
  addEpisode,
  updateEpisode,
  deleteEpisode,
  getAllEpisodes,
  getGenres,
  addGenre
};

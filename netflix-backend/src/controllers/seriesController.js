const prisma = require('../config/database');
const { 
  createResponse, 
  createErrorResponse, 
  paginate, 
  getPaginationInfo,
  filterContentForKids 
} = require('../utils/helpers');

// Get all series with pagination and filters
const getAllSeries = async (req, res, next) => {
  try {
    const { 
      page = 1, 
      limit = 20, 
      genre, 
      year, 
      ageRating,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    const isKid = req.profile?.isKid || false;

    // Build where clause
    const where = {};
    
    if (genre) {
      where.genre = genre;
    }
    
    if (year) {
      where.year = parseInt(year);
    }
    
    if (ageRating) {
      where.ageRating = ageRating;
    }
    
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { creator: { contains: search, mode: 'insensitive' } },
        { cast: { contains: search, mode: 'insensitive' } }
      ];
    }

    // Pagination
    const { skip, take } = paginate(page, limit);

    // Sort options
    const orderBy = {};
    if (sortBy === 'year') {
      orderBy.year = sortOrder;
    } else if (sortBy === 'title') {
      orderBy.title = sortOrder;
    } else {
      orderBy.createdAt = sortOrder;
    }

    // Get series with season count
    const [series, total] = await Promise.all([
      prisma.series.findMany({
        where,
        skip,
        take,
        orderBy,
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
      }),
      prisma.series.count({ where })
    ]);

    // Filter for kids if needed
    const filteredSeries = filterContentForKids(series, isKid);
    const filteredTotal = isKid ? filteredSeries.length : total;

    // Parse cast JSON strings and add season count
    const seriesWithParsedData = filteredSeries.map(serie => ({
      ...serie,
      cast: JSON.parse(serie.cast || '[]'),
      seasonCount: serie._count.seasons,
      _count: undefined
    }));

    const pagination = getPaginationInfo(filteredTotal, page, limit);

    res.json(
      createResponse(true, 'Series retrieved successfully', seriesWithParsedData, pagination)
    );

  } catch (error) {
    next(error);
  }
};

// Get series by ID with seasons
const getSeriesById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const isKid = req.profile?.isKid || false;

    const series = await prisma.series.findUnique({
      where: { id },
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
        seasons: {
          select: {
            id: true,
            seasonNumber: true,
            title: true,
            year: true,
            _count: {
              select: {
                episodes: true
              }
            }
          },
          orderBy: {
            seasonNumber: 'asc'
          }
        }
      }
    });

    if (!series) {
      return res.status(404).json(
        createErrorResponse('Series not found')
      );
    }

    // Filter for kids if needed
    const filteredSeries = filterContentForKids(series, isKid);
    
    if (!filteredSeries) {
      return res.status(403).json(
        createErrorResponse('Content not available for kids profile')
      );
    }

    // Parse cast JSON string and format seasons
    const seriesWithParsedData = {
      ...filteredSeries,
      cast: JSON.parse(filteredSeries.cast || '[]'),
      seasons: filteredSeries.seasons.map(season => ({
        ...season,
        episodeCount: season._count.episodes,
        _count: undefined
      }))
    };

    res.json(
      createResponse(true, 'Series retrieved successfully', seriesWithParsedData)
    );

  } catch (error) {
    next(error);
  }
};

// Get season with episodes
const getSeason = async (req, res, next) => {
  try {
    const { id: seriesId, seasonId } = req.params;
    const isKid = req.profile?.isKid || false;

    // First check if series exists and is accessible
    const series = await prisma.series.findUnique({
      where: { id: seriesId },
      select: {
        id: true,
        title: true,
        ageRating: true
      }
    });

    if (!series) {
      return res.status(404).json(
        createErrorResponse('Series not found')
      );
    }

    // Filter for kids if needed
    const filteredSeries = filterContentForKids(series, isKid);
    
    if (!filteredSeries) {
      return res.status(403).json(
        createErrorResponse('Content not available for kids profile')
      );
    }

    // Get season with episodes
    const season = await prisma.season.findFirst({
      where: {
        id: seasonId,
        seriesId: seriesId
      },
      select: {
        id: true,
        seasonNumber: true,
        title: true,
        year: true,
        series: {
          select: {
            id: true,
            title: true,
            ageRating: true
          }
        },
        episodes: {
          select: {
            id: true,
            episodeNumber: true,
            title: true,
            description: true,
            videoUrl: true,
            thumbnailUrl: true,
            duration: true,
            views: true,
            createdAt: true
          },
          orderBy: {
            episodeNumber: 'asc'
          }
        }
      }
    });

    if (!season) {
      return res.status(404).json(
        createErrorResponse('Season not found')
      );
    }

    res.json(
      createResponse(true, 'Season retrieved successfully', season)
    );

  } catch (error) {
    next(error);
  }
};

// Get episode by ID
const getEpisode = async (req, res, next) => {
  try {
    const { episodeId } = req.params;
    const isKid = req.profile?.isKid || false;

    const episode = await prisma.episode.findUnique({
      where: { id: episodeId },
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
                title: true,
                ageRating: true
              }
            }
          }
        }
      }
    });

    if (!episode) {
      return res.status(404).json(
        createErrorResponse('Episode not found')
      );
    }

    // Filter for kids if needed
    const filteredSeries = filterContentForKids(episode.season.series, isKid);
    
    if (!filteredSeries) {
      return res.status(403).json(
        createErrorResponse('Content not available for kids profile')
      );
    }

    res.json(
      createResponse(true, 'Episode retrieved successfully', episode)
    );

  } catch (error) {
    next(error);
  }
};

// Search series
const searchSeries = async (req, res, next) => {
  try {
    const { q: query, page = 1, limit = 20 } = req.query;
    const isKid = req.profile?.isKid || false;

    if (!query || query.trim().length === 0) {
      return res.status(400).json(
        createErrorResponse('Search query is required')
      );
    }

    const { skip, take } = paginate(page, limit);

    const where = {
      OR: [
        { title: { contains: query, mode: 'insensitive' } },
        { description: { contains: query, mode: 'insensitive' } },
        { creator: { contains: query, mode: 'insensitive' } },
        { cast: { contains: query, mode: 'insensitive' } },
        { genre: { contains: query, mode: 'insensitive' } }
      ]
    };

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
          _count: {
            select: {
              seasons: true
            }
          }
        }
      }),
      prisma.series.count({ where })
    ]);

    // Filter for kids if needed
    const filteredSeries = filterContentForKids(series, isKid);
    const filteredTotal = isKid ? filteredSeries.length : total;

    const seriesWithParsedData = filteredSeries.map(serie => ({
      ...serie,
      cast: JSON.parse(serie.cast || '[]'),
      seasonCount: serie._count.seasons,
      _count: undefined
    }));

    const pagination = getPaginationInfo(filteredTotal, page, limit);

    res.json(
      createResponse(true, `Search results for "${query}"`, seriesWithParsedData, pagination)
    );

  } catch (error) {
    next(error);
  }
};

// Get new series releases
const getNewSeriesReleases = async (req, res, next) => {
  try {
    const { limit = 20 } = req.query;
    const isKid = req.profile?.isKid || false;

    const series = await prisma.series.findMany({
      take: parseInt(limit),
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
        _count: {
          select: {
            seasons: true
          }
        }
      }
    });

    // Filter for kids if needed
    const filteredSeries = filterContentForKids(series, isKid);

    const seriesWithParsedData = filteredSeries.map(serie => ({
      ...serie,
      cast: JSON.parse(serie.cast || '[]'),
      seasonCount: serie._count.seasons,
      _count: undefined
    }));

    res.json(
      createResponse(true, 'New series releases retrieved successfully', seriesWithParsedData)
    );

  } catch (error) {
    next(error);
  }
};

// Get trending series (top by total episode views)
const getTrendingSeries = async (req, res, next) => {
  try {
    const { limit = 10 } = req.query;
    const isKid = req.profile?.isKid || false;

    // Get series with total episode view counts
    const series = await prisma.series.findMany({
      take: parseInt(limit),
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
        },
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
    });

    // Calculate total views for each series and sort by views
    const seriesWithViews = series.map(serie => {
      const totalViews = serie.seasons.reduce((seriesTotal, season) => {
        const seasonViews = season.episodes.reduce((seasonTotal, episode) => {
          return seasonTotal + (episode.views || 0);
        }, 0);
        return seriesTotal + seasonViews;
      }, 0);

      return {
        ...serie,
        views: totalViews,
        seasons: undefined, // Remove seasons data from response
        cast: JSON.parse(serie.cast || '[]'),
        seasonCount: serie._count.seasons,
        _count: undefined
      };
    }).sort((a, b) => b.views - a.views);

    // Filter for kids if needed
    const filteredSeries = filterContentForKids(seriesWithViews, isKid);

    res.json(
      createResponse(true, 'Trending series retrieved successfully', filteredSeries)
    );

  } catch (error) {
    next(error);
  }
};

// Increment episode views
const incrementEpisodeViews = async (req, res, next) => {
  try {
    const { episodeId } = req.params;

    const episode = await prisma.episode.findUnique({
      where: { id: episodeId }
    });

    if (!episode) {
      return res.status(404).json(
        createErrorResponse('Episode not found')
      );
    }

    // Update views count
    await prisma.episode.update({
      where: { id: episodeId },
      data: { views: { increment: 1 } }
    });

    res.json(
      createResponse(true, 'Episode views updated')
    );

  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllSeries,
  getSeriesById,
  getSeason,
  getEpisode,
  searchSeries,
  getNewSeriesReleases,
  getTrendingSeries,
  incrementEpisodeViews
};

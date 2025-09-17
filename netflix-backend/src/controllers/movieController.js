const prisma = require('../config/database');
const { 
  createResponse, 
  createErrorResponse, 
  paginate, 
  getPaginationInfo,
  filterContentForKids 
} = require('../utils/helpers');

// Get all movies with pagination and filters
const getMovies = async (req, res, next) => {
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
        { director: { contains: search, mode: 'insensitive' } },
        { cast: { contains: search, mode: 'insensitive' } }
      ];
    }

    // Pagination
    const { skip, take } = paginate(page, limit);

    // Sort options
    const orderBy = {};
    if (sortBy === 'views') {
      orderBy.views = sortOrder;
    } else if (sortBy === 'year') {
      orderBy.year = sortOrder;
    } else if (sortBy === 'title') {
      orderBy.title = sortOrder;
    } else {
      orderBy.createdAt = sortOrder;
    }

    // Get movies
    const [movies, total] = await Promise.all([
      prisma.movie.findMany({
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
          duration: true,
          genre: true,
          year: true,
          ageRating: true,
          cast: true,
          director: true,
          views: true,
          createdAt: true
        }
      }),
      prisma.movie.count({ where })
    ]);

    // Filter for kids if needed
    const filteredMovies = filterContentForKids(movies, isKid);
    const filteredTotal = isKid ? filteredMovies.length : total;

    // Parse cast JSON strings
    const moviesWithParsedCast = filteredMovies.map(movie => ({
      ...movie,
      cast: JSON.parse(movie.cast || '[]')
    }));

    const pagination = getPaginationInfo(filteredTotal, page, limit);

    res.json(
      createResponse(true, 'Movies retrieved successfully', moviesWithParsedCast, pagination)
    );

  } catch (error) {
    next(error);
  }
};

// Get movie by ID
const getMovie = async (req, res, next) => {
  try {
    const { id } = req.params;
    const isKid = req.profile?.isKid || false;

    const movie = await prisma.movie.findUnique({
      where: { id },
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

    if (!movie) {
      return res.status(404).json(
        createErrorResponse('Movie not found')
      );
    }

    // Filter for kids if needed
    const filteredMovie = filterContentForKids(movie, isKid);
    
    if (!filteredMovie) {
      return res.status(403).json(
        createErrorResponse('Content not available for kids profile')
      );
    }

    // Parse cast JSON string
    const movieWithParsedCast = {
      ...filteredMovie,
      cast: JSON.parse(filteredMovie.cast || '[]')
    };

    res.json(
      createResponse(true, 'Movie retrieved successfully', movieWithParsedCast)
    );

  } catch (error) {
    next(error);
  }
};

// Get movies by genre
const getMoviesByGenre = async (req, res, next) => {
  try {
    const { genre } = req.params;
    const { page = 1, limit = 20 } = req.query;
    const isKid = req.profile?.isKid || false;

    const { skip, take } = paginate(page, limit);

    const [movies, total] = await Promise.all([
      prisma.movie.findMany({
        where: { genre },
        skip,
        take,
        orderBy: { createdAt: 'desc' },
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
      }),
      prisma.movie.count({ where: { genre } })
    ]);

    // Filter for kids if needed
    const filteredMovies = filterContentForKids(movies, isKid);
    const filteredTotal = isKid ? filteredMovies.length : total;

    const moviesWithParsedCast = filteredMovies.map(movie => ({
      ...movie,
      cast: JSON.parse(movie.cast || '[]')
    }));

    const pagination = getPaginationInfo(filteredTotal, page, limit);

    res.json(
      createResponse(true, `Movies in ${genre} genre retrieved successfully`, moviesWithParsedCast, pagination)
    );

  } catch (error) {
    next(error);
  }
};

// Search movies
const searchMovies = async (req, res, next) => {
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
        { director: { contains: query, mode: 'insensitive' } },
        { cast: { contains: query, mode: 'insensitive' } },
        { genre: { contains: query, mode: 'insensitive' } }
      ]
    };

    const [movies, total] = await Promise.all([
      prisma.movie.findMany({
        where,
        skip,
        take,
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
          views: true,
          createdAt: true
        }
      }),
      prisma.movie.count({ where })
    ]);

    // Filter for kids if needed
    const filteredMovies = filterContentForKids(movies, isKid);
    const filteredTotal = isKid ? filteredMovies.length : total;

    const moviesWithParsedCast = filteredMovies.map(movie => ({
      ...movie,
      cast: JSON.parse(movie.cast || '[]')
    }));

    const pagination = getPaginationInfo(filteredTotal, page, limit);

    res.json(
      createResponse(true, `Search results for "${query}"`, moviesWithParsedCast, pagination)
    );

  } catch (error) {
    next(error);
  }
};

// Get trending movies (top by views)
const getTrendingMovies = async (req, res, next) => {
  try {
    const { limit = 10 } = req.query;
    const isKid = req.profile?.isKid || false;

    const movies = await prisma.movie.findMany({
      take: parseInt(limit),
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
        views: true,
        createdAt: true
      }
    });

    // Filter for kids if needed
    const filteredMovies = filterContentForKids(movies, isKid);

    const moviesWithParsedCast = filteredMovies.map(movie => ({
      ...movie,
      cast: JSON.parse(movie.cast || '[]')
    }));

    res.json(
      createResponse(true, 'Trending movies retrieved successfully', moviesWithParsedCast)
    );

  } catch (error) {
    next(error);
  }
};

// Get new releases
const getNewReleases = async (req, res, next) => {
  try {
    const { limit = 20 } = req.query;
    const isKid = req.profile?.isKid || false;

    const movies = await prisma.movie.findMany({
      take: parseInt(limit),
      orderBy: { createdAt: 'desc' },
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
    });

    // Filter for kids if needed
    const filteredMovies = filterContentForKids(movies, isKid);

    const moviesWithParsedCast = filteredMovies.map(movie => ({
      ...movie,
      cast: JSON.parse(movie.cast || '[]')
    }));

    res.json(
      createResponse(true, 'New releases retrieved successfully', moviesWithParsedCast)
    );

  } catch (error) {
    next(error);
  }
};

// Increment movie views
const incrementViews = async (req, res, next) => {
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

    // Update views count
    await prisma.movie.update({
      where: { id },
      data: { views: { increment: 1 } }
    });

    res.json(
      createResponse(true, 'Movie views updated')
    );

  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMovies,
  getMovie,
  getMoviesByGenre,
  searchMovies,
  getTrendingMovies,
  getNewReleases,
  incrementViews
};
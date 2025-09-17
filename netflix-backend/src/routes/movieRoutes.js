const express = require('express');
const router = express.Router();
const {
  getMovies,
  getMovie,
  getTrendingMovies,
  getNewReleases,
  getMoviesByGenre,
  searchMovies,
  incrementViews
} = require('../controllers/movieController');
const { authenticate } = require('../middleware/auth');

// Public routes (no authentication required)
router.get('/', getMovies); // GET /api/movies - Get all movies with filters, pagination, search
router.get('/trending', getTrendingMovies); // GET /api/movies/trending - Get trending movies
router.get('/new', getNewReleases); // GET /api/movies/new - Get new releases
router.get('/genre/:genre', getMoviesByGenre); // GET /api/movies/genre/:genre - Get movies by genre
router.get('/search', searchMovies); // GET /api/movies/search?q=query - Search movies
router.get('/:id', getMovie); // GET /api/movies/:id - Get movie by ID

// Protected routes (authentication required)
router.post('/:id/view', authenticate, incrementViews); // POST /api/movies/:id/view - Increment view count

module.exports = router;
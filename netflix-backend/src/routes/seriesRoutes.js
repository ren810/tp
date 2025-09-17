const express = require('express');
const router = express.Router();
const {
  getAllSeries,
  getSeriesById,
  getSeason,
  getEpisode,
  searchSeries,
  getNewSeriesReleases,
  getTrendingSeries,
  incrementEpisodeViews
} = require('../controllers/seriesController');
const { authenticate } = require('../middleware/auth');

// Public routes (no authentication required)
router.get('/', getAllSeries); // GET /api/series - Get all series with filters, pagination, search
router.get('/trending', getTrendingSeries); // GET /api/series/trending - Get trending series
router.get('/new', getNewSeriesReleases); // GET /api/series/new - Get new releases
router.get('/search', searchSeries); // GET /api/series/search?q=query - Search series
router.get('/:id', getSeriesById); // GET /api/series/:id - Get series by ID
router.get('/seasons/:seasonId', getSeason); // GET /api/series/seasons/:seasonId - Get season details
router.get('/episodes/:episodeId', getEpisode); // GET /api/series/episodes/:episodeId - Get episode by ID

// Protected routes (authentication required)
router.post('/episodes/:episodeId/view', authenticate, incrementEpisodeViews); // POST /api/series/episodes/:episodeId/view - Increment episode view count

module.exports = router;
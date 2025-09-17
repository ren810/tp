const express = require('express');
const router = express.Router();
const {
  // Movie management
  addMovie,
  updateMovie,
  deleteMovie,
  getAllMovies,
  
  // Series management
  addSeries,
  updateSeries,
  deleteSeries,
  getAllSeries,
  
  // Season management
  addSeason,
  updateSeason,
  deleteSeason,
  getAllSeasons,
  
  // Episode management
  addEpisode,
  updateEpisode,
  deleteEpisode,
  getAllEpisodes,
  
  // User management
  getUsers,
  deleteUser,
  
  // Statistics
  getStats,
  
  // Genres
  getGenres,
  addGenre
} = require('../controllers/adminController');
const { authenticate } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/admin');
const { uploadVideo, uploadThumbnail, uploadBanner } = require('../config/cloudinary');

// All admin routes require authentication and admin privileges
router.use(authenticate);
router.use(requireAdmin);

// Movie Management
router.get('/movies', getAllMovies); // GET /api/admin/movies - Get all movies for admin
router.post('/movies', uploadVideo.fields([{ name: 'video', maxCount: 1 }, { name: 'thumbnail', maxCount: 1 }, { name: 'banner', maxCount: 1 }]), addMovie); // POST /api/admin/movies - Create movie
router.put('/movies/:id', uploadVideo.fields([{ name: 'video', maxCount: 1 }, { name: 'thumbnail', maxCount: 1 }, { name: 'banner', maxCount: 1 }]), updateMovie); // PUT /api/admin/movies/:id - Update movie
router.delete('/movies/:id', deleteMovie); // DELETE /api/admin/movies/:id - Delete movie

// Series Management
router.get('/series', getAllSeries); // GET /api/admin/series - Get all series for admin
router.post('/series', uploadBanner.fields([{ name: 'thumbnail', maxCount: 1 }, { name: 'banner', maxCount: 1 }]), addSeries); // POST /api/admin/series - Create series
router.put('/series/:id', uploadBanner.fields([{ name: 'thumbnail', maxCount: 1 }, { name: 'banner', maxCount: 1 }]), updateSeries); // PUT /api/admin/series/:id - Update series
router.delete('/series/:id', deleteSeries); // DELETE /api/admin/series/:id - Delete series

// Season Management
router.get('/seasons', getAllSeasons); // GET /api/admin/seasons - Get all seasons for admin
router.post('/seasons', addSeason); // POST /api/admin/seasons - Create season
router.put('/seasons/:id', updateSeason); // PUT /api/admin/seasons/:id - Update season
router.delete('/seasons/:id', deleteSeason); // DELETE /api/admin/seasons/:id - Delete season

// Episode Management
router.get('/episodes', getAllEpisodes); // GET /api/admin/episodes - Get all episodes for admin
router.post('/episodes', uploadVideo.fields([{ name: 'video', maxCount: 1 }, { name: 'thumbnail', maxCount: 1 }]), addEpisode); // POST /api/admin/episodes - Create episode
router.put('/episodes/:id', uploadVideo.fields([{ name: 'video', maxCount: 1 }, { name: 'thumbnail', maxCount: 1 }]), updateEpisode); // PUT /api/admin/episodes/:id - Update episode
router.delete('/episodes/:id', deleteEpisode); // DELETE /api/admin/episodes/:id - Delete episode

// User Management
router.get('/users', getUsers); // GET /api/admin/users - Get all users
router.delete('/users/:id', deleteUser); // DELETE /api/admin/users/:id - Delete user

// Analytics and Statistics
router.get('/dashboard', getStats); // GET /api/admin/dashboard - Get comprehensive dashboard statistics
router.get('/stats', getStats); // GET /api/admin/stats - Get dashboard statistics (alias)

// Genre Management
router.get('/genres', getGenres); // GET /api/admin/genres - Get all genres
router.post('/genres', addGenre); // POST /api/admin/genres - Add new genre

module.exports = router;
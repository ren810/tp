const express = require('express');
const router = express.Router();
const {
  getMyList,
  addToMyList,
  removeFromMyList,
  getWatchHistory,
  getContinueWatching,
  updateWatchProgress,
  likeContent,
  removeLike,
  getRecommendations
} = require('../controllers/userController');
const { authenticate, requireProfile } = require('../middleware/auth');

// All user routes require authentication and profile selection
router.use(authenticate);
router.use(requireProfile);

// My List endpoints
router.get('/mylist', getMyList); // GET /api/user/mylist - Get user's My List
router.post('/mylist', addToMyList); // POST /api/user/mylist - Add content to My List (body: { contentId, contentType })
router.delete('/mylist/:contentId', removeFromMyList); // DELETE /api/user/mylist/:contentId - Remove from My List

// Watch History endpoints
router.get('/history', getWatchHistory); // GET /api/user/history - Get watch history
router.get('/continue-watching', getContinueWatching); // GET /api/user/continue-watching - Get content to continue watching
router.post('/watch-progress', updateWatchProgress); // POST /api/user/watch-progress - Update watch progress (body: { contentId, contentType, currentTime, duration, completed })

// Like/Dislike endpoints
router.post('/like', likeContent); // POST /api/user/like - Like content (body: { contentId, contentType, isLike })
router.delete('/like/:contentId', removeLike); // DELETE /api/user/like/:contentId - Remove like/dislike

// Recommendations endpoint
router.get('/recommendations', getRecommendations); // GET /api/user/recommendations - Get personalized recommendations

module.exports = router;
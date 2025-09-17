const express = require('express');
const { authenticate } = require('../middleware/auth');
const {
  register,
  login,
  logout,
  forgotPassword,
  resetPassword,
  getMe,
  refreshToken
} = require('../controllers/authController');

const router = express.Router();

// Public routes
router.post('/register', register);
router.post('/login', login);
router.post('/logout', logout);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);

// Protected routes
router.get('/me', authenticate, getMe);
router.post('/refresh-token', authenticate, refreshToken);

module.exports = router;
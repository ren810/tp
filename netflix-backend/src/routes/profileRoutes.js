const express = require('express');
const router = express.Router();
const {
  getProfiles,
  getProfile,
  createProfile,
  updateProfile,
  deleteProfile,
  switchProfile
} = require('../controllers/profileController');
const { authenticate } = require('../middleware/auth');
const { uploadImage } = require('../config/cloudinary');

// All profile routes require authentication
router.use(authenticate);

// Profile management endpoints
router.get('/', getProfiles); // GET /api/profiles - Get all profiles for authenticated user
router.get('/:id', getProfile); // GET /api/profiles/:id - Get specific profile by ID
router.post('/', uploadImage.single('avatar'), createProfile); // POST /api/profiles - Create new profile (with optional avatar upload)
router.put('/:id', uploadImage.single('avatar'), updateProfile); // PUT /api/profiles/:id - Update profile (with optional avatar upload)
router.delete('/:id', deleteProfile); // DELETE /api/profiles/:id - Delete profile
router.post('/:id/switch', switchProfile); // POST /api/profiles/:id/switch - Switch to specific profile

module.exports = router;
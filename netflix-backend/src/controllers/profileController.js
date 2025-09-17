const prisma = require('../config/database');
const { createResponse, createErrorResponse } = require('../utils/helpers');
const { uploadImage } = require('../config/cloudinary');

// Get all profiles for the authenticated user
const getProfiles = async (req, res, next) => {
  try {
    const profiles = await prisma.profile.findMany({
      where: { userId: req.user.id },
      select: {
        id: true,
        name: true,
        avatar: true,
        isKid: true,
        createdAt: true
      }
    });

    res.json(
      createResponse(true, 'Profiles retrieved successfully', profiles)
    );

  } catch (error) {
    next(error);
  }
};

// Get a specific profile by ID
const getProfile = async (req, res, next) => {
  try {
    const { id } = req.params;

    const profile = await prisma.profile.findFirst({
      where: { 
        id,
        userId: req.user.id // Ensure profile belongs to user
      },
      select: {
        id: true,
        name: true,
        avatar: true,
        isKid: true,
        createdAt: true
      }
    });

    if (!profile) {
      return res.status(404).json(
        createErrorResponse('Profile not found')
      );
    }

    res.json(
      createResponse(true, 'Profile retrieved successfully', profile)
    );

  } catch (error) {
    next(error);
  }
};

// Create a new profile
const createProfile = async (req, res, next) => {
  try {
    const { name, isKid = false } = req.body;

    if (!name || name.trim().length === 0) {
      return res.status(400).json(
        createErrorResponse('Profile name is required')
      );
    }

    if (name.trim().length > 50) {
      return res.status(400).json(
        createErrorResponse('Profile name must be 50 characters or less')
      );
    }

    // Check profile limit (max 4 profiles per user)
    const profileCount = await prisma.profile.count({
      where: { userId: req.user.id }
    });

    if (profileCount >= 4) {
      return res.status(400).json(
        createErrorResponse('Maximum 4 profiles allowed per account')
      );
    }

    // Check if profile name already exists for this user
    const existingProfile = await prisma.profile.findFirst({
      where: {
        userId: req.user.id,
        name: name.trim()
      }
    });

    if (existingProfile) {
      return res.status(400).json(
        createErrorResponse('Profile name already exists')
      );
    }

    // Create profile
    const profile = await prisma.profile.create({
      data: {
        userId: req.user.id,
        name: name.trim(),
        isKid: Boolean(isKid),
        avatar: null
      },
      select: {
        id: true,
        name: true,
        avatar: true,
        isKid: true,
        createdAt: true
      }
    });

    res.status(201).json(
      createResponse(true, 'Profile created successfully', profile)
    );

  } catch (error) {
    next(error);
  }
};

// Update profile
const updateProfile = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, isKid } = req.body;

    // Check if profile exists and belongs to user
    const existingProfile = await prisma.profile.findFirst({
      where: {
        id,
        userId: req.user.id
      }
    });

    if (!existingProfile) {
      return res.status(404).json(
        createErrorResponse('Profile not found')
      );
    }

    const updateData = {};

    // Update name if provided
    if (name !== undefined) {
      if (!name || name.trim().length === 0) {
        return res.status(400).json(
          createErrorResponse('Profile name cannot be empty')
        );
      }

      if (name.trim().length > 50) {
        return res.status(400).json(
          createErrorResponse('Profile name must be 50 characters or less')
        );
      }

      // Check if new name conflicts with existing profiles
      if (name.trim() !== existingProfile.name) {
        const nameConflict = await prisma.profile.findFirst({
          where: {
            userId: req.user.id,
            name: name.trim(),
            id: { not: id }
          }
        });

        if (nameConflict) {
          return res.status(400).json(
            createErrorResponse('Profile name already exists')
          );
        }
      }

      updateData.name = name.trim();
    }

    // Update isKid if provided
    if (isKid !== undefined) {
      updateData.isKid = Boolean(isKid);
    }

    // Update profile
    const profile = await prisma.profile.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        name: true,
        avatar: true,
        isKid: true,
        createdAt: true
      }
    });

    res.json(
      createResponse(true, 'Profile updated successfully', profile)
    );

  } catch (error) {
    next(error);
  }
};

// Update profile avatar
const updateProfileAvatar = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Check if profile exists and belongs to user
    const existingProfile = await prisma.profile.findFirst({
      where: {
        id,
        userId: req.user.id
      }
    });

    if (!existingProfile) {
      return res.status(404).json(
        createErrorResponse('Profile not found')
      );
    }

    if (!req.file) {
      return res.status(400).json(
        createErrorResponse('Avatar image is required')
      );
    }

    // Update profile with new avatar URL from Cloudinary
    const profile = await prisma.profile.update({
      where: { id },
      data: { avatar: req.file.path },
      select: {
        id: true,
        name: true,
        avatar: true,
        isKid: true,
        createdAt: true
      }
    });

    res.json(
      createResponse(true, 'Profile avatar updated successfully', profile)
    );

  } catch (error) {
    next(error);
  }
};

// Delete profile
const deleteProfile = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Check if profile exists and belongs to user
    const existingProfile = await prisma.profile.findFirst({
      where: {
        id,
        userId: req.user.id
      }
    });

    if (!existingProfile) {
      return res.status(404).json(
        createErrorResponse('Profile not found')
      );
    }

    // Check if user has at least 2 profiles (can't delete the last one)
    const profileCount = await prisma.profile.count({
      where: { userId: req.user.id }
    });

    if (profileCount <= 1) {
      return res.status(400).json(
        createErrorResponse('Cannot delete the last profile. At least one profile is required.')
      );
    }

    // Delete profile (related records will be cascade deleted)
    await prisma.profile.delete({
      where: { id }
    });

    res.json(
      createResponse(true, 'Profile deleted successfully')
    );

  } catch (error) {
    next(error);
  }
};

// Switch active profile (just validates profile ownership)
const switchProfile = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Check if profile exists and belongs to user
    const profile = await prisma.profile.findFirst({
      where: {
        id,
        userId: req.user.id
      },
      select: {
        id: true,
        name: true,
        avatar: true,
        isKid: true,
        createdAt: true
      }
    });

    if (!profile) {
      return res.status(404).json(
        createErrorResponse('Profile not found')
      );
    }

    res.json(
      createResponse(true, 'Profile switched successfully', profile)
    );

  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProfiles,
  getProfile,
  createProfile,
  updateProfile,
  updateProfileAvatar,
  deleteProfile,
  switchProfile
};
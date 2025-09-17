const { verifyToken } = require('../utils/jwt');
const { createErrorResponse } = require('../utils/helpers');
const prisma = require('../config/database');

// Verify JWT token middleware
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json(
        createErrorResponse('Access token required', 401)
      );
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix
    
    if (!token) {
      return res.status(401).json(
        createErrorResponse('Access token required', 401)
      );
    }

    // Verify token
    const decoded = verifyToken(token);
    
    // Get user from database
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: {
        id: true,
        email: true,
        isAdmin: true,
        createdAt: true,
        profiles: {
          select: {
            id: true,
            name: true,
            avatar: true,
            isKid: true
          }
        }
      }
    });

    if (!user) {
      return res.status(401).json(
        createErrorResponse('Invalid token - user not found', 401)
      );
    }

    // Add user to request object
    req.user = user;
    next();
    
  } catch (error) {
    console.error('Authentication error:', error);
    return res.status(401).json(
      createErrorResponse('Invalid or expired token', 401)
    );
  }
};

// Optional authentication (for public endpoints that can benefit from user info)
const optionalAuthenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      req.user = null;
      return next();
    }

    const token = authHeader.substring(7);
    
    if (!token) {
      req.user = null;
      return next();
    }

    const decoded = verifyToken(token);
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: {
        id: true,
        email: true,
        isAdmin: true,
        profiles: {
          select: {
            id: true,
            name: true,
            avatar: true,
            isKid: true
          }
        }
      }
    });

    req.user = user || null;
    next();
    
  } catch (error) {
    // If token is invalid, just continue without user
    req.user = null;
    next();
  }
};

// Profile required middleware (user must select a profile)
const requireProfile = (req, res, next) => {
  const profileId = req.headers['x-profile-id'] || req.body.profileId || req.query.profileId;
  
  if (!profileId) {
    return res.status(400).json(
      createErrorResponse('Profile selection required', 400)
    );
  }

  // Verify that the profile belongs to the authenticated user
  const userProfile = req.user.profiles.find(profile => profile.id === profileId);
  
  if (!userProfile) {
    return res.status(403).json(
      createErrorResponse('Invalid profile selection', 403)
    );
  }

  req.profileId = profileId;
  req.profile = userProfile;
  next();
};

module.exports = {
  authenticate,
  optionalAuthenticate,
  requireProfile
};
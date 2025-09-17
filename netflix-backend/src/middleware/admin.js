const { createErrorResponse } = require('../utils/helpers');

// Verify admin access
const requireAdmin = (req, res, next) => {
  try {
    // Check if user is authenticated (should be handled by authenticate middleware first)
    if (!req.user) {
      return res.status(401).json(
        createErrorResponse('Authentication required', 401)
      );
    }

    // Check if user is admin
    if (!req.user.isAdmin) {
      return res.status(403).json(
        createErrorResponse('Admin access required', 403)
      );
    }

    next();
  } catch (error) {
    console.error('Admin middleware error:', error);
    return res.status(500).json(
      createErrorResponse('Server error', 500)
    );
  }
};

module.exports = {
  requireAdmin
};
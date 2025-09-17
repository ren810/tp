const jwt = require('jsonwebtoken');

// Generate JWT token
const generateToken = (payload) => {
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
  });
};

// Verify JWT token
const verifyToken = (token) => {
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    throw new Error('Invalid token');
  }
};

// Generate access token for user
const generateAccessToken = (user) => {
  return generateToken({
    id: user.id,
    email: user.email,
    isAdmin: user.isAdmin
  });
};

// Generate password reset token
const generateResetToken = (userId) => {
  return generateToken({ userId }, '1h'); // 1 hour expiry
};

module.exports = {
  generateToken,
  verifyToken,
  generateAccessToken,
  generateResetToken
};
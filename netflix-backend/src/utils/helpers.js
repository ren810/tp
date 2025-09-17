const bcrypt = require('bcrypt');

// Hash password
const hashPassword = async (password) => {
  const saltRounds = 12;
  return await bcrypt.hash(password, saltRounds);
};

// Compare password
const comparePassword = async (password, hashedPassword) => {
  return await bcrypt.compare(password, hashedPassword);
};

// Extract public ID from Cloudinary URL
const extractPublicId = (url) => {
  if (!url) return null;
  
  try {
    // Extract public_id from Cloudinary URL
    const parts = url.split('/');
    const filename = parts[parts.length - 1];
    const publicId = filename.split('.')[0];
    
    // Handle folders in public_id
    const folderIndex = url.indexOf('/netflix-clone/');
    if (folderIndex !== -1) {
      const pathAfterFolder = url.substring(folderIndex + 1);
      const publicIdWithFolder = pathAfterFolder.split('.')[0];
      return publicIdWithFolder;
    }
    
    return publicId;
  } catch (error) {
    console.error('Error extracting public ID:', error);
    return null;
  }
};

// Generate random string
const generateRandomString = (length = 32) => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

// Paginate results
const paginate = (page = 1, limit = 10) => {
  const skip = (page - 1) * limit;
  return {
    skip: parseInt(skip),
    take: parseInt(limit)
  };
};

// Calculate pagination info
const getPaginationInfo = (total, page = 1, limit = 10) => {
  const totalPages = Math.ceil(total / limit);
  const hasNextPage = page < totalPages;
  const hasPrevPage = page > 1;
  
  return {
    total: parseInt(total),
    page: parseInt(page),
    limit: parseInt(limit),
    totalPages,
    hasNextPage,
    hasPrevPage
  };
};

// Validate email format
const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

// Validate password strength
const isValidPassword = (password) => {
  // At least 6 characters, 1 uppercase, 1 lowercase, 1 number
  const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d@$!%*?&]{6,}$/;
  return passwordRegex.test(password);
};

// Format duration (minutes to hours:minutes)
const formatDuration = (minutes) => {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  
  if (hours === 0) {
    return `${mins}m`;
  }
  
  return hours === 1 ? `${hours}h ${mins}m` : `${hours}h ${mins}m`;
};

// Filter content by age rating for kids
const filterContentForKids = (content, isKid = false) => {
  if (!isKid) return content;
  
  // Only show G and PG rated content for kids
  const kidsFriendlyRatings = ['G', 'PG'];
  
  if (Array.isArray(content)) {
    return content.filter(item => kidsFriendlyRatings.includes(item.ageRating));
  }
  
  return kidsFriendlyRatings.includes(content.ageRating) ? content : null;
};

// Create API response format
const createResponse = (success = true, message = '', data = null, meta = null) => {
  const response = {
    success,
    message,
    data,
  };
  
  if (meta) {
    response.meta = meta;
  }
  
  return response;
};

// Error response format
const createErrorResponse = (message = 'An error occurred', statusCode = 500) => {
  return {
    success: false,
    message,
    statusCode,
    data: null
  };
};

module.exports = {
  hashPassword,
  comparePassword,
  extractPublicId,
  generateRandomString,
  paginate,
  getPaginationInfo,
  isValidEmail,
  isValidPassword,
  formatDuration,
  filterContentForKids,
  createResponse,
  createErrorResponse
};
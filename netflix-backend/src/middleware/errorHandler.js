const { createErrorResponse } = require('../utils/helpers');

// Global error handler middleware
const errorHandler = (err, req, res, next) => {
  console.error('Error:', err);

  // Prisma errors
  if (err.code === 'P2002') {
    return res.status(400).json(
      createErrorResponse('Duplicate entry. This record already exists.', 400)
    );
  }

  if (err.code === 'P2025') {
    return res.status(404).json(
      createErrorResponse('Record not found.', 404)
    );
  }

  if (err.code === 'P2003') {
    return res.status(400).json(
      createErrorResponse('Foreign key constraint failed.', 400)
    );
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json(
      createErrorResponse('Invalid token', 401)
    );
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json(
      createErrorResponse('Token expired', 401)
    );
  }

  // Validation errors
  if (err.name === 'ValidationError' || err.isJoi) {
    return res.status(400).json(
      createErrorResponse(err.message || 'Validation failed', 400)
    );
  }

  // Multer errors (file upload)
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json(
      createErrorResponse('File too large', 400)
    );
  }

  if (err.code === 'LIMIT_FILE_COUNT') {
    return res.status(400).json(
      createErrorResponse('Too many files', 400)
    );
  }

  if (err.code === 'LIMIT_UNEXPECTED_FILE') {
    return res.status(400).json(
      createErrorResponse('Unexpected file field', 400)
    );
  }

  // Default error
  const statusCode = err.statusCode || err.status || 500;
  const message = err.message || 'Internal server error';

  res.status(statusCode).json(
    createErrorResponse(message, statusCode)
  );
};

// 404 handler
const notFoundHandler = (req, res) => {
  res.status(404).json(
    createErrorResponse(`Route ${req.originalUrl} not found`, 404)
  );
};

module.exports = {
  errorHandler,
  notFoundHandler
};
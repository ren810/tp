const prisma = require('../config/database');
const { 
  hashPassword, 
  comparePassword, 
  isValidEmail, 
  isValidPassword, 
  createResponse, 
  createErrorResponse 
} = require('../utils/helpers');
const { generateAccessToken, generateResetToken, verifyToken } = require('../utils/jwt');
const { sendWelcomeEmail, sendPasswordResetEmail } = require('../utils/email');

// Register new user
const register = async (req, res, next) => {
  try {
    const { email, password, firstName, lastName } = req.body;

    // Validation
    if (!email || !password || !firstName) {
      return res.status(400).json(
        createErrorResponse('Email, password, and first name are required')
      );
    }

    if (!isValidEmail(email)) {
      return res.status(400).json(
        createErrorResponse('Invalid email format')
      );
    }

    if (!isValidPassword(password)) {
      return res.status(400).json(
        createErrorResponse('Password must be at least 6 characters with 1 uppercase, 1 lowercase, and 1 number')
      );
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email }
    });

    if (existingUser) {
      return res.status(400).json(
        createErrorResponse('User with this email already exists')
      );
    }

    // Hash password
    const hashedPassword = await hashPassword(password);

    // Create user with default profile
    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        profiles: {
          create: {
            name: lastName ? `${firstName} ${lastName}` : firstName,
            avatar: null,
            isKid: false
          }
        }
      },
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

    // Generate JWT token
    const token = generateAccessToken(user);

    // Send welcome email (don't wait for it) - Skip in development
    if (process.env.NODE_ENV === 'production') {
      try {
        await sendWelcomeEmail(email, firstName);
      } catch (emailError) {
        console.error('Error sending welcome email:', emailError);
        // Don't fail the registration if email fails
      }
    }

    res.status(201).json(
      createResponse(true, 'User registered successfully', {
        user,
        tokens: {
          accessToken: token,
          refreshToken: token // For now, using same token
        }
      })
    );

  } catch (error) {
    next(error);
  }
};

// Login user
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json(
        createErrorResponse('Email and password are required')
      );
    }

    if (!isValidEmail(email)) {
      return res.status(400).json(
        createErrorResponse('Invalid email format')
      );
    }

    // Find user
    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        password: true,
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
        createErrorResponse('Invalid email or password')
      );
    }

    // Check password
    const isPasswordValid = await comparePassword(password, user.password);
    
    if (!isPasswordValid) {
      return res.status(401).json(
        createErrorResponse('Invalid email or password')
      );
    }

    // Remove password from user object
    const { password: _, ...userWithoutPassword } = user;

    // Generate JWT token
    const token = generateAccessToken(userWithoutPassword);

    res.json(
      createResponse(true, 'Login successful', {
        user: userWithoutPassword,
        tokens: {
          accessToken: token,
          refreshToken: token // For now, using same token
        }
      })
    );

  } catch (error) {
    next(error);
  }
};

// Logout user (client-side token removal)
const logout = async (req, res) => {
  res.json(
    createResponse(true, 'Logout successful')
  );
};

// Forgot password
const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json(
        createErrorResponse('Email is required')
      );
    }

    if (!isValidEmail(email)) {
      return res.status(400).json(
        createErrorResponse('Invalid email format')
      );
    }

    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { email }
    });

    if (!user) {
      // Don't reveal if email exists or not for security
      return res.json(
        createResponse(true, 'If an account with that email exists, a password reset link has been sent')
      );
    }

    // Generate reset token
    const resetToken = generateResetToken(user.id);

    // Send password reset email
    try {
      await sendPasswordResetEmail(email, resetToken);
    } catch (emailError) {
      console.error('Error sending password reset email:', emailError);
      return res.status(500).json(
        createErrorResponse('Failed to send password reset email')
      );
    }

    res.json(
      createResponse(true, 'If an account with that email exists, a password reset link has been sent')
    );

  } catch (error) {
    next(error);
  }
};

// Reset password
const resetPassword = async (req, res, next) => {
  try {
    const { token, newPassword } = req.body;

    if (!token || !newPassword) {
      return res.status(400).json(
        createErrorResponse('Token and new password are required')
      );
    }

    if (!isValidPassword(newPassword)) {
      return res.status(400).json(
        createErrorResponse('Password must be at least 6 characters with 1 uppercase, 1 lowercase, and 1 number')
      );
    }

    // Verify reset token
    let decoded;
    try {
      decoded = verifyToken(token);
    } catch (error) {
      return res.status(400).json(
        createErrorResponse('Invalid or expired reset token')
      );
    }

    // Find user
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId }
    });

    if (!user) {
      return res.status(400).json(
        createErrorResponse('Invalid reset token')
      );
    }

    // Hash new password
    const hashedPassword = await hashPassword(newPassword);

    // Update user password
    await prisma.user.update({
      where: { id: user.id },
      data: { password: hashedPassword }
    });

    res.json(
      createResponse(true, 'Password reset successful')
    );

  } catch (error) {
    next(error);
  }
};

// Get current user info
const getMe = async (req, res) => {
  res.json(
    createResponse(true, 'User info retrieved', req.user)
  );
};

// Refresh token (get new token with current user data)
const refreshToken = async (req, res, next) => {
  try {
    // User info is already loaded by auth middleware
    const token = generateAccessToken(req.user);

    res.json(
      createResponse(true, 'Token refreshed', {
        user: req.user,
        token
      })
    );

  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  logout,
  forgotPassword,
  resetPassword,
  getMe,
  refreshToken
};
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const JWT_SECRET = process.env.JWT_SECRET || 'finshield-dev-secret-key-change-in-production';

if (!process.env.JWT_SECRET && process.env.NODE_ENV === 'production') {
  console.warn('⚠️ WARNING: JWT_SECRET is not defined in environment. Using development fallback.');
}

const auth = async (req, res, next) => {
  try {
    const authHeader = req.header('Authorization');

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const token = authHeader.replace('Bearer ', '');
    const decoded = jwt.verify(token, JWT_SECRET);

    const user = await User.findById(decoded.userId);

    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }

    if (user.status !== 'active') {
      return res.status(401).json({ error: 'Account is not active' });
    }

    // Check if account is temporarily locked
    if (user.security?.lockUntil && user.security.lockUntil > new Date()) {
      const remainingTime = Math.ceil((user.security.lockUntil - new Date()) / (60 * 1000)); // minutes
      return res.status(403).json({
        error: 'Account temporarily locked',
        message: `Your account has been locked for security reasons: ${user.security.lockReason || 'No reason provided'}. Try again in ${remainingTime} minutes.`,
        lockUntil: user.security.lockUntil
      });
    }

    req.user = user;
    req.token = token;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: 'Invalid token' });
    }
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired' });
    }
    res.status(500).json({ error: 'Server error' });
  }
};

// Middleware to check if user is admin
const adminOnly = async (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Access denied. Admin only.' });
  }
  next();
};

// Middleware to check if user is analyst or admin
const analystOrAdmin = async (req, res, next) => {
  if (req.user.role !== 'analyst' && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Access denied. Analyst or admin only.' });
  }
  next();
};

// Middleware to check if user is admin or data security
const adminOrDataSecurityOnly = async (req, res, next) => {
  if (req.user.role !== 'admin' && req.user.role !== 'dataSecurity') {
    return res.status(403).json({ error: 'Access denied. Admin or Data Security person only.' });
  }
  next();
};

// Middleware to check if user can create users with specific roles
const canCreateUser = async (req, res, next) => {
  try {
    const { role } = req.body;
    const requestedRole = role || 'user';
    const userRole = req.user.role;

    // No one can create 'admin' role through this API
    if (requestedRole === 'admin') {
      return res.status(403).json({ error: 'Cannot create admin role. Contact existing admin.' });
    }

    // Admin can create 'analyst', 'dataSecurity' and 'user' roles
    if (userRole === 'admin') {
      if (['analyst', 'dataSecurity', 'user'].includes(requestedRole)) {
        return next();
      }
      return res.status(403).json({ error: 'Invalid role specified.' });
    }

    // Regular users can only create 'user' role
    if (userRole === 'user') {
      if (requestedRole === 'user') {
        return next();
      }
      return res.status(403).json({ error: 'Access denied. Regular users can only create user accounts.' });
    }

    // Analysts can only create 'user' role (same as regular users)
    if (userRole === 'analyst') {
      if (requestedRole === 'user') {
        return next();
      }
      return res.status(403).json({ error: 'Access denied. Analysts can only create user accounts.' });
    }

    return res.status(403).json({ error: 'Access denied.' });
  } catch (error) {
    console.error('canCreateUser middleware error:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

module.exports = { auth, adminOnly, analystOrAdmin, adminOrDataSecurityOnly, canCreateUser, JWT_SECRET };

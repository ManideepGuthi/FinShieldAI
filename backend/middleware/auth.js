const jwt = require('jsonwebtoken');
const User = require('../models/User');

const JWT_SECRET = process.env.JWT_SECRET || 'finshield-secret-key-change-in-production';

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

// Middleware to check if user can create users with specific roles
// - Admin can create: 'analyst' and 'user' roles (NOT 'admin')
// - Regular user can create: 'user' role only
const canCreateUser = async (req, res, next) => {
  try {
    const { role } = req.body;
    const requestedRole = role || 'user';
    const userRole = req.user.role;

    // No one can create 'admin' role through this API
    if (requestedRole === 'admin') {
      return res.status(403).json({ error: 'Cannot create admin role. Contact existing admin.' });
    }

    // Admin can create 'analyst' and 'user' roles
    if (userRole === 'admin') {
      if (requestedRole === 'analyst' || requestedRole === 'user') {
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

module.exports = { auth, adminOnly, analystOrAdmin, canCreateUser, JWT_SECRET };

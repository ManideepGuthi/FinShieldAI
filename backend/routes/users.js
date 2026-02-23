const express = require('express');
const User = require('../models/User');
const Transaction = require('../models/Transaction');
const { auth, adminOnly } = require('../middleware/auth');
const { logAuditAction } = require('../middleware/auditLogger');
const bcrypt = require('bcryptjs');

const router = express.Router();

// Get all users (admin only)
router.get('/', auth, adminOnly, async (req, res) => {
  try {
    const { page = 1, limit = 10, role, status, search } = req.query;

    const query = {};

    if (role && role !== 'all') {
      query.role = role;
    }

    if (status) {
      query.status = status;
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    const users = await User.find(query)
      .select('-password')
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .sort({ createdAt: -1 });

    const total = await User.countDocuments(query);

    res.json({
      users,
      totalPages: Math.ceil(total / limit),
      currentPage: parseInt(page),
      total
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get single user
router.get('/:id', auth, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Get user statistics
    const transactionStats = await Transaction.aggregate([
      { $match: { userId: user._id } },
      {
        $group: {
          _id: null,
          totalTransactions: { $sum: 1 },
          totalAmount: { $sum: '$amount' },
          avgAmount: { $avg: '$amount' },
          fraudCount: {
            $sum: { $cond: [{ $eq: ['$status', 'fraud'] }, 1, 0] }
          },
          suspiciousCount: {
            $sum: { $cond: [{ $eq: ['$status', 'suspicious'] }, 1, 0] }
          }
        }
      }
    ]);

    res.json({
      user,
      stats: transactionStats[0] || {
        totalTransactions: 0,
        totalAmount: 0,
        avgAmount: 0,
        fraudCount: 0,
        suspiciousCount: 0
      }
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Create user (admin only)
router.post('/', auth, adminOnly, async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    // Check if user exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    const user = new User({
      name,
      email,
      password,
      role: role || 'user',
      bankDetails: {
        accountHolderName: name,
        accountNumber: Math.floor(1000000000 + Math.random() * 9000000000).toString(),
        bankName: 'FinShield Bank',
        balance: 1000 // Default balance
      }
    });

    await user.save();

    res.status(201).json({
      user: user.toJSON()
    });
  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update user
router.put('/:id', auth, adminOnly, async (req, res) => {
  try {
    const { name, email, role, status } = req.body;

    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (name) user.name = name;
    if (email) {
      const existingUser = await User.findOne({ email, _id: { $ne: user._id } });
      if (existingUser) {
        return res.status(400).json({ error: 'Email already in use' });
      }
      user.email = email;
    }
    if (role) user.role = role;
    if (status) user.status = status;

    await user.save();

    res.json({ user: user.toJSON() });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete user (admin only)
router.delete('/:id', auth, adminOnly, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Prevent deleting yourself
    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ error: 'Cannot delete your own account' });
    }

    await User.findByIdAndDelete(req.params.id);

    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update user role
router.put('/:id/role', auth, adminOnly, async (req, res) => {
  try {
    const { role } = req.body;

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ user });
  } catch (error) {
    console.error('Update user role error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update user status
router.put('/:id/status', auth, adminOnly, async (req, res) => {
  try {
    const { status } = req.body;

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    await logAuditAction(req.user._id, 'USER_STATUS_CHANGED', user._id, 'User', { status }, req);

    res.json({ user });
  } catch (error) {
    console.error('Update user status error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Reset user PIN (Admin Only)
router.put('/:id/reset-pin', auth, adminOnly, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });

    user.transactionPin = undefined;
    user.pinSet = false;
    user.security.pinAttempts = 0;
    user.security.pinLockedUntil = null;
    await user.save();

    await logAuditAction(req.user._id, 'PIN_RESET', user._id, 'User', {}, req);

    res.json({ message: 'Transaction PIN has been removed. User needs to set a new one.' });
  } catch (error) {
    console.error('Reset PIN error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Set temporary password (Admin Only)
router.put('/:id/reset-password', auth, adminOnly, async (req, res) => {
  try {
    const { tempPassword } = req.body;
    if (!tempPassword || tempPassword.length < 6) {
      return res.status(400).json({ error: 'A valid temporary password (min 6 chars) is required' });
    }

    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });

    user.password = tempPassword;
    await user.save();

    await logAuditAction(req.user._id, 'PASSWORD_RESET', user._id, 'User', {}, req);

    res.json({ message: 'Password has been set to the temporary value provided.' });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;

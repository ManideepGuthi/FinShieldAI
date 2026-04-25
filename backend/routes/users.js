const express = require('express');
const User = require('../models/User');
const Transaction = require('../models/Transaction');
const { auth, adminOnly, analystOrAdmin } = require('../middleware/auth');
const { logAuditAction } = require('../middleware/auditLogger');
const bcrypt = require('bcryptjs');

const router = express.Router();

// Get all users (analyst or admin)
router.get('/', auth, analystOrAdmin, async (req, res) => {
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

// Get single user (analyst or admin)
router.get('/:id', auth, analystOrAdmin, async (req, res) => {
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
    const { name, email, role, status, income, spendingProfile, dailyTransferLimit } = req.body;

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
    if (income !== undefined) user.income = income;
    if (spendingProfile) user.spendingProfile = spendingProfile;
    
    // Process limit overrides
    if (dailyTransferLimit !== undefined) {
      if (!user.accountLimits) {
        user.accountLimits = {};
      }
      user.accountLimits.dailyTransferLimit = Number(dailyTransferLimit);
    }

    await user.save();

    await logAuditAction(req.user._id, 'USER_UPDATED', user._id, 'User', { name, email, role, status }, req);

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

// Block user (Analyst or Admin)
router.post('/:id/block', auth, analystOrAdmin, async (req, res) => {
  try {
    const { durationHours = 24, reason } = req.body;
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Only Admin can block other Admins or Analysts
    if (user.role !== 'user' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Only administrators can block staff accounts' });
    }

    user.security.lockUntil = new Date(Date.now() + durationHours * 60 * 60 * 1000);
    user.security.lockReason = reason || 'Suspicious activity detected by Analyst';
    
    await user.save();

    await logAuditAction(req.user._id, 'USER_LOCKED', user._id, 'User', { 
      durationHours, 
      reason: user.security.lockReason 
    }, req);

    res.json({ 
      message: `User blocked for ${durationHours} hours`,
      lockUntil: user.security.lockUntil
    });
  } catch (error) {
    console.error('Block user error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Unblock user (Analyst or Admin)
router.post('/:id/unblock', auth, analystOrAdmin, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Only Admin can unblock other Admins or Analysts
    if (user.role !== 'user' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Only administrators can unblock staff accounts' });
    }

    user.security.lockUntil = null;
    user.security.lockReason = null;
    
    await user.save();

    await logAuditAction(req.user._id, 'USER_UNLOCKED', user._id, 'User', {}, req);

    res.json({ message: 'User unblocked successfully' });
  } catch (error) {
    console.error('Unblock user error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Reactivate Suspended User (Admin Only)
router.put('/:id/reactivate', auth, adminOnly, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (user.status !== 'suspended' && user.status !== 'inactive') {
      return res.status(400).json({ error: 'User is not suspended or inactive' });
    }

    user.status = 'active';
    user.security.lockUntil = null;
    user.security.lockReason = null;
    user.security.pinAttempts = 0;
    user.security.pinLockedUntil = null;
    
    await user.save();

    await logAuditAction(req.user._id, 'USER_REACTIVATED', user._id, 'User', { 
      previousStatus: user.status === 'active' ? 'suspended' : 'unknown' 
    }, req);

    res.json({ message: 'User reactivation successful. Account status set to active.' });
  } catch (error) {
    console.error('Reactivate user error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get Security Health Score (for current user)
router.get('/me/security-score', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    
    let score = 20; // Base score for having an account
    const factors = [];

    // 1. KYC Status
    if (user.kycDetails?.idVerificationStatus === 'verified') {
      score += 30;
      factors.push({ name: 'Identity Verified', impact: 30, status: 'complete' });
    } else {
      factors.push({ name: 'Identity Verification', impact: 30, status: 'pending' });
    }

    // 2. Transaction PIN
    if (user.pinSet) {
      score += 25;
      factors.push({ name: 'Secure PIN Set', impact: 25, status: 'complete' });
    } else {
      factors.push({ name: 'Set Secure PIN', impact: 25, status: 'missing' });
    }

    // 3. Duress PIN
    if (user.duressPin) {
      score += 15;
      factors.push({ name: 'Silent Alarm Configured', impact: 15, status: 'complete' });
    } else {
      factors.push({ name: 'Configure Silent Alarm', impact: 15, status: 'missing' });
    }

    // 4. Photo KYC
    if (user.kycDetails?.idPhoto) {
      score += 10;
      factors.push({ name: 'Photo ID Captured', impact: 10, status: 'complete' });
    } else {
      factors.push({ name: 'Capture On-Spot Photo', impact: 10, status: 'missing' });
    }

    res.json({ 
      score: Math.min(100, score),
      factors 
    });
  } catch (error) {
    console.error('Security score error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;

const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const { auth, adminOnly } = require('../middleware/auth');
const User = require('../models/User');
const Transaction = require('../models/Transaction');
const Alert = require('../models/Alert');
const { logAuditAction } = require('../middleware/auditLogger');

// @route   POST /api/system/wipe
// @desc    Selectively wipe database records (Admin only, requires password)
// @access  Admin only
router.post('/wipe', auth, adminOnly, async (req, res) => {
  try {
    const { password, targets } = req.body;
    const user = req.user;

    // 1. Password Verification
    if (!password) {
      return res.status(400).json({ error: 'Admin password is required for this operation' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Incorrect administrator password' });
    }

    // 2. Validate Targets
    if (!targets || (!targets.transactions && !targets.alerts && !targets.users)) {
      return res.status(400).json({ error: 'No data categories selected for deletion' });
    }

    const results = {};

    // 3. Selective Deletion
    if (targets.transactions) {
      const tResult = await Transaction.deleteMany({});
      results.transactions = tResult.deletedCount;
    }

    if (targets.alerts) {
      const aResult = await Alert.deleteMany({});
      results.alerts = aResult.deletedCount;
    }

    if (targets.users) {
      // DELETE ALL USERS EXCEPT THE CURRENT ADMIN
      const uResult = await User.deleteMany({ _id: { $ne: user._id } });
      results.users = uResult.deletedCount;
    }

    res.json({
      message: 'System wipe operation completed successfully',
      results
    });

  } catch (error) {
    console.error('System wipe error:', error);
    res.status(500).json({ error: 'Internal server error during wipe operation' });
  }
});

// @route   GET /api/system/kyc/users
// @desc    Get users filtered by KYC status
// @access  Admin only
router.get('/kyc/users', auth, adminOnly, async (req, res) => {
  try {
    const { status, search } = req.query;
    let query = {};

    if (status === 'pending') {
      query['kycDetails.idVerificationStatus'] = 'pending';
    } else if (status === 'verified') {
      query['kycDetails.idVerificationStatus'] = 'verified';
    } else if (status === 'rejected') {
      query['kycDetails.idVerificationStatus'] = 'rejected';
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { 'kycDetails.governmentIdNumber': { $regex: search, $options: 'i' } }
      ];
    }

    const users = await User.find(query).select('-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (error) {
    console.error('Get KYC users error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   PUT /api/system/kyc/:id/verify
// @desc    Manually verify or reject a user's KYC
// @access  Admin only
router.put('/kyc/:id/verify', auth, adminOnly, async (req, res) => {
  try {
    const { status, remarks } = req.body;
    const userId = req.params.id;

    if (!['verified', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'Invalid verification status' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    user.kycDetails.idVerificationStatus = status;
    user.kycDetails.kycVerificationDate = status === 'verified' ? new Date() : null;
    user.kycAnalysisNotes = remarks || user.kycAnalysisNotes;

    // If verified, activate the account
    if (status === 'verified') {
      user.status = 'active';
    }

    await user.save();

    await logAuditAction(req.user._id, `KYC_${status.toUpperCase()}`, user._id, 'User', { remarks }, req);

    res.json({ message: `User KYC ${status} successfully`, user: user.toJSON() });
  } catch (error) {
    console.error('Verify KYC error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   PUT /api/system/kyc/:id/revoke
// @desc    Revoke KYC verification
// @access  Admin only
router.put('/kyc/:id/revoke', auth, adminOnly, async (req, res) => {
  try {
    const userId = req.params.id;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    user.kycDetails.idVerificationStatus = 'pending';
    user.kycDetails.kycVerificationDate = null;
    user.status = 'pending_activation';

    await user.save();

    await logAuditAction(req.user._id, 'KYC_REVOKED', user._id, 'User', {}, req);

    res.json({ message: 'User KYC status revoked', user: user.toJSON() });
  } catch (error) {
    console.error('Revoke KYC error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get system overview statistics
router.get('/stats', auth, adminOnly, async (req, res) => {
  try {
    // 1. Transaction Summary
    const transactionStats = await Transaction.aggregate([
      {
        $group: {
          _id: null,
          totalValue: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      }
    ]);

    const transactionSummary = transactionStats[0] || { totalValue: 0, count: 0 };

    // 2. Alert Summary
    const pendingAlerts = await Alert.countDocuments({ status: 'pending' });
    const alertSummary = { pending: pendingAlerts };

    // 3. User Distribution (Simplified for dashboard)
    const activeUsers = await User.countDocuments({ status: 'active' });
    const userDistribution = [{ count: activeUsers }];

    res.json({
      transactionSummary,
      alertSummary,
      userDistribution
    });
  } catch (error) {
    console.error('Get system stats error:', error);
    res.status(500).json({ error: 'Server error fetching statistics' });
  }
});

// Get KYC queue summary
router.get('/kyc/pending', auth, adminOnly, async (req, res) => {
  try {
    const pendingUsers = await User.find({ 
      'kycDetails.idVerificationStatus': 'pending' 
    }).select('name email kycDetails createdAt');
    
    res.json(pendingUsers);
  } catch (error) {
    console.error('Get pending KYC error:', error);
    res.status(500).json({ error: 'Server error fetching KYC queue' });
  }
});

// Get system configuration
router.get('/config', auth, adminOnly, async (req, res) => {
    res.json({
        globalTransactionLimit: 1000000,
        riskThreshold: 75,
        maintenanceMode: false
    });
});

module.exports = router;

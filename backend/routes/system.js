const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const { auth, adminOnly } = require('../middleware/auth');
const User = require('../models/User');
const Transaction = require('../models/Transaction');
const Alert = require('../models/Alert');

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

// Get system configuration (Stub for completeness if needed elsewhere)
router.get('/config', auth, adminOnly, async (req, res) => {
    // This could return global settings from a Config model if one exists
    res.json({
        globalTransactionLimit: 1000000,
        riskThreshold: 75,
        maintenanceMode: false
    });
});

module.exports = router;

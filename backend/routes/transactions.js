const express = require('express');
const mongoose = require('mongoose');
const Transaction = require('../models/Transaction');
const User = require('../models/User');
const Alert = require('../models/Alert');
const { auth, analystOrAdmin } = require('../middleware/auth');
const axios = require('axios');

const router = express.Router();

// Get all transactions
router.get('/', auth, async (req, res) => {
  try {
    const { page = 1, limit = 10, status, type, startDate, endDate } = req.query;

    const query = {};

    // Regular users can only see their own transactions
    if (req.user.role === 'user') {
      query.userId = req.user._id;
    }

    if (status && status !== 'all') {
      query.status = status;
    }

    if (type) {
      query.type = type;
    }

    if (startDate || endDate) {
      query.timestamp = {};
      if (startDate) query.timestamp.$gte = new Date(startDate);
      if (endDate) query.timestamp.$lte = new Date(endDate);
    }

    const transactions = await Transaction.find(query)
      .sort({ timestamp: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .populate('userId', 'name email');

    const total = await Transaction.countDocuments(query);

    res.json({
      transactions,
      totalPages: Math.ceil(total / limit),
      currentPage: parseInt(page),
      total
    });
  } catch (error) {
    console.error('Get transactions error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get single transaction
router.get('/:id', auth, async (req, res) => {
  try {
    const transaction = await Transaction.findById(req.params.id)
      .populate('userId', 'name email')
      .populate('reviewedBy', 'name email');

    if (!transaction) {
      return res.status(404).json({ error: 'Transaction not found' });
    }

    // Regular users can only see their own transactions
    if (req.user.role === 'user' && transaction.userId._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Access denied' });
    }

    res.json({ transaction });
  } catch (error) {
    console.error('Get transaction error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});


// Create transaction
router.post('/', auth, async (req, res) => {
  try {
    const { amount, type, merchant, location, device, recipientName, recipientAccount } = req.body;
    const userId = req.user._id;

    // Validation
    if (!amount || isNaN(amount) || amount <= 0) {
      return res.status(400).json({ error: 'Valid transaction amount is required' });
    }

    const user = await User.findById(userId).select('+transactionPin');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Demo initialization if balance is low or zero
    if (!user.bankDetails?.balance || user.bankDetails.balance <= 0) {
      if (!user.bankDetails) user.bankDetails = {};
      user.bankDetails.balance = 100000; // Give demo users 1 Lakh INR
      user.bankDetails.currency = 'INR';
    }

    if (!user.bankDetails || user.bankDetails.balance < amount) {
      return res.status(400).json({ error: 'Insufficient funds for this transaction' });
    }

    // --- PIN SECURITY CHECK ---
    const { transactionPin } = req.body;

    // 1. Check if user has set a PIN
    if (!user.transactionPin) {
      return res.status(400).json({ error: 'Transaction PIN not set. Please set it in your profile.' });
    }

    // 2. Check if account is locked due to incorrect PIN attempts
    if (user.security?.pinLockedUntil && user.security.pinLockedUntil > new Date()) {
      const remainingTime = Math.ceil((user.security.pinLockedUntil - new Date()) / (1000 * 60 * 60));
      return res.status(403).json({
        error: `Account temporarily locked due to multiple incorrect PIN attempts. Try again in ${remainingTime} hours.`,
        locked: true,
        lockedUntil: user.security.pinLockedUntil
      });
    }

    // 3. Verify PIN
    if (!transactionPin) {
      return res.status(400).json({ error: 'Transaction PIN is required' });
    }

    const isPinMatch = await user.comparePin(transactionPin);
    if (!isPinMatch) {
      user.security.pinAttempts += 1;

      if (user.security.pinAttempts >= 3) {
        // Lock for 24 hours
        user.security.pinLockedUntil = new Date(Date.now() + 24 * 60 * 60 * 1000);
        await user.save();
        return res.status(403).json({
          error: 'Maximum incorrect PIN attempts reached. Account locked for 24 hours.',
          locked: true,
          lockedUntil: user.security.pinLockedUntil
        });
      }

      await user.save();
      const attemptsLeft = 3 - user.security.pinAttempts;
      return res.status(401).json({
        error: `Incorrect transaction PIN. ${attemptsLeft} attempts remaining.`,
        attemptsLeft
      });
    }

    // PIN is correct, reset attempts
    user.security.pinAttempts = 0;
    user.security.pinLockedUntil = null;
    // --- END PIN SECURITY CHECK ---

    // 1. Synthesize Features for AI Model
    // Get user's last transaction for distance calculation
    const lastTransaction = await Transaction.findOne({ userId }).sort({ timestamp: -1 });

    // Get user's median purchase price
    const medianAgg = await Transaction.aggregate([
      { $match: { userId: new mongoose.Types.ObjectId(userId), type: 'purchase' } },
      { $group: { _id: null, median: { $avg: '$amount' } } }
    ]);
    const medianPrice = medianAgg[0]?.median || 100;

    // Simulate/Calculate AI features
    // In a real app, you'd use geo-location math here
    const distanceFromHome = location?.toLowerCase().includes('san francisco') ? 5 : 150;
    const distanceFromLast = lastTransaction ? 25 : 0;
    const ratioToMedian = amount / medianPrice;

    const usedChip = type === 'purchase' ? 1 : 0;
    const usedPin = type === 'withdrawal' ? 1 : 0;
    const onlineOrder = device?.toLowerCase().includes('pc') || device?.toLowerCase().includes('mac') ? 1 : 0;

    // 2. Call AI Model
    let riskScore = 0;
    let status = 'safe';
    let reasons = [];

    try {
      const aiResponse = await axios.post(process.env.AI_MODEL_URL + '/predict', {
        amount,
        distance_from_home: distanceFromHome,
        distance_from_last_transaction: distanceFromLast,
        ratio_to_median_purchase_price: ratioToMedian,
        used_chip: usedChip,
        used_pin_number: usedPin,
        online_order: onlineOrder
      });

      if (aiResponse.data.success) {
        riskScore = aiResponse.data.fraud_score;
        status = aiResponse.data.status;
        reasons = aiResponse.data.reasons;
      }
    } catch (aiErr) {
      console.error('AI Model communication error:', aiErr.message);
      // Fallback to simulation if AI model is down
      riskScore = simulateRiskScore(amount, location, device);
      status = riskScore >= 70 ? 'fraud' : riskScore >= 40 ? 'suspicious' : 'safe';
      reasons = status === 'safe' ? ['Normal transaction pattern (Fallback)'] : ['Suspicious activity (Fallback)'];
    }

    const transaction = new Transaction({
      userId,
      amount,
      type,
      status,
      riskScore,
      location: {
        city: location,
        country: 'IN',
        ip: req.body.device || req.ip
      },
      device: {
        os: device,
        browser: req.headers['user-agent']
      },
      merchant: { name: merchant },
      recipientName,
      recipientAccount,
      reasons,
      isFlagged: status !== 'safe'
    });

    await transaction.save();

    // 3. Update User's balance and limits
    if (!user.accountLimits) {
      user.accountLimits = { currentDailyUsage: 0 };
    }

    user.bankDetails.balance -= amount;
    user.accountLimits.currentDailyUsage += amount;
    await user.save();

    // Create alert if suspicious or fraud
    if (status !== 'safe') {
      const alert = new Alert({
        userId,
        transactionId: transaction._id,
        type: status === 'fraud' ? 'fraud' : 'warning',
        severity: riskScore >= 80 ? 'critical' : riskScore >= 60 ? 'high' : 'medium',
        message: `${status === 'fraud' ? 'Fraudulent' : 'Suspicious'} transaction detected`,
        details: `Transaction of ₹${amount.toLocaleString('en-IN')} at ${merchant} flagged with risk score ${riskScore}`,
        riskFactors: reasons.map(r => ({ factor: r, weight: 25 }))
      });
      await alert.save();

      // Emit real-time alert via Socket.io
      const io = req.app.get('io');
      if (io) {
        io.emit('new-alert', { alert, transaction });
      }
    }

    // Emit new transaction via Socket.io
    const io = req.app.get('io');
    if (io) {
      io.emit('new-transaction', transaction);
    }

    res.status(201).json({ transaction });
  } catch (error) {
    console.error('Create transaction error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Review transaction (for analysts/admins)
router.put('/:id/review', auth, analystOrAdmin, async (req, res) => {
  try {
    const { status, notes } = req.body;

    const transaction = await Transaction.findById(req.params.id);

    if (!transaction) {
      return res.status(404).json({ error: 'Transaction not found' });
    }

    transaction.status = status;
    transaction.reviewedBy = req.user._id;
    transaction.reviewedAt = new Date();
    if (notes) transaction.notes = notes;

    await transaction.save();

    // Update related alert
    await Alert.findOneAndUpdate(
      { transactionId: transaction._id },
      {
        status: 'resolved',
        resolvedBy: req.user._id,
        resolvedAt: new Date(),
        resolution: { action: status, notes }
      }
    );

    res.json({ transaction });
  } catch (error) {
    console.error('Review transaction error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Simulate fraud detection (for demo)
function simulateRiskScore(amount, location, device) {
  let score = Math.random() * 30; // Base score

  // High amount increases risk
  if (amount > 10000) score += 40;
  else if (amount > 5000) score += 25;
  else if (amount > 1000) score += 10;

  // Suspicious location for Indian accounts
  if (location?.toLowerCase().includes('nigeria') || location?.toLowerCase().includes('russia') || location?.toLowerCase().includes('unknown')) {
    score += 30;
  }

  // UPI Specific: Large transfers to new IDs
  if (amount > 20000) score += 15;

  // Unknown device
  if (!device || device === 'Unknown') {
    score += 20;
  }

  return Math.min(100, Math.round(score));
}

function getFraudReasons(amount, location, device) {
  const reasons = [];
  if (amount > 10000) reasons.push('Very high amount');
  if (location?.country && ['Nigeria', 'Russia', 'China'].includes(location.country)) {
    reasons.push('Suspicious location');
  }
  if (!device || device === 'Unknown') reasons.push('Unknown device');
  return reasons;
}

function getSuspiciousReasons(amount, location, device) {
  const reasons = [];
  if (amount > 20000) reasons.push('High amount for digital transfer');
  if (location?.toLowerCase().includes('unknown') || location?.toLowerCase().includes('abroad')) {
    reasons.push('Unusual location for domestic UPI');
  }
  if (!device) reasons.push('New or unregistered device');
  return reasons;
}

module.exports = router;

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

    // 🛑 STATUS CHECK: Only active users can transact
    if (user.status !== 'active') {
      return res.status(403).json({ 
        error: 'Account Not Active', 
        message: 'Your account is currently pending KYC activation or is suspended. Transactions are disabled.' 
      });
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
    const isDuressMatch = await user.compareDuressPin(transactionPin);
    
    if (!isPinMatch && !isDuressMatch) {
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

    // --- ENHANCED FEATURE SIMULATION ---
    // In a production app, these would come from Geo-IP or GPS
    // We simulate them realistically here
    const userHome = user.location?.city || 'Unknown';
    const currentLoc = location || 'Unknown';
    
    // Simulate distance from home (0 if same city, 50-500 if different)
    const isDifferentCity = userHome.toLowerCase() !== currentLoc.toLowerCase();
    const distanceFromHome = isDifferentCity ? (Math.random() * 450 + 50) : (Math.random() * 10);
    
    // Simulate distance from last transaction
    let distanceFromLast = 0;
    if (lastTransaction && lastTransaction.location?.city) {
      const isDifferentFromLast = lastTransaction.location.city.toLowerCase() !== currentLoc.toLowerCase();
      distanceFromLast = isDifferentFromLast ? (Math.random() * 200 + 20) : (Math.random() * 5);
    }
    
    const ratioToMedian = amount / medianPrice;

    // Security feature logic
    const usedChip = type === 'purchase' ? 1 : 0;
    const usedPin = (transactionPin) ? 1 : 0; // If they passed PIN check, it's 1
    const onlineOrder = device?.toLowerCase().includes('pc') || device?.toLowerCase().includes('mac') || device?.toLowerCase().includes('mobile') ? 1 : 0;
    // --- END ENHANCED FEATURE SIMULATION ---

    // 2. Call AI Model
    let riskScore = 0;
    let status = 'safe';
    let reasons = [];
    let featureRisk = {}; // NEW: Track granular risk

    try {
      // Calculate behavioral profile multiplier
      let profileMultiplier = 1.0;
      // Ensure user.income and spendingProfile are available, otherwise default
      if (user.spendingProfile && user.income) {
        if (user.spendingProfile === 'low' && amount > (user.income / 12) * 0.3) {
          // Low spender making a purchase > 30% of monthly income
          profileMultiplier = 1.6;
        } else if (user.spendingProfile === 'medium' && amount > (user.income / 12) * 0.6) {
          profileMultiplier = 1.3;
        }
      }

      const aiResponse = await axios.post(process.env.AI_MODEL_URL + '/predict', {
        amount,
        distance_from_home: distanceFromHome, 
        distance_from_last_transaction: distanceFromLast,
        ratio_to_median_purchase_price: ratioToMedian,
        used_chip: usedChip,
        used_pin_number: usedPin,
        online_order: onlineOrder,
        profile_multiplier: profileMultiplier
      });

      if (aiResponse.data.success) {
        riskScore = aiResponse.data.risk_score || aiResponse.data.fraud_score; // Use risk_score if available, fallback to fraud_score
        status = aiResponse.data.status;
        reasons = aiResponse.data.reasons;
        featureRisk = aiResponse.data.feature_risk || {};
      }

      // 🛑 PREDICTIVE BLOCKING: Reject if risk is extremely high
      if (status === 'fraud' && riskScore > 85) {
        // Assuming logAuditAction is defined elsewhere or will be added
        // const { logAuditAction } = require('../utils/auditLogger'); // Example import
        // await logAuditAction(req.user._id, 'TRANSACTION_BLOCKED', null, 'Transaction', { amount, type, riskScore, reasons }, req);
        return res.status(403).json({ 
          error: 'Transaction Blocked', 
          message: 'This transaction was automatically blocked due to high fraud risk profile.',
          riskScore,
          reasons
        });
      }
    } catch (aiErr) {
      console.error('AI Model communication error:', aiErr.message);
      // Fallback to minimal simulation if AI model is down
      riskScore = simulateRiskScore(amount, location, device);
      status = riskScore >= 70 ? 'fraud' : riskScore >= 40 ? 'suspicious' : 'safe';
      reasons = ['AI Model Offline (Using heuristic fallback)'];
    }

    // 4. Handle Duress Override
    if (isDuressMatch) {
      status = 'safe'; // Show safe to user
      riskScore = 99; // Internal high risk
      reasons = ['Silent Duress Signal Triggered'];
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
        riskFactors: reasons.map(r => ({ factor: r, weight: 25 })),
        featureRisk: featureRisk // Store the granular risk for frontend charts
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

// Review transaction (for analysts/admins only)
router.put('/:id/review', auth, analystOrAdmin, async (req, res) => {
  try {
    const { status, notes } = req.body;

    // Validate status
    if (status && !['safe', 'suspicious', 'fraud'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status. Must be safe, suspicious, or fraud' });
    }

    const transaction = await Transaction.findById(req.params.id);

    if (!transaction) {
      return res.status(404).json({ error: 'Transaction not found' });
    }

    // Role-based restrictions
    // Analysts can only change suspicious to safe (dismiss false positives)
    // Admins can change to any status
    if (req.user.role === 'analyst') {
      if (transaction.status !== 'suspicious' || status !== 'safe') {
        return res.status(403).json({ 
          error: 'Analysts can only mark suspicious transactions as safe. Contact an admin for fraud classification.' 
        });
      }
    }

    transaction.status = status || transaction.status;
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

module.exports = router;

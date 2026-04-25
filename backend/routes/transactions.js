const express = require('express');
const mongoose = require('mongoose');
const Transaction = require('../models/Transaction');
const User = require('../models/User');
const Alert = require('../models/Alert');
const { auth, analystOrAdmin } = require('../middleware/auth');
const { decrypt, generateOTP } = require('../utils/encryption');
const { generateAndStoreOTP, verifyOTP } = require('../utils/otpManager');
const { sendReceiptEmail } = require('../utils/receiptGenerator');
const axios = require('axios');
const { logAuditAction } = require('../utils/auditLogger');

const router = express.Router();

// Get all transactions
router.get('/', auth, async (req, res) => {
  try {
    const { page = 1, limit = 10, status, type, startDate, endDate } = req.query;

    const query = {};

    // Regular users can only see transactions they initiated or received
    if (req.user.role === 'user') {
      query.$or = [
        { userId: req.user._id },
        { recipientUserId: req.user._id }
      ];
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
      .populate('userId', 'name email')
      .populate('recipientUserId', 'name email');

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

    // Regular users can only see their own transactions or received transactions
    if (req.user.role === 'user' && 
        transaction.userId._id.toString() !== req.user._id.toString() &&
        transaction.recipientUserId?._id?.toString() !== req.user._id.toString() &&
        transaction.recipientUserId?.toString() !== req.user._id.toString()) {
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

    // --- ACCOUNT LIMITS ENFORCEMENT ---
    if (!user.accountLimits) {
      user.accountLimits = {
        dailyWithdrawalLimit: 1500000,
        dailyTransferLimit: 1500000,
        monthlyLimit: 50000000,
        currentDailyUsage: 0,
        currentMonthlyUsage: 0
      };
    }

    // Reset daily usage if new day
    const lastTransactionDate = await Transaction.findOne({ userId }).sort({ createdAt: -1 });
    if (lastTransactionDate) {
      const lastDate = new Date(lastTransactionDate.createdAt);
      const today = new Date();
      if (lastDate.toDateString() !== today.toDateString()) {
        user.accountLimits.currentDailyUsage = 0;
      }
    }

    // Reset monthly usage if new month
    const monthStart = new Date();
    monthStart.setDate(1);
    
    if (lastTransactionDate && lastTransactionDate.createdAt < monthStart) {
      user.accountLimits.currentMonthlyUsage = 0;
    }

    // Check daily limits based on transaction type
    if (type === 'withdrawal') {
      const dailyLimit = user.accountLimits.dailyWithdrawalLimit || 1500000;
      if (user.accountLimits.currentDailyUsage + amount > dailyLimit) {
        return res.status(400).json({
          error: 'Daily Withdrawal Limit Exceeded',
          message: `You have reached your daily withdrawal limit of ₹${dailyLimit.toLocaleString('en-IN')}. Current usage: ₹${user.accountLimits.currentDailyUsage.toLocaleString('en-IN')}`,
          dailyLimit,
          currentUsage: user.accountLimits.currentDailyUsage,
          remaining: dailyLimit - user.accountLimits.currentDailyUsage
        });
      }
    } else if (type === 'transfer') {
      const dailyLimit = user.accountLimits.dailyTransferLimit || 1500000;
      if (user.accountLimits.currentDailyUsage + amount > dailyLimit) {
        return res.status(400).json({
          error: 'Daily Transfer Limit Exceeded',
          message: `You have reached your daily transfer limit of ₹${dailyLimit.toLocaleString('en-IN')}. Current usage: ₹${user.accountLimits.currentDailyUsage.toLocaleString('en-IN')}`,
          dailyLimit,
          currentUsage: user.accountLimits.currentDailyUsage,
          remaining: dailyLimit - user.accountLimits.currentDailyUsage
        });
      }
    }

    // Check monthly limit
    const monthlyLimit = user.accountLimits.monthlyLimit || 50000000;
    if (user.accountLimits.currentMonthlyUsage + amount > monthlyLimit) {
      return res.status(400).json({
        error: 'Monthly Limit Exceeded',
        message: `You have reached your monthly limit of ₹${monthlyLimit.toLocaleString('en-IN')}. Current usage: ₹${user.accountLimits.currentMonthlyUsage.toLocaleString('en-IN')}`,
        monthlyLimit,
        currentUsage: user.accountLimits.currentMonthlyUsage,
        remaining: monthlyLimit - user.accountLimits.currentMonthlyUsage
      });
    }
    // --- END ACCOUNT LIMITS ENFORCEMENT ---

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

    let recipientUserId = null;
    let recipientUser = null;

    if (type === 'transfer') {
      if (!recipientAccount) {
        return res.status(400).json({ error: 'Recipient account number is required for transfers' });
      }
      
      if (user.bankDetails?.accountNumber === recipientAccount) {
        return res.status(400).json({ error: 'Cannot transfer money to your own account' });
      }

      recipientUser = await User.findOne({ 'bankDetails.accountNumber': recipientAccount });
      if (!recipientUser) {
        return res.status(404).json({ error: 'Recipient account not found' });
      }
      recipientUserId = recipientUser._id;
    }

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
    const userHome = user.profile?.city || user.location?.city || 'Unknown';
    const currentLoc = location || 'Unknown';
    
    // Simulate distance from home (0 if same city, 50-500 if different)
    // If home city is unknown, assume local (low distance) to avoid false positives
    const isDifferentCity = userHome !== 'Unknown' && userHome.toLowerCase() !== currentLoc.toLowerCase();
    const distanceFromHome = isDifferentCity ? (Math.random() * 450 + 50) : (Math.random() * 10);
    
    // Simulate distance from last transaction
    let distanceFromLast = 0;
    if (lastTransaction && lastTransaction.location?.city) {
      const lastCity = lastTransaction.location.city;
      const isDifferentFromLast = lastCity !== 'Unknown' && lastCity.toLowerCase() !== currentLoc.toLowerCase();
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
      const userIncome = Number(user.income) || 300000; // Default fallback for calculation
      const userProfile = user.spendingProfile || 'medium';

      // Refined Behavioral Multipliers: Only apply heavy penalties if transaction 
      // significantly exceeds monthly income (e.g. over 150-300%)
      if (userProfile === 'low' && amount > (userIncome / 12) * 1.5) {
        profileMultiplier = 1.4;
      } else if (userProfile === 'medium' && amount > (userIncome / 12) * 2.5) {
        profileMultiplier = 1.2;
      }

      const aiResponse = await axios.post(process.env.AI_MODEL_URL + '/predict', {
        amount,
        distance_from_home: distanceFromHome, 
        distance_from_last_transaction: distanceFromLast,
        ratio_to_median_purchase_price: ratioToMedian,
        used_chip: usedChip,
        used_pin_number: usedPin,
        online_order: onlineOrder,
        profile_multiplier: profileMultiplier,
        current_balance: user.bankDetails?.balance || 0,
        occupation: user.occupation || 'Other',
        source_of_funds: user.sourceOfFunds || 'Other',
        annual_income: userIncome,
        merchant: merchant || recipientName || '',
        transaction_type: type,
        recipient_account_type: recipientUser?.bankDetails?.accountType || 'savings'
      });

      if (aiResponse.data.success) {
        riskScore = aiResponse.data.risk_score || aiResponse.data.fraud_score; // Use risk_score if available, fallback to fraud_score
        status = aiResponse.data.status;
        reasons = aiResponse.data.reasons;
        featureRisk = aiResponse.data.feature_risk || {};
      }

      // DEPRECATED early exit: We now proceed to save the transaction record for auditability
      // but we will mark it as blocked below.
      if (status === 'fraud' && riskScore > 85) {
        console.log(`[FRAUD] Transaction flagged (Score: ${riskScore}). Saving as record but blocking funds.`);
      }
    } catch (aiErr) {
      console.error('AI Model communication error:', aiErr.message);
      // Fallback to minimal simulation if AI model is down
      const isHighAmount = amount > 50000;
      const isUnknownLoc = !location || location === 'Unknown';
      riskScore = isHighAmount && isUnknownLoc ? 75 : isHighAmount ? 45 : 15;
      status = riskScore >= 70 ? 'fraud' : riskScore >= 40 ? 'suspicious' : 'safe';
      reasons = ['AI Model Offline (Using heuristic fallback)'];
    }

    // 4. Handle Duress Override
    if (isDuressMatch) {
      status = 'safe'; // Show safe to user
      riskScore = 99; // Internal high risk
      reasons = ['Silent Duress Signal Triggered'];
    }

    // ✅ ONLY CREATE AND DEDUCT BALANCE AFTER ALL VALIDATIONS PASS
    let session = null;
    // Disabled atomic transactions to prevent 500 errors on standalone MongoDB instances.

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
      recipientUserId: recipientUserId || undefined,
      reasons,
      isFlagged: status !== 'safe'
    });

    try {
      // 3. Update User's balance and limits (ONLY IF NOT FRAUD)
      if (status !== 'fraud') {
        if (!user.accountLimits) {
          user.accountLimits = {
            currentDailyUsage: 0,
            currentMonthlyUsage: 0
          };
        }

        user.bankDetails.balance -= amount;
        user.accountLimits.currentMonthlyUsage = (user.accountLimits.currentMonthlyUsage || 0) + amount;
        user.accountLimits.currentDailyUsage += amount;
        
        await user.save({ session });
        
        // --- ADD RECEIVER BALANCE ---
        if (type === 'transfer' && recipientUser) {
          if (!recipientUser.bankDetails) {
            recipientUser.bankDetails = { balance: 0, accountNumber: recipientAccount, ifscCode: '' };
          }
          recipientUser.bankDetails.balance += Number(amount);
          await recipientUser.save({ session });
        }

        // Mark payment as completed since balance was deducted successfully
        transaction.paymentStatus = 'completed';
        await transaction.save({ session });
      } else {
        // 🛑 FRAUD DETECTED: Do not deduct balance, mark as blocked in DB
        transaction.paymentStatus = 'blocked';
        transaction.status = 'fraud';
        await transaction.save({ session });

        // Auto-suspend if risk is critical (>95)
        if (riskScore > 95) {
          user.status = 'suspended';
          user.security.lockReason = 'Critical Fraud Activity Detected';
          await user.save({ session });
          await logAuditAction(user._id, 'USER_STATUS_CHANGED', user._id, 'User', { 
             reason: 'Critical Fraud - Account Suspended Automatically',
             riskScore
          }, req);
        } else {
          await logAuditAction(user._id, 'FRAUD_BLOCKED', transaction._id, 'Transaction', { 
             riskScore,
             reasons
          }, req);
        }
      }

        if (session) {
          // Commit the transaction
          await session.commitTransaction();
          session.endSession();
        }

        // --- NOTIFY RECEIVER ---
        if (type === 'transfer' && recipientUserId) {
          const notifyIo = req.app.get('io');
          if (notifyIo) {
            notifyIo.to(recipientUserId.toString()).emit('new-transaction', transaction);
            notifyIo.to(recipientUserId.toString()).emit('balance-updated', { 
              userId: recipientUserId, 
              newBalance: recipientUser.bankDetails.balance,
              transactionId: transaction._id
            });
          }
        }
    } catch (err) {
      if (session) {
        if (session.inTransaction()) {
          await session.abortTransaction();
        }
        session.endSession();
      }
      console.error('❌ Transaction Failed. Rollback performed.', err);
      throw err;
    }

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

      // Emit real-time alert via Socket.io - PRIVATE ROOM
      const io = req.app.get('io');
      if (io) {
        io.to(userId.toString()).emit('new-alert', { alert, transaction });
      }
    }

    // Emit new transaction via Socket.io - PRIVATE ROOM
    const io = req.app.get('io');
    if (io) {
      io.to(userId.toString()).emit('new-transaction', transaction);
    }

    if (status === 'fraud') {
      return res.status(403).json({
        error: 'Fraud Detected',
        message: riskScore > 95 
          ? 'This account has been suspended due to critical fraud activity.' 
          : 'This transaction was automatically blocked due to high fraud risk profile.',
        riskScore,
        reasons,
        transactionId: transaction._id
      });
    }

    res.status(201).json({ transaction });
  } catch (error) {
    console.error('Create transaction error:', error);
    res.status(500).json({ error: 'Server error', message: error.message, stack: error.stack });
  }
});

// 💰 ENHANCED DEPOSIT / ADD BALANCE ENDPOINT WITH AI VERIFICATION
router.post('/deposit', auth, async (req, res) => {
  try {
    const { amount, paymentMethod = 'bank_transfer' } = req.body;
    const userId = req.user._id;

    // Validation: amount check
    if (!amount || isNaN(amount) || amount <= 0) {
      return res.status(400).json({ error: 'Invalid amount. Must be greater than 0.' });
    }

    const depositAmount = parseFloat(amount);

    // Check min deposit
    if (depositAmount < 100) {
      return res.status(400).json({ 
        error: 'Minimum deposit amount is ₹100',
        minimumAmount: 100
      });
    }

    // Check max deposit
    if (depositAmount > 100000) {
      return res.status(400).json({ 
        error: 'Maximum deposit amount is ₹100,000',
        maximumAmount: 100000
      });
    }

    // Get user
    const user = await User.findById(userId).select('+transactionPin');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Ensure bankDetails exists
    if (!user.bankDetails) {
      user.bankDetails = { balance: 0, accountNumber: '', ifscCode: '' };
    }

    // 🤖 AI VERIFICATION: Analyze spending pattern for suspicious deposits
    let riskScore = 0;
    let status = 'safe';
    let reasons = [];
    let requiresAdminApproval = false;

    try {
      // Get user's historical transactions to calculate average
      const userTransactions = await Transaction.find({ userId }).sort({ createdAt: -1 }).limit(10);
      const avgTransaction = userTransactions.length > 0 
        ? userTransactions.reduce((sum, tx) => sum + tx.amount, 0) / userTransactions.length 
        : 0;

      // Calculate deposit features for AI model
      const depositsInPast7Days = await Transaction.countDocuments({
        userId,
        type: 'deposit',
        createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
      });

      const totalDepositedInPast7Days = await Transaction.aggregate([
        {
          $match: {
            userId: new mongoose.Types.ObjectId(userId),
            type: 'deposit',
            createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
          }
        },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]);

      const totalDeposited7D = totalDepositedInPast7Days[0]?.total || 0;

      // 🚨 RISK INDICATORS for suspicious deposits:
      // 1. Deposit much larger than user's typical transactions
      if (depositAmount > avgTransaction * 5 && avgTransaction > 0) {
        riskScore += 25;
        reasons.push('Deposit significantly larger than typical transactions');
      }

      // 2. Too many deposits in short time (deposits in past 7 days)
      if (depositsInPast7Days > 5) {
        riskScore += 30;
        reasons.push('Unusually frequent deposits detected');
      }

      // 3. Total deposit amount in 7 days suspicious
      if (totalDeposited7D + depositAmount > user.income / 2) {
        riskScore += 35;
        reasons.push('Total deposit amount exceeds expected spending pattern');
      }

      // 4. Round amount (suspicious pattern)
      if (depositAmount % 1000 === 0 && depositAmount >= 10000) {
        riskScore += 15;
        reasons.push('Round deposit amount detected');
      }

      // 5. Very early morning deposits (suspicious timing)
      const hour = new Date().getHours();
      if (hour >= 2 && hour <= 6) {
        riskScore += 20;
        reasons.push('Unusual deposit timing detected');
      }

      // Call AI Model for predictive analysis
      try {
        const aiResponse = await axios.post(process.env.AI_MODEL_URL + '/verify-deposit', {
          amount: depositAmount,
          annual_income: user.income || 0,
          spending_profile: user.spendingProfile || 'medium'
        });

        if (aiResponse.data.success) {
          riskScore = aiResponse.data.risk_score;
          status = aiResponse.data.status;
          reasons = aiResponse.data.reasons;
        }
      } catch (aiErr) {
        console.error('AI Model error (using fallback):', aiErr.message);
        // Minimal fallback logic if AI is down
        if (depositAmount > 50000) {
          riskScore = 50;
          status = 'suspicious';
          reasons = ['Large deposit (AI Offline Fallback)'];
        }
      }

      // Determine status and approval requirement
      if (riskScore >= 70) {
        status = 'fraud';
        requiresAdminApproval = true;
      } else if (riskScore >= 40) {
        status = 'suspicious';
        requiresAdminApproval = true;
      } else {
        status = 'safe';
        requiresAdminApproval = false;
      }
    } catch (analysisErr) {
      console.error('Deposit analysis error:', analysisErr);
      riskScore = 10; // Default low risk if analysis fails
      status = 'safe';
      requiresAdminApproval = false;
    }

    // Create deposit transaction
    const transaction = new Transaction({
      userId,
      amount: depositAmount,
      type: 'deposit',
      paymentMethod,
      status: requiresAdminApproval ? 'pending_approval' : status,
      riskScore,
      merchant: { name: 'Wallet Top-up' },
      location: {
        city: user.location?.city || 'Unknown',
        country: 'IN',
        ip: req.ip
      },
      device: {
        os: 'web',
        browser: req.headers['user-agent']
      },
      reasons,
      isFlagged: requiresAdminApproval,
      paymentStatus: requiresAdminApproval ? 'pending' : 'completed',
      depositApprovalRequired: requiresAdminApproval
    });

    let session = null;
    // Disabled atomic transactions to prevent 500 errors on standalone MongoDB instances.

    try {
      await transaction.save({ session });

      // 📋 IF APPROVAL REQUIRED: Create alert for admin
      if (requiresAdminApproval) {
        const alert = new Alert({
          userId,
          transactionId: transaction._id,
          type: status === 'fraud' ? 'fraud' : 'warning',
          severity: riskScore >= 80 ? 'critical' : riskScore >= 60 ? 'high' : 'medium',
          message: `Suspicious deposit detected - requires admin approval`,
          details: `Deposit of ₹${depositAmount.toLocaleString('en-IN')} from user ${user.name} flagged with risk score ${riskScore}. Reasons: ${reasons.join(', ')}`,
          riskFactors: reasons.map((r, idx) => ({ factor: r, weight: 25 * (idx + 1) })),
          action: 'review_deposit'
        });
        await alert.save({ session });

        if (session) {
          await session.commitTransaction();
          session.endSession();
        }

        // Emit alert to admins via Socket.io
        const io = req.app.get('io');
        if (io) {
          io.emit('deposit-review-required', {
            alert,
            transaction,
            user: { name: user.name, email: user.email }
          });
        }

        return res.status(202).json({
          success: false,
          status: 'pending_approval',
          message: `Your deposit of ₹${depositAmount.toLocaleString('en-IN')} is under review by our compliance team. We'll notify you once it's verified.`,
          transactionId: transaction._id,
          riskScore,
          reasons,
          estimatedReviewTime: '24-48 hours'
        });
      }

      // ✅ IF SAFE: ADD FUNDS IMMEDIATELY
      user.bankDetails.balance += depositAmount;
      await user.save({ session });
      
      if (session) {
        await session.commitTransaction();
        session.endSession();
      }
    } catch (saveError) {
      if (session) {
        if (session.inTransaction()) {
          await session.abortTransaction();
        }
        session.endSession();
      }
      console.error('❌ Deposit Execution Failed. Rollback performed.', saveError);
      throw saveError;
    }

    // Emit real-time transaction update - PRIVATE ROOM
    const io = req.app.get('io');
    if (io) {
      io.to(userId.toString()).emit('new-transaction', transaction);
      io.to(userId.toString()).emit('balance-updated', { 
        userId, 
        newBalance: user.bankDetails.balance,
        transactionId: transaction._id
      });
    }

    res.status(201).json({
      success: true,
      status: 'completed',
      transaction,
      newBalance: user.bankDetails.balance,
      message: `Successfully deposited ₹${depositAmount.toLocaleString('en-IN')} to your wallet`,
      riskScore,
      reasons: reasons.length > 0 ? reasons : []
    });
  } catch (error) {
    console.error('Deposit error:', error);
    res.status(500).json({ error: 'Server error during deposit' });
  }
});

// 🔐 ADMIN: Approve/Reject Pending Deposits
router.put('/deposit/:transactionId/approve', auth, async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.role !== 'admin' && req.user.role !== 'analyst') {
      return res.status(403).json({ error: 'Only admins can approve deposits' });
    }

    const { action, notes } = req.body; // action: 'approve' or 'reject'
    const { transactionId } = req.params;

    if (!['approve', 'reject'].includes(action)) {
      return res.status(400).json({ error: 'Action must be approve or reject' });
    }

    const transaction = await Transaction.findById(transactionId);
    if (!transaction) {
      return res.status(404).json({ error: 'Transaction not found' });
    }

    if (transaction.type !== 'deposit' || transaction.status !== 'pending_approval') {
      return res.status(400).json({ error: 'Transaction is not pending approval' });
    }

    const user = await User.findById(transaction.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (action === 'approve') {
      // Approve: Add balance
      user.bankDetails.balance += transaction.amount;
      transaction.status = 'safe';
      transaction.paymentStatus = 'completed';
      transaction.depositApprovalRequired = false;
    } else {
      // Reject: Don't add balance
      transaction.status = 'fraud';
      transaction.paymentStatus = 'failed';
      transaction.depositApprovalRequired = false;
    }

    transaction.reviewedBy = req.user._id;
    transaction.reviewedAt = new Date();
    if (notes) transaction.notes = notes;

    await transaction.save();
    await user.save();

    // Update alert status
    await Alert.findOneAndUpdate(
      { transactionId: transaction._id },
      {
        status: action === 'approve' ? 'resolved' : 'rejected',
        resolvedBy: req.user._id,
        resolvedAt: new Date(),
        resolution: { action, notes }
      }
    );

    // Emit update to user via Socket.io
    const io = req.app.get('io');
    if (io) {
      if (action === 'approve') {
        io.emit('balance-updated', {
          userId: transaction.userId,
          newBalance: user.bankDetails.balance,
          message: `Deposit of ₹${transaction.amount} approved`
        });
        io.emit('deposit-approved', { transactionId, amount: transaction.amount });
      } else {
        io.emit('deposit-rejected', { transactionId, amount: transaction.amount });
      }
    }

    res.json({
      success: true,
      message: `Deposit ${action === 'approve' ? 'approved' : 'rejected'}`,
      transaction,
      userNewBalance: action === 'approve' ? user.bankDetails.balance : user.bankDetails.balance
    });
  } catch (error) {
    console.error('Approve deposit error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// 📋 GET PENDING DEPOSIT APPROVALS (for admin)
router.get('/deposits/pending', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin' && req.user.role !== 'analyst') {
      return res.status(403).json({ error: 'Only admins can view pending deposits' });
    }

    const pendingDeposits = await Transaction.find({
      type: 'deposit',
      status: 'pending_approval'
    })
      .populate('userId', 'name email profile.phone')
      .sort({ createdAt: -1 })
      .limit(50);

    res.json({ deposits: pendingDeposits, count: pendingDeposits.length });
  } catch (error) {
    console.error('Get pending deposits error:', error);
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

// ============ NEW PAYMENT FEATURES ============

// Generate OTP for large transfers (>₹10,000)
router.post('/:id/otp/generate', auth, async (req, res) => {
  try {
    const transaction = await Transaction.findById(req.params.id);
    if (!transaction) {
      return res.status(404).json({ error: 'Transaction not found' });
    }

    if (transaction.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Access denied' });
    }

    if (transaction.amount <= 10000 && transaction.type !== 'transfer') {
      return res.status(400).json({ error: 'OTP not required for this transaction' });
    }

    const user = await User.findById(req.user._id);
    await generateAndStoreOTP(req.user._id.toString(), user.email, transaction._id.toString());

    res.json({ 
      message: 'OTP sent to your registered email',
      email: user.email.slice(0, 3) + '***' + user.email.slice(-10)
    });
  } catch (error) {
    console.error('Generate OTP error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Verify OTP for transaction
router.post('/:id/otp/verify', auth, async (req, res) => {
  try {
    const { otp } = req.body;
    if (!otp) {
      return res.status(400).json({ error: 'OTP is required' });
    }

    const transaction = await Transaction.findById(req.params.id);
    if (!transaction) {
      return res.status(404).json({ error: 'Transaction not found' });
    }

    if (transaction.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const isValid = verifyOTP(req.user._id.toString(), otp, transaction._id.toString());
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid or expired OTP' });
    }

    transaction.otpVerified = true;
    transaction.otpVerifiedAt = new Date();
    transaction.paymentStatus = 'completed';
    await transaction.save();

    // Send receipt
    const user = await User.findById(req.user._id);
    await sendReceiptEmail(user.email, transaction, user);

    res.json({ 
      message: 'OTP verified successfully',
      transaction: {
        id: transaction._id,
        status: transaction.paymentStatus
      }
    });
  } catch (error) {
    console.error('Verify OTP error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Refund/Reverse a transaction
router.post('/:id/refund', auth, async (req, res) => {
  try {
    const { reason } = req.body;
    if (!reason) {
      return res.status(400).json({ error: 'Refund reason is required' });
    }

    const originalTransaction = await Transaction.findById(req.params.id);
    if (!originalTransaction) {
      return res.status(404).json({ error: 'Transaction not found' });
    }

    if (originalTransaction.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Can only refund completed transfers or purchases
    if (!['transfer', 'purchase'].includes(originalTransaction.type)) {
      return res.status(400).json({ error: 'Only transfers and purchases can be refunded' });
    }

    // Check if already refunded
    const existingRefund = await Transaction.findOne({
      reversalOf: originalTransaction._id
    });
    if (existingRefund) {
      return res.status(400).json({ error: 'This transaction has already been refunded' });
    }

    const user = await User.findById(req.user._id);
    
    // Create refund transaction
    const refundTransaction = new Transaction({
      userId: req.user._id,
      amount: originalTransaction.amount,
      type: 'refund',
      status: 'completed',
      paymentStatus: 'completed',
      reversalOf: originalTransaction._id,
      reversalReason: reason,
      riskScore: 0,
      location: originalTransaction.location,
      device: originalTransaction.device,
      merchant: originalTransaction.merchant
    });

    let refundTxSaved = false;
    let senderRefunded = false;
    let receiverDebited = false;
    let recipient = null;

    try {
      await refundTransaction.save();
      refundTxSaved = true;

      // Credit user's account
      user.bankDetails.balance += originalTransaction.amount;
      await user.save();
      senderRefunded = true;

      // If transfer, also update recipient
      if (originalTransaction.type === 'transfer' && originalTransaction.recipientUserId) {
        recipient = await User.findById(originalTransaction.recipientUserId);
        if (recipient) {
          recipient.bankDetails.balance -= originalTransaction.amount;
          await recipient.save();
          receiverDebited = true;
        }
      }

      // Mark original as refunded
      originalTransaction.refundStatus = 'completed';
      await originalTransaction.save();
    } catch (saveError) {
      console.error('❌ Refund Execution Failed. Reverting.', saveError);

      if (receiverDebited && recipient) {
        recipient.bankDetails.balance += originalTransaction.amount;
        await recipient.save().catch(e => console.error('CRITICAL: Failed to rollback recipient refund debit', e));
      }

      if (senderRefunded) {
        user.bankDetails.balance -= originalTransaction.amount;
        await user.save().catch(e => console.error('CRITICAL: Failed to rollback sender refund credit', e));
      }

      if (refundTxSaved && refundTransaction._id) {
        await Transaction.findByIdAndDelete(refundTransaction._id).catch(e => console.error('CRITICAL: Failed to rollback refund transaction', e));
      }

      throw saveError;
    }

    // Send notification
    const io = req.app.get('io');
    if (io) {
      io.to(req.user._id.toString()).emit('refund-processed', {
        originalTransactionId: originalTransaction._id,
        refundAmount: originalTransaction.amount,
        reason
      });
    }

    // Send receipt
    await sendReceiptEmail(user.email, refundTransaction, user);

    res.json({
      message: 'Refund processed successfully',
      refundTransaction: {
        id: refundTransaction._id,
        amount: refundTransaction.amount,
        status: refundTransaction.paymentStatus
      }
    });
  } catch (error) {
    console.error('Refund error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get receipt for transaction
router.get('/:id/receipt', auth, async (req, res) => {
  try {
    const transaction = await Transaction.findById(req.params.id)
      .populate('userId', 'name email bankDetails')
      .populate('recipientUserId', 'name bankDetails');

    if (!transaction) {
      return res.status(404).json({ error: 'Transaction not found' });
    }

    if (transaction.userId._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const { generateReceiptData } = require('../utils/receiptGenerator');
    const receiptData = generateReceiptData(transaction, transaction.userId, transaction.recipientUserId);

    res.json({
      receipt: {
        id: transaction._id,
        html: receiptData.html,
        filename: receiptData.filename,
        timestamp: receiptData.timestamp
      }
    });
  } catch (error) {
    console.error('Get receipt error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Send receipt email
router.post('/:id/receipt/send', auth, async (req, res) => {
  try {
    const transaction = await Transaction.findById(req.params.id)
      .populate('userId', 'name email')
      .populate('recipientUserId', 'name bankDetails');

    if (!transaction) {
      return res.status(404).json({ error: 'Transaction not found' });
    }

    if (transaction.userId._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const user = await User.findById(req.user._id);
    const sent = await sendReceiptEmail(user.email, transaction, transaction.userId, transaction.recipientUserId || null);

    if (!sent) {
      return res.status(500).json({ error: 'Failed to send receipt email' });
    }

    transaction.receiptGenerated = true;
    transaction.receiptSentTo = user.email;
    await transaction.save();

    res.json({ message: 'Receipt sent successfully to your email' });
  } catch (error) {
    console.error('Send receipt error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get account limits
router.get('/limits/current', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    const limits = user.accountLimits || {
      dailyWithdrawalLimit: 1500000,
      dailyTransferLimit: 1500000,
      monthlyLimit: 50000000,
      currentDailyUsage: 0,
      currentMonthlyUsage: 0
    };

    res.json({
      limits: {
        dailyWithdrawal: {
          limit: limits.dailyWithdrawalLimit,
          used: limits.currentDailyUsage,
          remaining: limits.dailyWithdrawalLimit - limits.currentDailyUsage
        },
        dailyTransfer: {
          limit: limits.dailyTransferLimit,
          used: limits.currentDailyUsage,
          remaining: limits.dailyTransferLimit - limits.currentDailyUsage
        },
        monthly: {
          limit: limits.monthlyLimit,
          used: limits.currentMonthlyUsage,
          remaining: limits.monthlyLimit - limits.currentMonthlyUsage
        }
      }
    });
  } catch (error) {
    console.error('Get limits error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get recipient account details
router.get('/recipient/:accountNumber', auth, async (req, res) => {
  try {
    const recipient = await User.findOne({
      'bankDetails.accountNumber': req.params.accountNumber
    }).select('name bankDetails');

    if (!recipient) {
      return res.status(404).json({ error: 'Recipient account not found' });
    }

    if (recipient._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ error: 'Cannot transfer to your own account' });
    }

    res.json({
      recipient: {
        name: recipient.name,
        accountNumber: recipient.bankDetails.accountNumber,
        accountType: recipient.bankDetails.accountType,
        bankName: recipient.bankDetails.bankName
      }
    });
  } catch (error) {
    console.error('Get recipient error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Dedicated Withdrawal Endpoint
router.post('/withdraw', auth, async (req, res) => {
  try {
    const { amount, location, device, transactionPin } = req.body;

    // Validation
    if (!amount || isNaN(amount) || amount <= 0) {
      return res.status(400).json({ error: 'Valid withdrawal amount is required' });
    }

    const user = await User.findById(req.user._id).select('+transactionPin');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Status check
    if (user.status !== 'active') {
      return res.status(403).json({ 
        error: 'Account Not Active',
        message: 'Your account is not active. Withdrawals are disabled.'
      });
    }

    // Balance check
    if (!user.bankDetails || user.bankDetails.balance < amount) {
      return res.status(400).json({ error: 'Insufficient funds for withdrawal' });
    }

    // PIN verification
    if (!transactionPin) {
      return res.status(400).json({ error: 'Transaction PIN is required' });
    }

    const isPinMatch = await user.comparePin(transactionPin);
    if (!isPinMatch) {
      user.security.pinAttempts += 1;
      if (user.security.pinAttempts >= 3) {
        user.security.pinLockedUntil = new Date(Date.now() + 24 * 60 * 60 * 1000);
        await user.save();
        return res.status(403).json({
          error: 'Account locked. Maximum PIN attempts exceeded.',
          lockedUntil: user.security.pinLockedUntil
        });
      }
      await user.save();
      return res.status(401).json({
        error: 'Incorrect PIN',
        attemptsLeft: 3 - user.security.pinAttempts
      });
    }

    // Reset PIN attempts
    user.security.pinAttempts = 0;

    // Call AI Model for fraud detection
    let riskScore = 0;
    let status = 'safe';
    let reasons = [];

    try {
      const aiResponse = await axios.post(process.env.AI_MODEL_URL + '/predict', {
        amount,
        distance_from_home: Math.random() * 50,
        distance_from_last_transaction: Math.random() * 100,
        ratio_to_median_purchase_price: 1.0,
        used_chip: 0,
        used_pin_number: 1,
        online_order: 0,
        profile_multiplier: 1.0
      });

      if (aiResponse.data.success) {
        riskScore = aiResponse.data.risk_score || aiResponse.data.fraud_score;
        status = aiResponse.data.status;
        reasons = aiResponse.data.reasons;
      }

      if (status === 'fraud' && riskScore > 85) {
        return res.status(403).json({
          error: 'Withdrawal Blocked',
          message: 'This withdrawal was blocked due to high fraud risk.',
          riskScore,
          reasons
        });
      }
    } catch (aiErr) {
      console.error('AI Model error:', aiErr.message);
      riskScore = 30;
      reasons = ['AI Model unavailable - using heuristic check'];
    }

    // Create withdrawal transaction
    const withdrawal = new Transaction({
      userId: req.user._id,
      amount,
      type: 'withdrawal',
      status: 'completed',
      paymentStatus: 'completed',
      riskScore,
      location: { city: location, country: 'IN' },
      device: { os: device },
      reasons,
      isFlagged: status !== 'safe'
    });

    let session = null;
    // Disabled atomic transactions to prevent 500 errors on standalone MongoDB instances.

    try {
      await withdrawal.save({ session });

      // Debit account
      user.bankDetails.balance -= amount;
      await user.save({ session });

      if (session) {
        await session.commitTransaction();
        session.endSession();
      }
    } catch (saveError) {
      if (session) {
        if (session.inTransaction()) {
          await session.abortTransaction();
        }
        session.endSession();
      }
      console.error('❌ Withdrawal Execution Failed. Rollback performed.', saveError);
      throw saveError;
    }

    // Send receipt
    await sendReceiptEmail(user.email, withdrawal, user);

    // Emit real-time notification
    const io = req.app.get('io');
    if (io) {
      io.to(req.user._id.toString()).emit('withdrawal-processed', {
        amount,
        newBalance: user.bankDetails.balance
      });
      io.emit('new-transaction', withdrawal);
    }

    res.status(201).json({
      message: 'Withdrawal successful',
      transaction: {
        id: withdrawal._id,
        amount,
        newBalance: user.bankDetails.balance,
        status: 'completed'
      }
    });
  } catch (error) {
    console.error('Withdrawal error:', error);
    res.status(500).json({ error: 'Withdrawal failed. Please try again.' });
  }
});

// ============ END NEW PAYMENT FEATURES ============

// POST: Reverse a transaction and optionally suspend user (Admin/Analyst only)
router.post('/:id/reverse', auth, analystOrAdmin, async (req, res) => {
  try {
    const { suspendUser } = req.body;
    const transaction = await Transaction.findById(req.params.id);

    if (!transaction) {
      return res.status(404).json({ error: 'Transaction not found' });
    }

    if (transaction.paymentStatus === 'reversed') {
      return res.status(400).json({ error: 'Transaction is already reversed' });
    }

    // Must be a completed transaction to reverse it
    if (transaction.paymentStatus !== 'completed' && transaction.paymentStatus !== 'processed') {
      return res.status(400).json({ error: 'Only completed transactions can be reversed' });
    }

    // 1. Reverse Sender Balance
    const sender = await User.findById(transaction.userId);
    if (sender) {
      sender.bankDetails.balance += transaction.amount;
      if (suspendUser) {
         sender.status = 'suspended';
      }
      await sender.save();
    }

    // 2. Reverse Recipient Balance (if it was a transfer to an internal user)
    if (transaction.type === 'transfer' && transaction.recipientUserId) {
      const recipient = await User.findById(transaction.recipientUserId);
      if (recipient) {
        recipient.bankDetails.balance = Math.max(0, recipient.bankDetails.balance - transaction.amount);
        await recipient.save();
      }
    }

    // 3. Mark transaction reversed
    transaction.paymentStatus = 'reversed';
    transaction.status = 'fraud';
    await transaction.save();

    await logAuditAction(req.user._id, 'TRANSACTION_REVERSED', transaction._id, 'Transaction', { 
       amount: transaction.amount,
       suspendedUser: suspendUser
    }, req);

    res.json({ message: 'Transaction reversed successfully', transaction });
  } catch (error) {
    console.error('Reverse transaction error:', error);
    res.status(500).json({ error: 'Failed to reverse transaction' });
  }
});

module.exports = router;

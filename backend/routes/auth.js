const express = require('express');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Alert = require('../models/Alert');
const { auth, JWT_SECRET } = require('../middleware/auth');
const { encrypt, generatePin } = require('../utils/encryption');

const axios = require('axios');
const router = express.Router();

// Geolocation proxy to avoid CORS
router.get('/geo', async (req, res) => {
  try {
    const response = await axios.get('http://ip-api.com/json/');
    res.json(response.data);
  } catch (error) {
    console.error('Geo proxy error:', error);
    res.status(500).json({ error: 'Failed to fetch geo data' });
  }
});

// Generate JWT token
const generateToken = (userId) => {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: '7d' });
};

// Register (always creates user role - admin only creates other roles)
router.post('/register', async (req, res) => {
  // Check if database is connected
  console.log(`[AUTH] Request. DB state: ${mongoose.connection.readyState}`);
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({ 
      error: 'Service Unavailable', 
      message: 'Database connection is not established. Please try again later.' 
    });
  }

  try {
    const {
      name, email, password,
      phone, address, city, country, dob, gender,
      panNumber, aadharNumber, idPhoto,
      income, spendingProfile, initialBalance,
      occupation, employerName, sourceOfFunds,
      accountType
    } = req.body;

    // Validation
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email and password are required' });
    }

    if (!income || isNaN(income) || income <= 0) {
      return res.status(400).json({ error: 'Annual income is mandatory and must be a positive number' });
    }

    if (!initialBalance || isNaN(initialBalance) || initialBalance < 1000) {
      return res.status(400).json({ error: 'Minimum initial deposit is ₹1,000' });
    }

    // --- AI KYC ANALYSIS ---
    let kycRiskScore = 0;
    let kycAnalysisNotes = '';
    try {
      const aiKycResponse = await axios.post(process.env.AI_MODEL_URL + '/analyze-kyc', {
        occupation: occupation || 'Other',
        income: Number(income),
        initial_deposit: Number(initialBalance),
        source_of_funds: sourceOfFunds || 'Other'
      });

      if (aiKycResponse.data.success) {
        kycRiskScore = aiKycResponse.data.kyc_risk_score;
        kycAnalysisNotes = aiKycResponse.data.reasons.join(', ');
      }
    } catch (aiErr) {
      console.warn('[AUTH] AI KYC Analysis failed, using fallback:', aiErr.message);
      // Fallback for demo: Students with high initial deposit are flagged
      if (occupation === 'Student' && initialBalance > 50000) {
        kycRiskScore = 65;
        kycAnalysisNotes = 'Manual audit recommended for high initial deposit on Student profile (AI Offline)';
      }
    }
    // --- END AI KYC ANALYSIS ---

    // PAN Regex: 5 letters, 4 digits, 1 letter
    const panRegex = /[A-Z]{5}[0-9]{4}[A-Z]{1}/;
    if (panNumber && !panRegex.test(panNumber.toUpperCase())) {
      return res.status(400).json({ error: 'Invalid PAN Number format' });
    }

    // Aadhar Regex: 12 digits
    const aadharRegex = /^[0-9]{12}$/;
    if (aadharNumber && !aadharRegex.test(aadharNumber)) {
      return res.status(400).json({ error: 'Invalid Aadhar Number format' });
    }

    // Check if user exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    const user = new User({
      name,
      email,
      password,
      role: 'user',
      status: kycRiskScore < 40 ? 'active' : 'pending_activation',
      income: income || 0,
      spendingProfile: spendingProfile || 'medium',
      initialBalance: initialBalance || 0,
      occupation: occupation || 'Other',
      employerName: employerName || '',
      sourceOfFunds: sourceOfFunds || 'Other',
      kycRiskScore,
      kycAnalysisNotes,
      profile: {
        phone,
        address,
        city,
        country: country || 'India',
        dateOfBirth: dob,
        gender
      },
      kycDetails: {
        panNumber: panNumber ? panNumber.toUpperCase() : undefined,
        aadharNumber,
        idPhoto,
        idVerificationStatus: kycRiskScore < 40 ? 'verified' : 'pending',
        kycVerificationDate: kycRiskScore < 40 ? new Date() : null
      },
      bankDetails: {
        accountNumber: `ACC${Math.floor(1000000000 + Math.random() * 9000000000)}`,
        accountType: accountType || 'savings',
        balance: initialBalance || 0,
        cvv: encrypt(Math.floor(100 + Math.random() * 900).toString()),
        expiryDate: `${(new Date().getMonth() + 1).toString().padStart(2, '0')}/${(new Date().getFullYear() + 10).toString().slice(-2)}`,
        isVerified: true,
        verificationDate: new Date()
      },
      duressPin: generatePin()
    });

    await user.save();

    // --- CREATE ADMIN KYC ALERT ---
    try {
      const kycAlert = new Alert({
        userId: user._id,
        type: kycRiskScore >= 70 ? 'fraud' : 'warning',
        severity: kycRiskScore >= 70 ? 'critical' : kycRiskScore >= 40 ? 'high' : 'medium',
        message: 'New User KYC Verification Required',
        details: `User ${user.name} (${user.occupation}) registered with risk score ${kycRiskScore}. Initial Deposit: ₹${initialBalance}. Notes: ${kycAnalysisNotes}`,
        status: 'pending',
        action: 'review_kyc'
      });
      await kycAlert.save();

      // Emit to socket
      const io = req.app.get('io');
      if (io) {
        io.emit('kyc-pending', {
          alertId: kycAlert._id,
          user: { name: user.name, email: user.email, riskScore: kycRiskScore, occupation: user.occupation }
        });
      }
    } catch (alertErr) {
      console.error('[AUTH] Failed to create Admin KYC alert:', alertErr);
    }
    // --- END CREATE ADMIN KYC ALERT ---

    // Generate token
    const token = generateToken(user._id);

    res.status(201).json({
      token,
      user: user.toJSON()
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Login
router.post('/login', async (req, res) => {
  // Check if database is connected
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({ 
      error: 'Service Unavailable', 
      message: 'Database connection is not established. Please try again later.' 
    });
  }

  try {
    const { email, password } = req.body;

    // Find user
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Check password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Check if active
    if (user.status === 'pending_activation') {
      return res.status(403).json({ 
        error: 'Account Pending Verification', 
        message: 'Your identity documents are currently being analyzed by our AI Security layer. This usually takes 2-4 hours. Please check back later.',
        status: 'pending'
      });
    }

    if (user.status !== 'active') {
      return res.status(401).json({ error: 'Account is not active' });
    }

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    // Generate token
    const token = generateToken(user._id);

    res.json({
      token,
      user: user.toJSON()
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get current user
router.get('/me', auth, async (req, res) => {
  try {
    res.json({ user: req.user.toJSON() });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update profile (Requires password verification)
router.put('/profile', auth, async (req, res) => {
  try {
    const { name, email, preferences, profile, currentPassword } = req.body;
    const user = req.user;

    // Verify password before allowing update
    if (!currentPassword) {
      return res.status(400).json({ error: 'Current password is required to save changes' });
    }

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid password. Profile was not updated.' });
    }

    if (name) user.name = name;
    if (email && email !== user.email) {
      const existingUser = await User.findOne({ email });
      if (existingUser) {
        return res.status(400).json({ error: 'Email already in use' });
      }
      user.email = email;
    }
    if (preferences) user.preferences = { ...user.preferences, ...preferences };
    if (profile) user.profile = { ...user.profile, ...profile };

    await user.save();
    res.json({ user: user.toJSON(), message: 'Profile updated successfully' });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Change password
router.put('/password', auth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = req.user;

    // Check current password
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }

    // Update password
    user.password = newPassword;
    await user.save();

    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get current balance
router.get('/balance', auth, async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ error: 'Database offline' });
    }
    const user = await User.findById(req.user._id);
    res.json({ balance: user.bankDetails.balance || 0 });
  } catch (error) {
    console.error('Get balance error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get bank details
router.get('/bank-details', auth, async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ error: 'Database offline' });
    }
    const user = await User.findById(req.user._id).select('bankDetails kycDetails accountLimits');

    res.json({
      bankDetails: user.bankDetails || {},
      kycDetails: user.kycDetails || {},
      accountLimits: user.accountLimits || {}
    });
  } catch (error) {
    console.error('Get bank details error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update bank details (Requires password verification)
router.put('/bank-details', auth, async (req, res) => {
  try {
    const { bankDetails, kycDetails, accountLimits, currentPassword } = req.body;
    const user = req.user;

    // Verify password before allowing update
    if (!currentPassword) {
      return res.status(400).json({ error: 'Current password is required to save changes' });
    }

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid password. Bank details were not updated.' });
    }

    if (bankDetails) {
      user.bankDetails = { ...user.bankDetails, ...bankDetails };
    }

    if (kycDetails) {
      user.kycDetails = { ...user.kycDetails, ...kycDetails };
    }

    if (accountLimits) {
      if (!user.accountLimits) user.accountLimits = {};
      
      if (accountLimits.dailyWithdrawalLimit !== undefined) {
        user.accountLimits.dailyWithdrawalLimit = Number(accountLimits.dailyWithdrawalLimit);
      }
      if (accountLimits.dailyTransferLimit !== undefined) {
        user.accountLimits.dailyTransferLimit = Number(accountLimits.dailyTransferLimit);
      }
      if (accountLimits.monthlyLimit !== undefined) {
        user.accountLimits.monthlyLimit = Number(accountLimits.monthlyLimit);
      }
    }

    await user.save();

    res.json({
      message: 'Bank details updated successfully',
      bankDetails: user.bankDetails,
      kycDetails: user.kycDetails,
      accountLimits: user.accountLimits
    });
  } catch (error) {
    console.error('Update bank details error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Set or Update Transaction PIN
router.post('/set-pin', auth, async (req, res) => {
  try {
    const { pin, password } = req.body;
    const user = req.user;

    if (!pin || pin.length !== 4 || isNaN(pin)) {
      return res.status(400).json({ error: 'PIN must be a 4-digit number' });
    }

    // Verify password for security
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Incorrect account password' });
    }

    user.transactionPin = pin;
    // Also reset any existing lock if they successfully change PIN with password
    user.security.pinAttempts = 0;
    user.security.pinLockedUntil = null;

    await user.save();

    res.json({ message: 'Transaction PIN set successfully' });
  } catch (error) {
    console.error('Set PIN error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;

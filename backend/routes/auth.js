const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { auth, JWT_SECRET } = require('../middleware/auth');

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
  try {
    const {
      name, email, password,
      phone, address, city, country, dob, gender,
      panNumber, aadharNumber
    } = req.body;

    // Validation
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email and password are required' });
    }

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

    // Create user with provided details and demo bank info
    const user = new User({
      name,
      email,
      password,
      role: 'user',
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
        idVerificationStatus: 'verified', // Auto-verify for demo
        kycVerificationDate: new Date()
      },
      bankDetails: {
        accountHolderName: name,
        accountNumber: Math.floor(1000000000 + Math.random() * 9000000000).toString(),
        balance: 100000, // Demo starting balance
        currency: 'INR',
        accountType: 'savings',
        bankName: 'FinShield Demo Bank',
        isVerified: true
      },
      accountLimits: {
        dailyWithdrawalLimit: 50000,
        dailyTransferLimit: 100000,
        monthlyLimit: 500000
      }
    });

    await user.save();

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

// Update bank details
router.put('/bank-details', auth, async (req, res) => {
  try {
    const { bankDetails, kycDetails, accountLimits } = req.body;

    const user = await User.findById(req.user._id);

    if (bankDetails) {
      user.bankDetails = { ...user.bankDetails, ...bankDetails };
    }

    if (kycDetails) {
      user.kycDetails = { ...user.kycDetails, ...kycDetails };
    }

    if (accountLimits) {
      user.accountLimits = { ...user.accountLimits, ...accountLimits };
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

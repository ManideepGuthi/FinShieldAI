/**
 * Initialize demo users with proper roles
 * Run: node scripts/init-demo-users.js
 */

require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/finshield';

const demoUsers = [
  {
    name: 'Admin User',
    email: 'admin@finshield.com',
    password: 'Admin@123',
    role: 'admin',
    status: 'active',
    profile: {
      phone: '+91-9876543210',
      address: 'Admin Tower, Financial District',
      city: 'Mumbai',
      country: 'India'
    },
    bankDetails: {
      accountHolderName: 'Admin User',
      accountNumber: '9876543210',
      bankName: 'FinShield Admin Bank',
      accountType: 'business',
      balance: 1000000,
      currency: 'INR',
      isVerified: true
    }
  },
  {
    name: 'Security Analyst',
    email: 'analyst@finshield.com',
    password: 'Analyst@123',
    role: 'analyst',
    status: 'active',
    profile: {
      phone: '+91-9876543211',
      address: 'Security Center, Financial District',
      city: 'Mumbai',
      country: 'India'
    },
    bankDetails: {
      accountHolderName: 'Security Analyst',
      accountNumber: '9876543211',
      bankName: 'FinShield Analyst Bank',
      accountType: 'checking',
      balance: 500000,
      currency: 'INR',
      isVerified: true
    }
  },
  {
    name: 'Demo User 1',
    email: 'user1@finshield.com',
    password: 'User@123',
    role: 'user',
    status: 'active',
    profile: {
      phone: '+91-9876543212',
      address: '123 Main Street, Mumbai',
      city: 'Mumbai',
      country: 'India',
      dateOfBirth: new Date('1990-01-15'),
      gender: 'Male'
    },
    kycDetails: {
      panNumber: 'ABCDE1234F',
      aadharNumber: '123456789012',
      idVerificationStatus: 'verified',
      kycVerificationDate: new Date()
    },
    bankDetails: {
      accountHolderName: 'Demo User 1',
      accountNumber: '9876543212',
      bankName: 'State Bank of India',
      accountType: 'savings',
      balance: 100000,
      currency: 'INR',
      isVerified: true
    },
    accountLimits: {
      dailyWithdrawalLimit: 50000,
      dailyTransferLimit: 100000,
      monthlyLimit: 500000,
      currentDailyUsage: 0,
      currentMonthlyUsage: 0
    }
  },
  {
    name: 'Demo User 2',
    email: 'user2@finshield.com',
    password: 'User@123',
    role: 'user',
    status: 'active',
    profile: {
      phone: '+91-9876543213',
      address: '456 Oak Street, Bangalore',
      city: 'Bangalore',
      country: 'India',
      dateOfBirth: new Date('1995-05-20'),
      gender: 'Female'
    },
    kycDetails: {
      panNumber: 'XYZ1234ABC',
      aadharNumber: '123456789013',
      idVerificationStatus: 'verified',
      kycVerificationDate: new Date()
    },
    bankDetails: {
      accountHolderName: 'Demo User 2',
      accountNumber: '9876543213',
      bankName: 'ICICI Bank',
      accountType: 'savings',
      balance: 150000,
      currency: 'INR',
      isVerified: true
    },
    accountLimits: {
      dailyWithdrawalLimit: 50000,
      dailyTransferLimit: 100000,
      monthlyLimit: 500000,
      currentDailyUsage: 0,
      currentMonthlyUsage: 0
    }
  }
];

const initializeUsers = async () => {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Check if users already exist
    const existingAdmin = await User.findOne({ email: 'admin@finshield.com' });
    if (existingAdmin) {
      console.log('❌ Demo users already exist. Skipping initialization.');
      process.exit(0);
    }

    // Create all demo users
    for (const userData of demoUsers) {
      const user = new User(userData);
      await user.save();
      console.log(`✅ Created ${userData.role}: ${userData.email}`);
    }

    console.log('\n✨ Demo users initialized successfully!');
    console.log('\n📋 Demo Credentials:');
    console.log('  Admin: admin@finshield.com / Admin@123');
    console.log('  Analyst: analyst@finshield.com / Analyst@123');
    console.log('  User 1: user1@finshield.com / User@123');
    console.log('  User 2: user2@finshield.com / User@123');

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error initializing users:', error);
    process.exit(1);
  }
};

initializeUsers();

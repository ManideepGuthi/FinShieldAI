require('dotenv').config({ path: '../../.env' });
const mongoose = require('mongoose');
const User = require('../models/User');

const MONGO_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/finshield';

async function syncExistingUsers() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(MONGO_URI);
    console.log('Connection successful.');

    const users = await User.find({});
    console.log(`Found ${users.length} users. Analyzing compatibility...`);

    let updatedCount = 0;
    for (const user of users) {
      let needsUpdate = false;

      // 1. Check Income
      if (user.income === undefined || user.income === 0) {
        user.income = 480000; // ₹4.8 LPA as a healthy baseline
        needsUpdate = true;
      }

      // 2. Check Spending Profile
      if (!user.spendingProfile) {
        user.spendingProfile = 'medium';
        needsUpdate = true;
      }

      // 3. Check Account Limits
      if (!user.accountLimits || user.accountLimits.dailyWithdrawalLimit === 0) {
        user.accountLimits = {
          dailyWithdrawalLimit: 1500000,
          dailyTransferLimit: 1500000,
          monthlyLimit: 50000000,
          currentDailyUsage: 0,
          currentMonthlyUsage: 0
        };
        needsUpdate = true;
      }

      if (needsUpdate) {
        await user.save({ validateBeforeSave: false });
        updatedCount++;
      }
    }

    console.log(`Synchronization complete. ${updatedCount} users were updated to be AI-Optimized.`);
    process.exit(0);
  } catch (error) {
    console.error('Error during synchronization:', error);
    process.exit(1);
  }
}

syncExistingUsers();

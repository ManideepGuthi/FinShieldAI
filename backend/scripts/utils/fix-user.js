const mongoose = require('mongoose');
const User = require('../../models/User');
require('dotenv').config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/finshield';

async function fix() {
    try {
        await mongoose.connect(MONGODB_URI);
        console.log('MongoDB Connected');

        const user = await User.findOne({ role: 'user' });
        if (!user) {
            console.log('No user found');
            process.exit(0);
        }

        console.log('Fixing user:', user.email);

        // Ensure nested objects exist
        if (!user.bankDetails) user.bankDetails = {};
        if (!user.accountLimits) user.accountLimits = {};
        if (!user.profile) user.profile = {};

        user.bankDetails.balance = 100000;
        user.bankDetails.currency = 'INR';
        user.accountLimits.currentDailyUsage = 0;
        user.accountLimits.currentMonthlyUsage = 0;
        user.accountLimits.dailyWithdrawalLimit = 50000;
        user.accountLimits.dailyTransferLimit = 100000;
        user.accountLimits.monthlyLimit = 500000;

        // Clean up any potential issues
        user.markModified('bankDetails');
        user.markModified('accountLimits');

        await user.save();
        console.log('User fixed successfully! Balance: ₹1,00,000, Currency: INR');

        process.exit(0);
    } catch (err) {
        console.error('FIX FAILED:');
        console.error(err);
        process.exit(1);
    }
}

fix();

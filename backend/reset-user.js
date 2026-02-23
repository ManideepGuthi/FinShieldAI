const mongoose = require('mongoose');
const User = require('./models/User');
require('dotenv').config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/finshield';

async function reset() {
    try {
        await mongoose.connect(MONGODB_URI);
        console.log('MongoDB Connected');

        const user = await User.findOne({ role: 'user' });
        if (!user) {
            console.log('No user found to reset');
            process.exit(0);
        }

        console.log('Resetting user:', user.email);
        user.bankDetails.balance = 50000;
        user.bankDetails.currency = 'INR';
        user.accountLimits.currentDailyUsage = 0;
        user.accountLimits.currentMonthlyUsage = 0;

        await user.save();
        console.log('User reset successful! Balance: ₹50,000, Currency: INR');

        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

reset();

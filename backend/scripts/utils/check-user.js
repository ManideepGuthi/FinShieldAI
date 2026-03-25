const mongoose = require('mongoose');
const User = require('../../models/User');
const Transaction = require('../../models/Transaction');
require('dotenv').config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/finshield';

async function check() {
    try {
        await mongoose.connect(MONGODB_URI);
        console.log('MongoDB Connected');

        const user = await User.findOne({ role: 'user' });
        if (!user) {
            console.log('No user found');
            process.exit(0);
        }

        console.log('User:', user.email);
        console.log('Balance:', user.bankDetails.balance);
        console.log('Currency:', user.bankDetails.currency);

        const count = await Transaction.countDocuments({ userId: user._id });
        console.log('Total Transactions:', count);

        const latest = await Transaction.find({ userId: user._id }).sort({ timestamp: -1 }).limit(5);
        console.log('Latest Transactions:', JSON.stringify(latest, null, 2));

        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

check();

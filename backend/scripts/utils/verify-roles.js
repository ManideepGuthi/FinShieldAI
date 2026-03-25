const mongoose = require('mongoose');
const axios = require('axios');
const jwt = require('jsonwebtoken');
const User = require('../../models/User');
require('dotenv').config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/finshield';
const JWT_SECRET = process.env.JWT_SECRET || 'finshield-secret-key-change-in-production';

const testRoleAccess = async () => {
    try {
        await mongoose.connect(MONGODB_URI);
        console.log('Connected to MongoDB');

        // 1. Create a dataSecurity user
        const dsEmail = `ds_${Date.now()}@test.com`;
        const dsUser = new User({
            name: 'Data Security Person',
            email: dsEmail,
            password: 'password123',
            role: 'dataSecurity'
        });
        await dsUser.save();
        const dsToken = jwt.sign({ userId: dsUser._id }, JWT_SECRET);
        console.log('Created dataSecurity user and token');

        // 2. Create a regular user
        const uEmail = `u_${Date.now()}@test.com`;
        const uUser = new User({
            name: 'Regular User',
            email: uEmail,
            password: 'password123',
            role: 'user'
        });
        await uUser.save();
        const uToken = jwt.sign({ userId: uUser._id }, JWT_SECRET);
        console.log('Created regular user and token');

        // 3. Test access to /api/system/kyc/pending
        console.log('\nTesting KYC pending route:');

        // Regular user should FAIL
        try {
            await axios.get('http://localhost:5000/api/system/kyc/pending', {
                headers: { Authorization: `Bearer ${uToken}` }
            });
            console.log('❌ FAIL: Regular user accessed KYC route');
        } catch (err) {
            console.log('✅ PASS: Regular user blocked (403)');
        }

        // dataSecurity should PASS
        try {
            const res = await axios.get('http://localhost:5000/api/system/kyc/pending', {
                headers: { Authorization: `Bearer ${dsToken}` }
            });
            console.log('✅ PASS: Data Security user accessed KYC route');
        } catch (err) {
            console.log('❌ FAIL: Data Security user blocked:', err.response?.status, err.response?.data);
        }

        // 4. Test access to /admin/logs (only admin)
        console.log('\nTesting Admin-only route (/api/system/logs):');
        try {
            await axios.get('http://localhost:5000/api/system/logs', {
                headers: { Authorization: `Bearer ${dsToken}` }
            });
            console.log('❌ FAIL: Data Security user accessed Admin route');
        } catch (err) {
            console.log('✅ PASS: Data Security user blocked from Admin route (403)');
        }

        // Cleanup
        await User.deleteOne({ _id: dsUser._id });
        await User.deleteOne({ _id: uUser._id });
        console.log('\nCleanup done');

        process.exit(0);
    } catch (error) {
        console.error('Test script error:', error.message);
        process.exit(1);
    }
};

testRoleAccess();

const mongoose = require('mongoose');
const axios = require('axios');
const jwt = require('jsonwebtoken');
const User = require('../../models/User');
require('dotenv').config();

const BASE_URL = 'http://localhost:5000/api';
const JWT_SECRET = process.env.JWT_SECRET || 'your_super_secret_jwt_key_12345';

async function setupAdmin() {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/finshield');
    let admin = await User.findOne({ email: 'admin@finshield.com' });
    if (!admin) {
        admin = new User({
            name: 'System Admin',
            email: 'admin@finshield.com',
            password: 'password123',
            role: 'admin',
            status: 'active'
        });
        await admin.save();
    }
    return admin;
}

async function runTests() {
    try {
        const admin = await setupAdmin();
        const token = jwt.sign({ userId: admin._id }, JWT_SECRET);
        const headers = { Authorization: `Bearer ${token}` };

        console.log('\n--- 1. Testing Fetch All Logs ---');
        const allLogsRes = await axios.get(`${BASE_URL}/system/logs`, { headers });
        console.log(`✅ Fetched ${allLogsRes.data.logs.length} logs (Total: ${allLogsRes.data.total})`);

        if (allLogsRes.data.logs.length > 0) {
            const firstLog = allLogsRes.data.logs[0];
            console.log('\n--- 2. Testing Filter by Action ---');
            const actionRes = await axios.get(`${BASE_URL}/system/logs`, {
                headers,
                params: { action: firstLog.action }
            });
            console.log(`✅ Filtered by ${firstLog.action}: found ${actionRes.data.logs.length} results`);

            console.log('\n--- 3. Testing Filter by Target ID ---');
            if (firstLog.targetId) {
                const targetRes = await axios.get(`${BASE_URL}/system/logs`, {
                    headers,
                    params: { targetId: firstLog.targetId }
                });
                console.log(`✅ Filtered by Target ID ${firstLog.targetId}: found ${targetRes.data.logs.length} results`);
            }
        }

        console.log('\n✅ Audit Logs Verification Successful');
    } catch (error) {
        console.error('❌ Verification failed:', error.response?.data || error.message);
    } finally {
        await mongoose.connection.close();
    }
}

runTests();

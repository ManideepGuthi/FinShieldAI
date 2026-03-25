const mongoose = require('mongoose');
const axios = require('axios');
const jwt = require('jsonwebtoken');
const User = require('../../models/User');
require('dotenv').config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/finshield';
const JWT_SECRET = process.env.JWT_SECRET || 'finshield-secret-key-change-in-production';
const BASE_URL = 'http://localhost:5000/api';

const runTests = async () => {
    try {
        await mongoose.connect(MONGODB_URI);
        console.log('✅ Connected to MongoDB');

        // Create a temporary dataSecurity user
        const dsEmail = `verify_admin_${Date.now()}@test.com`;
        const dsUser = new User({
            name: 'Verification Admin',
            email: dsEmail,
            password: 'password123',
            role: 'dataSecurity'
        });
        await dsUser.save();
        const token = jwt.sign({ userId: dsUser._id }, JWT_SECRET);
        console.log('✅ Created temporary dataSecurity user');

        // Create a user to verify and then revoke
        const testUserEmail = `test_user_${Date.now()}@test.com`;
        const testUser = new User({
            name: 'Test Verify User',
            email: testUserEmail,
            password: 'password123',
            kycDetails: {
                idVerificationStatus: 'pending',
                governmentIdType: 'PAN',
                governmentIdNumber: 'ABCDE1234F'
            }
        });
        await testUser.save();
        console.log('✅ Created test user for verification/revocation');

        // 1. Fetch Pending Users
        console.log('\n--- 1. Testing Fetch Pending ---');
        const pendingRes = await axios.get(`${BASE_URL}/system/kyc/users`, {
            headers: { Authorization: `Bearer ${token}` },
            params: { status: 'pending' }
        });
        console.log(`✅ Fetched ${pendingRes.data.length} pending users`);
        const foundPending = pendingRes.data.find(u => u.email === testUserEmail);
        console.log(foundPending ? '✅ Test user found in pending list' : '❌ Test user NOT found in pending list');

        // 2. Search User
        console.log('\n--- 2. Testing Search ---');
        const searchRes = await axios.get(`${BASE_URL}/system/kyc/users`, {
            headers: { Authorization: `Bearer ${token}` },
            params: { status: 'pending', search: testUserEmail }
        });
        console.log(`✅ Search for "${testUserEmail}" returned ${searchRes.data.length} results`);

        // 3. Verify User
        console.log('\n--- 3. Testing Verification ---');
        await axios.put(`${BASE_URL}/system/kyc/${testUser._id}/verify`,
            { status: 'verified', remarks: 'Test Approval' },
            { headers: { Authorization: `Bearer ${token}` } }
        );
        console.log('✅ User verified successfully');

        // 3.5 Reject User (Test Rejection View)
        console.log('\n--- 3.5 Testing Rejection ---');
        // First reset to pending
        await axios.put(`${BASE_URL}/system/kyc/${testUser._id}/revoke`, {}, {
            headers: { Authorization: `Bearer ${token}` }
        });
        // Then reject
        await axios.put(`${BASE_URL}/system/kyc/${testUser._id}/verify`,
            { status: 'rejected', remarks: 'Test Rejection' },
            { headers: { Authorization: `Bearer ${token}` } }
        );
        console.log('✅ User rejected successfully');

        // 4. Fetch Rejected Users
        console.log('\n--- 4. Testing Fetch Rejected ---');
        const rejectedRes = await axios.get(`${BASE_URL}/system/kyc/users`, {
            headers: { Authorization: `Bearer ${token}` },
            params: { status: 'rejected' }
        });
        console.log(`✅ Fetched ${rejectedRes.data.length} rejected users`);
        const foundRejected = rejectedRes.data.find(u => u.email === testUserEmail);
        console.log(foundRejected ? '✅ Test user found in rejected list' : '❌ Test user NOT found in rejected list');

        // 5. Allow Re-submission (Reset)
        console.log('\n--- 5. Testing Re-submission Allowance ---');
        const revokeRes = await axios.put(`${BASE_URL}/system/kyc/${testUser._id}/revoke`, {}, {
            headers: { Authorization: `Bearer ${token}` }
        });
        console.log('✅ Re-submission allowed successfully:', revokeRes.data.message);

        // 6. Verify back in pending
        const finalPendingRes = await axios.get(`${BASE_URL}/system/kyc/users`, {
            headers: { Authorization: `Bearer ${token}` },
            params: { status: 'pending' }
        });
        const foundBackInPending = finalPendingRes.data.find(u => u.email === testUserEmail);
        console.log(foundBackInPending ? '✅ Test user moved back to pending list' : '❌ Test user NOT found in pending list after reset');

        // Cleanup
        await User.deleteOne({ _id: dsUser._id });
        await User.deleteOne({ _id: testUser._id });
        console.log('\n✅ Cleanup completed');

        process.exit(0);
    } catch (error) {
        console.error('\n❌ Test failed:', error.response?.data || error.message);
        // Attempt cleanup if possible
        process.exit(1);
    }
};

runTests();

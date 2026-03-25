const axios = require('axios');

const verifyBankUpdateSecurity = async () => {
    try {
        // 1. Register a new user
        const regData = {
            name: 'Security Test User',
            email: `sec_test_${Date.now()}@example.com`,
            password: 'password123'
        };
        console.log('Registering user...');
        const regRes = await axios.post('http://localhost:5000/api/auth/register', regData);
        const token = regRes.data.token;
        const authHeader = { Authorization: `Bearer ${token}` };

        // 2. Try to update bank details WITHOUT password
        console.log('Attempting update WITHOUT password...');
        try {
            await axios.put('http://localhost:5000/api/auth/bank-details', {
                bankDetails: { bankName: 'Hacker Bank' }
            }, { headers: authHeader });
            console.log('❌ FAIL: Update succeeded without password');
        } catch (err) {
            if (err.response?.status === 400 && err.response?.data?.error?.includes('password')) {
                console.log('✅ PASS: Update rejected without password (400)');
            } else {
                console.log('❓ UNEXPECTED:', err.response?.status, err.response?.data);
            }
        }

        // 3. Try to update with WRONG password
        console.log('Attempting update with WRONG password...');
        try {
            await axios.put('http://localhost:5000/api/auth/bank-details', {
                bankDetails: { bankName: 'Hacker Bank' },
                currentPassword: 'wrongpassword'
            }, { headers: authHeader });
            console.log('❌ FAIL: Update succeeded with wrong password');
        } catch (err) {
            if (err.response?.status === 401 && err.response?.data?.error?.includes('Invalid password')) {
                console.log('✅ PASS: Update rejected with wrong password (401)');
            } else {
                console.log('❓ UNEXPECTED:', err.response?.status, err.response?.data);
            }
        }

        // 4. Update with CORRECT password
        console.log('Attempting update with CORRECT password...');
        const okRes = await axios.put('http://localhost:5000/api/auth/bank-details', {
            bankDetails: { bankName: 'Verified Bank' },
            currentPassword: 'password123'
        }, { headers: authHeader });

        if (okRes.data.bankDetails.bankName === 'Verified Bank') {
            console.log('✅ PASS: Update succeeded with correct password');
        } else {
            console.log('❌ FAIL: Update failed or data mismatch');
        }

    } catch (error) {
        console.error('Verification script error:', error.response?.data || error.message);
    }
};

verifyBankUpdateSecurity();

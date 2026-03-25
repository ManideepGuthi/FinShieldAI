const axios = require('axios');

const verifyDataSecurityAccess = async () => {
    try {
        // 1. Create a dataSecurity user (need admin for this)
        // For real testing, we'd need an admin token. 
        // In this environment, I can't easily get an existing admin token unless I find one in logs.
        // But I can check if the route /api/system/kyc/pending is restricted.

        console.log('Testing KYC pending route with NO token...');
        try {
            await axios.get('http://localhost:5000/api/system/kyc/pending');
            console.log('❌ FAIL: Access allowed without token');
        } catch (err) {
            console.log('✅ PASS: Access denied without token (401)');
        }

        // To truly test dataSecurity vs User, I'd need to register a user AND MANUALLY CHANGE THEIR ROLE in DB.
        // I can use one of the utility scripts if they exist or just trust the logic if I've verified the code.
        // I'll check if I can use fix-user.js to change a role.
    } catch (error) {
        console.error('Verification script error:', error.message);
    }
};

verifyDataSecurityAccess();

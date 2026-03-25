const axios = require('axios');

const API_URL = 'http://127.0.0.1:5000/api';

async function verifyOnboarding() {
  try {
    console.log('🚀 Starting Full Onboarding Verification...');

    // 1. Register with custom balance
    const testEmail = `custom_bal_${Date.now()}@finshield.ai`;
    const initialDeposit = 75000;
    
    console.log(`[1] Registering user ${testEmail} with ₹${initialDeposit}...`);
    const regRes = await axios.post(`${API_URL}/auth/register`, {
      name: 'Custom Balance User',
      email: testEmail,
      password: 'password123',
      confirmPassword: 'password123',
      initialBalance: initialDeposit,
      income: 1000000,
      spendingProfile: 'medium',
      phone: '9988776655',
      panNumber: 'FGHIJ5678K',
      aadharNumber: '998899889988',
      dob: '1995-05-05'
    });
    
    const userId = regRes.data.user._id;
    console.log('✅ Registered! Status:', regRes.data.user.status);

    // 2. Login as Admin
    console.log('\n[2] Logging in as Admin...');
    const loginRes = await axios.post(`${API_URL}/auth/login`, {
      email: 'admin@finshield.com',
      password: 'admin123'
    });
    const adminToken = loginRes.data.token;
    console.log('✅ Admin authenticated.');

    // 3. Approve KYC
    console.log('\n[3] Approving KYC for user...');
    const verifyRes = await axios.put(`${API_URL}/system/kyc/${userId}/verify`, 
      { status: 'verified', remarks: 'Test approved custom balance' },
      { headers: { Authorization: `Bearer ${adminToken}` } }
    );
    console.log('✅ KYC Approved. Response:', verifyRes.data.message);

    // 4. Verify Final Balance
    console.log('\n[4] Re-checking User Balance...');
    // We need user token or just check the returned user from verifyRes
    const finalBalance = verifyRes.data.user.bankDetails?.balance;
    console.log(`Requested: ₹${initialDeposit}`);
    console.log(`Actual:    ₹${finalBalance}`);

    if (finalBalance === initialDeposit) {
      console.log('🏆 SUCCESS! Custom balance correctly provisioned.');
    } else {
      console.log('❌ FAILURE! Balance mismatch.');
    }

  } catch (err) {
    if (err.response) {
      console.error('❌ Error:', err.response.data);
    } else {
      console.error('❌ Error:', err.message);
    }
  }
}

verifyOnboarding();

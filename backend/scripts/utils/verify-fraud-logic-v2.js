const axios = require('axios');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../../.env') });

const AI_URL = process.env.AI_MODEL_URL || 'http://localhost:5001';

async function runTests() {
  console.log('🚀 Starting Agent Fraud Logic Testing (V2)...\n');
  const results = [];

  // Helper for logging
  const logResult = (name, passed, detail) => {
    results.push({ name, passed, detail });
    console.log(`${passed ? '✅' : '❌'} ${name}: ${detail}`);
  };

  try {
    // TEST 1: Student Educational Exemption
    console.log('[Test 1] Testing Student Educational Exemption...');
    const res1 = await axios.post(`${AI_URL}/predict`, {
      amount: 200000,
      occupation: 'Student',
      merchant: 'AU College of Engineering',
      annual_income: 500000,
      source_of_funds: 'Savings',
      distance_from_home: 1,
      distance_from_last_transaction: 0,
      ratio_to_median_purchase_price: 1,
      used_chip: 1,
      used_pin_number: 1,
      online_order: 1,
      profile_multiplier: 1.0,
      current_balance: 300000
    });
    
    const riskScore1 = res1.data.risk_score || res1.data.fraud_score;
    const isSafe1 = riskScore1 < 40;
    logResult('Student Exemption', isSafe1, `Score: ${riskScore1} | Status: ${res1.data.status} ${!isSafe1 ? ' - Penalty was not bypassed!' : ''}`);

    // TEST 2: Student High Risk Transaction (Random Merchant)
    console.log('\n[Test 2] Testing Student High Risk Transaction...');
    const res2 = await axios.post(`${AI_URL}/predict`, {
      amount: 200000,
      occupation: 'Student',
      merchant: 'Random Crypto Exchange',
      annual_income: 500000,
      source_of_funds: 'Savings',
      distance_from_home: 1,
      distance_from_last_transaction: 0,
      ratio_to_median_purchase_price: 1,
      used_chip: 1,
      used_pin_number: 1,
      online_order: 1,
      profile_multiplier: 1.0,
      current_balance: 300000
    });
    
    const riskScore2 = res2.data.risk_score || res2.data.fraud_score;
    const isRisky2 = riskScore2 > 70;
    logResult('Student High Risk', isRisky2, `Score: ${riskScore2} | Status: ${res2.data.status} ${!isRisky2 ? ' - Risk was not detected!' : ''}`);

    // TEST 3: Account Sweep Penalty (95% Drain)
    console.log('\n[Test 3] Testing Account Sweep Penalty...');
    const res3 = await axios.post(`${AI_URL}/predict`, {
      amount: 95000,
      current_balance: 100000,
      occupation: 'Professional',
      merchant: 'Mall',
      annual_income: 1200000,
      source_of_funds: 'Salary',
      distance_from_home: 1,
      distance_from_last_transaction: 0,
      ratio_to_median_purchase_price: 1,
      used_chip: 1,
      used_pin_number: 1,
      online_order: 0,
      profile_multiplier: 1.0
    });
    
    const riskScore3 = res3.data.risk_score || res3.data.fraud_score;
    const hasPenalty3 = res3.data.reasons.some(r => r.includes('drains >95%') || r.includes('sweep'));
    logResult('Account Sweep', hasPenalty3, `Score: ${riskScore3} | Penalties: ${res3.data.reasons.join(', ')}`);

    // TEST 4: API Connection & Logic Health
    console.log('\n[Test 4] API Heartbeat...');
    const res4 = await axios.get(`http://localhost:5000/api/health`).catch(() => ({ data: { status: 'offline' }}));
    logResult('API Health', res4.data.status === 'ok', `Status: ${res4.data.status}`);

    console.log('\n----------------------------------------');
    console.log('🏁 Testing Complete.');
    console.log(`Passed: ${results.filter(r => r.passed).length}/${results.length}`);
    console.log('----------------------------------------');

  } catch (err) {
    console.error('\n❌ CRITICAL TEST FAILURE:');
    if (err.response) {
      console.error('Response Error:', err.response.data);
    } else {
      console.error(err.message);
    }
  }
}

runTests();

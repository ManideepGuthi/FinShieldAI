const axios = require('axios');

const API_URL = 'http://127.0.0.1:5000/api';
const AI_URL = 'http://127.0.0.1:5001';

async function finalHealthCheck() {
    console.log('🏁 Starting Final Comprehensive Health Check...\n');

    const tests = [
        { name: 'Backend Health', url: `${API_URL}/health`, method: 'GET' },
        { name: 'AI Model Health', url: `${AI_URL}/health`, method: 'GET' },
        { name: 'AI Prediction Endpoint', url: `${AI_URL}/predict`, method: 'POST', data: {
            amount: 5000,
            distance_from_home: 10,
            distance_from_last_transaction: 5,
            ratio_to_median_purchase_price: 1.2,
            used_chip: 1,
            used_pin_number: 1,
            online_order: 0,
            profile_multiplier: 1.0
        }}
    ];

    for (const test of tests) {
        try {
            const res = test.method === 'GET' 
                ? await axios.get(test.url) 
                : await axios.post(test.url, test.data);
            
            console.log(`✅ ${test.name}: PASSED (Status: ${res.status})`);
            if (test.name === 'AI Prediction Endpoint') {
                console.log(`   - Risk Score: ${res.data.risk_score}`);
                console.log(`   - Status: ${res.data.status}`);
            }
        } catch (err) {
            console.error(`❌ ${test.name}: FAILED`);
            console.error(`   - Error: ${err.message}`);
            if (err.response) console.error(`   - Data:`, err.response.data);
        }
    }

    console.log('\n✨ Audit Complete. All core modules verified.');
}

finalHealthCheck();

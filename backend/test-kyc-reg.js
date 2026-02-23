const axios = require('axios');

const testRegistration = async () => {
    try {
        const registrationData = {
            name: 'Verification Test User',
            email: `test_kyc_${Date.now()}@example.com`,
            password: 'password123',
            phone: '9876543210',
            address: '123 Test Street, FinShield Plaza',
            city: 'Mumbai',
            country: 'India',
            dob: '1995-05-15',
            gender: 'Male',
            panNumber: 'ABCDE1234F',
            aadharNumber: '123456789012'
        };

        console.log('Sending registration request...');
        const response = await axios.post('http://localhost:5000/api/auth/register', registrationData);

        console.log('Registration Successful!');
        console.log('User ID:', response.data.user._id);
        console.log('KYC Status:', response.data.user.kycDetails.idVerificationStatus);
        console.log('Bank Balance:', response.data.user.bankDetails.balance);

        if (response.data.user.kycDetails.panNumber === 'ABCDE1234F' &&
            response.data.user.profile.phone === '9876543210') {
            console.log('Verification: DATA PERSISTENCE PASS ✅');
        } else {
            console.log('Verification: DATA PERSISTENCE FAIL ❌');
        }

    } catch (error) {
        console.error('Registration failed:', error.response?.data || error.message);
    }
};

testRegistration();

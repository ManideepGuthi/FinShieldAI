const axios = require('axios');
const mongoose = require('mongoose');

async function setup() {
  await mongoose.connect('mongodb://localhost:27017/finshield');
  const User = require('./models/User'); // relative to backend dir

  // Delete existing test users if any
  await User.deleteMany({ email: { $in: ['test1@test.com', 'test2@test.com'] } });

  const test1 = new User({
    name: 'Test 1',
    email: 'test1@test.com',
    password: 'User@123',
    role: 'user',
    status: 'active',
    transactionPin: '1234',
    profile: { city: 'Mumbai', dateOfBirth: new Date() },
    bankDetails: {
      accountHolderName: 'Test 1',
      accountNumber: 'TEST0001',
      balance: 100000,
      isVerified: true
    }
  });

  const test2 = new User({
    name: 'Test 2',
    email: 'test2@test.com',
    password: 'User@123',
    role: 'user',
    status: 'active',
    transactionPin: '1234',
    profile: { city: 'Delhi', dateOfBirth: new Date() },
    bankDetails: {
      accountHolderName: 'Test 2',
      accountNumber: 'TEST0002',
      balance: 0,
      isVerified: true
    }
  });

  await test1.save();
  await test2.save();
  // mongoose.connection.close(); // Not closing yet in case we need it, but we can

  // Login test1
  try {
    const loginRes = await axios.post('http://localhost:5000/api/auth/login', {
      email: 'test1@test.com',
      password: 'User@123'
    });
    const token = loginRes.data.token;

    console.log("Making transfer from test1 to test2...");
    const tsxRes = await axios.post('http://localhost:5000/api/transactions', {
      amount: 500,
      type: 'transfer',
      recipientAccount: 'TEST0002',
      transactionPin: '1234',
      device: 'pc',
      location: 'Mumbai',
      merchant: 'Transfer to User 2'
    }, {
      headers: { Authorization: `Bearer ${token}` }
    });

    console.log('Success:', tsxRes.data);
  } catch (err) {
    if (err.response) {
      console.error('API Error:', JSON.stringify(err.response.data, null, 2));
    } else {
      console.error('Script Error:', err.message);
    }
  } finally {
    mongoose.connection.close();
  }
}
setup();

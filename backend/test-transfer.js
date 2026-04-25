const axios = require('axios');
const mongoose = require('mongoose');

async function test() {
  try {
    // connect to DB to set PIN for user1
    await mongoose.connect('mongodb://localhost:27017/finshield');
    const User = require('./models/User'); // relative to backend dir
    
    const user1 = await User.findOne({ email: 'user1@finshield.com' });
    if (!user1.transactionPin) {
      user1.transactionPin = '1234'; // pre-saving hook might hash it
      await user1.save();
    }
    
    // Login user1
    const loginRes = await axios.post('http://localhost:5000/api/auth/login', {
      email: 'user1@finshield.com',
      password: 'User@123'
    });
    const token = loginRes.data.token;
    
    console.log("Making transfer...");
    const tsxRes = await axios.post('http://localhost:5000/api/transactions', {
      amount: 500,
      type: 'transfer',
      recipientAccount: '9876543213', // user2
      transactionPin: '1234',
      device: 'pc',
      location: 'Delhi',
      merchant: 'Transfer to User 2'
    }, {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    console.log('Success:', tsxRes.data);
  } catch (err) {
    if (err.response) {
      console.error('API Error:', err.response.data);
    } else {
      console.error('Script Error:', err.stack);
    }
  } finally {
    mongoose.connection.close();
  }
}
test();

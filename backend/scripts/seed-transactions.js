const mongoose = require('mongoose');
const User = require('../models/User');
const Transaction = require('../models/Transaction');
const Alert = require('../models/Alert');
require('dotenv').config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/finshield';

async function seedData() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('Connected!');

    // Get all users
    const users = await User.find({ role: 'user' });
    if (users.length === 0) {
      console.log('No users found to seed transactions for. Please register a user first.');
      process.exit(0);
    }

    console.log(`Found ${users.length} users. Seeding transactions...`);

    const transactions = [];
    const alerts = [];

    const now = new Date();
    
    for (const user of users) {
      console.log(`Seeding for user: ${user.email}`);
      
      for (let i = 0; i < 50; i++) {
        const timestamp = new Date(now.getTime() - Math.random() * 30 * 24 * 60 * 60 * 1000);
        const amount = Math.floor(Math.random() * 10000) + 100;
        
        const rand = Math.random();
        let status = 'safe';
        let riskScore = Math.floor(Math.random() * 30);
        
        if (rand > 0.95) {
          status = 'fraud';
          riskScore = Math.floor(Math.random() * 20) + 80;
        } else if (rand > 0.85) {
          status = 'suspicious';
          riskScore = Math.floor(Math.random() * 30) + 50;
        }

        const tx = new Transaction({
          userId: user._id,
          amount,
          type: ['purchase', 'transfer', 'bill'][Math.floor(Math.random() * 3)],
          merchant: {
            name: ['Amazon', 'BigBasket', 'Uber', 'Zomato', 'Netflix', 'Airtel', 'Local Store'][Math.floor(Math.random() * 7)],
            category: ['Shopping', 'Food', 'Transport', 'Entertainment', 'Bills'][Math.floor(Math.random() * 5)],
            country: 'India'
          },
          location: {
            city: ['Mumbai', 'Delhi', 'Bangalore', 'Hyderabad', 'Chennai'][Math.floor(Math.random() * 5)],
            country: 'India',
            coordinates: {
              lat: 12.9716,
              lng: 77.5946
            }
          },
          status,
          riskScore,
          device: {
            deviceType: 'mobile',
            os: 'iOS',
            browser: 'Safari'
          },
          timestamp
        });

        transactions.push(tx);

        if (status !== 'safe') {
          alerts.push(new Alert({
            userId: user._id,
            transactionId: tx._id,
            type: status === 'fraud' ? 'fraud' : 'warning',
            severity: status === 'fraud' ? 'critical' : 'high',
            message: `${status.charAt(0).toUpperCase() + status.slice(1)} transaction detected: ₹${amount} at ${tx.merchant.name}`,
            status: 'pending',
            createdAt: timestamp
          }));
        }
      }
    }

    await Transaction.insertMany(transactions);
    await Alert.insertMany(alerts);

    console.log(`Successfully seeded ${transactions.length} transactions and ${alerts.length} alerts.`);
    process.exit(0);
  } catch (error) {
    console.error('Error seeding data:', error);
    process.exit(1);
  }
}

seedData();

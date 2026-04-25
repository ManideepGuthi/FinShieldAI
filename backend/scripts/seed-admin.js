const mongoose = require('mongoose');
const User = require('../models/User');
require('dotenv').config();

const seedAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/finshield');
    console.log('Connected to MongoDB');

    const adminEmail = 'admin@finshield.com';
    const existingAdmin = await User.findOne({ email: adminEmail });

    if (existingAdmin) {
      console.log('Admin user already exists. Updating to ensure correct role and status...');
      existingAdmin.role = 'admin';
      existingAdmin.status = 'active';
      existingAdmin.password = 'admin123'; // This will be hashed by the pre-save hook
      await existingAdmin.save();
      console.log('Admin user updated successfully.');
    } else {
      const admin = new User({
        name: 'System Administrator',
        email: adminEmail,
        password: 'admin123',
        role: 'admin',
        status: 'active',
        bankDetails: {
          accountNumber: 'ADMIN-001',
          balance: 1000000,
          isVerified: true
        }
      });
      await admin.save();
      console.log('Admin user created successfully.');
    }

    process.exit(0);
  } catch (error) {
    console.error('Error seeding admin:', error);
    process.exit(1);
  }
};

seedAdmin();

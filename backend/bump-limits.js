const mongoose = require('mongoose');

async function bumpLimits() {
  await mongoose.connect('mongodb://localhost:27017/finshield');
  const User = require('./models/User'); // relative to backend dir

  try {
    const result = await User.updateMany(
      {},
      {
        $set: {
          'accountLimits.dailyWithdrawalLimit': 1500000,
          'accountLimits.dailyTransferLimit': 1500000,
          'accountLimits.monthlyLimit': 50000000
        }
      }
    );
    console.log(`Updated limits for ${result.modifiedCount} users to 1.5M/day.`);
  } catch (err) {
    console.error(err);
  } finally {
    mongoose.connection.close();
  }
}
bumpLimits();

const mongoose = require('mongoose');

async function test() {
  try {
    await mongoose.connect('mongodb://localhost:27017/finshield');
    const User = require('./models/User'); // relative to backend dir
    
    const users = await User.find({}, 'email role _id');
    console.log(users);
  } catch (err) {
    console.error(err);
  } finally {
    mongoose.connection.close();
  }
}
test();

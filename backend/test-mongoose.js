const mongoose = require('mongoose');

async function test() {
  await mongoose.connect('mongodb://localhost:27017/finshield');
  const User = require('./models/User'); 
  
  try {
    const user = await User.findOne({ email: 'test1@test.com' });
    let session = null;
    user.name = "Test 1 Changed";
    await user.save({ session });
    console.log("Save with session: null SUCCESS");
  } catch(e) {
    console.error("Save with session: null FAILED", e.message, e.stack);
  } finally {
    mongoose.connection.close();
  }
}
test();

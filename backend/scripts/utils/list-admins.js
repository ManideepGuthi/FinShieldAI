const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../.env') });

async function listAdmins() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    const User = mongoose.model('User', new mongoose.Schema({ email: String, role: String }));
    const admins = await User.find({ role: 'admin' });
    console.log('Admins found:', admins.map(a => a.email));
    await mongoose.disconnect();
  } catch (err) {
    console.error(err);
  }
}

listAdmins();

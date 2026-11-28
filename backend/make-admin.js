
require('dotenv').config({
  path: require('path').join(__dirname, '../.env')
});

const mongoose = require('mongoose');
const User = require('./models/User');
const { connectDB, disconnectDB } = require('./config/db');

async function main() {
  try {
    await connectDB();

    const user = await User.findOne({
      studentId: '250200222',
      email: 'sameer.s-29@scds.saiuniversity.edu.in'
    });

    if (!user) {
      throw new Error('Verified account not found. No changes made.');
    }

    if (user.name.toLowerCase() !== 'shaik sameer') {
      throw new Error('Name mismatch. No changes made.');
    }

    user.role = 'admin';
    await user.save();

    console.log('SUCCESS: Your account is now ADMIN.');
    console.log('Name:', user.name);
    console.log('Email:', user.email);
    console.log('Role:', user.role);

  } catch (error) {
    console.error('ERROR:', error.message);
  } finally {
    await disconnectDB();
  }
}

main();

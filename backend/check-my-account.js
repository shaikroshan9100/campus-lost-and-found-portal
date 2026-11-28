
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

const mongoose = require('mongoose');
const User = require('./models/User');
const { connectDB, disconnectDB } = require('./config/db');

async function main() {
  try {
    await connectDB();

    const studentId = '250200222';

    const user = await User.findOne({ studentId })
      .select('name email studentId role');

    if (!user) {
      console.log('No account found with this Student ID.');
      return;
    }

    console.log('\n--- ACCOUNT FOUND ---');
    console.log('Name:', user.name);
    console.log('Email:', user.email);
    console.log('Student ID:', user.studentId);
    console.log('Current role:', user.role);
    console.log('--------------------');
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await disconnectDB();
  }
}

main();


require('dotenv').config({
  path: require('path').join(__dirname, '../.env')
});

const User = require('./models/User');
const { connectDB, disconnectDB } = require('./config/db');

async function main() {
  try {
    await connectDB();

    const admins = await User.find({ role: 'admin' })
      .select('name email studentId role');

    console.log('\n--- CURRENT ADMIN ACCOUNTS ---');

    admins.forEach((user, index) => {
      console.log(`\nAdmin ${index + 1}`);
      console.log('Name:', user.name);
      console.log('Email:', user.email);
      console.log('Student ID:', user.studentId);
    });

  } catch (error) {
    console.error(error.message);
  } finally {
    await disconnectDB();
  }
}

main();

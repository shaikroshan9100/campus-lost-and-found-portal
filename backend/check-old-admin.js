
require('dotenv').config({
  path: require('path').join(__dirname, '../.env')
});

const User = require('./models/User');
const Item = require('./models/Item');
const Claim = require('./models/Claim');
const { connectDB, disconnectDB } = require('./config/db');

async function main() {
  try {
    await connectDB();

    const oldAdmin = await User.findOne({
      email: 'admin@saiuniversity.edu.in'
    });

    if (!oldAdmin) {
      console.log('Old admin not found.');
      return;
    }

    const items = await Item.countDocuments({
      reportedBy: oldAdmin._id
    });

    const claims = await Claim.countDocuments({
      $or: [
        { claimant: oldAdmin._id },
        { reviewedBy: oldAdmin._id }
      ]
    });

    console.log('Old admin:', oldAdmin.name);
    console.log('Reported items:', items);
    console.log('Related claims:', claims);
    console.log('No records have been deleted.');

  } catch (error) {
    console.error(error.message);
  } finally {
    await disconnectDB();
  }
}

main();

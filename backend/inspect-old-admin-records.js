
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

    if (!oldAdmin) throw new Error('Old admin not found');

    const items = await Item.find({
      reportedBy: oldAdmin._id
    }).select('title status type reportedBy');

    const claims = await Claim.find({
      $or: [
        { claimant: oldAdmin._id },
        { reviewedBy: oldAdmin._id }
      ]
    }).select('item claimant reviewedBy status');

    console.log('\n--- OLD ADMIN ITEMS ---');
    console.log(JSON.stringify(items, null, 2));

    console.log('\n--- RELATED CLAIMS ---');
    console.log(JSON.stringify(claims, null, 2));

    console.log('\nInspection only. Nothing was modified.');

  } catch (error) {
    console.error(error.message);
  } finally {
    await disconnectDB();
  }
}

main();

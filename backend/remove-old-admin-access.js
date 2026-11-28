
require('dotenv').config({
    path: require('path').join(__dirname, '../.env')
});

const User = require('./models/User');
const { connectDB, disconnectDB } = require('./config/db');

async function main() {
    try {
        await connectDB();

        // Find your account
        const myAccount = await User.findOne({
            studentId: '250200222',
            email: 'sameer.s-29@scds.saiuniversity.edu.in'
        });

        if (!myAccount || myAccount.role !== 'admin') {
            throw new Error('Your account is not an admin. No changes made.');
        }

        // Find the old admin account
        const oldAdmin = await User.findOne({
            email: 'admin@saiuniversity.edu.in',
            studentId: 'FACULTY-001'
        });

        if (!oldAdmin) {
            throw new Error('Old admin account not found.');
        }

        if (oldAdmin.role !== 'admin') {
            console.log('Old account is already not an admin.');
            return;
        }

        // Change old admin to student
        oldAdmin.role = 'student';
        await oldAdmin.save();

        console.log('\nSUCCESS: Old admin access removed.');
        console.log('Old account:', oldAdmin.name);
        console.log('New role:', oldAdmin.role);

        console.log('\nYour account:', myAccount.name);
        console.log('Your role:', myAccount.role);

    } catch (error) {
        console.error('ERROR:', error.message);
    } finally {
        await disconnectDB();
    }
}

main();

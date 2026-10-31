const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

// Load environment variables
dotenv.config({ path: path.join(__dirname, '../../.env') });

const User = require('../models/User');
const Item = require('../models/Item');
const Claim = require('../models/Claim');
const { connectDB } = require('../config/db');

const seedData = async (isAuto = false) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      await connectDB();
    }

    console.log('[Seed] Clearing existing collections...');
    await Promise.all([
      User.deleteMany({}),
      Item.deleteMany({}),
      Claim.deleteMany({})
    ]);

    console.log('[Seed] Inserting users...');
    // Create admin and student accounts
    const adminUser = await User.create({
      name: 'Dr. R. Ramanathan',
      email: 'admin@saiuniversity.edu.in',
      studentId: 'FACULTY-001',
      phone: '+91 98401 23456',
      password: 'Admin@SaiUniv2026',
      role: 'admin',
      department: 'School of Computing and Data Science'
    });

    const studentA = await User.create({
      name: 'Aditya Sharma',
      email: 'aditya.s@saiuniversity.edu.in',
      studentId: 'SU26CS014',
      phone: '+91 98765 11111',
      password: 'Password@123',
      role: 'student',
      department: 'School of Computing and Data Science'
    });

    const studentB = await User.create({
      name: 'Pooja Venkatesh',
      email: 'pooja.v@saiuniversity.edu.in',
      studentId: 'SU26CS042',
      phone: '+91 98765 22222',
      password: 'Password@123',
      role: 'student',
      department: 'School of Computing and Data Science'
    });

    const studentC = await User.create({
      name: 'Karthik Raja',
      email: 'karthik.r@saiuniversity.edu.in',
      studentId: 'SU26CS089',
      phone: '+91 98765 33333',
      password: 'Password@123',
      role: 'student',
      department: 'School of Computing and Data Science'
    });

    console.log('[Seed] Inserting items (minimum 10 real campus items)...');
    const itemsData = [
      {
        title: 'Apple AirPods Pro 2nd Gen with MagSafe Case',
        type: 'lost',
        category: 'Electronics',
        description: 'White AirPods Pro case with a small star sticker on the back. Lost during the evening study session.',
        location: 'Library',
        locationDetails: '2nd Floor Reading Room, Table 14 near the window',
        date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        contactInfo: 'aditya.s@saiuniversity.edu.in | +91 98765 11111',
        status: 'active',
        reportedBy: studentA._id
      },
      {
        title: 'Dell XPS 130W USB-C Laptop Charger',
        type: 'found',
        category: 'Electronics',
        description: 'Original Dell black Type-C fast power adapter found plugged in beneath the computer desk.',
        location: 'Laboratory',
        locationDetails: 'Data Science Computing Lab 3, Workstation 22',
        date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        contactInfo: 'Campus Security / Lost Desk Desk #1',
        status: 'active',
        reportedBy: studentB._id
      },
      {
        title: 'Sai University Student ID Card - Pooja Venkatesh',
        type: 'lost',
        category: 'ID Cards',
        description: 'University smart RFID card with purple lanyard and holder. Registration SU26CS042.',
        location: 'Cafeteria',
        locationDetails: 'Near the juice counter and south sitting lounge',
        date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
        contactInfo: 'pooja.v@saiuniversity.edu.in',
        status: 'active',
        reportedBy: studentB._id
      },
      {
        title: 'Casio fx-991EX ClassWiz Scientific Calculator',
        type: 'found',
        category: 'Electronics',
        description: 'Black and white dual-power scientific calculator. Has a small initials scratch "AR" on the protective cover.',
        location: 'Classroom',
        locationDetails: 'Block B, Lecture Hall 204, row 3 desk',
        date: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
        contactInfo: 'Security Helpdesk Ground Floor',
        status: 'active',
        reportedBy: studentC._id
      },
      {
        title: 'Introduction to Algorithms (CLRS 3rd Edition)',
        type: 'lost',
        category: 'Books',
        description: 'Hardcover textbook covered with transparent plastic sheet. Has handwritten lecture notes between chapters 4 and 5.',
        location: 'Library',
        locationDetails: 'Circulation reference desk stack section B',
        date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        contactInfo: '+91 98765 33333',
        status: 'active',
        reportedBy: studentC._id
      },
      {
        title: 'Brown Leather Fossil Bifold Wallet',
        type: 'found',
        category: 'Wallets',
        description: 'Brown leather wallet containing Chennai Metro smart card and some loose cash. Left on the bench.',
        location: 'Sports Ground',
        locationDetails: 'Spectator gallery bench near the basketball court',
        date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        contactInfo: 'Handed over to Sports Committee in Auditorium Block',
        status: 'active',
        reportedBy: studentA._id
      },
      {
        title: 'Wildcraft Black 35L Water-Resistant Backpack',
        type: 'lost',
        category: 'Bags',
        description: 'Black Wildcraft bag with orange accents. Contains a spiral notebook and an umbrella in side pocket.',
        location: 'Auditorium',
        locationDetails: 'Main Auditorium, Row J Seat 12 after orientation lecture',
        date: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000),
        contactInfo: 'aditya.s@saiuniversity.edu.in',
        status: 'active',
        reportedBy: studentA._id
      },
      {
        title: 'Hostel Room Key Bunch with Blue Sai University Keychain',
        type: 'found',
        category: 'Keys',
        description: 'Bunch of 3 Godrej keys with a customized Sai University metallic blue tag.',
        location: 'Hostel',
        locationDetails: 'Boys Hostel Block A lobby staircase near water cooler',
        date: new Date(Date.now() - 12 * 60 * 60 * 1000),
        contactInfo: 'Hostel Warden Office',
        status: 'active',
        reportedBy: studentB._id
      },
      {
        title: 'Navy Blue Sai University Pullover Hoodie (Size M)',
        type: 'lost',
        category: 'Clothing',
        description: 'Sai University official commemorative navy blue winter hoodie with gold university crest on chest.',
        location: 'Cafeteria',
        locationDetails: 'Food court upper mezzanine dining area',
        date: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        contactInfo: 'pooja.v@saiuniversity.edu.in',
        status: 'active',
        reportedBy: studentB._id
      },
      {
        title: 'Titan Fastrack Reflex Smartwatch (Matte Black)',
        type: 'found',
        category: 'Accessories',
        description: 'Black silicon strap smart watch with magnetic charger pin visible. Found under the two-wheeler parking shed.',
        location: 'Parking Area',
        locationDetails: 'Student Two-Wheeler Parking Lot Row 4',
        date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        contactInfo: 'Security Gate 2 Post',
        status: 'active',
        reportedBy: studentC._id
      },
      {
        title: 'Sony WH-1000XM4 Wireless Noise Cancelling Headphones',
        type: 'found',
        category: 'Electronics',
        description: 'Black over-ear headphones in grey zippered travel pouch. Verified and handed over to owner.',
        location: 'Library',
        locationDetails: 'Digital Media Lab cubicle 4',
        date: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
        contactInfo: 'Resolved through portal claim',
        status: 'resolved',
        reportedBy: adminUser._id,
        resolvedBy: adminUser._id,
        resolvedAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000)
      },
      {
        title: 'Wireless Bluetooth Logitech Pebble Mouse M350',
        type: 'lost',
        category: 'Electronics',
        description: 'Rose pink slim pebble mouse. USB receiver lost along with it.',
        location: 'Laboratory',
        locationDetails: 'Software Engineering Lab 1, PC #12',
        date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
        contactInfo: 'pooja.v@saiuniversity.edu.in',
        status: 'active',
        reportedBy: studentB._id
      }
    ];

    const createdItems = await Item.insertMany(itemsData);
    console.log(`[Seed] Successfully seeded ${createdItems.length} items!`);

    console.log('[Seed] Creating sample claims...');
    // Create a pending claim and an approved claim
    await Claim.create({
      item: createdItems[5]._id, // Brown Leather Fossil Wallet
      claimant: studentC._id,
      proofDescription: 'The wallet is brown with three card slots. It has my Chennai Metro Smart Card ending in 4920 and an emergency receipt.',
      identifyingMarks: 'Initials KR lightly marked inside cash fold',
      contactPhone: '+91 98765 33333',
      status: 'pending'
    });

    await Claim.create({
      item: createdItems[10]._id, // Sony Headphones
      claimant: studentA._id,
      proofDescription: 'Serial number 5492102. Device connects automatically to "Aditya\'s iPhone" with Bluetooth MAC address ending in 4F.',
      identifyingMarks: 'Grey carrying case with black carabiner attached',
      contactPhone: '+91 98765 11111',
      status: 'approved',
      reviewNotes: 'Verified Bluetooth device connection and matching serial number.',
      reviewedBy: adminUser._id,
      reviewedAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000)
    });

    console.log('\n==========================================');
    console.log(' DATABASE SEEDED SUCCESSFULLY! ');
    console.log('==========================================');
    console.log('Admin Account:');
    console.log('  Email:    admin@saiuniversity.edu.in');
    console.log('  Password: Admin@SaiUniv2026');
    console.log('  Role:     admin');
    console.log('------------------------------------------');
    console.log('Sample Student Accounts:');
    console.log('  1) aditya.s@saiuniversity.edu.in / Password@123');
    console.log('  3) karthik.r@saiuniversity.edu.in / Password@123');
    console.log('==========================================\n');

    if (!isAuto) {
      process.exit(0);
    }
    return true;
  } catch (error) {
    console.error('[Seed Error] Failed to seed database:', error);
    if (!isAuto) {
      process.exit(1);
    }
    throw error;
  }
};

if (require.main === module) {
  seedData();
}

module.exports = { seedData };

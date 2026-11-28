const User = require('../models/User');
const Item = require('../models/Item');
const Claim = require('../models/Claim');
const { escapeRegex } = require('../utils/security');

// @desc    Get complete admin dashboard analytics and counts
// @route   GET /api/admin/dashboard
// @access  Private/Admin
const getAdminDashboardStats = async (req, res, next) => {
  try {
    const [
      totalUsers,
      totalLost,
      totalFound,
      totalClaims,
      pendingClaims,
      approvedClaims,
      rejectedClaims,
      resolvedItems
    ] = await Promise.all([
      User.countDocuments({ role: 'student' }),
      Item.countDocuments({ type: 'lost' }),
      Item.countDocuments({ type: 'found' }),
      Claim.countDocuments(),
      Claim.countDocuments({ status: 'pending' }),
      Claim.countDocuments({ status: 'approved' }),
      Claim.countDocuments({ status: 'rejected' }),
      Item.countDocuments({ status: { $in: ['claimed', 'resolved'] } })
    ]);

    // Aggregate monthly trends for items
    const categoryDistribution = await Item.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    // Location distribution
    const locationDistribution = await Item.aggregate([
      { $group: { _id: '$location', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    // Status breakdown
    const statusDistribution = await Item.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    // Recent items and claims for dashboard quick view
    const recentItems = await Item.find()
      .populate('reportedBy', 'name email studentId')
      .sort({ createdAt: -1 })
      .limit(6);

    const recentClaims = await Claim.find()
      .populate('item', 'title category')
      .populate('claimant', 'name email studentId')
      .sort({ createdAt: -1 })
      .limit(6);

    res.json({
      success: true,
      stats: {
        totalUsers,
        totalLost,
        totalFound,
        totalItems: totalLost + totalFound,
        totalClaims,
        pendingClaims,
        approvedClaims,
        rejectedClaims,
        recoveredItems: resolvedItems,
        recoveryRate:
          totalLost + totalFound > 0
            ? Math.round((resolvedItems / (totalLost + totalFound)) * 100)
            : 0
      },
      charts: {
        categoryDistribution,
        locationDistribution,
        statusDistribution
      },
      recentItems,
      recentClaims
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all registered users
// @route   GET /api/admin/users
// @access  Private/Admin
const getAllUsers = async (req, res, next) => {
  try {
    const { search, role } = req.query;
    const query = {};

    if (role && role !== 'All') {
      query.role = role;
    }

    if (search && search.trim() !== '') {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      query.$or = [{ name: regex }, { email: regex }, { studentId: regex }];
    }

    const users = await User.find(query)
      .select('-password')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: users.length,
      users
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user role (e.g., promote to admin/staff)
// @route   PUT /api/admin/users/:id/role
// @access  Private/Admin
const updateUserRole = async (req, res, next) => {
  try {
    const { role } = req.body;
    if (!['student', 'admin', 'staff'].includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid role specified.'
      });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found.'
      });
    }

    user.role = role;
    await user.save();

    res.json({
      success: true,
      message: `User role updated to ${role}.`,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all items with full details for admin
// @route   GET /api/admin/items
// @access  Private/Admin
const getAdminItems = async (req, res, next) => {
  try {
    const { type, status, category, location, search } = req.query;
    const query = {};

    if (type && type !== 'All') query.type = type;
    if (status && status !== 'All') query.status = status;
    if (category && category !== 'All') query.category = category;
    if (location && location !== 'All') query.location = location;

    if (search && search.trim() !== '') {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      query.$or = [{ title: regex }, { description: regex }];
    }

    const items = await Item.find(query)
      .populate('reportedBy', 'name email studentId phone')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: items.length,
      items
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all claims for admin
// @route   GET /api/admin/claims
// @access  Private/Admin
const getAdminClaims = async (req, res, next) => {
  try {
    const { status } = req.query;
    const query = {};
    if (status && status !== 'All') query.status = status;

    const claims = await Claim.find(query)
      .populate('item')
      .populate('claimant', 'name email studentId phone department')
      .populate('reviewedBy', 'name email')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: claims.length,
      claims
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Initialize first admin account securely
// @route   POST /api/admin/initialize
// @access  Public (Protected by Admin Initialization Secret; disabled once an admin exists)
const initializeFirstAdmin = async (req, res, next) => {
  try {
    const { adminSecret, name, email, studentId, phone, password } = req.body;

    const expectedSecret = process.env.ADMIN_INIT_SECRET;
    if (!expectedSecret || !expectedSecret.trim()) {
      return res.status(503).json({
        success: false,
        message: 'Administrator initialization is not configured on this server.'
      });
    }

    if (!adminSecret || adminSecret !== expectedSecret) {
      return res.status(403).json({
        success: false,
        message: 'Invalid administrator initialization key.'
      });
    }

    // Disallow once an admin account already exists
    const existingAdminAccount = await User.exists({ role: 'admin' });
    if (existingAdminAccount) {
      return res.status(403).json({
        success: false,
        message: 'An administrator account already exists. Initialization is disabled.'
      });
    }

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required to initialize the administrator account.'
      });
    }

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      existingUser.role = 'admin';
      await existingUser.save();
      return res.json({
        success: true,
        message: 'Existing user was successfully promoted to Administrator.',
        user: { email: existingUser.email, role: existingUser.role }
      });
    }

    const newAdmin = await User.create({
      name: name || 'Sai University Admin',
      email: email.toLowerCase(),
      studentId: studentId ? studentId.toUpperCase() : 'ADMIN001',
      phone: phone || '+91 98765 43210',
      password,
      role: 'admin',
      department: 'Campus Administration & Student Affairs'
    });

    res.status(201).json({
      success: true,
      message: 'First Administrator account initialized successfully!',
      user: {
        id: newAdmin._id,
        name: newAdmin.name,
        email: newAdmin.email,
        role: newAdmin.role
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAdminDashboardStats,
  getAllUsers,
  updateUserRole,
  getAdminItems,
  getAdminClaims,
  initializeFirstAdmin
};

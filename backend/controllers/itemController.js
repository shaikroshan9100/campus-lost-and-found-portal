const path = require('path');
const fs = require('fs');
const Item = require('../models/Item');
const Claim = require('../models/Claim');
const { findSimilarItems } = require('../utils/duplicateChecker');
const { escapeRegex } = require('../utils/security');

const UPLOADS_DIR = path.resolve(__dirname, '../uploads');

// Safely delete an uploaded file only if it resides strictly inside backend/uploads
function safelyDeleteUploadedImage(imagePath) {
  if (!imagePath || typeof imagePath !== 'string' || !imagePath.startsWith('/uploads/')) {
    return;
  }
  const filename = path.basename(imagePath);
  if (!filename || filename === '.gitkeep' || imagePath !== `/uploads/${filename}`) {
    return;
  }
  const resolvedPath = path.resolve(UPLOADS_DIR, filename);
  if (!resolvedPath.startsWith(UPLOADS_DIR + path.sep)) {
    return;
  }
  try {
    if (fs.existsSync(resolvedPath) && fs.statSync(resolvedPath).isFile()) {
      fs.unlinkSync(resolvedPath);
    }
  } catch (err) {
    console.warn(`[Uploads Cleanup] Failed to remove ${filename}:`, err.message);
  }
}

// Strip sensitive contactInfo and reporter PII unless requester is owner, admin, or approved claimant
function sanitizeItemForUser(itemDoc, reqUser, isApprovedClaimant = false) {
  const item = typeof itemDoc.toObject === 'function' ? itemDoc.toObject() : { ...itemDoc };
  const reporterId = item.reportedBy?._id
    ? item.reportedBy._id.toString()
    : item.reportedBy
    ? item.reportedBy.toString()
    : null;

  const isOwner = Boolean(reqUser && reporterId && reporterId === reqUser.id);
  const isAdmin = Boolean(reqUser && reqUser.role === 'admin');

  if (isOwner || isAdmin || isApprovedClaimant) {
    return item;
  }

  delete item.contactInfo;
  if (item.reportedBy && typeof item.reportedBy === 'object') {
    item.reportedBy = {
      _id: item.reportedBy._id,
      name: item.reportedBy.name
    };
  }
  if (item.resolvedBy && typeof item.resolvedBy === 'object') {
    item.resolvedBy = {
      _id: item.resolvedBy._id,
      name: item.resolvedBy.name
    };
  }
  return item;
}

// @desc    Create a new lost or found item report
// @route   POST /api/items
// @access  Private
const createItem = async (req, res, next) => {
  try {
    const {
      title,
      type,
      category,
      description,
      location,
      locationDetails,
      date,
      contactInfo
    } = req.body;

    if (!title || !type || !category || !description || !location || !contactInfo) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required item fields.'
      });
    }

    if (!['lost', 'found'].includes(type)) {
      return res.status(400).json({
        success: false,
        message: "Type must be either 'lost' or 'found'."
      });
    }

    let imagePath = '';
    if (req.file) {
      // Store relative path to serve from static middleware
      imagePath = `/uploads/${req.file.filename}`;
    }

    const item = await Item.create({
      title,
      type,
      category,
      description,
      location,
      locationDetails: locationDetails || '',
      date: date || new Date(),
      image: imagePath,
      contactInfo,
      reportedBy: req.user.id
    });

    // Check for similar / duplicate items (Feature A)
    const potentialDuplicates = await findSimilarItems({
      title,
      category,
      location,
      type,
      excludeId: item._id
    });

    res.status(201).json({
      success: true,
      message: `${type.toUpperCase()} item reported successfully!`,
      item,
      potentialDuplicates
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all items with search, filters, and sorting
// @route   GET /api/items
// @access  Public
const getItems = async (req, res, next) => {
  try {
    const {
      search,
      category,
      location,
      type,
      status,
      sort,
      page = 1,
      limit = 12
    } = req.query;

    const query = {};

    // Search filter (keyword in title or description)
    if (search && search.trim() !== '') {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      query.$or = [
        { title: regex },
        { description: regex },
        { locationDetails: regex }
      ];
    }

    // Category filter
    if (category && category !== 'All') {
      query.category = category;
    }

    // Campus location filter (Feature B)
    if (location && location !== 'All') {
      query.location = location;
    }

    // Type filter (lost / found)
    if (type && ['lost', 'found'].includes(type)) {
      query.type = type;
    }

    // Status filter (active, claimed, resolved)
    if (status && status !== 'All') {
      query.status = status;
    } else if (!status) {
      // Default to showing all or active depending on context; let's show all statuses
    }

    // Sorting
    let sortOption = { createdAt: -1 }; // default newest
    if (sort === 'oldest') {
      sortOption = { createdAt: 1 };
    } else if (sort === 'date_desc') {
      sortOption = { date: -1 };
    } else if (sort === 'date_asc') {
      sortOption = { date: 1 };
    }

    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 12;
    const skip = (pageNum - 1) * limitNum;

    const total = await Item.countDocuments(query);
    const items = await Item.find(query)
      .populate('reportedBy', 'name email studentId')
      .sort(sortOption)
      .skip(skip)
      .limit(limitNum)
      .lean();

    // Sanitize sensitive contact info and reporter PII for unauthorized viewers
    const sanitizedItems = items.map((item) => sanitizeItemForUser(item, req.user));

    res.json({
      success: true,
      count: items.length,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
      items: sanitizedItems
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single item details
// @route   GET /api/items/:id
// @access  Public (sensitive contact details restricted to authorized users)
const getItemById = async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.id)
      .populate('reportedBy', 'name email studentId phone department')
      .populate('resolvedBy', 'name email');

    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Item not found.'
      });
    }

    let isApprovedClaimant = false;
    if (req.user) {
      const reporterId = item.reportedBy?._id
        ? item.reportedBy._id.toString()
        : item.reportedBy?.toString();
      if (reporterId !== req.user.id && req.user.role !== 'admin') {
        isApprovedClaimant = Boolean(
          await Claim.exists({ item: item._id, claimant: req.user.id, status: 'approved' })
        );
      }
    }

    const sanitizedItem = sanitizeItemForUser(item, req.user, isApprovedClaimant);

    // Find similar matches for this item to show suggestions on details page
    const potentialDuplicates = await findSimilarItems({
      title: item.title,
      category: item.category,
      location: item.location,
      type: item.type,
      excludeId: item._id
    });

    res.json({
      success: true,
      item: sanitizedItem,
      potentialDuplicates
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update item
// @route   PUT /api/items/:id
// @access  Private (Owner or Admin)
const updateItem = async (req, res, next) => {
  try {
    let item = await Item.findById(req.params.id);

    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Item not found.'
      });
    }

    // Check ownership or admin
    const isOwner = item.reportedBy.toString() === req.user.id;
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You are not authorized to update this item.'
      });
    }

    const {
      title,
      category,
      description,
      location,
      locationDetails,
      date,
      contactInfo,
      status
    } = req.body;

    if (title) item.title = title;
    if (category) item.category = category;
    if (description) item.description = description;
    if (location) item.location = location;
    if (locationDetails !== undefined) item.locationDetails = locationDetails;
    if (date) item.date = date;
    if (contactInfo) item.contactInfo = contactInfo;
    if (status && ['active', 'claimed', 'resolved'].includes(status)) {
      item.status = status;
      if (status === 'resolved') {
        item.resolvedBy = req.user.id;
        item.resolvedAt = new Date();
      }
    }

    const previousImage = item.image;
    if (req.file) {
      item.image = `/uploads/${req.file.filename}`;
    }

    await item.save();

    if (req.file && previousImage && previousImage !== item.image) {
      safelyDeleteUploadedImage(previousImage);
    }

    res.json({
      success: true,
      message: 'Item updated successfully!',
      item
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete item
// @route   DELETE /api/items/:id
// @access  Private (Owner or Admin)
const deleteItem = async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.id);

    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Item not found.'
      });
    }

    // Check ownership or admin
    const isOwner = item.reportedBy.toString() === req.user.id;
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You are not authorized to delete this item.'
      });
    }

    await Claim.deleteMany({ item: item._id });
    safelyDeleteUploadedImage(item.image);
    await item.deleteOne();

    res.json({
      success: true,
      message: 'Item listing and associated claims deleted successfully.'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Check duplicates (live API for frontend duplicate alert)
// @route   POST /api/items/check-duplicates
// @access  Public
const checkDuplicatesApi = async (req, res, next) => {
  try {
    const { title, category, location, type } = req.body;

    if (!title) {
      return res.json({ success: true, duplicates: [] });
    }

    const duplicates = await findSimilarItems({
      title,
      category,
      location,
      type
    });

    res.json({
      success: true,
      duplicates
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get items reported by current user
// @route   GET /api/items/user/my-items
// @access  Private
const getMyItems = async (req, res, next) => {
  try {
    const items = await Item.find({ reportedBy: req.user.id })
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

// @desc    Get portal overall statistics
// @route   GET /api/items/portal-stats
// @access  Public
const getPortalStats = async (req, res, next) => {
  try {
    const [totalLost, totalFound, totalResolved, totalActive] = await Promise.all([
      Item.countDocuments({ type: 'lost' }),
      Item.countDocuments({ type: 'found' }),
      Item.countDocuments({ status: 'resolved' }),
      Item.countDocuments({ status: 'active' })
    ]);

    // Categories breakdown
    const categoryStats = await Item.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } }
    ]);

    // Location breakdown
    const locationStats = await Item.aggregate([
      { $group: { _id: '$location', count: { $sum: 1 } } }
    ]);

    res.json({
      success: true,
      stats: {
        totalItems: totalLost + totalFound,
        totalLost,
        totalFound,
        totalResolved,
        totalActive,
        categoryStats,
        locationStats
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createItem,
  getItems,
  getItemById,
  updateItem,
  deleteItem,
  checkDuplicatesApi,
  getMyItems,
  getPortalStats
};

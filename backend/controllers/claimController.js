const Claim = require('../models/Claim');
const Item = require('../models/Item');

// @desc    Submit a claim for an item
// @route   POST /api/claims
// @access  Private
const createClaim = async (req, res, next) => {
  try {
    const { itemId, proofDescription, identifyingMarks, contactPhone } = req.body;

    if (!itemId || !proofDescription || !contactPhone) {
      return res.status(400).json({
        success: false,
        message: 'Please provide itemId, proof of ownership description, and contact phone.'
      });
    }

    const item = await Item.findById(itemId);
    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'The item you are attempting to claim does not exist.'
      });
    }

    // Prevent claiming items that are already claimed, resolved, or inactive
    if (item.status !== 'active') {
      return res.status(400).json({
        success: false,
        message: `This item is currently '${item.status}' and is no longer available to claim.`
      });
    }

    // Prevent reporting user from claiming their own item
    if (item.reportedBy.toString() === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'You cannot submit a claim for an item that you reported yourself.'
      });
    }

    // Check if user already submitted a pending claim for this item
    const existingClaim = await Claim.findOne({
      item: itemId,
      claimant: req.user.id,
      status: 'pending'
    });

    if (existingClaim) {
      return res.status(400).json({
        success: false,
        message: 'You already have a pending claim for this item. Please await review.'
      });
    }

    const claim = await Claim.create({
      item: itemId,
      claimant: req.user.id,
      proofDescription,
      identifyingMarks: identifyingMarks || '',
      contactPhone
    });

    const populatedClaim = await Claim.findById(claim._id)
      .populate('item', 'title category location type status image')
      .populate('claimant', 'name email studentId phone');

    res.status(201).json({
      success: true,
      message: 'Claim submitted successfully! The item reporter and campus administrators have been notified.',
      claim: populatedClaim
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get claims (Admin gets all, User gets claims for their items or submitted claims)
// @route   GET /api/claims
// @access  Private
const getClaims = async (req, res, next) => {
  try {
    let query = {};

    if (req.user.role === 'admin') {
      // Admin can filter by status or view all
      if (req.query.status) {
        query.status = req.query.status;
      }
    } else {
      // For student: claims they made OR claims on items they reported
      const userItems = await Item.find({ reportedBy: req.user.id }).select('_id');
      const userItemIds = userItems.map((i) => i._id);

      query = {
        $or: [
          { claimant: req.user.id },
          { item: { $in: userItemIds } }
        ]
      };
    }

    const claims = await Claim.find(query)
      .populate('item', 'title category location type status image reportedBy')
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

// @desc    Get single claim by ID
// @route   GET /api/claims/:id
// @access  Private
const getClaimById = async (req, res, next) => {
  try {
    const claim = await Claim.findById(req.params.id)
      .populate({
        path: 'item',
        populate: { path: 'reportedBy', select: 'name email phone studentId' }
      })
      .populate('claimant', 'name email studentId phone department')
      .populate('reviewedBy', 'name email');

    if (!claim) {
      return res.status(404).json({
        success: false,
        message: 'Claim not found.'
      });
    }

    // Access check: only claimant, item reporter, or admin can view
    const isClaimant = Boolean(claim.claimant && claim.claimant._id.toString() === req.user.id);
    const isReporter = Boolean(
      claim.item && claim.item.reportedBy && claim.item.reportedBy._id.toString() === req.user.id
    );
    const isAdmin = req.user.role === 'admin';

    if (!isClaimant && !isReporter && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You are not authorized to view this claim.'
      });
    }

    res.json({
      success: true,
      claim
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update claim status (Approve / Reject)
// @route   PUT /api/claims/:id/status
// @access  Private (Item Owner or Admin)
const updateClaimStatus = async (req, res, next) => {
  try {
    const { status, reviewNotes } = req.body;

    if (!['approved', 'rejected', 'pending'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be 'approved', 'rejected', or 'pending'."
      });
    }

    const claim = await Claim.findById(req.params.id).populate('item');
    if (!claim) {
      return res.status(404).json({
        success: false,
        message: 'Claim not found.'
      });
    }

    if (!claim.item) {
      return res.status(404).json({
        success: false,
        message: 'Associated item has been deleted and can no longer be reviewed.'
      });
    }

    const item = await Item.findById(claim.item._id);
    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Associated item not found.'
      });
    }

    // Authorization: Only the item reporter OR an admin can approve/reject claims
    const isReporter = item.reportedBy.toString() === req.user.id;
    const isAdmin = req.user.role === 'admin';

    if (!isReporter && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: Only the item reporter or an authorized administrator can review claims.'
      });
    }

    claim.status = status;
    claim.reviewNotes = reviewNotes || '';
    claim.reviewedBy = req.user.id;
    claim.reviewedAt = new Date();
    await claim.save();

    // If claim is approved, update item status to 'claimed' or 'resolved'
    if (status === 'approved') {
      item.status = 'claimed';
      item.resolvedBy = req.user.id;
      item.resolvedAt = new Date();
      await item.save();

      // Automatically reject any other pending claims on this item
      await Claim.updateMany(
        { item: item._id, _id: { $ne: claim._id }, status: 'pending' },
        {
          status: 'rejected',
          reviewNotes: 'Another verified claim was approved for this item.',
          reviewedBy: req.user.id,
          reviewedAt: new Date()
        }
      );
    } else if (status === 'rejected' && item.status === 'claimed') {
      // If previously claimed item has its claim rejected, revert back to active if no other approved claims
      const approvedCount = await Claim.countDocuments({ item: item._id, status: 'approved' });
      if (approvedCount === 0) {
        item.status = 'active';
        await item.save();
      }
    }

    res.json({
      success: true,
      message: `Claim has been successfully ${status}.`,
      claim
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get user's submitted claims
// @route   GET /api/claims/my/submitted
// @access  Private
const getMySubmittedClaims = async (req, res, next) => {
  try {
    const claims = await Claim.find({ claimant: req.user.id })
      .populate('item', 'title category location type status image')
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

module.exports = {
  createClaim,
  getClaims,
  getClaimById,
  updateClaimStatus,
  getMySubmittedClaims
};

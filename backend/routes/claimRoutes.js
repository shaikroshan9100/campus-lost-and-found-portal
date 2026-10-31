const express = require('express');
const router = express.Router();
const {
  createClaim,
  getClaims,
  getClaimById,
  updateClaimStatus,
  getMySubmittedClaims
} = require('../controllers/claimController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect); // All claim routes require authentication

router.post('/', createClaim);
router.get('/', getClaims);
router.get('/my/submitted', getMySubmittedClaims);
router.get('/:id', getClaimById);
router.put('/:id/status', updateClaimStatus);

module.exports = router;

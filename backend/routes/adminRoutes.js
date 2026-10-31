const express = require('express');
const router = express.Router();
const {
  getAdminDashboardStats,
  getAllUsers,
  updateUserRole,
  getAdminItems,
  getAdminClaims,
  initializeFirstAdmin
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/authMiddleware');

// Secure initialization route
router.post('/initialize', initializeFirstAdmin);

// All subsequent admin routes require 'admin' role
router.use(protect, authorize('admin'));

router.get('/dashboard', getAdminDashboardStats);
router.get('/users', getAllUsers);
router.put('/users/:id/role', updateUserRole);
router.get('/items', getAdminItems);
router.get('/claims', getAdminClaims);

module.exports = router;

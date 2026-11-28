const express = require('express');
const router = express.Router();
const {
  createItem,
  getItems,
  getItemById,
  updateItem,
  deleteItem,
  checkDuplicatesApi,
  getMyItems,
  getPortalStats
} = require('../controllers/itemController');
const { protect, optionalAuth } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

// Public statistical & duplicate check routes
router.get('/portal-stats', getPortalStats);
router.post('/check-duplicates', optionalAuth, checkDuplicatesApi);

// Items listing and creation
router.get('/', optionalAuth, getItems);
router.post('/', protect, upload.single('image'), createItem);

// User's own items
router.get('/user/my-items', protect, getMyItems);

// Single item operations
router.get('/:id', optionalAuth, getItemById);
router.put('/:id', protect, upload.single('image'), updateItem);
router.delete('/:id', protect, deleteItem);

module.exports = router;

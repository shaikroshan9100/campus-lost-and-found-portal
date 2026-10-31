const express = require('express');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config({ path: path.join(__dirname, '../.env') });

const { connectDB } = require('./config/db');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');
const { apiLimiter } = require('./middleware/rateLimiter');

// Import routes
const authRoutes = require('./routes/authRoutes');
const itemRoutes = require('./routes/itemRoutes');
const claimRoutes = require('./routes/claimRoutes');
const adminRoutes = require('./routes/adminRoutes');

const User = require('./models/User');
const { seedData } = require('./seed/seed');

const app = express();

// Database Connection & Auto Seed
connectDB().then(async () => {
  try {
    const userCount = await User.countDocuments();
    if (userCount === 0) {
      console.log('[Database] Empty database detected. Auto-seeding initial records...');
      await seedData(true);
    }
  } catch (err) {
    console.warn('[Database] Auto-seed check error:', err.message);
  }
});

// Security & Parsing Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Apply rate limiter to all API requests
app.use('/api', apiLimiter);

// Serve static uploaded files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Serve frontend static files
const frontendPath = path.join(__dirname, '../frontend');
app.use(express.static(frontendPath));

// API Health Check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    portal: 'Campus Lost and Found Portal',
    institution: 'Sai University, Chennai',
    department: 'School of Computing and Data Science',
    academicYear: '2026-2027',
    timestamp: new Date().toISOString()
  });
});

// REST API Endpoints
app.use('/api/auth', authRoutes);
app.use('/api/items', itemRoutes);
app.use('/api/claims', claimRoutes);
app.use('/api/admin', adminRoutes);

// Fallback route for frontend HTML navigation
app.get('*', (req, res, next) => {
  // If the request starts with /api or /uploads, pass to next middleware (404 handler)
  if (req.url.startsWith('/api') || req.url.startsWith('/uploads')) {
    return next();
  }
  // Otherwise serve corresponding HTML file or index.html
  const requestedFile = path.join(frontendPath, req.url.endsWith('.html') ? req.url : `${req.url}.html`);
  const fs = require('fs');
  if (fs.existsSync(requestedFile) && fs.statSync(requestedFile).isFile()) {
    return res.sendFile(requestedFile);
  }
  res.sendFile(path.join(frontendPath, 'index.html'));
});

// Centralized Error Handling Middlewares
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  console.log(`====================================================`);
  console.log(`  Sai University Campus Lost and Found Portal Server`);
  console.log(`  Running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
  console.log(`  Frontend: http://localhost:${PORT}`);
  console.log(`  API Base: http://localhost:${PORT}/api`);
  console.log(`====================================================`);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  console.error(`[Unhandled Rejection] Error: ${err.message}`);
});

module.exports = app;

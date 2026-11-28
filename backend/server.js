const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config({ path: path.join(__dirname, '../.env') });

const { connectDB } = require('./config/db');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');
const { apiLimiter } = require('./middleware/rateLimiter');
const { getJwtSecret } = require('./utils/security');

// Import routes
const authRoutes = require('./routes/authRoutes');
const itemRoutes = require('./routes/itemRoutes');
const claimRoutes = require('./routes/claimRoutes');
const adminRoutes = require('./routes/adminRoutes');

const User = require('./models/User');
const { seedData } = require('./seed/seed');

const app = express();
const PORT = process.env.PORT || 5000;

// Fail early if critical secrets are missing
try {
  getJwtSecret();
} catch (err) {
  console.error(`[Startup Error] ${err.message}`);
  process.exit(1);
}

// Configure CORS to allow only configured frontend origins
const configuredOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

const defaultLocalOrigins = [`http://localhost:${PORT}`, `http://127.0.0.1:${PORT}`];
const allowedOrigins = configuredOrigins.length > 0 ? configuredOrigins : defaultLocalOrigins;

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow same-origin / non-browser requests without Origin header
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true
  })
);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Apply rate limiter to all API requests
app.use('/api', apiLimiter);

// Serve static uploaded files
const uploadsPath = path.join(__dirname, 'uploads');
app.use('/uploads', express.static(uploadsPath));
app.use('/api/uploads', express.static(uploadsPath));

// Serve frontend static files
const frontendPath = path.resolve(__dirname, '../frontend');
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

// Fallback route for frontend HTML navigation with proper 404 for unknown paths
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
    return next();
  }

  const cleanPath = req.path === '/' ? 'index.html' : req.path.replace(/^\/+/, '');
  const candidate = cleanPath.endsWith('.html') ? cleanPath : `${cleanPath}.html`;
  const requestedFile = path.resolve(frontendPath, candidate);

  if (
    requestedFile.startsWith(frontendPath + path.sep) &&
    fs.existsSync(requestedFile) &&
    fs.statSync(requestedFile).isFile()
  ) {
    return res.sendFile(requestedFile);
  }

  return next();
});

// Centralized Error Handling Middlewares
app.use(notFound);
app.use(errorHandler);

// Connect to MongoDB before listening so requests never race DB initialization
async function startServer() {
  try {
    await connectDB();
    const userCount = await User.countDocuments();
    if (userCount === 0) {
      console.log('[Database] Empty database detected. Auto-seeding initial records...');
      await seedData(true);
    }

    app.listen(PORT, () => {
      console.log(`====================================================`);
      console.log(`  Sai University Campus Lost and Found Portal Server`);
      console.log(`  Running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
      console.log(`  Frontend: http://localhost:${PORT}`);
      console.log(`  API Base: http://localhost:${PORT}/api`);
      console.log(`====================================================`);
    });
  } catch (err) {
    console.error(`[Startup Critical] Failed to connect to MongoDB: ${err.message}`);
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  console.error(`[Unhandled Rejection] Error: ${err.message}`);
});

module.exports = app;

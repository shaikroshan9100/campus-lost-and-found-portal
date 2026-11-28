const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');

let memoryServer = null;

const getPersistentDbPath = () => {
  const dbDir = path.join(__dirname, '../data/db');
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }
  return dbDir;
};

const connectDB = async () => {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/campus_lost_and_found';
  const useMemory = process.env.USE_MEMORY_DB;

  if (useMemory === 'true') {
    try {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      const dbPath = getPersistentDbPath();
      memoryServer = await MongoMemoryServer.create({
        instance: {
          dbPath,
          storageEngine: 'wiredTiger'
        }
      });
      const memUri = memoryServer.getUri();
      const conn = await mongoose.connect(memUri);
      console.log(`[Database] Connected to Embedded MongoDB with persistent disk storage: ${conn.connection.host}`);
      return conn;
    } catch (memErr) {
      console.error(`[Database Error] Failed to initialize Embedded MongoDB: ${memErr.message}`);
    }
  }

  try {
    // Attempt connecting to the configured MongoDB URI (e.g. MongoDB Atlas or local MongoDB)
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 3000
    });
    console.log(`[Database] MongoDB Connected successfully to: ${conn.connection.host}`);
    return conn;
  } catch (err) {
    console.warn(`[Database Warning] Could not connect to primary MongoDB (${uri}): ${err.message}`);
    
    // Auto fallback to embedded server with persistent disk storage so data persists across restarts
    if (useMemory === 'auto' || !process.env.USE_MEMORY_DB) {
      try {
        console.log('[Database] Initializing fallback embedded MongoDB server with persistent disk storage...');
        const { MongoMemoryServer } = require('mongodb-memory-server');
        const dbPath = getPersistentDbPath();
        memoryServer = await MongoMemoryServer.create({
          instance: {
            dbPath,
            storageEngine: 'wiredTiger'
          }
        });
        const memUri = memoryServer.getUri();
        const conn = await mongoose.connect(memUri);
        console.log(`[Database] Fallback embedded MongoDB running with persistent disk storage at: ${memUri}`);
        return conn;
      } catch (fallbackErr) {
        console.error(`[Database Critical] Failed to start fallback MongoDB: ${fallbackErr.message}`);
        throw fallbackErr;
      }
    } else {
      throw err;
    }
  }
};

const disconnectDB = async () => {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
  }
};

module.exports = { connectDB, disconnectDB };

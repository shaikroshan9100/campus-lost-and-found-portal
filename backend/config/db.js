const mongoose = require('mongoose');

let memoryServer = null;

const connectDB = async () => {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/campus_lost_and_found';
  const useMemory = process.env.USE_MEMORY_DB;

  if (useMemory === 'true') {
    try {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      memoryServer = await MongoMemoryServer.create();
      const memUri = memoryServer.getUri();
      const conn = await mongoose.connect(memUri);
      console.log(`[Database] Connected to Embedded In-Memory MongoDB: ${conn.connection.host}`);
      return conn;
    } catch (memErr) {
      console.error(`[Database Error] Failed to initialize In-Memory MongoDB: ${memErr.message}`);
    }
  }

  try {
    // Attempt connecting to the configured MongoDB URI
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 3000
    });
    console.log(`[Database] MongoDB Connected successfully to: ${conn.connection.host}`);
    return conn;
  } catch (err) {
    console.warn(`[Database Warning] Could not connect to primary MongoDB (${uri}): ${err.message}`);
    
    // Auto fallback to embedded memory server so the application always works
    if (useMemory === 'auto' || !process.env.USE_MEMORY_DB) {
      try {
        console.log('[Database] Initializing fallback embedded MongoDB server...');
        const { MongoMemoryServer } = require('mongodb-memory-server');
        memoryServer = await MongoMemoryServer.create();
        const memUri = memoryServer.getUri();
        const conn = await mongoose.connect(memUri);
        console.log(`[Database] Fallback embedded MongoDB running at: ${memUri}`);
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

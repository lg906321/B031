require('dotenv').config();
const express = require('express');
const cors = require('cors');
const db = require('./config/database');
const redisClient = require('./config/redis');
const itemRoutes = require('./routes/items');
const inventoryRoutes = require('./routes/inventory');
const purchaseLogService = require('./services/purchaseLogService');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.use('/api/items', itemRoutes);
app.use('/api/inventory', inventoryRoutes);

app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    logService: purchaseLogService.getStats()
  });
});

const startServer = async () => {
  try {
    await db.testConnection();
    await redisClient.connect();
    console.log('Connected to MySQL and Redis');
    
    purchaseLogService.start();
    
    const server = app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
    
    const gracefulShutdown = async (signal) => {
      console.log(`\n[Graceful Shutdown] Received ${signal}, shutting down gracefully...`);
      
      server.close(async () => {
        console.log('[Graceful Shutdown] HTTP server closed');
        
        try {
          await purchaseLogService.stop();
          await redisClient.client.quit();
          console.log('[Graceful Shutdown] Purchase log service and Redis closed');
        } catch (err) {
          console.error('[Graceful Shutdown] Error during cleanup:', err);
        }
        
        process.exit(0);
      });
      
      setTimeout(() => {
        console.error('[Graceful Shutdown] Force shutdown after timeout');
        process.exit(1);
      }, 10000);
    };
    
    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));
    process.on('uncaughtException', async (err) => {
      console.error('[Uncaught Exception]', err);
      try {
        await purchaseLogService.stop();
      } finally {
        process.exit(1);
      }
    });
    process.on('unhandledRejection', async (reason, promise) => {
      console.error('[Unhandled Rejection]', reason);
    });
    
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();

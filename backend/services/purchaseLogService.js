const db = require('../config/database');

const QUEUE_FLUSH_INTERVAL = process.env.LOG_FLUSH_INTERVAL 
  ? parseInt(process.env.LOG_FLUSH_INTERVAL) 
  : 5000;

const BATCH_SIZE = process.env.LOG_BATCH_SIZE 
  ? parseInt(process.env.LOG_BATCH_SIZE) 
  : 100;

const MAX_QUEUE_SIZE = process.env.LOG_MAX_QUEUE_SIZE 
  ? parseInt(process.env.LOG_MAX_QUEUE_SIZE) 
  : 10000;

class PurchaseLogService {
  constructor() {
    this.queue = [];
    this.flushTimer = null;
    this.isRunning = false;
    this.stats = {
      totalQueued: 0,
      totalFlushed: 0,
      totalFailed: 0,
      lastFlushTime: null
    };
  }

  start() {
    if (this.isRunning) return;
    
    this.isRunning = true;
    this.flushTimer = setInterval(() => {
      this.flush().catch(err => {
        console.error('[PurchaseLogService] Auto flush error:', err);
      });
    }, QUEUE_FLUSH_INTERVAL);
    
    console.log(`[PurchaseLogService] Started (interval=${QUEUE_FLUSH_INTERVAL}ms, batch=${BATCH_SIZE})`);
  }

  async stop() {
    if (!this.isRunning) return;
    
    this.isRunning = false;
    if (this.flushTimer) {
      clearInterval(this.flushTimer);
      this.flushTimer = null;
    }
    
    if (this.queue.length > 0) {
      console.log(`[PurchaseLogService] Flushing remaining ${this.queue.length} logs on shutdown...`);
      await this.flush(true);
    }
    
    console.log('[PurchaseLogService] Stopped');
  }

  queueLog(logEntry) {
    if (!this.isRunning) {
      this.start();
    }
    
    if (this.queue.length >= MAX_QUEUE_SIZE) {
      console.warn(`[PurchaseLogService] Queue overflow (${this.queue.length}/${MAX_QUEUE_SIZE}), dropping oldest log`);
      this.queue.shift();
    }
    
    this.queue.push({
      ...logEntry,
      queuedAt: Date.now()
    });
    
    this.stats.totalQueued++;
    
    if (this.queue.length >= BATCH_SIZE) {
      setImmediate(() => {
        this.flush().catch(err => {
          console.error('[PurchaseLogService] Batch threshold flush error:', err);
        });
      });
    }
    
    return this.stats.totalQueued;
  }

  async flush(force = false) {
    if (this.queue.length === 0) {
      return { flushed: 0 };
    }
    
    const batch = force 
      ? this.queue.splice(0, this.queue.length)
      : this.queue.splice(0, BATCH_SIZE);
    
    if (batch.length === 0) {
      return { flushed: 0 };
    }
    
    try {
      const values = batch.map(log => [
        log.playerId,
        log.itemId,
        log.itemName,
        log.quantity,
        log.unitPrice,
        log.totalPrice,
        log.status || 'completed'
      ]);
      
      const placeholders = values.map(() => '(?, ?, ?, ?, ?, ?, ?)').join(', ');
      
      await db.execute(
        `INSERT INTO purchase_logs 
         (player_id, item_id, item_name, quantity, unit_price, total_price, status) 
         VALUES ${placeholders}`,
        values.flat()
      );
      
      this.stats.totalFlushed += batch.length;
      this.stats.lastFlushTime = Date.now();
      
      if (batch.length > 0) {
        console.log(`[PurchaseLogService] Flushed ${batch.length} logs (total: ${this.stats.totalFlushed})`);
      }
      
      return { flushed: batch.length };
    } catch (error) {
      this.stats.totalFailed += batch.length;
      console.error(`[PurchaseLogService] Failed to flush ${batch.length} logs:`, error.message);
      
      this.queue.unshift(...batch);
      
      return { flushed: 0, error: error.message };
    }
  }

  getStats() {
    return {
      ...this.stats,
      currentQueueSize: this.queue.length,
      isRunning: this.isRunning
    };
  }

  getQueueSize() {
    return this.queue.length;
  }
}

const purchaseLogService = new PurchaseLogService();

module.exports = purchaseLogService;

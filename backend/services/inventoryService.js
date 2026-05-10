const db = require('../config/database');
const redisClient = require('../config/redis');
const purchaseLogService = require('./purchaseLogService');

const getPlayerInventory = async (playerId) => {
  let inventory = await redisClient.getInventory(playerId);
  
  if (inventory) {
    return { items: inventory, cached: true };
  }
  
  const rows = await db.execute(`
    SELECT pi.item_id, pi.quantity, i.name, i.description, i.icon_url, i.type, i.price
    FROM player_inventory pi
    JOIN items i ON pi.item_id = i.id
    WHERE pi.player_id = ? AND pi.quantity > 0
    ORDER BY i.id
  `, [playerId]);
  
  inventory = rows.map(row => ({
    itemId: row.item_id,
    name: row.name,
    description: row.description,
    iconUrl: row.icon_url,
    type: row.type,
    price: row.price,
    quantity: row.quantity
  }));
  
  await redisClient.setInventory(playerId, inventory);
  
  return { items: inventory, cached: false };
};

const purchaseItem = async (playerId, itemId, quantity) => {
  const item = await db.execute(
    'SELECT id, name, price FROM items WHERE id = ? AND is_active = 1',
    [itemId]
  );
  
  if (!item[0]) {
    return { success: false, error: 'Item not found' };
  }
  
  const itemData = item[0];
  const unitPrice = parseFloat(itemData.price);
  const totalPrice = unitPrice * quantity;
  
  await db.execute(`
    INSERT INTO player_inventory (player_id, item_id, quantity)
    VALUES (?, ?, ?)
    ON DUPLICATE KEY UPDATE quantity = quantity + VALUES(quantity)
  `, [playerId, itemId, quantity]);
  
  await redisClient.invalidateInventory(playerId);
  
  setImmediate(() => {
    purchaseLogService.queueLog({
      playerId,
      itemId: itemData.id,
      itemName: itemData.name,
      quantity,
      unitPrice,
      totalPrice,
      status: 'completed'
    });
  });
  
  return {
    success: true,
    message: `Purchased ${quantity} of ${itemData.name}`
  };
};

const useItem = async (playerId, itemId, quantity) => {
  const result = await db.executeWithAffectedRows(`
    UPDATE player_inventory 
    SET quantity = quantity - ?
    WHERE player_id = ? AND item_id = ? AND quantity >= ?
  `, [quantity, playerId, itemId, quantity]);
  
  if (result.affectedRows === 0) {
    return { success: false, error: 'Not enough items in inventory' };
  }
  
  await redisClient.invalidateInventory(playerId);
  
  return {
    success: true,
    message: `Used ${quantity} item(s)`
  };
};

module.exports = {
  getPlayerInventory,
  purchaseItem,
  useItem
};

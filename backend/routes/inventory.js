const express = require('express');
const router = express.Router();
const inventoryService = require('../services/inventoryService');

router.get('/:playerId', async (req, res) => {
  try {
    const inventory = await inventoryService.getPlayerInventory(req.params.playerId);
    res.json(inventory);
  } catch (error) {
    console.error('Error fetching inventory:', error);
    res.status(500).json({ error: 'Failed to fetch inventory' });
  }
});

router.post('/:playerId/purchase', async (req, res) => {
  try {
    const { itemId, quantity = 1 } = req.body;
    if (!itemId) {
      return res.status(400).json({ error: 'Item ID is required' });
    }
    
    const result = await inventoryService.purchaseItem(
      req.params.playerId,
      itemId,
      quantity
    );
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    console.error('Error purchasing item:', error);
    res.status(500).json({ error: 'Failed to purchase item' });
  }
});

router.post('/:playerId/use', async (req, res) => {
  try {
    const { itemId, quantity = 1 } = req.body;
    if (!itemId) {
      return res.status(400).json({ error: 'Item ID is required' });
    }
    
    const result = await inventoryService.useItem(
      req.params.playerId,
      itemId,
      quantity
    );
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    console.error('Error using item:', error);
    res.status(500).json({ error: 'Failed to use item' });
  }
});

module.exports = router;

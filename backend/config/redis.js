const { createClient } = require('redis');

const client = createClient({
  url: `redis://${process.env.REDIS_HOST || 'localhost'}:${process.env.REDIS_PORT || 6379}`
});

client.on('error', (err) => console.log('Redis Client Error', err));

const getInventoryKey = (playerId) => `inventory:${playerId}`;

const getInventory = async (playerId) => {
  const data = await client.get(getInventoryKey(playerId));
  return data ? JSON.parse(data) : null;
};

const setInventory = async (playerId, inventory) => {
  await client.set(getInventoryKey(playerId), JSON.stringify(inventory), {
    EX: 3600
  });
};

const invalidateInventory = async (playerId) => {
  await client.del(getInventoryKey(playerId));
};

const ITEMS_LIST_PREFIX = 'items:list';
const ITEMS_DETAIL_PREFIX = 'items:detail';
const ITEMS_CACHE_TTL = 300;

const getItemsListKey = (page, pageSize) => 
  `${ITEMS_LIST_PREFIX}:${page}:${pageSize}`;

const getItemsDetailKey = (itemId) => 
  `${ITEMS_DETAIL_PREFIX}:${itemId}`;

const getCachedItemsList = async (page, pageSize) => {
  const key = getItemsListKey(page, pageSize);
  const data = await client.get(key);
  return data ? JSON.parse(data) : null;
};

const setCachedItemsList = async (page, pageSize, data) => {
  const key = getItemsListKey(page, pageSize);
  await client.set(key, JSON.stringify(data), {
    EX: ITEMS_CACHE_TTL
  });
};

const getCachedItemDetail = async (itemId) => {
  const key = getItemsDetailKey(itemId);
  const data = await client.get(key);
  return data ? JSON.parse(data) : null;
};

const setCachedItemDetail = async (itemId, data) => {
  const key = getItemsDetailKey(itemId);
  await client.set(key, JSON.stringify(data), {
    EX: ITEMS_CACHE_TTL
  });
};

const invalidateAllItemsCache = async () => {
  const keys = await client.keys(`${ITEMS_LIST_PREFIX}:*`);
  if (keys.length > 0) {
    await client.del(keys);
  }
  const detailKeys = await client.keys(`${ITEMS_DETAIL_PREFIX}:*`);
  if (detailKeys.length > 0) {
    await client.del(detailKeys);
  }
};

module.exports = {
  client,
  getInventoryKey,
  getInventory,
  setInventory,
  invalidateInventory,
  getCachedItemsList,
  setCachedItemsList,
  getCachedItemDetail,
  setCachedItemDetail,
  invalidateAllItemsCache
};

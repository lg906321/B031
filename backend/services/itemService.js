const db = require('../config/database');
const redisClient = require('../config/redis');

const DEFAULT_PAGE_SIZE = 10;
const MAX_PAGE_SIZE = 100;

const getAllItems = async (page = 1, pageSize = DEFAULT_PAGE_SIZE) => {
  const safePage = Math.max(parseInt(page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(pageSize) || DEFAULT_PAGE_SIZE, 1), MAX_PAGE_SIZE);
  const offset = (safePage - 1) * limit;

  const cached = await redisClient.getCachedItemsList(safePage, limit);
  if (cached) {
    return { ...cached, cached: true };
  }

  const [countResult, items] = await Promise.all([
    db.execute('SELECT COUNT(*) as total FROM items WHERE is_active = 1'),
    db.execute(
      'SELECT id, name, description, icon_url, type, price FROM items WHERE is_active = 1 ORDER BY id LIMIT ? OFFSET ?',
      [limit, offset]
    )
  ]);

  const total = countResult[0].total;
  const totalPages = Math.ceil(total / limit);

  const result = {
    items,
    pagination: {
      currentPage: safePage,
      pageSize: limit,
      totalItems: total,
      totalPages,
      hasNext: offset + items.length < total,
      hasPrev: offset > 0
    },
    cached: false
  };

  await redisClient.setCachedItemsList(safePage, limit, result);

  return result;
};

const getItemById = async (id) => {
  const cached = await redisClient.getCachedItemDetail(id);
  if (cached) {
    return { ...cached, cached: true };
  }

  const items = await db.execute(
    'SELECT id, name, description, icon_url, type, price FROM items WHERE id = ? AND is_active = 1',
    [id]
  );
  
  const item = items[0] || null;
  if (item) {
    await redisClient.setCachedItemDetail(id, item);
  }
  
  return item ? { ...item, cached: false } : null;
};

module.exports = {
  getAllItems,
  getItemById
};

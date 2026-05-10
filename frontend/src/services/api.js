const API_BASE_URL = 'http://localhost:3001/api';

const LOCAL_CACHE_TTL = 60000;
const localCache = new Map();

const getCacheKey = (type, ...args) => `${type}:${args.join(':')}`;

const getFromCache = (key) => {
  const entry = localCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.timestamp > LOCAL_CACHE_TTL) {
    localCache.delete(key);
    return null;
  }
  return entry.data;
};

const setToCache = (key, data) => {
  localCache.set(key, {
    data,
    timestamp: Date.now()
  });
};

const clearCache = () => {
  localCache.clear();
};

const request = async (url, options = {}) => {
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
    },
    ...options,
  });
  
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || 'Request failed');
  }
  
  return response.json();
};

export const fetchItems = async (page = 1, pageSize = 10, useCache = true) => {
  const cacheKey = getCacheKey('items', page, pageSize);
  
  if (useCache) {
    const cached = getFromCache(cacheKey);
    if (cached) {
      return { ...cached, localCache: true };
    }
  }
  
  const params = new URLSearchParams({
    page: page.toString(),
    pageSize: pageSize.toString()
  });
  const data = await request(`${API_BASE_URL}/items?${params}`);
  
  setToCache(cacheKey, data);
  
  return { ...data, localCache: false };
};

export const clearItemsCache = clearCache;

export const fetchInventory = (playerId) => {
  return request(`${API_BASE_URL}/inventory/${playerId}`);
};

export const purchaseItem = (playerId, itemId, quantity = 1) => {
  return request(`${API_BASE_URL}/inventory/${playerId}/purchase`, {
    method: 'POST',
    body: JSON.stringify({ itemId, quantity }),
  });
};

export const useItem = (playerId, itemId, quantity = 1) => {
  return request(`${API_BASE_URL}/inventory/${playerId}/use`, {
    method: 'POST',
    body: JSON.stringify({ itemId, quantity }),
  });
};

import React, { useState, useEffect, useCallback } from 'react';
import ItemShop from './components/ItemShop';
import PlayerInventory from './components/PlayerInventory';
import Notification from './components/Notification';
import { fetchItems, fetchInventory, purchaseItem, useItem } from './services/api';

const PAGE_SIZE = 6;

function App() {
  const [playerId, setPlayerId] = useState('player_001');
  const [allItems, setAllItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState({ items: false, inventory: false, loadingMore: false });
  const [notification, setNotification] = useState(null);

  useEffect(() => {
    loadItems(1, true);
  }, []);

  useEffect(() => {
    if (playerId) {
      loadInventory();
    }
  }, [playerId]);

  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const loadItems = async (page = 1, reset = false) => {
    const isInitial = page === 1;
    setLoading(prev => ({ 
      ...prev, 
      items: isInitial,
      loadingMore: !isInitial && !reset 
    }));
    
    try {
      const data = await fetchItems(page, PAGE_SIZE);
      
      if (reset || page === 1) {
        setAllItems(data.items);
      } else {
        setAllItems(prev => [...prev, ...data.items]);
      }
      setPagination(data.pagination);
    } catch (error) {
      showNotification('加载道具商城失败', 'error');
    } finally {
      setLoading(prev => ({ 
        ...prev, 
        items: false,
        loadingMore: false 
      }));
    }
  };

  const loadMoreItems = useCallback(() => {
    if (!pagination || !pagination.hasNext || loading.loadingMore || loading.items) {
      return;
    }
    loadItems(pagination.currentPage + 1, false);
  }, [pagination, loading.loadingMore, loading.items]);

  const loadInventory = async () => {
    setLoading(prev => ({ ...prev, inventory: true }));
    try {
      const data = await fetchInventory(playerId);
      setInventory(data.items || []);
    } catch (error) {
      showNotification('加载玩家背包失败', 'error');
    } finally {
      setLoading(prev => ({ ...prev, inventory: false }));
    }
  };

  const handlePurchase = async (itemId, quantity = 1) => {
    try {
      await purchaseItem(playerId, itemId, quantity);
      showNotification('购买成功！');
      await loadInventory();
    } catch (error) {
      showNotification('购买失败', 'error');
    }
  };

  const handleUse = async (itemId, quantity = 1) => {
    try {
      await useItem(playerId, itemId, quantity);
      showNotification('使用成功！');
      await loadInventory();
    } catch (error) {
      showNotification('使用失败', 'error');
    }
  };

  return (
    <div className="app">
      {notification && (
        <Notification message={notification.message} type={notification.type} />
      )}
      
      <header className="header">
        <h1>🎮 游戏后台管理系统</h1>
        <p>道具商城 · 玩家背包</p>
      </header>

      <div className="player-section">
        <label htmlFor="playerId">玩家ID:</label>
        <input
          id="playerId"
          type="text"
          value={playerId}
          onChange={(e) => setPlayerId(e.target.value)}
          placeholder="输入玩家ID"
        />
        <button onClick={loadInventory}>刷新背包</button>
      </div>

      <div className="main-content">
        <ItemShop
          items={allItems}
          pagination={pagination}
          loading={loading.items}
          loadingMore={loading.loadingMore}
          onPurchase={handlePurchase}
          onLoadMore={loadMoreItems}
        />
        <PlayerInventory
          inventory={inventory}
          loading={loading.inventory}
          onUse={handleUse}
        />
      </div>
    </div>
  );
}

export default App;

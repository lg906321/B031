import React, { useRef, useCallback, useEffect } from 'react';

const getTypeIcon = (type) => {
  const icons = {
    weapon: '⚔️',
    consumable: '🧪',
    material: '🪨',
    equipment: '🛡️',
    other: '📦'
  };
  return icons[type] || '📦';
};

function ItemShop({ items, pagination, loading, loadingMore, onPurchase, onLoadMore }) {
  const gridRef = useRef(null);
  
  const handleScroll = useCallback(() => {
    if (!gridRef.current || loading || loadingMore) return;
    
    const { scrollTop, scrollHeight, clientHeight } = gridRef.current;
    const scrollThreshold = 50;
    
    if (scrollTop + clientHeight >= scrollHeight - scrollThreshold) {
      if (pagination && pagination.hasNext) {
        onLoadMore();
      }
    }
  }, [pagination, loading, loadingMore, onLoadMore]);

  useEffect(() => {
    const grid = gridRef.current;
    if (grid) {
      grid.addEventListener('scroll', handleScroll);
      return () => grid.removeEventListener('scroll', handleScroll);
    }
  }, [handleScroll]);

  const renderLoadMore = () => {
    if (!pagination) return null;
    
    if (loadingMore) {
      return (
        <div className="load-more loading">
          <div className="spinner small"></div>
          <span>加载中...</span>
        </div>
      );
    }
    
    if (pagination.hasNext) {
      return (
        <div className="load-more">
          <button className="load-more-btn" onClick={onLoadMore}>
            加载更多
          </button>
        </div>
      );
    }
    
    if (items.length > 0) {
      return (
        <div className="load-more end">
          <span>✨ 已加载全部 {pagination.totalItems} 件商品</span>
        </div>
      );
    }
    
    return null;
  };

  if (loading && items.length === 0) {
    return (
      <div className="panel">
        <h2>🏪 道具商城</h2>
        <div className="loading">
          <div className="spinner"></div>
          加载中...
        </div>
      </div>
    );
  }

  return (
    <div className="panel">
      <h2>🏪 道具商城</h2>
      {items.length === 0 ? (
        <div className="empty-state">
          <span style={{ fontSize: '3rem' }}>🛒</span>
          <p>商城暂无商品</p>
        </div>
      ) : (
        <>
          {pagination && (
            <div className="shop-stats">
              已加载 {items.length} / {pagination.totalItems} 件
            </div>
          )}
          <div className="item-grid infinite-scroll" ref={gridRef}>
            {items.map((item) => (
              <div key={item.id} className="item-card">
                <div className="item-icon">{getTypeIcon(item.type)}</div>
                <div className="item-name">{item.name}</div>
                <div className="item-type">{item.type}</div>
                <div className="item-price">💰 {item.price}</div>
                <div className="item-actions">
                  <button
                    className="btn btn-primary"
                    onClick={() => onPurchase(item.id)}
                  >
                    购买
                  </button>
                </div>
              </div>
            ))}
            {renderLoadMore()}
          </div>
        </>
      )}
    </div>
  );
}

export default ItemShop;

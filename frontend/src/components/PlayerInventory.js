import React from 'react';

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

function PlayerInventory({ inventory, loading, onUse }) {
  if (loading) {
    return (
      <div className="panel">
        <h2>🎒 玩家背包</h2>
        <div className="loading">
          <div className="spinner"></div>
          加载中...
        </div>
      </div>
    );
  }

  return (
    <div className="panel">
      <h2>🎒 玩家背包</h2>
      {inventory.length === 0 ? (
        <div className="empty-state">
          <span style={{ fontSize: '3rem' }}>🎒</span>
          <p>背包空空如也</p>
          <p style={{ fontSize: '0.9rem' }}>去商城购买一些道具吧！</p>
        </div>
      ) : (
        <div className="item-grid">
          {inventory.map((item) => (
            <div key={item.itemId} className="item-card">
              <div className="item-quantity">x{item.quantity}</div>
              <div className="item-icon">{getTypeIcon(item.type)}</div>
              <div className="item-name">{item.name}</div>
              <div className="item-type">{item.type}</div>
              <div className="item-price">💰 {item.price}</div>
              <div className="item-actions">
                <button
                  className="btn btn-danger"
                  onClick={() => onUse(item.itemId)}
                  disabled={item.quantity < 1}
                >
                  使用
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default PlayerInventory;

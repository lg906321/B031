CREATE DATABASE IF NOT EXISTS game_backend;

USE game_backend;

CREATE TABLE IF NOT EXISTS items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  icon_url VARCHAR(255),
  type ENUM('weapon', 'consumable', 'material', 'equipment', 'other') NOT NULL,
  price DECIMAL(10, 2) NOT NULL DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS player_inventory (
  id INT AUTO_INCREMENT PRIMARY KEY,
  player_id VARCHAR(50) NOT NULL,
  item_id INT NOT NULL,
  quantity INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY unique_player_item (player_id, item_id),
  FOREIGN KEY (item_id) REFERENCES items(id)
);

INSERT INTO items (name, description, icon_url, type, price, is_active) VALUES
('Sword of Light', 'A powerful sword that emits light', 'sword.png', 'weapon', 150.00, TRUE),
('Health Potion', 'Restores 50 health points', 'health_potion.png', 'consumable', 10.00, TRUE),
('Mana Potion', 'Restores 30 mana points', 'mana_potion.png', 'consumable', 15.00, TRUE),
('Iron Ore', 'Raw iron material for crafting', 'iron_ore.png', 'material', 5.00, TRUE),
('Leather Armor', 'Basic leather armor for protection', 'leather_armor.png', 'equipment', 80.00, TRUE),
('Gold Coin', 'Currency used in the game', 'gold_coin.png', 'other', 1.00, TRUE);

CREATE TABLE IF NOT EXISTS purchase_logs (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  player_id VARCHAR(50) NOT NULL,
  item_id INT NOT NULL,
  item_name VARCHAR(100) NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  unit_price DECIMAL(10, 2) NOT NULL DEFAULT 0,
  total_price DECIMAL(12, 2) NOT NULL DEFAULT 0,
  status ENUM('pending', 'completed', 'failed') NOT NULL DEFAULT 'completed',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_player_id (player_id),
  INDEX idx_item_id (item_id),
  INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

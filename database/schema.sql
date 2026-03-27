-- =============================================================
-- SCHEMA: Sistema Techniprinter
-- Motor: InnoDB (soporte para FK y transacciones)
-- =============================================================

CREATE DATABASE IF NOT EXISTS techniprinter
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE techniprinter;

-- -------------------------------------------------------------
-- TABLA: users
-- Roles: ADMIN, GESTOR, CLIENTE
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(100) NOT NULL,
  email       VARCHAR(150) NOT NULL UNIQUE,
  password    VARCHAR(255) NOT NULL,
  role        ENUM('ADMIN', 'GESTOR', 'CLIENTE') NOT NULL DEFAULT 'CLIENTE',
  is_active   TINYINT(1) NOT NULL DEFAULT 1,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- -------------------------------------------------------------
-- TABLA: brands
-- Marcas de los repuestos (Epson, Canon, HP, etc.)
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS brands (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(100) NOT NULL UNIQUE,
  is_active   TINYINT(1) NOT NULL DEFAULT 1,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- -------------------------------------------------------------
-- TABLA: categories
-- Categorías de repuestos (Cabezal, Tóner, Rodillo, etc.)
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS categories (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(100) NOT NULL UNIQUE,
  is_active   TINYINT(1) NOT NULL DEFAULT 1,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- -------------------------------------------------------------
-- TABLA: products
-- Inventario principal de repuestos
-- Soft Delete via is_active para preservar historial de ventas
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS products (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  sku           VARCHAR(50) NOT NULL UNIQUE,
  name          VARCHAR(200) NOT NULL,
  description   TEXT,
  brand_id      INT UNSIGNED,
  category_id   INT UNSIGNED,
  price         DECIMAL(10, 2) NOT NULL,
  stock         INT UNSIGNED NOT NULL DEFAULT 0,
  min_stock     INT UNSIGNED NOT NULL DEFAULT 5,   -- alerta de stock bajo
  image_url     VARCHAR(500),
  is_active     TINYINT(1) NOT NULL DEFAULT 1,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  FOREIGN KEY (brand_id)    REFERENCES brands(id)     ON DELETE SET NULL,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL,
  INDEX idx_sku (sku),
  INDEX idx_brand (brand_id),
  INDEX idx_category (category_id),
  INDEX idx_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- -------------------------------------------------------------
-- TABLA: product_activity_log
-- Auditoría de cambios en productos (precio, stock)
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS product_activity_log (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  product_id  INT UNSIGNED NOT NULL,
  user_id     INT UNSIGNED NOT NULL,
  action      VARCHAR(100) NOT NULL,  -- 'PRICE_CHANGE', 'STOCK_UPDATE', etc.
  old_value   VARCHAR(255),
  new_value   VARCHAR(255),
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id)    REFERENCES users(id)    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- -------------------------------------------------------------
-- TABLA: orders
-- Cabecera de pedidos
-- Statuses: PENDING, CONFIRMED, SHIPPED, DELIVERED, CANCELLED
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS orders (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id         INT UNSIGNED NOT NULL,
  status          ENUM('PENDING','CONFIRMED','SHIPPED','DELIVERED','CANCELLED')
                  NOT NULL DEFAULT 'PENDING',
  total           DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  shipping_address TEXT,
  notes           TEXT,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT,
  INDEX idx_user   (user_id),
  INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- -------------------------------------------------------------
-- TABLA: order_items
-- Detalle de cada pedido (líneas)
-- Guardamos unit_price al momento de la venta (precio histórico)
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS order_items (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id    INT UNSIGNED NOT NULL,
  product_id  INT UNSIGNED NOT NULL,
  quantity    INT UNSIGNED NOT NULL,
  unit_price  DECIMAL(10, 2) NOT NULL,
  subtotal    DECIMAL(10, 2) GENERATED ALWAYS AS (quantity * unit_price) STORED,

  FOREIGN KEY (order_id)   REFERENCES orders(id)   ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT,
  INDEX idx_order   (order_id),
  INDEX idx_product (product_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- -------------------------------------------------------------
-- TABLA: invoices
-- Facturas asociadas a pedidos (PDF cargado por el "facturero")
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS invoices (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id        INT UNSIGNED NOT NULL UNIQUE,
  invoice_number  VARCHAR(50) NOT NULL UNIQUE,
  file_path       VARCHAR(500) NOT NULL,   -- ruta del PDF en el servidor
  uploaded_by     INT UNSIGNED NOT NULL,   -- ADMIN o GESTOR que lo cargó
  sent_at         DATETIME,                -- fecha de envío al cliente
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (order_id)     REFERENCES orders(id) ON DELETE RESTRICT,
  FOREIGN KEY (uploaded_by)  REFERENCES users(id)  ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- =============================================================
-- DATOS INICIALES (seed básico)
-- =============================================================

-- Usuario ADMIN por defecto (password: Admin123! -> bcrypt en seed.js)
-- NO insertar aquí contraseñas en texto plano; el seed.js las encripta.

INSERT INTO brands (name) VALUES
  ('Epson'), ('Canon'), ('HP'), ('Brother'), ('Lexmark'), ('Xerox')
ON DUPLICATE KEY UPDATE name = VALUES(name);

INSERT INTO categories (name) VALUES
  ('Cabezal de impresión'),
  ('Cartucho de tinta'),
  ('Tóner'),
  ('Rodillo de alimentación'),
  ('Fuente de poder'),
  ('Placa principal'),
  ('Sensor'),
  ('Cable y conectores')
ON DUPLICATE KEY UPDATE name = VALUES(name);

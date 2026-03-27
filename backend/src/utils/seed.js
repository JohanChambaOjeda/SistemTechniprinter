require('dotenv').config();
const bcrypt   = require('bcryptjs');
const { pool } = require('../config/db');

async function seed() {
  console.log('Iniciando seed...');

  // Usuario ADMIN
  const adminPassword = await bcrypt.hash('Admin123!', 12);
  await pool.execute(
    `INSERT INTO users (name, email, password, role)
     VALUES (?, ?, ?, 'ADMIN')
     ON DUPLICATE KEY UPDATE name = VALUES(name)`,
    ['Administrador', 'admin@techniprinter.com', adminPassword]
  );

  // Usuario GESTOR
  const gestorPassword = await bcrypt.hash('Gestor123!', 12);
  await pool.execute(
    `INSERT INTO users (name, email, password, role)
     VALUES (?, ?, ?, 'GESTOR')
     ON DUPLICATE KEY UPDATE name = VALUES(name)`,
    ['Gestor Inventario', 'gestor@techniprinter.com', gestorPassword]
  );

  // Productos de ejemplo
  const products = [
    { sku: 'EP-DX7400', name: 'Cabezal Epson DX7400', brand: 'Epson', category: 'Cabezal de impresión', price: 85.00, stock: 15 },
    { sku: 'EP-T664C', name: 'Cartucho Epson 664 Cian', brand: 'Epson', category: 'Cartucho de tinta', price: 8.50, stock: 50 },
    { sku: 'HP-CE278A', name: 'Tóner HP 78A Negro', brand: 'HP', category: 'Tóner', price: 45.00, stock: 20 },
    { sku: 'CN-PG-245', name: 'Cartucho Canon PG-245 Negro', brand: 'Canon', category: 'Cartucho de tinta', price: 12.00, stock: 30 },
    { sku: 'BR-TN-420', name: 'Tóner Brother TN-420', brand: 'Brother', category: 'Tóner', price: 35.00, stock: 18 },
  ];

  const [[brands]]     = await pool.execute('SELECT id, name FROM brands');
  const [[categories]] = await pool.execute('SELECT id, name FROM categories');

  const brandMap    = Object.fromEntries(brands.map(b => [b.name, b.id]));
  const categoryMap = Object.fromEntries(categories.map(c => [c.name, c.id]));

  // Re-fetch all brands and categories
  const [allBrands]     = await pool.execute('SELECT id, name FROM brands');
  const [allCategories] = await pool.execute('SELECT id, name FROM categories');

  const bMap = Object.fromEntries(allBrands.map(b => [b.name, b.id]));
  const cMap = Object.fromEntries(allCategories.map(c => [c.name, c.id]));

  for (const p of products) {
    await pool.execute(
      `INSERT INTO products (sku, name, brand_id, category_id, price, stock)
       VALUES (?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE stock = VALUES(stock), price = VALUES(price)`,
      [p.sku, p.name, bMap[p.brand] || null, cMap[p.category] || null, p.price, p.stock]
    );
  }

  console.log('Seed completado exitosamente.');
  console.log('Admin:  admin@techniprinter.com  / Admin123!');
  console.log('Gestor: gestor@techniprinter.com / Gestor123!');
  process.exit(0);
}

seed().catch(err => { console.error(err); process.exit(1); });

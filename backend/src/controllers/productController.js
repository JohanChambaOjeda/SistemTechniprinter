const { z }    = require('zod');
const { pool } = require('../config/db');

const productSchema = z.object({
  sku:         z.string().min(1).max(50),
  name:        z.string().min(2).max(200),
  description: z.string().optional(),
  brand_id:    z.number().int().positive().optional().nullable(),
  category_id: z.number().int().positive().optional().nullable(),
  price:       z.number().positive(),
  stock:       z.number().int().min(0),
  min_stock:   z.number().int().min(0).optional(),
  image_url:   z.string().url().optional().nullable(),
});

async function getAll(req, res, next) {
  try {
    const { sku, brand_id, category_id, search, page = 1, limit = 20 } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    let where = 'p.is_active = 1';
    const params = [];

    if (sku)         { where += ' AND p.sku LIKE ?';        params.push(`%${sku}%`); }
    if (brand_id)    { where += ' AND p.brand_id = ?';      params.push(brand_id); }
    if (category_id) { where += ' AND p.category_id = ?';   params.push(category_id); }
    if (search)      { where += ' AND (p.name LIKE ? OR p.sku LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }

    const [rows] = await pool.execute(
      `SELECT p.*, b.name AS brand, c.name AS category
       FROM products p
       LEFT JOIN brands b     ON b.id = p.brand_id
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE ${where}
       ORDER BY p.name
       LIMIT ? OFFSET ?`,
      [...params, Number(limit), offset]
    );

    const [[{ total }]] = await pool.execute(
      `SELECT COUNT(*) AS total FROM products p WHERE ${where}`,
      params
    );

    res.json({ data: rows, total, page: Number(page), limit: Number(limit) });
  } catch (err) {
    next(err);
  }
}

async function getOne(req, res, next) {
  try {
    const [rows] = await pool.execute(
      `SELECT p.*, b.name AS brand, c.name AS category
       FROM products p
       LEFT JOIN brands b     ON b.id = p.brand_id
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.id = ? AND p.is_active = 1`,
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Producto no encontrado.' });
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const data = productSchema.parse(req.body);
    const [result] = await pool.execute(
      `INSERT INTO products (sku, name, description, brand_id, category_id, price, stock, min_stock, image_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [data.sku, data.name, data.description || null, data.brand_id || null,
       data.category_id || null, data.price, data.stock, data.min_stock || 5, data.image_url || null]
    );
    res.status(201).json({ message: 'Producto creado.', id: result.insertId });
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const data = productSchema.partial().parse(req.body);
    const fields = Object.keys(data);
    if (!fields.length) return res.status(400).json({ error: 'No se enviaron campos a actualizar.' });

    // Log de auditoría para cambios de precio o stock
    if (data.price !== undefined || data.stock !== undefined) {
      const [current] = await pool.execute('SELECT price, stock FROM products WHERE id = ?', [req.params.id]);
      if (current.length) {
        const logs = [];
        if (data.price !== undefined && data.price !== current[0].price) {
          logs.push([req.params.id, req.user.id, 'PRICE_CHANGE', String(current[0].price), String(data.price)]);
        }
        if (data.stock !== undefined && data.stock !== current[0].stock) {
          logs.push([req.params.id, req.user.id, 'STOCK_UPDATE', String(current[0].stock), String(data.stock)]);
        }
        for (const log of logs) {
          await pool.execute(
            'INSERT INTO product_activity_log (product_id, user_id, action, old_value, new_value) VALUES (?, ?, ?, ?, ?)',
            log
          );
        }
      }
    }

    const setClause = fields.map(f => `${f} = ?`).join(', ');
    const values    = fields.map(f => data[f]);
    await pool.execute(
      `UPDATE products SET ${setClause} WHERE id = ?`,
      [...values, req.params.id]
    );
    res.json({ message: 'Producto actualizado.' });
  } catch (err) {
    next(err);
  }
}

async function softDelete(req, res, next) {
  try {
    await pool.execute('UPDATE products SET is_active = 0 WHERE id = ?', [req.params.id]);
    res.json({ message: 'Producto desactivado.' });
  } catch (err) {
    next(err);
  }
}

async function getLowStock(req, res, next) {
  try {
    const [rows] = await pool.execute(
      `SELECT p.*, b.name AS brand, c.name AS category
       FROM products p
       LEFT JOIN brands b     ON b.id = p.brand_id
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.is_active = 1 AND p.stock <= p.min_stock
       ORDER BY p.stock ASC`
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
}

module.exports = { getAll, getOne, create, update, softDelete, getLowStock };

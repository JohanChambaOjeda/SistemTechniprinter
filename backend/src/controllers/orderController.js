const { z }    = require('zod');
const { pool } = require('../config/db');

const orderSchema = z.object({
  items: z.array(z.object({
    product_id: z.number().int().positive(),
    quantity:   z.number().int().positive(),
  })).min(1),
  shipping_address: z.string().optional(),
  notes:            z.string().optional(),
});

async function create(req, res, next) {
  const conn = await pool.getConnection();
  try {
    const { items, shipping_address, notes } = orderSchema.parse(req.body);

    await conn.beginTransaction();

    // 1. Verificar stock para cada producto y bloquear filas
    for (const item of items) {
      const [rows] = await conn.execute(
        'SELECT id, stock, price, name, is_active FROM products WHERE id = ? FOR UPDATE',
        [item.product_id]
      );
      if (!rows.length || !rows[0].is_active) {
        await conn.rollback();
        return res.status(404).json({ error: `Producto #${item.product_id} no encontrado.` });
      }
      if (rows[0].stock < item.quantity) {
        await conn.rollback();
        return res.status(409).json({
          error: `Stock insuficiente para "${rows[0].name}". Disponible: ${rows[0].stock}.`,
        });
      }
    }

    // 2. Crear la orden
    const [orderResult] = await conn.execute(
      'INSERT INTO orders (user_id, status, shipping_address, notes) VALUES (?, "PENDING", ?, ?)',
      [req.user.id, shipping_address || null, notes || null]
    );
    const orderId = orderResult.insertId;

    let total = 0;

    // 3. Insertar líneas y descontar stock
    for (const item of items) {
      const [[product]] = await conn.execute(
        'SELECT price FROM products WHERE id = ?',
        [item.product_id]
      );
      const unitPrice = product.price;
      total += unitPrice * item.quantity;

      await conn.execute(
        'INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (?, ?, ?, ?)',
        [orderId, item.product_id, item.quantity, unitPrice]
      );

      await conn.execute(
        'UPDATE products SET stock = stock - ? WHERE id = ?',
        [item.quantity, item.product_id]
      );
    }

    // 4. Actualizar total en la orden
    await conn.execute('UPDATE orders SET total = ? WHERE id = ?', [total, orderId]);

    await conn.commit();

    res.status(201).json({ message: 'Orden creada exitosamente.', order_id: orderId, total });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
}

async function getAll(req, res, next) {
  try {
    const { status, user_id, page = 1, limit = 20 } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    let where = '1=1';
    const params = [];

    // CLIENTE solo ve sus propias órdenes
    if (req.user.role === 'CLIENTE') {
      where += ' AND o.user_id = ?';
      params.push(req.user.id);
    } else if (user_id) {
      where += ' AND o.user_id = ?';
      params.push(user_id);
    }

    if (status) { where += ' AND o.status = ?'; params.push(status); }

    const [rows] = await pool.execute(
      `SELECT o.*, u.name AS client_name, u.email AS client_email
       FROM orders o
       JOIN users u ON u.id = o.user_id
       WHERE ${where}
       ORDER BY o.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, Number(limit), offset]
    );

    const [[{ total }]] = await pool.execute(
      `SELECT COUNT(*) AS total FROM orders o WHERE ${where}`,
      params
    );

    res.json({ data: rows, total, page: Number(page), limit: Number(limit) });
  } catch (err) {
    next(err);
  }
}

async function getOne(req, res, next) {
  try {
    const [orders] = await pool.execute(
      `SELECT o.*, u.name AS client_name, u.email AS client_email
       FROM orders o
       JOIN users u ON u.id = o.user_id
       WHERE o.id = ?`,
      [req.params.id]
    );
    if (!orders.length) return res.status(404).json({ error: 'Orden no encontrada.' });

    const order = orders[0];

    // Cliente solo puede ver sus propias órdenes
    if (req.user.role === 'CLIENTE' && order.user_id !== req.user.id) {
      return res.status(403).json({ error: 'No autorizado.' });
    }

    const [items] = await pool.execute(
      `SELECT oi.*, p.name AS product_name, p.sku
       FROM order_items oi
       JOIN products p ON p.id = oi.product_id
       WHERE oi.order_id = ?`,
      [req.params.id]
    );

    res.json({ ...order, items });
  } catch (err) {
    next(err);
  }
}

async function updateStatus(req, res, next) {
  try {
    const { status } = z.object({
      status: z.enum(['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED']),
    }).parse(req.body);

    const [result] = await pool.execute(
      'UPDATE orders SET status = ? WHERE id = ?',
      [status, req.params.id]
    );

    if (!result.affectedRows) return res.status(404).json({ error: 'Orden no encontrada.' });
    res.json({ message: 'Estado de la orden actualizado.' });
  } catch (err) {
    next(err);
  }
}

module.exports = { create, getAll, getOne, updateStatus };

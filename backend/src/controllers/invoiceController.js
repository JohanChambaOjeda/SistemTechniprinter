const path       = require('path');
const { z }      = require('zod');
const { pool }   = require('../config/db');
const mailer     = require('../utils/mailer');

async function upload(req, res, next) {
  try {
    if (!req.file) return res.status(400).json({ error: 'No se envió ningún archivo PDF.' });

    const orderId       = req.params.orderId;
    const invoiceNumber = z.string().min(1).parse(req.body.invoice_number);

    // Verificar que la orden existe
    const [orders] = await pool.execute(
      'SELECT o.id, o.user_id, u.email, u.name FROM orders o JOIN users u ON u.id = o.user_id WHERE o.id = ?',
      [orderId]
    );
    if (!orders.length) return res.status(404).json({ error: 'Orden no encontrada.' });

    const filePath = path.relative(
      path.join(__dirname, '../../'),
      req.file.path
    );

    const [result] = await pool.execute(
      `INSERT INTO invoices (order_id, invoice_number, file_path, uploaded_by)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE invoice_number = VALUES(invoice_number),
                               file_path = VALUES(file_path),
                               uploaded_by = VALUES(uploaded_by),
                               sent_at = NULL`,
      [orderId, invoiceNumber, filePath, req.user.id]
    );

    // Notificar al cliente por correo
    const order = orders[0];
    await mailer.sendInvoiceNotification(order.email, order.name, orderId, invoiceNumber);

    // Marcar fecha de envío
    await pool.execute(
      'UPDATE invoices SET sent_at = NOW() WHERE order_id = ?',
      [orderId]
    );

    res.status(201).json({
      message: `Factura cargada y notificación enviada a ${order.email}.`,
      invoice_id: result.insertId || null,
    });
  } catch (err) {
    next(err);
  }
}

async function getByOrder(req, res, next) {
  try {
    const [rows] = await pool.execute(
      `SELECT i.*, u.name AS uploaded_by_name
       FROM invoices i
       JOIN users u ON u.id = i.uploaded_by
       WHERE i.order_id = ?`,
      [req.params.orderId]
    );
    if (!rows.length) return res.status(404).json({ error: 'Factura no encontrada.' });

    // Cliente solo puede ver facturas de sus propias órdenes
    if (req.user.role === 'CLIENTE') {
      const [orders] = await pool.execute(
        'SELECT user_id FROM orders WHERE id = ?',
        [req.params.orderId]
      );
      if (!orders.length || orders[0].user_id !== req.user.id) {
        return res.status(403).json({ error: 'No autorizado.' });
      }
    }

    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
}

async function download(req, res, next) {
  try {
    const [rows] = await pool.execute(
      'SELECT i.file_path, i.invoice_number, i.order_id FROM invoices i WHERE i.id = ?',
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Factura no encontrada.' });

    const invoice  = rows[0];
    const filePath = path.join(__dirname, '../../', invoice.file_path);
    res.download(filePath, `factura_${invoice.invoice_number}.pdf`);
  } catch (err) {
    next(err);
  }
}

module.exports = { upload, getByOrder, download };

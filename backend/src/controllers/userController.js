const bcrypt   = require('bcryptjs');
const { z }    = require('zod');
const { pool } = require('../config/db');

async function getAll(req, res, next) {
  try {
    const [rows] = await pool.execute(
      'SELECT id, name, email, role, is_active, created_at FROM users ORDER BY created_at DESC'
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
}

async function updateRole(req, res, next) {
  try {
    const { role } = z.object({
      role: z.enum(['ADMIN', 'GESTOR', 'CLIENTE']),
    }).parse(req.body);

    const [result] = await pool.execute(
      'UPDATE users SET role = ? WHERE id = ?',
      [role, req.params.id]
    );
    if (!result.affectedRows) return res.status(404).json({ error: 'Usuario no encontrado.' });
    res.json({ message: 'Rol actualizado.' });
  } catch (err) {
    next(err);
  }
}

async function toggleActive(req, res, next) {
  try {
    const [rows] = await pool.execute('SELECT is_active FROM users WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Usuario no encontrado.' });

    const newStatus = rows[0].is_active ? 0 : 1;
    await pool.execute('UPDATE users SET is_active = ? WHERE id = ?', [newStatus, req.params.id]);
    res.json({ message: newStatus ? 'Usuario activado.' : 'Usuario desactivado.' });
  } catch (err) {
    next(err);
  }
}

module.exports = { getAll, updateRole, toggleActive };

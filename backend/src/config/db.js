const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host:     process.env.DB_HOST     || 'localhost',
  port:     process.env.DB_PORT     || 3306,
  user:     process.env.DB_USER     || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME     || 'techniprinter',
  waitForConnections: true,
  connectionLimit:    10,
  queueLimit:         0,
  timezone:           'Z',
});

async function testConnection() {
  const conn = await pool.getConnection();
  console.log('✔ Conexión a MySQL establecida correctamente.');
  conn.release();
}

module.exports = { pool, testConnection };

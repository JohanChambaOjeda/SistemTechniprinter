require('dotenv').config();
const express      = require('express');
const cors         = require('cors');
const path         = require('path');
const { testConnection } = require('./config/db');
const errorHandler = require('./middlewares/errorHandler');

const app = express();

// ── Middleware global ──────────────────────────────────────────
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:3000' }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Archivos estáticos (PDFs de facturas — acceso protegido vía endpoint)
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// ── Rutas ──────────────────────────────────────────────────────
app.use('/api/auth',     require('./routes/auth'));
app.use('/api/products', require('./routes/products'));
app.use('/api/orders',   require('./routes/orders'));
app.use('/api/invoices', require('./routes/invoices'));
app.use('/api/users',    require('./routes/users'));

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

// ── Manejo centralizado de errores ────────────────────────────
app.use(errorHandler);

// ── Inicio ────────────────────────────────────────────────────
const PORT = process.env.PORT || 4000;

testConnection()
  .then(() => {
    app.listen(PORT, () => console.log(`Servidor Techniprinter corriendo en http://localhost:${PORT}`));
  })
  .catch(err => {
    console.error('No se pudo conectar a la base de datos:', err.message);
    process.exit(1);
  });

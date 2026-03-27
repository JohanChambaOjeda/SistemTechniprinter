const router = require('express').Router();
const { authenticate, authorize } = require('../middlewares/auth');
const upload = require('../middlewares/upload');
const ctrl   = require('../controllers/invoiceController');

// Subir factura PDF (solo ADMIN/GESTOR)
router.post(
  '/orders/:orderId',
  authenticate,
  authorize('ADMIN', 'GESTOR'),
  upload.single('invoice'),
  ctrl.upload
);

// Ver factura de una orden
router.get('/orders/:orderId', authenticate, ctrl.getByOrder);

// Descargar PDF
router.get('/:id/download', authenticate, ctrl.download);

module.exports = router;

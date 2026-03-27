const router = require('express').Router();
const { authenticate, authorize } = require('../middlewares/auth');
const ctrl = require('../controllers/productController');

// Públicos (con autenticación básica para clientes)
router.get('/',          authenticate, ctrl.getAll);
router.get('/low-stock', authenticate, authorize('ADMIN', 'GESTOR'), ctrl.getLowStock);
router.get('/:id',       authenticate, ctrl.getOne);

// Solo ADMIN y GESTOR pueden modificar inventario
router.post('/',     authenticate, authorize('ADMIN', 'GESTOR'), ctrl.create);
router.patch('/:id', authenticate, authorize('ADMIN', 'GESTOR'), ctrl.update);
router.delete('/:id',authenticate, authorize('ADMIN'),           ctrl.softDelete);

module.exports = router;

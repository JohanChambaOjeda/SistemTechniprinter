const router = require('express').Router();
const { authenticate, authorize } = require('../middlewares/auth');
const ctrl = require('../controllers/orderController');

router.post('/',              authenticate, ctrl.create);
router.get('/',               authenticate, ctrl.getAll);
router.get('/:id',            authenticate, ctrl.getOne);
router.patch('/:id/status',   authenticate, authorize('ADMIN', 'GESTOR'), ctrl.updateStatus);

module.exports = router;

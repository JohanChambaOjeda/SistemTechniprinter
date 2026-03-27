const router = require('express').Router();
const { authenticate, authorize } = require('../middlewares/auth');
const ctrl = require('../controllers/userController');

router.get('/',                  authenticate, authorize('ADMIN'), ctrl.getAll);
router.patch('/:id/role',        authenticate, authorize('ADMIN'), ctrl.updateRole);
router.patch('/:id/toggle',      authenticate, authorize('ADMIN'), ctrl.toggleActive);

module.exports = router;

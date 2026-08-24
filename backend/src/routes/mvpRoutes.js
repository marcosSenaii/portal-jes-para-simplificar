const { Router } = require('express');
const mvpController = require('../controllers/mvpController');
const authMiddleware = require('../middlewares/authMiddleware');
const roleMiddleware = require('../middlewares/roleMiddleware');

const router = Router();

// Leitura: pública (Hall da Fama).
router.get('/', mvpController.list);
router.get('/:id', mvpController.getById);

// Escrita: restrita a administradores autenticados.
router.post('/', authMiddleware, roleMiddleware('admin'), mvpController.create);
router.put('/:id', authMiddleware, roleMiddleware('admin'), mvpController.update);
router.delete('/:id', authMiddleware, roleMiddleware('admin'), mvpController.remove);

module.exports = router;

const { Router } = require('express');
const matchController = require('../controllers/matchController');
const authMiddleware = require('../middlewares/authMiddleware');
const roleMiddleware = require('../middlewares/roleMiddleware');

const router = Router();

// Leitura: pública.
router.get('/', matchController.list);
router.get('/:id', matchController.getById);

// Escrita: restrita a administradores autenticados.
router.post('/gerar-confrontos', authMiddleware, roleMiddleware('admin'), matchController.generate);
router.post('/', authMiddleware, roleMiddleware('admin'), matchController.create);
router.put('/:id', authMiddleware, roleMiddleware('admin'), matchController.update);
router.patch('/:id/placar', authMiddleware, roleMiddleware('admin'), matchController.updateScore);
router.delete('/:id', authMiddleware, roleMiddleware('admin'), matchController.remove);

module.exports = router;

const { Router } = require('express');
const teamController = require('../controllers/teamController');
const authMiddleware = require('../middlewares/authMiddleware');
const roleMiddleware = require('../middlewares/roleMiddleware');

const router = Router();

// Leitura: pública.
router.get('/', teamController.list);
router.get('/:id', teamController.getById);

// Escrita: restrita a administradores autenticados.
router.post('/', authMiddleware, roleMiddleware('admin'), teamController.create);
router.put('/:id', authMiddleware, roleMiddleware('admin'), teamController.update);
router.delete('/:id', authMiddleware, roleMiddleware('admin'), teamController.remove);

module.exports = router;

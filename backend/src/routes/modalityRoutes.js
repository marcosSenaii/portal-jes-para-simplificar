const { Router } = require('express');
const modalityController = require('../controllers/modalityController');
const authMiddleware = require('../middlewares/authMiddleware');
const roleMiddleware = require('../middlewares/roleMiddleware');

const router = Router();

// Leitura: pública (qualquer visitante pode consultar as modalidades).
router.get('/', modalityController.list);
router.get('/:id', modalityController.getById);

// Escrita: restrita a administradores autenticados.
router.post('/', authMiddleware, roleMiddleware('admin'), modalityController.create);
router.put('/:id', authMiddleware, roleMiddleware('admin'), modalityController.update);
router.delete('/:id', authMiddleware, roleMiddleware('admin'), modalityController.remove);

module.exports = router;

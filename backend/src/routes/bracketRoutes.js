const { Router } = require('express');
const bracketController = require('../controllers/bracketController');

const router = Router();

// Leitura: pública. O chaveamento é sempre derivado dos jogos, nunca há escrita direta.
router.get('/', bracketController.getBracket);

module.exports = router;

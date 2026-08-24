const { Router } = require('express');
const standingsController = require('../controllers/standingsController');

const router = Router();

// Leitura: pública. A classificação é sempre calculada, nunca há escrita direta.
router.get('/', standingsController.getStandings);

module.exports = router;

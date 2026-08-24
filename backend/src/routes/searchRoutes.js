const { Router } = require('express');
const searchController = require('../controllers/searchController');

const router = Router();

// Leitura pública, como o restante das listagens do sistema.
router.get('/', searchController.search);

module.exports = router;

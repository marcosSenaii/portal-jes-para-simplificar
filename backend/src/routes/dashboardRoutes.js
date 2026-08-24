const { Router } = require('express');
const dashboardController = require('../controllers/dashboardController');
const authMiddleware = require('../middlewares/authMiddleware');
const roleMiddleware = require('../middlewares/roleMiddleware');

const router = Router();

// O Dashboard é uma tela exclusivamente administrativa.
router.get('/', authMiddleware, roleMiddleware('admin'), dashboardController.getDashboard);

module.exports = router;

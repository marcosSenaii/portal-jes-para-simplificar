const { Router } = require('express');

const router = Router();

/**
 * Roteador central da API. Cada módulo de rotas (auth, modalidades, equipes,
 * jogos, etc.) é criado em seu próprio arquivo dentro de `src/routes/`
 * e registrado aqui conforme as sprints forem avançando.
 */

router.use('/auth', require('./authRoutes'));
router.use('/modalidades', require('./modalityRoutes'));
router.use('/equipes', require('./teamRoutes'));
router.use('/jogos', require('./matchRoutes'));
router.use('/classificacao', require('./standingsRoutes'));
router.use('/chaveamento', require('./bracketRoutes'));
router.use('/dashboard', require('./dashboardRoutes'));
router.use('/mvps', require('./mvpRoutes'));
router.use('/busca', require('./searchRoutes'));

// Rota de verificação de saúde da API (útil para checar se o backend está no ar)
router.get('/health', (req, res) => {
  res.json({ success: true, message: 'Portal JES API está no ar.' });
});

module.exports = router;

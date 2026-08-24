const express = require('express');
const cors = require('cors');

const env = require('./config/env');
const routes = require('./routes');
const errorHandler = require('./middlewares/errorHandler');

// Carrega todos os models e registra as associações entre eles (efeito colateral
// necessário antes de qualquer query que dependa de include/relacionamentos).
require('./models');

const app = express();

// Middlewares globais
app.use(cors({ origin: env.cors.origin }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rotas da API
app.use('/api', routes);

// Rota raiz
app.get('/', (req, res) => {
  res.json({ success: true, message: 'Bem-vindo à API do Portal JES.' });
});

// Middleware de erro (sempre por último)
app.use(errorHandler);

module.exports = app;

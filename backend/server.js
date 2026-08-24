const app = require('./src/app');
const sequelize = require('./src/config/database');
const env = require('./src/config/env');

async function start() {
  try {
    await sequelize.authenticate();
    console.log('✅ Conexão com o banco de dados (MySQL) estabelecida com sucesso.');
  } catch (error) {
    console.error('❌ Não foi possível conectar ao banco de dados:', error.message);
  }

  app.listen(env.port, () => {
    console.log(`🚀 Portal JES API rodando em http://localhost:${env.port}`);
  });
}

start();

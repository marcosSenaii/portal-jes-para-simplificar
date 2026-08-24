const fs = require('fs');
const path = require('path');
const sequelize = require('../config/database');

/**
 * Carrega automaticamente todos os models desta pasta (exceto este arquivo)
 * e registra as associações, se o model exportar um método `associate`.
 *
 * Nenhum model de domínio (User, Modalidade, Equipe, etc.) foi criado ainda —
 * isso será feito nas sprints correspondentes. Este loader já deixa a
 * estrutura pronta para que os próximos models sejam simplesmente adicionados
 * aqui dentro sem nenhuma configuração extra.
 */
const db = {};
const basename = path.basename(__filename);

fs.readdirSync(__dirname)
  .filter((file) => file !== basename && file.endsWith('.js'))
  .forEach((file) => {
    const model = require(path.join(__dirname, file));
    db[model.name] = model;
  });

Object.keys(db).forEach((modelName) => {
  if (typeof db[modelName].associate === 'function') {
    db[modelName].associate(db);
  }
});

db.sequelize = sequelize;

module.exports = db;

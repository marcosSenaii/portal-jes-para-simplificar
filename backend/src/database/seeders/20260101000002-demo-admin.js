'use strict';

const bcrypt = require('bcryptjs');

/**
 * Cria um administrador padrão para o primeiro acesso ao sistema.
 * IMPORTANTE: altere a senha assim que possível em produção
 * (a edição de perfil/senha será implementada na Sprint 13).
 *
 * Login padrão:
 *   e-mail: admin@jes.sesi.br
 *   senha:  admin123
 */
module.exports = {
  async up(queryInterface) {
    const hashedPassword = await bcrypt.hash('admin123', 10);

    await queryInterface.bulkInsert('users', [
      {
        name: 'Administrador JES',
        email: 'admin@jes.sesi.br',
        password: hashedPassword,
        role: 'admin',
        avatar: null,
        created_at: new Date(),
        updated_at: new Date(),
      },
    ]);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('users', { email: 'admin@jes.sesi.br' });
  },
};

const { Op } = require('sequelize');
const sequelize = require('../config/database');
const Team = require('../models/Team');
const Student = require('../models/Student');
const Modality = require('../models/Modality');
const HttpError = require('../utils/HttpError');

const SORTABLE_FIELDS = ['name', 'coachName', 'createdAt'];

const STUDENT_INCLUDE = { model: Student, as: 'students' };
const MODALITY_INCLUDE = { model: Modality, as: 'modality', attributes: ['id', 'name', 'category', 'gender'] };

function validateTeamPayload({ name, modalityId, coachName }, { partial = false } = {}) {
  if (!partial || name !== undefined) {
    if (!name || !name.trim()) throw new HttpError(400, 'O nome da equipe é obrigatório.');
  }
  if (!partial || coachName !== undefined) {
    if (!coachName || !coachName.trim()) {
      throw new HttpError(400, 'O nome do professor responsável é obrigatório.');
    }
  }
  if (!partial || modalityId !== undefined) {
    if (!modalityId) throw new HttpError(400, 'A modalidade é obrigatória.');
  }
}

function validateStudents(students) {
  if (students === undefined) return;
  if (!Array.isArray(students)) throw new HttpError(400, 'A lista de alunos é inválida.');
  students.forEach((student, index) => {
    if (!student.name || !student.name.trim()) {
      throw new HttpError(400, `O nome do aluno na posição ${index + 1} é obrigatório.`);
    }
  });
}

async function assertModalityExists(modalityId) {
  const modality = await Modality.findByPk(modalityId);
  if (!modality) throw new HttpError(404, 'Modalidade informada não existe.');
  return modality;
}

/**
 * Lista equipes com busca, filtro por modalidade, ordenação e paginação.
 * Query params aceitos: search, modalityId, sortBy, order, page, limit.
 */
async function list(query = {}) {
  const { search = '', modalityId, sortBy = 'name', order = 'ASC', page = 1, limit = 10 } = query;

  const where = {};
  if (search) where.name = { [Op.like]: `%${search}%` };
  if (modalityId) where.modalityId = modalityId;

  const safeSortBy = SORTABLE_FIELDS.includes(sortBy) ? sortBy : 'name';
  const safeOrder = String(order).toUpperCase() === 'DESC' ? 'DESC' : 'ASC';
  const safeLimit = Math.min(Math.max(parseInt(limit, 10) || 10, 1), 100);
  const safePage = Math.max(parseInt(page, 10) || 1, 1);
  const offset = (safePage - 1) * safeLimit;

  const { rows, count } = await Team.findAndCountAll({
    where,
    include: [MODALITY_INCLUDE, STUDENT_INCLUDE],
    order: [[safeSortBy, safeOrder]],
    limit: safeLimit,
    offset,
    distinct: true, // necessário para contar corretamente com include hasMany
  });

  return {
    items: rows,
    pagination: {
      total: count,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.max(Math.ceil(count / safeLimit), 1),
    },
  };
}

async function getById(id, options = {}) {
  const team = await Team.findByPk(id, { include: [MODALITY_INCLUDE, STUDENT_INCLUDE], ...options });
  if (!team) throw new HttpError(404, 'Equipe não encontrada.');
  return team;
}

/**
 * Cria uma equipe e, opcionalmente, seus alunos em uma única transação.
 */
async function create({ name, modalityId, coachName, students = [] }) {
  validateTeamPayload({ name, modalityId, coachName });
  validateStudents(students);
  await assertModalityExists(modalityId);

  return sequelize.transaction(async (transaction) => {
    const team = await Team.create({ name: name.trim(), modalityId, coachName: coachName.trim() }, { transaction });

    if (students.length > 0) {
      await Student.bulkCreate(
        students.map((s) => ({
          name: s.name.trim(),
          number: s.number || null,
          classroom: s.classroom || null,
          photo: s.photo || null,
          teamId: team.id,
        })),
        { transaction }
      );
    }

    return getById(team.id, { transaction });
  });
}

/**
 * Atualiza os dados da equipe e sincroniza a lista de alunos:
 * - alunos com `id` existente são atualizados;
 * - alunos sem `id` são criados;
 * - alunos que não vierem mais na lista são removidos.
 */
async function update(id, { name, modalityId, coachName, students }) {
  const team = await Team.findByPk(id);
  if (!team) throw new HttpError(404, 'Equipe não encontrada.');

  validateTeamPayload({ name, modalityId, coachName }, { partial: true });
  validateStudents(students);
  if (modalityId !== undefined) await assertModalityExists(modalityId);

  return sequelize.transaction(async (transaction) => {
    await team.update(
      {
        ...(name !== undefined ? { name: name.trim() } : {}),
        ...(modalityId !== undefined ? { modalityId } : {}),
        ...(coachName !== undefined ? { coachName: coachName.trim() } : {}),
      },
      { transaction }
    );

    if (students !== undefined) {
      const existing = await Student.findAll({ where: { teamId: id }, transaction });
      const existingIds = existing.map((s) => s.id);
      const incomingIds = students.filter((s) => s.id).map((s) => s.id);

      const toDelete = existingIds.filter((existingId) => !incomingIds.includes(existingId));
      if (toDelete.length > 0) {
        await Student.destroy({ where: { id: toDelete }, transaction });
      }

      for (const s of students) {
        const payload = {
          name: s.name.trim(),
          number: s.number || null,
          classroom: s.classroom || null,
          photo: s.photo || null,
          teamId: id,
        };
        if (s.id && existingIds.includes(s.id)) {
          await Student.update(payload, { where: { id: s.id }, transaction });
        } else {
          await Student.create(payload, { transaction });
        }
      }
    }

    return getById(id, { transaction });
  });
}

async function remove(id) {
  const team = await Team.findByPk(id);
  if (!team) throw new HttpError(404, 'Equipe não encontrada.');
  // Alunos são removidos em cascata (associação Team.hasMany(Student, { onDelete: 'CASCADE' })).
  try {
    await team.destroy();
  } catch (err) {
    if (err.name === 'SequelizeForeignKeyConstraintError') {
      throw new HttpError(
        409,
        'Não é possível excluir esta equipe: um de seus alunos já foi eleito MVP em alguma edição e precisa ser preservado no Hall da Fama.'
      );
    }
    throw err;
  }
}

module.exports = { list, getById, create, update, remove };

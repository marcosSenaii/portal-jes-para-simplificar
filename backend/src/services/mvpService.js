const Mvp = require('../models/Mvp');
const Student = require('../models/Student');
const Team = require('../models/Team');
const Modality = require('../models/Modality');
const HttpError = require('../utils/HttpError');

const SORTABLE_FIELDS = ['year', 'edition', 'createdAt'];

const INCLUDES = [
  {
    model: Student,
    as: 'student',
    attributes: ['id', 'name', 'photo', 'number', 'classroom'],
    include: [{ model: Team, as: 'team', attributes: ['id', 'name'] }],
  },
  { model: Modality, as: 'modality', attributes: ['id', 'name', 'category', 'gender'] },
];

const CURRENT_YEAR = new Date().getFullYear();

function validatePayload({ studentId, modalityId, year, edition }, { partial = false } = {}) {
  if (!partial || studentId !== undefined) {
    if (!studentId) throw new HttpError(400, 'O aluno destaque é obrigatório.');
  }
  if (!partial || modalityId !== undefined) {
    if (!modalityId) throw new HttpError(400, 'A modalidade é obrigatória.');
  }
  if (!partial || year !== undefined) {
    if (!Number.isInteger(year) || year < 2000 || year > CURRENT_YEAR + 1) {
      throw new HttpError(400, 'Ano inválido.');
    }
  }
  if (!partial || edition !== undefined) {
    if (!edition || !String(edition).trim()) throw new HttpError(400, 'A edição do JES é obrigatória.');
  }
}

/**
 * Garante que o aluno selecionado pertence a uma equipe daquela modalidade
 * (regra: "o administrador poderá selecionar o aluno destaque da competição
 * entre os participantes daquela modalidade").
 */
async function assertStudentEligible(studentId, modalityId) {
  const student = await Student.findByPk(studentId, { include: [{ model: Team, as: 'team' }] });
  if (!student) throw new HttpError(404, 'Aluno não encontrado.');
  if (!student.team || Number(student.team.modalityId) !== Number(modalityId)) {
    throw new HttpError(400, 'Este aluno não participa de uma equipe desta modalidade.');
  }
  return student;
}

async function assertUniqueEdition(modalityId, edition, excludeId) {
  const where = { modalityId, edition: String(edition).trim() };
  const existing = await Mvp.findOne({ where });
  if (existing && existing.id !== excludeId) {
    throw new HttpError(409, 'Já existe um MVP definido para esta modalidade nesta edição.');
  }
}

/**
 * Lista o histórico de MVPs (Hall da Fama), com filtro por modalidade/ano/edição.
 */
async function list(query = {}) {
  const { modalityId, year, edition, sortBy = 'year', order = 'DESC', page = 1, limit = 12 } = query;

  const where = {};
  if (modalityId) where.modalityId = modalityId;
  if (year) where.year = year;
  if (edition) where.edition = edition;

  const safeSortBy = SORTABLE_FIELDS.includes(sortBy) ? sortBy : 'year';
  const safeOrder = String(order).toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
  const safeLimit = Math.min(Math.max(parseInt(limit, 10) || 12, 1), 100);
  const safePage = Math.max(parseInt(page, 10) || 1, 1);
  const offset = (safePage - 1) * safeLimit;

  const { rows, count } = await Mvp.findAndCountAll({
    where,
    include: INCLUDES,
    order: [
      [safeSortBy, safeOrder],
      ['edition', safeOrder],
    ],
    limit: safeLimit,
    offset,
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

async function getById(id) {
  const mvp = await Mvp.findByPk(id, { include: INCLUDES });
  if (!mvp) throw new HttpError(404, 'MVP não encontrado.');
  return mvp;
}

async function create(payload) {
  const { studentId, modalityId, year, edition, justification } = payload;

  validatePayload({ studentId, modalityId, year, edition });

  const modality = await Modality.findByPk(modalityId);
  if (!modality) throw new HttpError(404, 'Modalidade informada não existe.');

  await assertStudentEligible(studentId, modalityId);
  await assertUniqueEdition(modalityId, edition);

  const mvp = await Mvp.create({
    studentId,
    modalityId,
    year,
    edition: String(edition).trim(),
    justification: justification || null,
  });

  return getById(mvp.id);
}

async function update(id, payload) {
  const mvp = await Mvp.findByPk(id);
  if (!mvp) throw new HttpError(404, 'MVP não encontrado.');

  validatePayload(payload, { partial: true });

  const merged = {
    studentId: payload.studentId ?? mvp.studentId,
    modalityId: payload.modalityId ?? mvp.modalityId,
    year: payload.year ?? mvp.year,
    edition: payload.edition ?? mvp.edition,
  };

  if (payload.modalityId !== undefined) {
    const modality = await Modality.findByPk(merged.modalityId);
    if (!modality) throw new HttpError(404, 'Modalidade informada não existe.');
  }

  if (payload.studentId !== undefined || payload.modalityId !== undefined) {
    await assertStudentEligible(merged.studentId, merged.modalityId);
  }

  if (payload.modalityId !== undefined || payload.edition !== undefined) {
    await assertUniqueEdition(merged.modalityId, merged.edition, id);
  }

  await mvp.update({
    studentId: merged.studentId,
    modalityId: merged.modalityId,
    year: merged.year,
    edition: String(merged.edition).trim(),
    ...(payload.justification !== undefined ? { justification: payload.justification || null } : {}),
  });

  return getById(id);
}

async function remove(id) {
  const mvp = await Mvp.findByPk(id);
  if (!mvp) throw new HttpError(404, 'MVP não encontrado.');
  await mvp.destroy();
}

module.exports = { list, getById, create, update, remove };

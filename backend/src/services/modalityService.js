const { Op } = require('sequelize');
const Modality = require('../models/Modality');
const HttpError = require('../utils/HttpError');

const GENDERS = ['masculino', 'feminino', 'misto'];
const SORTABLE_FIELDS = ['name', 'category', 'gender', 'createdAt'];

function validatePayload({ name, category, gender }, { partial = false } = {}) {
  if (!partial || name !== undefined) {
    if (!name || !name.trim()) throw new HttpError(400, 'O nome da modalidade é obrigatório.');
  }
  if (!partial || category !== undefined) {
    if (!category || !category.trim()) throw new HttpError(400, 'A categoria é obrigatória.');
  }
  if (!partial || gender !== undefined) {
    if (!gender || !GENDERS.includes(gender)) {
      throw new HttpError(400, `Naipe inválido. Use um dos seguintes: ${GENDERS.join(', ')}.`);
    }
  }
}

/**
 * Lista modalidades com suporte a busca, filtro por naipe/categoria,
 * ordenação e paginação.
 *
 * Query params aceitos: search, gender, category, sortBy, order, page, limit.
 */
async function list(query = {}) {
  const {
    search = '',
    gender,
    category,
    sortBy = 'name',
    order = 'ASC',
    page = 1,
    limit = 10,
  } = query;

  const where = {};
  if (search) where.name = { [Op.like]: `%${search}%` };
  if (gender && GENDERS.includes(gender)) where.gender = gender;
  if (category) where.category = { [Op.like]: `%${category}%` };

  const safeSortBy = SORTABLE_FIELDS.includes(sortBy) ? sortBy : 'name';
  const safeOrder = String(order).toUpperCase() === 'DESC' ? 'DESC' : 'ASC';

  const safeLimit = Math.min(Math.max(parseInt(limit, 10) || 10, 1), 100);
  const safePage = Math.max(parseInt(page, 10) || 1, 1);
  const offset = (safePage - 1) * safeLimit;

  const { rows, count } = await Modality.findAndCountAll({
    where,
    order: [[safeSortBy, safeOrder]],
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
  const modality = await Modality.findByPk(id);
  if (!modality) throw new HttpError(404, 'Modalidade não encontrada.');
  return modality;
}

async function create(payload) {
  validatePayload(payload);
  const { name, category, gender, description } = payload;
  return Modality.create({ name: name.trim(), category: category.trim(), gender, description });
}

async function update(id, payload) {
  const modality = await getById(id);
  validatePayload(payload, { partial: true });

  const { name, category, gender, description } = payload;
  await modality.update({
    ...(name !== undefined ? { name: name.trim() } : {}),
    ...(category !== undefined ? { category: category.trim() } : {}),
    ...(gender !== undefined ? { gender } : {}),
    ...(description !== undefined ? { description } : {}),
  });

  return modality;
}

async function remove(id) {
  const modality = await getById(id);
  // NOTA: quando o model Team (Sprint 4) existir, adicionar checagem de
  // vínculo aqui para impedir/alertar exclusão de modalidade com equipes.
  await modality.destroy();
}

module.exports = { list, getById, create, update, remove, GENDERS };

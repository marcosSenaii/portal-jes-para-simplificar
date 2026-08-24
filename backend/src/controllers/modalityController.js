const modalityService = require('../services/modalityService');

async function list(req, res, next) {
  try {
    const result = await modalityService.list(req.query);
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
}

async function getById(req, res, next) {
  try {
    const modality = await modalityService.getById(req.params.id);
    return res.status(200).json({ success: true, data: { modality } });
  } catch (err) {
    return next(err);
  }
}

async function create(req, res, next) {
  try {
    const modality = await modalityService.create(req.body);
    return res.status(201).json({ success: true, data: { modality } });
  } catch (err) {
    return next(err);
  }
}

async function update(req, res, next) {
  try {
    const modality = await modalityService.update(req.params.id, req.body);
    return res.status(200).json({ success: true, data: { modality } });
  } catch (err) {
    return next(err);
  }
}

async function remove(req, res, next) {
  try {
    await modalityService.remove(req.params.id);
    return res.status(200).json({ success: true, data: null });
  } catch (err) {
    return next(err);
  }
}

module.exports = { list, getById, create, update, remove };

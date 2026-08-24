const matchService = require('../services/matchService');

async function list(req, res, next) {
  try {
    const result = await matchService.list(req.query);
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
}

async function getById(req, res, next) {
  try {
    const match = await matchService.getById(req.params.id);
    return res.status(200).json({ success: true, data: { match } });
  } catch (err) {
    return next(err);
  }
}

async function create(req, res, next) {
  try {
    const match = await matchService.create(req.body);
    return res.status(201).json({ success: true, data: { match } });
  } catch (err) {
    return next(err);
  }
}

async function update(req, res, next) {
  try {
    const match = await matchService.update(req.params.id, req.body);
    return res.status(200).json({ success: true, data: { match } });
  } catch (err) {
    return next(err);
  }
}

async function updateScore(req, res, next) {
  try {
    const result = await matchService.updateScore(req.params.id, req.body);
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
}

async function remove(req, res, next) {
  try {
    await matchService.remove(req.params.id);
    return res.status(200).json({ success: true, data: null });
  } catch (err) {
    return next(err);
  }
}

async function generate(req, res, next) {
  try {
    const result = await matchService.generateMatches(req.body);
    return res.status(201).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
}

module.exports = { list, getById, create, update, updateScore, remove, generate };

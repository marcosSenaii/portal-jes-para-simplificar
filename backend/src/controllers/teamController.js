const teamService = require('../services/teamService');

async function list(req, res, next) {
  try {
    const result = await teamService.list(req.query);
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
}

async function getById(req, res, next) {
  try {
    const team = await teamService.getById(req.params.id);
    return res.status(200).json({ success: true, data: { team } });
  } catch (err) {
    return next(err);
  }
}

async function create(req, res, next) {
  try {
    const team = await teamService.create(req.body);
    return res.status(201).json({ success: true, data: { team } });
  } catch (err) {
    return next(err);
  }
}

async function update(req, res, next) {
  try {
    const team = await teamService.update(req.params.id, req.body);
    return res.status(200).json({ success: true, data: { team } });
  } catch (err) {
    return next(err);
  }
}

async function remove(req, res, next) {
  try {
    await teamService.remove(req.params.id);
    return res.status(200).json({ success: true, data: null });
  } catch (err) {
    return next(err);
  }
}

module.exports = { list, getById, create, update, remove };

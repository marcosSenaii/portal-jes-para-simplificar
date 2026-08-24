const bracketService = require('../services/bracketService');

async function getBracket(req, res, next) {
  try {
    const result = await bracketService.getBracket(req.query.modalityId);
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getBracket };

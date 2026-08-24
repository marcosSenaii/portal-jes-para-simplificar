const standingsService = require('../services/standingsService');

async function getStandings(req, res, next) {
  try {
    const result = await standingsService.getStandings(req.query.modalityId);
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getStandings };

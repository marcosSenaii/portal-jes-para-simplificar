const searchService = require('../services/searchService');

async function search(req, res, next) {
  try {
    const result = await searchService.search(req.query.q || '');
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
}

module.exports = { search };

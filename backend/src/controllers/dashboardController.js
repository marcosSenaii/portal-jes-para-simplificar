const dashboardService = require('../services/dashboardService');

async function getDashboard(req, res, next) {
  try {
    const result = await dashboardService.getDashboard();
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getDashboard };

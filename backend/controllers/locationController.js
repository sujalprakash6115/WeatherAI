const weatherService = require('../services/weatherService');
const { asyncHandler } = require('../middleware/errorHandler');

// GET /api/location/search?q=
exports.searchLocation = asyncHandler(async (req, res) => {
  const { q, count = 10 } = req.query;

  if (!q || q.trim().length < 2) {
    return res.status(400).json({
      success: false,
      error: 'Search query must be at least 2 characters',
    });
  }

  const results = await weatherService.searchLocation(q, Math.min(Number(count) || 10, 15));

  if (results.length === 0) {
    return res.status(404).json({
      success: false,
      error:
        'No locations found. Try a city name, PIN/ZIP code (e.g. 110001), or coordinates (28.61, 77.20).',
      data: [],
    });
  }

  res.json({
    success: true,
    count: results.length,
    data: results,
  });
});

// GET /api/location/reverse?lat=&lon=
exports.reverseGeocode = asyncHandler(async (req, res) => {
  const { lat, lon } = req.query;
  if (!lat || !lon) {
    return res.status(400).json({ success: false, error: 'lat and lon required' });
  }

  const data = await weatherService.reverseGeocode(parseFloat(lat), parseFloat(lon));
  res.json({ success: true, data });
});

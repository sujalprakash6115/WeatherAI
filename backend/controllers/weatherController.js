const weatherService = require('../services/weatherService');
const { asyncHandler } = require('../middleware/errorHandler');

// GET /api/weather/current?lat=&lon=&timezone=
exports.getCurrentWeather = asyncHandler(async (req, res) => {
  const { lat, lon, timezone = 'auto' } = req.query;

  if (!lat || !lon) {
    return res.status(400).json({
      success: false,
      error: 'Latitude and longitude are required',
    });
  }

  const latitude = parseFloat(lat);
  const longitude = parseFloat(lon);

  if (Number.isNaN(latitude) || Number.isNaN(longitude)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid coordinates',
    });
  }

  if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
    return res.status(400).json({
      success: false,
      error: 'Coordinates out of valid range',
    });
  }

  const data = await weatherService.getCurrentAndForecast(
    latitude,
    longitude,
    timezone
  );

  res.json({
    success: true,
    data,
  });
});

// GET /api/weather/forecast?lat=&lon=
exports.getForecast = asyncHandler(async (req, res) => {
  const { lat, lon, timezone = 'auto' } = req.query;
  if (!lat || !lon) {
    return res.status(400).json({ success: false, error: 'lat and lon required' });
  }

  const data = await weatherService.getCurrentAndForecast(
    parseFloat(lat),
    parseFloat(lon),
    timezone
  );

  res.json({
    success: true,
    data: {
      daily: data.daily,
      hourly: data.hourly,
      timezone: data.timezone,
    },
  });
});

// GET /api/weather/historical?lat=&lon=&start=&end=
exports.getHistorical = asyncHandler(async (req, res) => {
  const { lat, lon, start, end, timezone = 'auto' } = req.query;

  if (!lat || !lon || !start || !end) {
    return res.status(400).json({
      success: false,
      error: 'lat, lon, start and end dates are required (YYYY-MM-DD)',
    });
  }

  const startDate = new Date(start);
  const endDate = new Date(end);

  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
    return res.status(400).json({
      success: false,
      error: 'Invalid date format. Use YYYY-MM-DD',
    });
  }

  if (startDate > endDate) {
    return res.status(400).json({
      success: false,
      error: 'Start date must be on or before end date',
    });
  }

  // Historical API supports roughly 1940 to ~5 days ago
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const maxPast = new Date(today);
  maxPast.setDate(maxPast.getDate() - 2);

  if (endDate > maxPast) {
    return res.status(400).json({
      success: false,
      error:
        'Historical data is only available up to approximately 2 days ago. Use the forecast endpoint for recent and future dates.',
    });
  }

  const data = await weatherService.getHistoricalWeather(
    parseFloat(lat),
    parseFloat(lon),
    start,
    end,
    timezone
  );

  res.json({ success: true, data });
});

// GET /api/weather/air-quality?lat=&lon=
exports.getAirQuality = asyncHandler(async (req, res) => {
  const { lat, lon } = req.query;
  if (!lat || !lon) {
    return res.status(400).json({ success: false, error: 'lat and lon required' });
  }

  const data = await weatherService.getAirQuality(parseFloat(lat), parseFloat(lon));
  res.json({ success: true, data });
});

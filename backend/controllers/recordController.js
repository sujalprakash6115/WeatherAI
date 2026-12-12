const WeatherRecord = require('../models/WeatherRecord');
const memoryStore = require('../services/memoryStore');
const weatherService = require('../services/weatherService');
const { asyncHandler } = require('../middleware/errorHandler');

// Shared flag set by server.js
let useMemory = false;
exports.setUseMemory = (val) => {
  useMemory = val;
};

const isValidObjectId = (id) => /^[a-f\d]{24}$/i.test(id) || String(id).startsWith('mem_');

// POST /api/records
exports.createRecord = asyncHandler(async (req, res) => {
  const {
    locationName,
    country,
    latitude,
    longitude,
    startDate,
    endDate,
    notes,
    fetchWeather = true,
  } = req.body;

  if (!locationName || latitude == null || longitude == null || !startDate || !endDate) {
    return res.status(400).json({
      success: false,
      error: 'locationName, latitude, longitude, startDate and endDate are required',
    });
  }

  const start = new Date(startDate);
  const end = new Date(endDate);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return res.status(400).json({ success: false, error: 'Invalid date format' });
  }
  if (start > end) {
    return res.status(400).json({ success: false, error: 'Start date must be on or before end date' });
  }

  let weatherData = {};
  let dailyForecast = [];

  if (fetchWeather) {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const endOnly = new Date(end);
      endOnly.setHours(0, 0, 0, 0);

      if (endOnly < today) {
        // Historical range
        const hist = await weatherService.getHistoricalWeather(
          latitude,
          longitude,
          startDate.slice(0, 10),
          endDate.slice(0, 10)
        );
        dailyForecast = hist.daily || [];
        if (dailyForecast.length) {
          const last = dailyForecast[dailyForecast.length - 1];
          weatherData = {
            temperature: last.tempMean ?? last.tempMax,
            weatherCode: last.weatherCode,
            weatherDescription: last.weatherDescription,
            summary: `Historical: ${last.tempMin}–${last.tempMax}°C`,
          };
        }
      } else {
        const forecast = await weatherService.getCurrentAndForecast(latitude, longitude);
        weatherData = {
          temperature: forecast.current.temperature,
          feelsLike: forecast.current.feelsLike,
          humidity: forecast.current.humidity,
          windSpeed: forecast.current.windSpeed,
          windDirection: forecast.current.windDirection,
          pressure: forecast.current.pressure,
          uvIndex: forecast.current.uvIndex,
          precipitation: forecast.current.precipitation,
          weatherCode: forecast.current.weatherCode,
          weatherDescription: forecast.current.weatherDescription,
          summary: forecast.current.weatherDescription,
        };
        dailyForecast = (forecast.daily || []).map((d) => ({
          date: d.date,
          tempMax: d.tempMax,
          tempMin: d.tempMin,
          weatherCode: d.weatherCode,
          precipitationProbability: d.precipitationProbability,
          windSpeed: d.windSpeedMax,
        }));
      }
    } catch (err) {
      console.warn('Weather fetch during create failed:', err.message);
    }
  }

  const payload = {
    locationName,
    country: country || '',
    latitude: Number(latitude),
    longitude: Number(longitude),
    startDate: start,
    endDate: end,
    weatherData,
    dailyForecast,
    notes: notes || '',
  };

  let record;
  if (useMemory) {
    record = await memoryStore.create(payload);
  } else {
    record = await WeatherRecord.create(payload);
  }

  res.status(201).json({ success: true, data: record });
});

// GET /api/records
exports.getRecords = asyncHandler(async (req, res) => {
  let records;
  if (useMemory) {
    records = await memoryStore.findAll();
  } else {
    records = await WeatherRecord.find().sort({ createdAt: -1 }).lean();
  }
  res.json({ success: true, count: records.length, data: records });
});

// GET /api/records/:id
exports.getRecord = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    return res.status(400).json({ success: false, error: 'Invalid record id' });
  }

  let record;
  if (useMemory || String(id).startsWith('mem_')) {
    record = await memoryStore.findById(id);
  } else {
    record = await WeatherRecord.findById(id).lean();
  }

  if (!record) {
    return res.status(404).json({ success: false, error: 'Record not found' });
  }
  res.json({ success: true, data: record });
});

// PUT /api/records/:id
exports.updateRecord = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    return res.status(400).json({ success: false, error: 'Invalid record id' });
  }

  const allowed = ['locationName', 'country', 'latitude', 'longitude', 'startDate', 'endDate', 'notes'];
  const updates = {};
  for (const key of allowed) {
    if (req.body[key] !== undefined) updates[key] = req.body[key];
  }

  if (updates.startDate && updates.endDate) {
    const s = new Date(updates.startDate);
    const e = new Date(updates.endDate);
    if (s > e) {
      return res.status(400).json({ success: false, error: 'Start date must be on or before end date' });
    }
  }

  let record;
  if (useMemory || String(id).startsWith('mem_')) {
    record = await memoryStore.update(id, updates);
  } else {
    record = await WeatherRecord.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    });
  }

  if (!record) {
    return res.status(404).json({ success: false, error: 'Record not found' });
  }
  res.json({ success: true, data: record });
});

// DELETE /api/records/:id
exports.deleteRecord = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    return res.status(400).json({ success: false, error: 'Invalid record id' });
  }

  let deleted = false;
  if (useMemory || String(id).startsWith('mem_')) {
    deleted = await memoryStore.delete(id);
  } else {
    const result = await WeatherRecord.findByIdAndDelete(id);
    deleted = !!result;
  }

  if (!deleted) {
    return res.status(404).json({ success: false, error: 'Record not found' });
  }
  res.json({ success: true, message: 'Record deleted' });
});

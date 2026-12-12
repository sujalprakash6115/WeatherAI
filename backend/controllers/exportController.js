const WeatherRecord = require('../models/WeatherRecord');
const memoryStore = require('../services/memoryStore');
const { asyncHandler } = require('../middleware/errorHandler');

let useMemory = false;
exports.setUseMemory = (val) => {
  useMemory = val;
};

async function getAllRecords() {
  if (useMemory) return memoryStore.findAll();
  return WeatherRecord.find().sort({ createdAt: -1 }).lean();
}

// GET /api/export/json
exports.exportJSON = asyncHandler(async (req, res) => {
  const records = await getAllRecords();
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Content-Disposition', 'attachment; filename="weatherwise-records.json"');
  res.send(JSON.stringify({ exportedAt: new Date().toISOString(), count: records.length, records }, null, 2));
});

// GET /api/export/csv
exports.exportCSV = asyncHandler(async (req, res) => {
  const records = await getAllRecords();

  const headers = [
    'id',
    'locationName',
    'country',
    'latitude',
    'longitude',
    'startDate',
    'endDate',
    'temperature',
    'weatherDescription',
    'humidity',
    'windSpeed',
    'notes',
    'createdAt',
  ];

  const escape = (val) => {
    if (val == null) return '';
    const s = String(val);
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };

  const rows = records.map((r) =>
    [
      r._id,
      r.locationName,
      r.country,
      r.latitude,
      r.longitude,
      r.startDate ? new Date(r.startDate).toISOString().slice(0, 10) : '',
      r.endDate ? new Date(r.endDate).toISOString().slice(0, 10) : '',
      r.weatherData?.temperature,
      r.weatherData?.weatherDescription,
      r.weatherData?.humidity,
      r.weatherData?.windSpeed,
      r.notes,
      r.createdAt ? new Date(r.createdAt).toISOString() : '',
    ]
      .map(escape)
      .join(',')
  );

  const csv = [headers.join(','), ...rows].join('\n');

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="weatherwise-records.csv"');
  res.send(csv);
});

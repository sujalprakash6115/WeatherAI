const express = require('express');
const router = express.Router();

const weatherController = require('../controllers/weatherController');
const locationController = require('../controllers/locationController');
const recordController = require('../controllers/recordController');
const exportController = require('../controllers/exportController');
const aiController = require('../controllers/aiController');

// Weather
router.get('/weather/current', weatherController.getCurrentWeather);
router.get('/weather/forecast', weatherController.getForecast);
router.get('/weather/historical', weatherController.getHistorical);
router.get('/weather/air-quality', weatherController.getAirQuality);

// Location
router.get('/location/search', locationController.searchLocation);
router.get('/location/reverse', locationController.reverseGeocode);

// CRUD Records
router.post('/records', recordController.createRecord);
router.get('/records', recordController.getRecords);
router.get('/records/:id', recordController.getRecord);
router.put('/records/:id', recordController.updateRecord);
router.delete('/records/:id', recordController.deleteRecord);

// Export
router.get('/export/json', exportController.exportJSON);
router.get('/export/csv', exportController.exportCSV);

// AI
router.post('/ai/assistant', aiController.askAssistant);

// Health
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'WeatherWise AI API is running',
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;

const { askAI } = require('../services/aiService');
const weatherService = require('../services/weatherService');
const { asyncHandler } = require('../middleware/errorHandler');

// POST /api/ai/assistant
// body: { question, lat, lon, locationName? }
exports.askAssistant = asyncHandler(async (req, res) => {
  const { question, lat, lon, locationName } = req.body;

  if (!question || typeof question !== 'string' || question.trim().length < 3) {
    return res.status(400).json({
      success: false,
      error: 'A meaningful question is required (min 3 characters)',
    });
  }

  let weatherContext = { locationName: locationName || 'Unknown' };

  if (lat != null && lon != null) {
    try {
      const data = await weatherService.getCurrentAndForecast(
        parseFloat(lat),
        parseFloat(lon)
      );
      weatherContext = {
        ...weatherContext,
        latitude: data.latitude,
        longitude: data.longitude,
        current: data.current,
        daily: data.daily,
      };
    } catch (err) {
      console.warn('Could not fetch weather for AI context:', err.message);
    }
  }

  const result = await askAI(question.trim(), weatherContext);

  res.json({
    success: true,
    data: {
      question: question.trim(),
      answer: result.answer,
      source: result.source,
      warning: result.warning || null,
    },
  });
});

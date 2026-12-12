require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const connectDB = require('./config/db');
const routes = require('./routes');
const { errorHandler, notFound } = require('./middleware/errorHandler');
const recordController = require('./controllers/recordController');
const exportController = require('./controllers/exportController');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(helmet({ contentSecurityPolicy: false }));
app.use(
  cors({
    origin: process.env.FRONTEND_URL || ['http://localhost:5173', 'http://127.0.0.1:5173'],
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// API routes
app.use('/api', routes);

// Root
app.get('/', (req, res) => {
  res.json({
    name: 'WeatherAI API',
    version: '1.0.0',
    author: 'Sujal Prakash',
    docs: '/api/health',
  });
});

// 404 + error handler
app.use(notFound);
app.use(errorHandler);

async function start() {
  const dbConnected = await connectDB();
  if (!dbConnected) {
    recordController.setUseMemory(true);
    exportController.setUseMemory(true);
    console.log('Using in-memory store for weather records');
  }

  app.listen(PORT, () => {
    console.log(`WeatherWise AI backend running on http://localhost:${PORT}`);
    console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

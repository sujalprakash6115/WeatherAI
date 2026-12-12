const mongoose = require('mongoose');

const weatherDataSchema = new mongoose.Schema(
  {
    temperature: { type: Number },
    feelsLike: { type: Number },
    humidity: { type: Number },
    windSpeed: { type: Number },
    windDirection: { type: Number },
    pressure: { type: Number },
    visibility: { type: Number },
    uvIndex: { type: Number },
    precipitation: { type: Number },
    weatherCode: { type: Number },
    weatherDescription: { type: String },
    summary: { type: String },
  },
  { _id: false }
);

const weatherRecordSchema = new mongoose.Schema(
  {
    locationName: {
      type: String,
      required: [true, 'Location name is required'],
      trim: true,
    },
    country: {
      type: String,
      trim: true,
      default: '',
    },
    latitude: {
      type: Number,
      required: true,
    },
    longitude: {
      type: Number,
      required: true,
    },
    startDate: {
      type: Date,
      required: [true, 'Start date is required'],
    },
    endDate: {
      type: Date,
      required: [true, 'End date is required'],
    },
    weatherData: {
      type: weatherDataSchema,
      default: {},
    },
    dailyForecast: {
      type: [
        {
          date: String,
          tempMax: Number,
          tempMin: Number,
          weatherCode: Number,
          precipitationProbability: Number,
          windSpeed: Number,
        },
      ],
      default: [],
    },
    notes: {
      type: String,
      default: '',
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

// Validation: startDate <= endDate
weatherRecordSchema.pre('validate', function (next) {
  if (this.startDate && this.endDate && this.startDate > this.endDate) {
    this.invalidate('endDate', 'End date must be on or after start date');
  }
  next();
});

module.exports = mongoose.model('WeatherRecord', weatherRecordSchema);

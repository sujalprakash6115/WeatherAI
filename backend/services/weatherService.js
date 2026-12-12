const axios = require('axios');

const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
const HISTORICAL_URL = 'https://archive-api.open-meteo.com/v1/archive';
const AIR_QUALITY_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality';

const WEATHER_CODES = {
  0: 'Clear sky',
  1: 'Mainly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Fog',
  48: 'Depositing rime fog',
  51: 'Light drizzle',
  53: 'Moderate drizzle',
  55: 'Dense drizzle',
  56: 'Light freezing drizzle',
  57: 'Dense freezing drizzle',
  61: 'Slight rain',
  63: 'Moderate rain',
  65: 'Heavy rain',
  66: 'Light freezing rain',
  67: 'Heavy freezing rain',
  71: 'Slight snow fall',
  73: 'Moderate snow fall',
  75: 'Heavy snow fall',
  77: 'Snow grains',
  80: 'Slight rain showers',
  81: 'Moderate rain showers',
  82: 'Violent rain showers',
  85: 'Slight snow showers',
  86: 'Heavy snow showers',
  95: 'Thunderstorm',
  96: 'Thunderstorm with slight hail',
  99: 'Thunderstorm with heavy hail',
};

function getWeatherDescription(code) {
  return WEATHER_CODES[code] || 'Unknown';
}

function looksLikePostal(q) {
  return /^\d{3,10}$/.test(q) || /^[A-Z0-9]{2,10}(\s?[A-Z0-9]{1,4})?$/i.test(q);
}

/**
 * Open-Meteo geocoding (cities, towns, landmarks)
 */
async function searchOpenMeteo(query, count) {
  const { data } = await axios.get(GEOCODING_URL, {
    params: {
      name: query,
      count,
      language: 'en',
      format: 'json',
    },
    timeout: 10000,
  });

  if (!data.results?.length) return [];

  return data.results.map((r) => ({
    id: r.id ?? `om-${r.latitude}-${r.longitude}`,
    name: r.name,
    country: r.country || '',
    countryCode: r.country_code || '',
    admin1: r.admin1 || '',
    admin2: r.admin2 || '',
    latitude: r.latitude,
    longitude: r.longitude,
    timezone: r.timezone || 'auto',
    population: r.population,
    elevation: r.elevation,
    featureCode: r.feature_code,
    precision: 'place',
    source: 'open-meteo',
  }));
}

/**
 * Nominatim / OpenStreetMap — excellent for postcodes, PIN codes, small areas
 * Requires a valid User-Agent per OSM usage policy
 */
async function searchNominatim(query, count = 8) {
  const { data } = await axios.get(NOMINATIM_URL, {
    params: {
      q: query,
      format: 'json',
      addressdetails: 1,
      limit: count,
    },
    headers: {
      'User-Agent': 'WeatherAI-WeatherApp/1.0 (educational-project)',
      'Accept-Language': 'en',
    },
    timeout: 12000,
  });

  if (!Array.isArray(data) || data.length === 0) return [];

  return data.map((r, i) => {
    const addr = r.address || {};
    const name =
      addr.city ||
      addr.town ||
      addr.village ||
      addr.suburb ||
      addr.neighbourhood ||
      addr.hamlet ||
      addr.county ||
      r.name ||
      r.display_name?.split(',')[0] ||
      'Location';

    const postcode = addr.postcode || '';
    const displayBits = [
      name,
      postcode && postcode !== query ? postcode : null,
      addr.state || addr.region,
      addr.country,
    ].filter(Boolean);

    return {
      id: r.place_id || `nom-${i}-${r.lat}`,
      name: postcode && looksLikePostal(query) ? `${name} (${postcode})` : name,
      country: addr.country || '',
      countryCode: (addr.country_code || '').toUpperCase(),
      admin1: addr.state || addr.region || '',
      admin2: addr.county || addr.city_district || '',
      latitude: parseFloat(r.lat),
      longitude: parseFloat(r.lon),
      timezone: 'auto',
      population: undefined,
      elevation: undefined,
      featureCode: r.type || r.class,
      precision: postcode || looksLikePostal(query) ? 'postal' : 'place',
      source: 'nominatim',
      displayName: r.display_name,
      label: displayBits.join(', '),
    };
  });
}

/**
 * Unified search: Open-Meteo first, Nominatim fallback (especially for PIN/ZIP)
 */
async function searchLocation(query, count = 10) {
  if (!query || query.trim().length < 2) {
    throw new Error('Search query must be at least 2 characters');
  }

  const q = query.trim();
  const postal = looksLikePostal(q);

  // 1) Always try Open-Meteo
  let results = [];
  try {
    results = await searchOpenMeteo(q, postal ? 12 : count);
  } catch (err) {
    console.warn('Open-Meteo geocoding failed:', err.message);
  }

  // 2) For postal/PIN or empty results → Nominatim (handles 110001, US ZIP, etc.)
  if (results.length === 0 || postal) {
    try {
      const nom = await searchNominatim(q, count);
      if (postal) {
        // Prefer Nominatim for pin codes — more accurate small-area hits
        results = nom.length ? nom : results;
      } else if (results.length === 0) {
        results = nom;
      } else {
        // Merge unique coords
        const seen = new Set(results.map((r) => `${r.latitude.toFixed(3)},${r.longitude.toFixed(3)}`));
        for (const n of nom) {
          const key = `${n.latitude.toFixed(3)},${n.longitude.toFixed(3)}`;
          if (!seen.has(key)) {
            results.push(n);
            seen.add(key);
          }
        }
      }
    } catch (err) {
      console.warn('Nominatim geocoding failed:', err.message);
    }
  }

  if (postal && results.length > 1) {
    results = results.sort((a, b) => {
      if (a.precision === 'postal' && b.precision !== 'postal') return -1;
      if (b.precision === 'postal' && a.precision !== 'postal') return 1;
      return (a.population || 1e12) - (b.population || 1e12);
    });
  }

  return results.slice(0, count);
}

async function reverseGeocode(lat, lon) {
  try {
    const { data } = await axios.get('https://nominatim.openstreetmap.org/reverse', {
      params: { lat, lon, format: 'json', addressdetails: 1 },
      headers: { 'User-Agent': 'WeatherAI-WeatherApp/1.0 (educational-project)' },
      timeout: 10000,
    });
    const addr = data.address || {};
    return {
      latitude: Number(lat),
      longitude: Number(lon),
      name:
        addr.city ||
        addr.town ||
        addr.village ||
        addr.suburb ||
        data.name ||
        `Location (${Number(lat).toFixed(3)}, ${Number(lon).toFixed(3)})`,
      country: addr.country || '',
      admin1: addr.state || '',
      timezone: 'auto',
    };
  } catch {
    return {
      latitude: Number(lat),
      longitude: Number(lon),
      name: `Location (${Number(lat).toFixed(3)}, ${Number(lon).toFixed(3)})`,
      country: '',
      timezone: 'auto',
    };
  }
}

async function getCurrentAndForecast(lat, lon, timezone = 'auto') {
  const { data } = await axios.get(FORECAST_URL, {
    params: {
      latitude: lat,
      longitude: lon,
      current: [
        'temperature_2m',
        'relative_humidity_2m',
        'apparent_temperature',
        'precipitation',
        'weather_code',
        'cloud_cover',
        'pressure_msl',
        'surface_pressure',
        'wind_speed_10m',
        'wind_direction_10m',
        'wind_gusts_10m',
        'uv_index',
        'is_day',
      ].join(','),
      hourly: [
        'temperature_2m',
        'precipitation_probability',
        'weather_code',
        'wind_speed_10m',
      ].join(','),
      daily: [
        'weather_code',
        'temperature_2m_max',
        'temperature_2m_min',
        'apparent_temperature_max',
        'apparent_temperature_min',
        'sunrise',
        'sunset',
        'uv_index_max',
        'precipitation_sum',
        'precipitation_probability_max',
        'wind_speed_10m_max',
        'wind_gusts_10m_max',
      ].join(','),
      timezone,
      forecast_days: 5,
      past_days: 2,
    },
    timeout: 12000,
  });

  const current = data.current || {};
  const daily = data.daily || {};

  const currentWeather = {
    temperature: current.temperature_2m,
    feelsLike: current.apparent_temperature,
    humidity: current.relative_humidity_2m,
    precipitation: current.precipitation,
    weatherCode: current.weather_code,
    weatherDescription: getWeatherDescription(current.weather_code),
    cloudCover: current.cloud_cover,
    pressure: current.pressure_msl || current.surface_pressure,
    windSpeed: current.wind_speed_10m,
    windDirection: current.wind_direction_10m,
    windGusts: current.wind_gusts_10m,
    uvIndex: current.uv_index,
    isDay: current.is_day === 1,
    time: current.time,
  };

  const fiveDayForecast = (daily.time || []).slice(0, 7).map((date, i) => ({
    date,
    weatherCode: daily.weather_code?.[i],
    weatherDescription: getWeatherDescription(daily.weather_code?.[i]),
    tempMax: daily.temperature_2m_max?.[i],
    tempMin: daily.temperature_2m_min?.[i],
    feelsLikeMax: daily.apparent_temperature_max?.[i],
    feelsLikeMin: daily.apparent_temperature_min?.[i],
    sunrise: daily.sunrise?.[i],
    sunset: daily.sunset?.[i],
    uvIndexMax: daily.uv_index_max?.[i],
    precipitationSum: daily.precipitation_sum?.[i],
    precipitationProbability: daily.precipitation_probability_max?.[i],
    windSpeedMax: daily.wind_speed_10m_max?.[i],
    windGustsMax: daily.wind_gusts_10m_max?.[i],
  }));

  return {
    latitude: data.latitude,
    longitude: data.longitude,
    timezone: data.timezone,
    elevation: data.elevation,
    current: currentWeather,
    daily: fiveDayForecast,
    hourly: data.hourly
      ? {
          time: data.hourly.time || [],
          temperature: data.hourly.temperature_2m || [],
          precipitationProbability: data.hourly.precipitation_probability || [],
          weatherCode: data.hourly.weather_code || [],
          windSpeed: data.hourly.wind_speed_10m || [],
        }
      : null,
  };
}

async function getHistoricalWeather(lat, lon, startDate, endDate, timezone = 'auto') {
  const { data } = await axios.get(HISTORICAL_URL, {
    params: {
      latitude: lat,
      longitude: lon,
      start_date: startDate,
      end_date: endDate,
      daily: [
        'weather_code',
        'temperature_2m_max',
        'temperature_2m_min',
        'temperature_2m_mean',
        'precipitation_sum',
        'wind_speed_10m_max',
      ].join(','),
      timezone,
    },
    timeout: 15000,
  });

  const daily = data.daily || {};
  const days = (daily.time || []).map((date, i) => ({
    date,
    weatherCode: daily.weather_code?.[i],
    weatherDescription: getWeatherDescription(daily.weather_code?.[i]),
    tempMax: daily.temperature_2m_max?.[i],
    tempMin: daily.temperature_2m_min?.[i],
    tempMean: daily.temperature_2m_mean?.[i],
    precipitationSum: daily.precipitation_sum?.[i],
    windSpeedMax: daily.wind_speed_10m_max?.[i],
  }));

  return {
    latitude: data.latitude,
    longitude: data.longitude,
    timezone: data.timezone,
    daily: days,
  };
}

async function getAirQuality(lat, lon) {
  const { data } = await axios.get(AIR_QUALITY_URL, {
    params: {
      latitude: lat,
      longitude: lon,
      current: [
        'european_aqi',
        'us_aqi',
        'pm10',
        'pm2_5',
        'carbon_monoxide',
        'nitrogen_dioxide',
        'sulphur_dioxide',
        'ozone',
        'uv_index',
      ].join(','),
      timezone: 'auto',
    },
    timeout: 10000,
  });

  const current = data.current || {};
  return {
    latitude: data.latitude,
    longitude: data.longitude,
    time: current.time,
    europeanAqi: current.european_aqi,
    usAqi: current.us_aqi,
    pm10: current.pm10,
    pm25: current.pm2_5,
    carbonMonoxide: current.carbon_monoxide,
    nitrogenDioxide: current.nitrogen_dioxide,
    sulphurDioxide: current.sulphur_dioxide,
    ozone: current.ozone,
    uvIndex: current.uv_index,
  };
}

function isPastDate(dateStr) {
  const d = new Date(dateStr);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return d < today;
}

function isFutureDate(dateStr) {
  const d = new Date(dateStr);
  const today = new Date();
  today.setHours(23, 59, 59, 999);
  return d > today;
}

module.exports = {
  searchLocation,
  reverseGeocode,
  getCurrentAndForecast,
  getHistoricalWeather,
  getAirQuality,
  getWeatherDescription,
  isPastDate,
  isFutureDate,
  WEATHER_CODES,
};

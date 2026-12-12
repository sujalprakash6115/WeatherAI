/**
 * AI Weather Assistant
 * Uses real weather context. Falls back to intelligent rule-based answers
 * when no LLM API key is configured.
 */

function buildContextSummary(weather) {
  if (!weather || !weather.current) {
    return 'No current weather data available.';
  }
  const c = weather.current;
  const daily = weather.daily?.[0];
  return `
Location: ${weather.locationName || 'Unknown'} (${weather.latitude?.toFixed(2)}, ${weather.longitude?.toFixed(2)})
Current temperature: ${c.temperature}°C (feels like ${c.feelsLike}°C)
Condition: ${c.weatherDescription}
Humidity: ${c.humidity}%
Wind: ${c.windSpeed} km/h
UV Index: ${c.uvIndex}
Precipitation: ${c.precipitation} mm
${daily ? `Today high/low: ${daily.tempMax}°C / ${daily.tempMin}°C, rain chance ${daily.precipitationProbability}%` : ''}
`.trim();
}

function ruleBasedAnswer(question, weather) {
  const q = (question || '').toLowerCase();
  const c = weather?.current || {};
  const daily = weather?.daily?.[0] || {};
  const temp = c.temperature ?? daily.tempMax ?? 20;
  const rainProb = daily.precipitationProbability ?? (c.precipitation > 0 ? 80 : 10);
  const uv = c.uvIndex ?? daily.uvIndexMax ?? 3;
  const wind = c.windSpeed ?? daily.windSpeedMax ?? 5;
  const desc = (c.weatherDescription || '').toLowerCase();

  // Clothing
  if (q.includes('clothes') || q.includes('wear') || q.includes('outfit')) {
    if (temp >= 28) {
      return `It's quite warm at around ${temp}°C. Wear light, breathable clothing such as a t-shirt, shorts or a light dress. Prefer light colours and natural fabrics. Don't forget sunscreen and a hat if you'll be outdoors.`;
    }
    if (temp >= 20) {
      return `Pleasant temperature around ${temp}°C. A t-shirt or light shirt with jeans/chinos works well. Consider a light jacket for the evening if the temperature drops.`;
    }
    if (temp >= 12) {
      return `It's cooler at about ${temp}°C. A long-sleeve shirt or light sweater plus trousers is recommended. Add a jacket if you'll be outside for long.`;
    }
    if (temp >= 5) {
      return `Cold conditions (${temp}°C). Wear a warm coat, layers, and closed shoes. A scarf and gloves will make you more comfortable.`;
    }
    return `Very cold (${temp}°C). Bundle up with a heavy coat, thermal layers, gloves, scarf and a warm hat. Limit time outdoors if possible.`;
  }

  // Umbrella / rain
  if (q.includes('umbrella') || q.includes('rain') || q.includes('precip')) {
    if (rainProb >= 60 || desc.includes('rain') || desc.includes('drizzle') || desc.includes('shower')) {
      return `Yes — there is a significant chance of rain (${rainProb}% probability / current condition: ${c.weatherDescription || 'wet'}). Carry an umbrella or waterproof jacket.`;
    }
    if (rainProb >= 30) {
      return `There is a moderate chance of rain (~${rainProb}%). An umbrella is a good idea if you'll be out for a while, especially later in the day.`;
    }
    return `Rain looks unlikely right now (chance around ${rainProb}%). You can leave the umbrella at home, but keep an eye on updates if plans change.`;
  }

  // Travel / outdoor
  if (q.includes('travel') || q.includes('trip') || q.includes('journey') || q.includes('suitable for outdoor') || q.includes('outdoor activ')) {
    const issues = [];
    if (rainProb >= 50) issues.push('rain is likely');
    if (temp >= 35) issues.push('extreme heat');
    if (temp <= 0) issues.push('freezing temperatures');
    if (wind >= 40) issues.push('strong winds');
    if (uv >= 8) issues.push('very high UV');

    if (issues.length === 0) {
      return `Conditions look favourable for travel and outdoor activities. Temperature is around ${temp}°C with ${c.weatherDescription || 'reasonable'} skies. Enjoy your plans!`;
    }
    return `Travel/outdoor activities are possible but take care: ${issues.join(', ')}. Current condition: ${c.weatherDescription || 'variable'}, ~${temp}°C. Plan accordingly and check updates before leaving.`;
  }

  // High temperature precautions
  if (q.includes('hot') || q.includes('heat') || q.includes('high temperature') || q.includes('precaution')) {
    if (temp >= 32) {
      return `High temperatures (${temp}°C). Stay hydrated, avoid peak sun hours (11am–4pm), wear light clothing and sunscreen, and never leave children or pets in parked cars. Seek shade or air-conditioned spaces when possible.`;
    }
    if (temp >= 25) {
      return `Warm day (${temp}°C). Drink water regularly, use sunscreen (UV index ~${uv}), and take short breaks in the shade if doing outdoor work or exercise.`;
    }
    return `Temperature is moderate (${temp}°C). Standard precautions apply — stay hydrated and protect skin if UV is elevated (current UV ~${uv}).`;
  }

  // Default helpful answer
  return `Based on the latest data: ${c.weatherDescription || 'variable conditions'}, temperature ${temp}°C (feels like ${c.feelsLike ?? temp}°C), humidity ${c.humidity ?? 'N/A'}%, wind ${wind} km/h. Rain probability today ~${rainProb}%. Ask me about clothing, umbrellas, outdoor activities or travel suitability for more specific advice.`;
}

async function askAI(question, weatherContext) {
  const context = buildContextSummary(weatherContext);
  const apiKey = process.env.OPENAI_API_KEY;
  const baseURL = process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1';
  const model = process.env.AI_MODEL || 'gpt-4o-mini';

  // Rule-based fallback (always works, no key needed)
  if (!apiKey) {
    return {
      answer: ruleBasedAnswer(question, weatherContext),
      source: 'rule-based',
      contextUsed: context,
    };
  }

  try {
    const axios = require('axios');
    const { data } = await axios.post(
      `${baseURL}/chat/completions`,
      {
        model,
        messages: [
          {
            role: 'system',
            content:
              'You are a helpful weather assistant. Answer briefly and practically using ONLY the provided weather context. Do not invent weather numbers. Give clear recommendations for clothing, travel, outdoor activities and safety.',
          },
          {
            role: 'user',
            content: `Weather context:\n${context}\n\nUser question: ${question}`,
          },
        ],
        temperature: 0.4,
        max_tokens: 350,
      },
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        timeout: 20000,
      }
    );

    const answer = data.choices?.[0]?.message?.content?.trim();
    return {
      answer: answer || ruleBasedAnswer(question, weatherContext),
      source: 'llm',
      contextUsed: context,
    };
  } catch (err) {
    console.error('AI service error:', err.message);
    return {
      answer: ruleBasedAnswer(question, weatherContext),
      source: 'rule-based-fallback',
      contextUsed: context,
      warning: 'LLM unavailable, used rule-based recommendations',
    };
  }
}

module.exports = { askAI, ruleBasedAnswer, buildContextSummary };

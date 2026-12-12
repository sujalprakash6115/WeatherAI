# WeatherAI

**Weather intelligence for everyday decisions.**

Live forecasts, PIN/ZIP search, interactive maps, air quality, history CRUD, exports, and an AI assistant — built by **Sujal Prakash**.

---

## Features

- Search by **city**, **landmark**, **PIN / ZIP / postal code**, or **lat, lon**
- Current GPS location
- Real-time weather + **5-day forecast** (Open-Meteo)
- Hourly temperature chart
- Air quality dashboard
- Interactive dark map (Leaflet + Carto) with tight zoom for pins
- Search history with full **CRUD**
- **JSON & CSV** export
- AI Weather Assistant (rule-based + optional LLM)
- Premium dark ops theme + light mode

---

## Stack

| Layer    | Tech |
|----------|------|
| Frontend | React, Vite, Tailwind CSS, React Router, Axios, Recharts, Leaflet |
| Backend  | Node.js, Express, Mongoose |
| Data     | MongoDB (or in-memory fallback) |
| Weather  | Open-Meteo (forecast, historical, air quality) |
| Places   | Open-Meteo geocoding + **Nominatim** (PIN / postal codes) |

---

## Quick start

### Backend

```bash
cd backend
cp .env.example .env
# Optional: set MONGODB_URI
npm install
npm run dev
# → http://localhost:5000
```

### Frontend

```bash
cd frontend
npm install
npm run dev
# → http://localhost:5173
```

Vite proxies `/api` to the backend.

### Optional LLM for AI Assistant

In `backend/.env`:

```
OPENAI_API_KEY=sk-...
OPENAI_BASE_URL=https://api.openai.com/v1
AI_MODEL=gpt-4o-mini
```

Without a key, the assistant still answers using live weather context (rule engine).

---

## PIN / postal codes

Examples that resolve via Nominatim:

- India PIN: `110001`
- US ZIP: `10001`
- Coordinates: `28.6139, 77.2090`

---

## API (summary)

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/location/search?q=` | Geocode / PIN search |
| GET | `/api/weather/current` | Current + 5-day |
| GET | `/api/weather/air-quality` | AQI |
| CRUD | `/api/records` | Saved searches |
| GET | `/api/export/json` · `/csv` | Export |
| POST | `/api/ai/assistant` | AI recommendations |

---

## License

MIT © Sujal Prakash

# WeatherWise AI – Architecture

## High-level

```
Browser (React SPA)
    │  REST / JSON
    ▼
Express API (Node)
    ├── Open-Meteo (weather, geocoding, air quality)
    ├── MongoDB (or in-memory store)
    └── Optional LLM (OpenAI-compatible)
```

## Frontend

- Vite + React SPA
- Client-side routing (React Router)
- Tailwind for styling, dark/light theme via CSS class
- Axios client with proxy in development
- Context for selected location + weather cache

## Backend

- Layered: routes → controllers → services → models
- Weather service encapsulates all Open-Meteo calls
- Record controller switches between Mongoose and memory store
- Central error handler + async wrapper
- CORS limited to frontend origin

## Data flow (search → weather)

1. User types location → `GET /api/location/search`
2. User selects result → `GET /api/weather/current?lat=&lon=`
3. Frontend renders current + daily + hourly chart
4. Optional: `POST /api/records` to persist

## AI Assistant

1. Frontend sends question + lat/lon
2. Backend fetches fresh weather context
3. If `OPENAI_API_KEY` present → LLM with strict system prompt
4. Else → deterministic rule engine over the same context

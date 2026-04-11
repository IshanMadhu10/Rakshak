# 🛡️ Rakshak – Backend API

Express.js backend for the Rakshak Disaster Early Warning Platform.

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env
# Edit .env and add your API keys (optional – falls back to seed data)

# 3. Start server
npm start          # production
npm run dev        # development (auto-restarts on file change, Node 18+)
```

Server starts at **http://localhost:4000**

---

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/health` | Health check + key status |
| GET | `/api/weather` | Live weather & AQI for Patna |
| GET | `/api/alerts` | Active disaster alerts (filter: `?sev=high,medium`) |
| GET | `/api/shelters` | Shelters / hospitals / food camps (filter: `?type=shelter`) |
| GET | `/api/news` | News ticker items |
| GET | `/api/reports` | All crowd-sourced reports |
| POST | `/api/reports` | Submit a new report `{ type, loc, desc, icon }` |
| POST | `/api/sos` | Send SOS signal `{ lat, lon, locationLabel }` |
| GET | `/api/sos` | Admin: view all SOS logs |
| POST | `/api/chat` | AI chat proxy `{ messages: [{role, content}] }` |

---

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `PORT` | No | Server port (default `4000`) |
| `OWM_KEY` | Optional | OpenWeatherMap API key for live weather |
| `ANTHROPIC_KEY` | Optional | Anthropic key for AI chat proxy |

Get a **free** OpenWeatherMap key at https://openweathermap.org/api  
Get an Anthropic key at https://console.anthropic.com

---

## Connecting the Frontend

See **INTEGRATION.js** for the exact code changes needed in your HTML.

The 7 integration points are:

1. Add `const API = "http://localhost:4000/api"` constant
2. Replace hard-coded `W` / `AQI_D` with `useWeather()` hook
3. Replace hard-coded `ALERTS` array with a fetch inside `AlertPanel`
4. Replace hard-coded `SHELTERS` array with a fetch inside `ShelterList`
5. Replace hard-coded `NEWS` array with a fetch inside `Ticker`
6. Post crowd reports to `POST /api/reports` instead of local state only
7. Route AI chat through `POST /api/chat` (removes API key from browser)

---

## Data Persistence

Reports and SOS logs are stored in **data.json** (auto-created on first run).  
For production, swap the `loadData()` / `saveData()` helpers in `server.js`  
with any database (PostgreSQL, MongoDB, Firebase, etc.) — the API surface stays identical.

---

## Deployment Checklist

- [ ] Set `ANTHROPIC_KEY` and `OWM_KEY` in environment
- [ ] Change CORS origin from `"*"` to your frontend domain
- [ ] Serve behind HTTPS (use nginx or a PaaS like Railway / Render)
- [ ] Replace `data.json` store with a real database
- [ ] Add rate limiting (`express-rate-limit`) on `/api/sos` and `/api/chat`

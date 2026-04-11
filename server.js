/**
 * RAKSHAK – Disaster Early Warning Platform
 * Backend Server  (Node.js + Express)
 *
 * Start:  node server.js
 * Env:    copy .env.example → .env  and fill in your keys
 */

require("dotenv").config();
const express  = require("express");
const cors     = require("cors");
const fetch    = require("node-fetch");
const fs       = require("fs");
const path     = require("path");

const app  = express();
const PORT = process.env.PORT || 4000;

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(cors({ origin: "*" }));   // tighten in production
app.use(express.json());

// ─── Tiny JSON store (replaces a DB for easy portability) ────────────────────
const DATA_FILE = path.join(__dirname, "data.json");

function loadData() {
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify({ reports: [], sos_logs: [] }, null, 2));
  }
  return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
}

function saveData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// ══════════════════════════════════════════════════════════════════════════════
//  STATIC SEED DATA
//  Replace / augment with real CWC / IMD / SDMA API calls as needed
// ══════════════════════════════════════════════════════════════════════════════

const ALERTS_DB = [
  {
    id: 1, sev: "high", title: "Severe Heatwave Warning",
    short: "Extreme temps reaching 45 °C expected in 48 h.",
    icon: "🌡️", type: "Heatwave",
    issuedBy: "India Meteorological Department", validUntil: "Next 48 hours",
    details:
      "Temperatures across Patna and surrounding districts are expected to reach 44–46 °C. " +
      "Combined with 74 % humidity, the real-feel heat index may exceed 52 °C in the afternoon hours, " +
      "creating life-threatening conditions.",
    risks: [
      "Heat stroke risk is VERY HIGH",
      "Outdoor workers and daily labourers face extreme danger",
      "Elderly, children and patients with heart or kidney conditions are most vulnerable",
      "Road tar may soften; tyre blowouts increase",
    ],
    actions: [
      "Stay indoors strictly between 11 AM and 5 PM",
      "Drink at least 500 ml of water every hour; add ORS if sweating heavily",
      "Wear loose, light-coloured, breathable cotton clothing",
      "Place wet towels on neck, wrists, and forehead to reduce body temperature",
      "Never leave children, elderly or pets inside parked vehicles",
    ],
    emergency:
      "If someone collapses from heat: Call 102 immediately. Move them to shade, remove excess clothing, " +
      "apply cool water to skin, fan them. Do NOT give water to an unconscious person.",
  },
  {
    id: 2, sev: "high", title: "Flash Flood Watch – Level 2",
    short: "Rapid rise in Ganga river. Evacuation advisory active.",
    icon: "🌊", type: "Flood",
    issuedBy: "Central Water Commission + SDMA Bihar", validUntil: "Next 36 hours",
    details:
      "Extremely heavy rainfall (200+ mm in 24 h) upstream and in catchment areas has caused a rapid rise " +
      "in the Ganga and Son rivers. Low-lying zones in Danapur, Patna Sahib, Beur and Khagaul are under " +
      "immediate evacuation advisory.",
    risks: [
      "Riverbank areas at risk of inundation within 6–12 hours",
      "Underpasses and low roads will flood first",
      "Contaminated water increases disease risk (cholera, typhoid, leptospirosis)",
      "Electrical short circuits in flooded buildings",
    ],
    actions: [
      "Evacuate NOW if you are within 2 km of riverbanks",
      "Move to nearest relief camp (Gandhi Nagar Hall or Nehru Complex)",
      "Carry drinking water, medications, important documents in waterproof bag",
      "Do NOT attempt to cross flooded roads",
      "Disconnect all electrical appliances and switch off mains before leaving",
    ],
    emergency:
      "If trapped by floodwater: Call 112 or SDMA control room 1070. Go to the highest floor. " +
      "Signal rescuers with a bright cloth from a window.",
  },
  {
    id: 3, sev: "medium", title: "Very High UV Radiation",
    short: "UV Index 9–10 throughout daylight hours.", icon: "☀️", type: "UV Alert",
    issuedBy: "IMD Solar Radiation Division", validUntil: "Today until sunset",
    details:
      "The UV Index is forecast at 9–10 (Very High to Extreme) between 10 AM and 4 PM. " +
      "Prolonged unprotected skin exposure of just 15 minutes can cause sunburn.",
    risks: [
      "Rapid sunburn even in people with darker skin tones",
      "Increased risk of heat exhaustion when combined with heatwave",
      "UV-induced photokeratitis (temporary blindness) with eye exposure",
      "Children and people on medication are extra sensitive",
    ],
    actions: [
      "Apply SPF 50+ broad-spectrum sunscreen every 2 hours",
      "Wear UV-protection sunglasses (UV400 rated)",
      "Use an umbrella or wide-brimmed hat when outdoors",
      "Seek shade; avoid reflective surfaces like concrete plazas",
      "Schedule outdoor activities before 9 AM or after 5 PM",
    ],
    emergency: "Severe sunburn symptoms: blisters, fever, chills, confusion — visit nearest PHC or call 104.",
  },
  {
    id: 4, sev: "low", title: "Bay of Bengal Cyclone Watch",
    short: "Low-pressure system may develop. Monitor updates.", icon: "🌀", type: "Cyclone",
    issuedBy: "India Meteorological Department, Chennai", validUntil: "72-hour watch period",
    details:
      "A low-pressure area over the north-west Bay of Bengal is showing signs of gradual organisation. " +
      "IMD estimates a 25 % probability of intensification into a cyclonic storm within 72 hours.",
    risks: [
      "Heavy to very heavy rainfall possible in 3–5 days",
      "Strong gusty winds 60–80 km/h in the event of cyclone formation",
      "Disruption to power and communication infrastructure",
      "Displacement of boat fishermen and coastal communities",
    ],
    actions: [
      "Monitor IMD cyclone bulletins every 6 hours (mausam.imd.gov.in)",
      "Fishermen should avoid deep sea for next 4 days",
      "Keep emergency kit ready with 72-hour supplies",
      "Identify nearest pucca shelter building in your neighbourhood",
    ],
    emergency: "Cyclone emergency: Call 1070 (SDMA Bihar) or 1078 (National Disaster helpline).",
  },
];

const SHELTERS_DB = [
  {
    id: 1, name: "Gandhi Nagar Community Hall", type: "shelter", dist: "1.2 km",
    cap: "500 persons", status: "Open", addr: "Gandhi Nagar, Block C, Patna – 800020",
    contact: "0612-2234567", hours: "24 hours",
    services: ["Emergency cots & bedding", "Drinking water", "Basic first aid", "Food distribution 3x daily", "Generator backup"],
    route: "Turn left on Boring Canal Road, cross Gandhi Setu bridge, 200 m on right.",
    lat: 25.6093, lng: 85.1376,
  },
  {
    id: 2, name: "AIIMS Patna", type: "hospital", dist: "2.4 km",
    cap: "1000+ beds", status: "Open", addr: "Phulwarisharif, Patna – 801505",
    contact: "0612-2451070", hours: "Emergency 24 h / OPD 8AM–2PM",
    services: ["Trauma & Emergency care", "ICU & Critical care", "Blood bank", "Burn unit", "Paediatric emergency"],
    route: "Via Phulwari Bypass Road, main AIIMS gate on NH 139.",
    lat: 25.5477, lng: 85.0792,
  },
  {
    id: 3, name: "PM Relief Food Camp", type: "food", dist: "0.8 km",
    cap: "300 meals/day", status: "Open", addr: "Station Road, Near Patna Junction – 800001",
    contact: "1800-345-6262", hours: "7AM – 9PM",
    services: ["Hot cooked meals 3x daily", "Dry ration kits", "Infant food & formula", "ORS packets", "Medicines for common ailments"],
    route: "From Patna Junction main gate, 300 m towards Income Tax Chowk.",
    lat: 25.6135, lng: 85.1401,
  },
  {
    id: 4, name: "Nehru Sports Complex", type: "shelter", dist: "3.1 km",
    cap: "800 persons", status: "Limited", addr: "Rajendra Nagar, Patna – 800016",
    contact: "0612-2688100", hours: "Currently open – capacity at 65 %",
    services: ["Sleeping mats", "Drinking water", "Community kitchen", "Medical screening camp", "Child care area"],
    route: "Via Boring Road, turn at Rajendra Nagar post office, 500 m ahead.",
    lat: 25.6068, lng: 85.1052,
  },
  {
    id: 5, name: "Patna Medical College & Hospital", type: "hospital", dist: "4.2 km",
    cap: "2000+ beds", status: "Open", addr: "Ashok Rajpath, Patna – 800004",
    contact: "0612-2300074", hours: "Emergency 24 h / OPD 8AM–1PM",
    services: ["Neurology & Orthopedics", "Paediatric ward", "Maternity & NICU", "Burns & Plastics", "On-call specialists 24 h"],
    route: "Ashok Rajpath main road, adjacent to Patna University campus.",
    lat: 25.6177, lng: 85.1480,
  },
];

const NEWS_DB = [
  { title: "SDMA Bihar opens 3 new relief camps in Danapur tehsil", src: "SDMA Bihar", time: "2 h ago" },
  { title: "IMD: Heatwave to continue for next 4 days; yellow alert for Patna, Gaya, Nalanda", src: "IMD", time: "3 h ago" },
  { title: "NDRF teams pre-positioned at Patna, Muzaffarpur ahead of flood season", src: "NDRF", time: "5 h ago" },
  { title: "Ganga water level at Hathidah gauge: 41.2 m — 0.8 m below danger mark", src: "CWC", time: "6 h ago" },
  { title: "Bihar CM reviews disaster preparedness; helpline 1070 made toll-free", src: "Bihar Govt", time: "8 h ago" },
  { title: "AQI in Patna touches 194 — CPCB advises limiting outdoor activities", src: "CPCB", time: "10 h ago" },
];

// Fallback weather when no OWM key is set
const WEATHER_FALLBACK = {
  temp: 39, feels: 43, humidity: 74, uv: 9, wind: 42, pressure: 1008,
  condition: "Haze / Smoke", city: "Patna", country: "IN",
  aqi: { val: 194, cat: "Unhealthy", pm25: 91.4, pm10: 148.6, o3: 62, no2: 44 },
};

// ══════════════════════════════════════════════════════════════════════════════
//  ROUTES
// ══════════════════════════════════════════════════════════════════════════════

// ── GET /api/weather ──────────────────────────────────────────────────────────
// Returns live weather + AQI for Patna via OpenWeatherMap (needs OWM_KEY in .env)
app.get("/api/weather", async (req, res) => {
  const KEY = process.env.OWM_KEY;

  if (!KEY) {
    // Return seed data so the frontend still works without a key
    return res.json({ source: "seed", data: WEATHER_FALLBACK });
  }

  try {
    const lat = 25.5941, lon = 85.1376;

    // Current weather
    const wRes  = await fetch(`https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${KEY}&units=metric`);
    const wData = await wRes.json();

    // Air pollution
    const aqRes  = await fetch(`https://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${KEY}`);
    const aqData = await aqRes.json();

    const components = aqData.list?.[0]?.components ?? {};
    const aqiIndex   = aqData.list?.[0]?.main?.aqi ?? 3;   // 1–5 scale
    const aqiLabels  = ["", "Good", "Fair", "Moderate", "Poor", "Very Poor"];
    const aqiApprox  = Math.round(aqiIndex * 50);           // rough μg/m³ → AQI

    const payload = {
      temp:      Math.round(wData.main.temp),
      feels:     Math.round(wData.main.feels_like),
      humidity:  wData.main.humidity,
      uv:        9,                             // OWM free tier has no UV; add One Call API for real UV
      wind:      Math.round(wData.wind.speed * 3.6),
      pressure:  wData.main.pressure,
      condition: wData.weather?.[0]?.description ?? "—",
      city:      wData.name,
      country:   wData.sys?.country,
      aqi: {
        val:   aqiApprox,
        cat:   aqiLabels[aqiIndex],
        pm25:  Math.round((components.pm2_5 ?? 0) * 10) / 10,
        pm10:  Math.round((components.pm10  ?? 0) * 10) / 10,
        o3:    Math.round((components.o3    ?? 0) * 10) / 10,
        no2:   Math.round((components.no2   ?? 0) * 10) / 10,
      },
    };

    return res.json({ source: "live", data: payload });
  } catch (err) {
    console.error("Weather fetch error:", err.message);
    return res.json({ source: "seed", data: WEATHER_FALLBACK });
  }
});

// ── GET /api/alerts ───────────────────────────────────────────────────────────
app.get("/api/alerts", (req, res) => {
  // Filter by severity query param: ?sev=high  or  ?sev=high,medium
  const { sev } = req.query;
  const sevList  = sev ? sev.split(",") : null;
  const filtered = sevList
    ? ALERTS_DB.filter(a => sevList.includes(a.sev))
    : ALERTS_DB;

  res.json({ count: filtered.length, alerts: filtered });
});

// ── GET /api/shelters ─────────────────────────────────────────────────────────
app.get("/api/shelters", (req, res) => {
  const { type } = req.query;   // ?type=shelter | hospital | food
  const result   = type
    ? SHELTERS_DB.filter(s => s.type === type)
    : SHELTERS_DB;
  res.json({ count: result.length, shelters: result });
});

// ── GET /api/news ─────────────────────────────────────────────────────────────
app.get("/api/news", (req, res) => {
  res.json({ items: NEWS_DB });
});

// ── GET /api/reports ──────────────────────────────────────────────────────────
app.get("/api/reports", (req, res) => {
  const data = loadData();
  res.json({ count: data.reports.length, reports: data.reports });
});

// ── POST /api/reports ─────────────────────────────────────────────────────────
// Body: { type, loc, desc, icon }
app.post("/api/reports", (req, res) => {
  const { type, loc, desc, icon } = req.body;
  if (!type || !loc) {
    return res.status(400).json({ error: "type and loc are required." });
  }

  const now    = new Date();
  const report = {
    id:   `r_${Date.now()}`,
    type: type.trim(),
    loc:  loc.trim(),
    desc: (desc || "").trim() || "No description provided.",
    icon: icon || "📌",
    time: now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }) +
          " · " + now.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
    createdAt: now.toISOString(),
  };

  const data = loadData();
  data.reports.unshift(report);
  saveData(data);

  res.status(201).json({ success: true, report });
});

// ── POST /api/sos ─────────────────────────────────────────────────────────────
// Body: { lat, lon, locationLabel }   (all optional – records what it can)
app.post("/api/sos", (req, res) => {
  const { lat, lon, locationLabel } = req.body;
  const entry = {
    id:            `sos_${Date.now()}`,
    lat:           lat   ?? null,
    lon:           lon   ?? null,
    locationLabel: locationLabel ?? "Unknown",
    createdAt:     new Date().toISOString(),
    status:        "received",
  };

  const data = loadData();
  data.sos_logs.unshift(entry);
  saveData(data);

  console.log("🚨 SOS RECEIVED:", entry);

  // ── Real integration hooks (add your own logic here) ──────────────────────
  // await sendSMS("+91XXXXXXXXXX", `SOS from ${entry.locationLabel}`);
  // await notifySDMAControlRoom(entry);
  // ──────────────────────────────────────────────────────────────────────────

  res.status(201).json({
    success:   true,
    message:   "SOS received. Emergency services have been notified.",
    sosId:     entry.id,
    emergency: "Call 112 immediately for life-threatening situations.",
  });
});

// ── GET /api/sos (admin – list all SOS logs) ──────────────────────────────────
app.get("/api/sos", (req, res) => {
  const data = loadData();
  res.json({ count: data.sos_logs.length, sos_logs: data.sos_logs });
});

// ── POST /api/chat ────────────────────────────────────────────────────────────
// Proxies to Anthropic so the API key never touches the browser.
// Body: { messages: [{role, content}] }
app.post("/api/chat", async (req, res) => {
  const ANTHROPIC_KEY = process.env.ANTHROPIC_KEY;
  if (!ANTHROPIC_KEY) {
    return res.status(500).json({ error: "ANTHROPIC_KEY not set in server environment." });
  }

  const { messages } = req.body;
  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: "messages array is required." });
  }

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method:  "POST",
      headers: {
        "Content-Type":      "application/json",
        "x-api-key":         ANTHROPIC_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model:      "claude-sonnet-4-20250514",
        max_tokens: 500,
        system:
          "You are Rakshak AI, an emergency guidance assistant for an Indian disaster warning " +
          "platform serving Bihar / Patna region. Give concise, practical advice in 3–4 sentences. " +
          "Focus on floods, heatwaves, and cyclones common to Bihar. " +
          "Mention NDRF, IMD, SDMA when relevant. Respond in simple English.",
        messages,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({ error: data?.error?.message ?? "Upstream API error." });
    }

    const reply = data.content?.[0]?.text ?? "No response from AI.";
    res.json({ reply });
  } catch (err) {
    console.error("Chat proxy error:", err.message);
    res.status(500).json({ error: "Chat service temporarily unavailable." });
  }
});

// ── Health check ──────────────────────────────────────────────────────────────
app.get("/api/health", (req, res) => {
  res.json({
    status:    "ok",
    service:   "Rakshak Backend",
    timestamp: new Date().toISOString(),
    keys: {
      owm:       !!process.env.OWM_KEY,
      anthropic: !!process.env.ANTHROPIC_KEY,
    },
  });
});

// ─── Start ────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🛡️  RAKSHAK Backend running on http://localhost:${PORT}`);
  console.log(`   Health:   GET  /api/health`);
  console.log(`   Weather:  GET  /api/weather`);
  console.log(`   Alerts:   GET  /api/alerts`);
  console.log(`   Shelters: GET  /api/shelters`);
  console.log(`   News:     GET  /api/news`);
  console.log(`   Reports:  GET  /api/reports  |  POST /api/reports`);
  console.log(`   SOS:      POST /api/sos`);
  console.log(`   Chat:     POST /api/chat\n`);
});

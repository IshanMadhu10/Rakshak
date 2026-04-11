/**
 * ════════════════════════════════════════════════════════════════════════════
 *  RAKSHAK FRONTEND → BACKEND  INTEGRATION PATCH
 *
 *  Apply these changes to your  rakshak_2.html  to connect it to the backend.
 *  Search for each  ── FIND ──  block in your HTML and replace with the
 *  corresponding  ── REPLACE WITH ──  block.
 * ════════════════════════════════════════════════════════════════════════════
 */

// ─────────────────────────────────────────────────────────────────────────────
// 0.  Add this constant right after  const{useState,useEffect,useRef}=React;
// ─────────────────────────────────────────────────────────────────────────────
const API = "http://localhost:4000/api";   // ← change to your server URL in production
const{useState,useEffect,useRef}=React;

// ─────────────────────────────────────────────────────────────────────────────
// 1.  WEATHER  –  replace hard-coded  W  and  AQI_D  constants
// ─────────────────────────────────────────────────────────────────────────────

// ── REMOVE these two lines ──

// ── REPLACE with a hook inside App() ──
// Inside the  App()  function body, replace the two const lines above with:

function useWeather() {
  const FALLBACK_W   = {temp:39,feels:43,humidity:74,uv:9,wind:42,pressure:1008,condition:"Haze / Smoke"};
  const FALLBACK_AQI = {val:194,cat:"Unhealthy",pm25:91.4,pm10:148.6,o3:62,no2:44};
  const [w,   setW]   = useState(FALLBACK_W);
  const [aqi, setAqi] = useState(FALLBACK_AQI);

  useEffect(() => {
    fetch(`${API}/weather`)
      .then(r => r.json())
      .then(({ data }) => {
        const { aqi: aqiData, ...weather } = data;
        setW(weather);
        setAqi(aqiData);
      })
      .catch(() => {/* keep fallback */});
  }, []);

  return { w, aqi };
}

// Then in App(), replace:
//   const W = ...  (old hard-coded line)
// with:
//   const { w: W, aqi: AQI_D } = useWeather();


// ─────────────────────────────────────────────────────────────────────────────
// 2.  ALERTS  –  replace hard-coded  ALERTS  array
// ─────────────────────────────────────────────────────────────────────────────

// ── REMOVE the ALERTS=[...] array at the top ──

// ── In AlertPanel(), replace the hard-coded reference with a fetch ──

function AlertPanel_PATCHED() {
  const [alerts, setAlerts] = useState([]);
  const [sel,    setSel]    = useState(null);

  useEffect(() => {
    fetch(`${API}/alerts`)
      .then(r => r.json())
      .then(({ alerts }) => setAlerts(alerts))
      .catch(() => {/* keep empty */});
  }, []);

  // rest of AlertPanel stays the same – just use `alerts` instead of `ALERTS`
}


// ─────────────────────────────────────────────────────────────────────────────
// 3.  SHELTERS  –  replace hard-coded  SHELTERS  array
// ─────────────────────────────────────────────────────────────────────────────

// ── REMOVE the SHELTERS=[...] array at the top ──

// ── In ShelterList(), add a fetch ──

function ShelterList_PATCHED() {
  const [shelters, setShelters] = useState([]);
  const [filter,   setFilter]   = useState("all");
  const [sel,      setSel]      = useState(null);

  useEffect(() => {
    const url = filter === "all" ? `${API}/shelters` : `${API}/shelters?type=${filter}`;
    fetch(url)
      .then(r => r.json())
      .then(({ shelters }) => setShelters(shelters))
      .catch(() => {});
  }, [filter]);

  // rest stays the same
}


// ─────────────────────────────────────────────────────────────────────────────
// 4.  NEWS TICKER  –  replace hard-coded  NEWS  array
// ─────────────────────────────────────────────────────────────────────────────

// ── REMOVE  const NEWS=[...] at the top ──

// ── In Ticker(), replace with ──

function Ticker_PATCHED() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    fetch(`${API}/news`)
      .then(r => r.json())
      .then(({ items }) => setItems([...items, ...items]))  // duplicate for seamless loop
      .catch(() => {});
  }, []);

  // use `items` instead of `dup`
}


// ─────────────────────────────────────────────────────────────────────────────
// 5.  CROWD REPORTS  –  persist via backend
// ─────────────────────────────────────────────────────────────────────────────

// ── In CrowdReports(), replace useState([...INIT_REPORTS]) with: ──

function CrowdReports_PATCHED({ reports, onAdd }) {
  // Load from backend on mount
  useEffect(() => {
    fetch(`${API}/reports`)
      .then(r => r.json())
      .then(({ reports }) => {/* pass up via callback or manage locally */})
      .catch(() => {});
  }, []);

  // ── In the submit() function, replace the local onAdd() call with: ──
  const submit_PATCHED = async () => {
    if (!rtype || !rloc) return;
    const res = await fetch(`${API}/reports`, {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ type: rtype, loc: rloc, desc: rdesc, icon: RTYPES.find(r=>r.l===rtype)?.ic || "📌" }),
    });
    const { report } = await res.json();
    onAdd(report);   // still works the same way
    setOk(true);
    setTimeout(() => setOk(false), 3000);
  };
}


// ─────────────────────────────────────────────────────────────────────────────
// 6.  SOS BUTTON  –  send to backend instead of just showing an alert
// ─────────────────────────────────────────────────────────────────────────────

// ── In SOSPanel(), replace the sendSOS function with: ──

const sendSOS_PATCHED = async () => {
  setSent(true);
  try {
    await fetch(`${API}/sos`, {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ lat: loc?.split(",")[0], lon: loc?.split(",")[1], locationLabel: loc }),
    });
  } catch {/* fire-and-forget; UI feedback already shown */}
  setTimeout(() => setSent(false), 8000);
};


// ─────────────────────────────────────────────────────────────────────────────
// 7.  AI CHAT  –  route through backend (removes API key from browser)
// ─────────────────────────────────────────────────────────────────────────────

// ── In AIChatbot(), find the fetch call to api.anthropic.com and replace: ──

// ── FIND ──
//   const r = await fetch("https://api.anthropic.com/v1/messages", { ... });
//   const d = await r.json();
//   setMsgs(p=>[...p,{role:"assistant",content:d.content?.[0]?.text||"..."}]);

// ── REPLACE WITH ──
const chatFetch_PATCHED = async (next, setMsgs) => {
  const r = await fetch(`${API}/chat`, {
    method:  "POST",
    headers: { "Content-Type": "application/json" },
    body:    JSON.stringify({ messages: next.map(x => ({ role: x.role, content: x.content })) }),
  });
  const d = await r.json();
  setMsgs(p => [...p, { role: "assistant", content: d.reply || "Could not retrieve response." }]);
};

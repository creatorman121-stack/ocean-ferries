/* ═══════════════════════════════════════════════════════════════
   Ocean Fast Ferries · V304 — Live Weather & Sea Conditions
   Data: Open-Meteo forecast + marine APIs (free, no key needed)
   ═══════════════════════════════════════════════════════════════ */

const WEATHER_PORTS = [
  ['cebu','Cebu'],['tagbilaran','Tagbilaran'],['getafe','Getafe'],
  ['ormoc','Ormoc'],['palompon','Palompon'],['maasin','Maasin'],
  ['surigao','Surigao'],['siquijor','Siquijor'],['lazi','Lazi'],
  ['dumaguete','Dumaguete'],['plaridel','Plaridel'],
  ['bacolod','Bacolod'],['iloilo','Iloilo'],
  ['batangas','Batangas'],['calapan','Calapan']
];

const WMO = {
  0:['☀️','Clear sky'],1:['🌤️','Mostly clear'],2:['⛅','Partly cloudy'],3:['☁️','Overcast'],
  45:['🌫️','Foggy'],48:['🌫️','Foggy'],
  51:['🌦️','Light drizzle'],53:['🌦️','Drizzle'],55:['🌦️','Drizzle'],
  61:['🌧️','Light rain'],63:['🌧️','Rain'],65:['🌧️','Heavy rain'],
  80:['🌦️','Rain showers'],81:['🌧️','Rain showers'],82:['⛈️','Violent showers'],
  95:['⛈️','Thunderstorm'],96:['⛈️','Thunderstorm'],99:['⛈️','Thunderstorm']
};

function seaState(waveM, windKmh) {
  if (waveM == null && windKmh == null) return ['—','No data','var(--text3)'];
  const w = waveM || 0, v = windKmh || 0;
  if (w >= 2.5 || v >= 62) return ['🔴','Rough — trips may be cancelled','var(--neon-red)'];
  if (w >= 1.25 || v >= 40) return ['🟠','Moderate — expect a bumpy ride','var(--neon-amber)'];
  if (w >= 0.5 || v >= 20) return ['🟡','Slight — mostly smooth','var(--neon-amber)'];
  return ['🟢','Calm — smooth sailing','var(--neon-green)'];
}

let weatherCache = null, weatherCacheAt = 0;

async function buildWeather() {
  const el = document.getElementById('view-weather');
  if (!el) return;
  el.innerHTML = `
    <div style="padding:16px;max-width:900px;margin:0 auto">
      <h2 style="margin:4px 0 2px">🌦️ Weather &amp; Sea Conditions</h2>
      <p style="color:var(--text2);font-size:13px;margin:0 0 14px">Live conditions at every OceanJet port. Tap refresh for the latest.</p>
      <button onclick="buildWeather(true)" style="background:var(--gradient);color:#fff;border:none;border-radius:10px;padding:10px 18px;font-weight:700;cursor:pointer;margin-bottom:14px">🔄 Refresh</button>
      <div id="weatherGrid"><p style="color:var(--text2)">Loading live weather…</p></div>
      <p style="color:var(--text3);font-size:11px;margin-top:14px">Weather data: Open-Meteo. Sea state is an estimate from wave height and wind — always follow official OceanJet and Coast Guard advisories for trip cancellations.</p>
    </div>`;
  const grid = document.getElementById('weatherGrid');
  try {
    const fresh = Date.now() - weatherCacheAt < 10 * 60 * 1000;
    if (!weatherCache || !fresh || arguments[0]) {
      const lats = WEATHER_PORTS.map(p => PORTS[p[0]][0]).join(',');
      const lons = WEATHER_PORTS.map(p => PORTS[p[0]][1]).join(',');
      const [wxRes, seaRes] = await Promise.all([
        fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}&current=temperature_2m,weather_code,wind_speed_10m,wind_gusts_10m&timezone=Asia%2FManila`),
        fetch(`https://marine-api.open-meteo.com/v1/marine?latitude=${lats}&longitude=${lons}&current=wave_height,wave_period&timezone=Asia%2FManila`)
      ]);
      const wx = await wxRes.json(), sea = await seaRes.json();
      weatherCache = { wx: Array.isArray(wx) ? wx : [wx], sea: Array.isArray(sea) ? sea : [sea] };
      weatherCacheAt = Date.now();
    }
    const cards = WEATHER_PORTS.map((p, i) => {
      const c = (weatherCache.wx[i] || {}).current || {};
      const s = (weatherCache.sea[i] || {}).current || {};
      const [icon, label] = WMO[c.weather_code] || ['🌡️','—'];
      const [dot, seaLabel, color] = seaState(s.wave_height, c.wind_speed_10m);
      return `<div style="background:var(--bg-card);border:1px solid var(--border);border-radius:var(--radius);padding:14px">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <b>${p[1]}</b><span style="font-size:22px">${icon}</span>
        </div>
        <div style="font-size:26px;font-weight:800">${c.temperature_2m != null ? Math.round(c.temperature_2m) + '°C' : '—'}</div>
        <div style="color:var(--text2);font-size:13px">${label}</div>
        <div style="font-size:13px;margin-top:8px">💨 Wind ${c.wind_speed_10m != null ? Math.round(c.wind_speed_10m) : '—'} km/h${c.wind_gusts_10m ? ` (gusts ${Math.round(c.wind_gusts_10m)})` : ''}</div>
        <div style="font-size:13px">🌊 Waves ${s.wave_height != null ? s.wave_height.toFixed(1) + ' m' : '—'}${s.wave_period ? ` · ${s.wave_period.toFixed(0)}s period` : ''}</div>
        <div style="font-size:13px;font-weight:700;color:${color};margin-top:6px">${dot} ${seaLabel}</div>
      </div>`;
    }).join('');
    grid.innerHTML = `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:12px">${cards}</div>
      <p style="color:var(--text3);font-size:12px;margin-top:10px">Updated ${new Date(weatherCacheAt).toLocaleTimeString('en-PH',{hour:'numeric',minute:'2-digit'})}</p>`;
  } catch (e) {
    grid.innerHTML = `<p style="color:var(--neon-amber)">⚠️ Couldn't load live weather. Check your internet connection and tap Refresh.</p>`;
  }
}

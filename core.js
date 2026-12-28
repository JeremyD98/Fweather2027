/* Fweather 2027: the thinking. No screen code in here, so it can be tested on its own. */
const WX = (() => {
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  const num = v => (typeof v === 'number' && isFinite(v) ? v : null);
  const max = a => Math.max(...a), min = a => Math.min(...a);

  const URLS = {
    forecast: p => 'https://api.open-meteo.com/v1/forecast?' + q({ ...ll(p), timezone: 'auto', forecast_days: 10, past_days: 1,
      current: 'temperature_2m,apparent_temperature,relative_humidity_2m,dew_point_2m,is_day,precipitation,weather_code,cloud_cover,pressure_msl,visibility,wind_speed_10m,wind_direction_10m,wind_gusts_10m',
      hourly: 'temperature_2m,apparent_temperature,relative_humidity_2m,dew_point_2m,precipitation_probability,precipitation,weather_code,cloud_cover,pressure_msl,visibility,wind_speed_10m,wind_direction_10m,wind_gusts_10m,uv_index',
      daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,sunrise,sunset,uv_index_max,wind_gusts_10m_max' }),
    models: p => 'https://api.open-meteo.com/v1/forecast?' + q({ ...ll(p), timezone: 'auto', forecast_days: 2, daily: 'temperature_2m_max', models: 'ecmwf_ifs025,gfs_seamless,icon_seamless' }),
    temps: ps => 'https://api.open-meteo.com/v1/forecast?' + q({ latitude: ps.map(p => p.lat).join(), longitude: ps.map(p => p.lon).join(), current: 'temperature_2m,weather_code' }),
    air: p => 'https://air-quality-api.open-meteo.com/v1/air-quality?' + q({ ...ll(p), timezone: 'auto', current: 'pm2_5,pm10,ozone' }),
    sea: p => 'https://marine-api.open-meteo.com/v1/marine?' + q({ ...ll(p), timezone: 'auto', current: 'sea_surface_temperature,wave_height' }),
    search: s => 'https://geocoding-api.open-meteo.com/v1/search?' + q({ name: s, count: 30, language: 'en', format: 'json' }),
    radar: () => 'https://api.rainviewer.com/public/weather-maps.json',
  };
  function ll(p) { return { latitude: p.lat, longitude: p.lon }; }
  function q(o) { return Object.entries(o).map(([k, v]) => k + '=' + encodeURIComponent(v).replace(/%2C/g, ',')).join('&'); }

  // Turns Open-Meteo's columns into rows.
  function normalise(raw) {
    if (!raw || !raw.hourly || !raw.daily || !raw.current) throw new Error('No forecast in the answer');
    const H = raw.hourly, D = raw.daily, C = raw.current;
    const g = (o, k, i) => num(o[k] && o[k][i]);
    const row = (o, i) => ({
      temp: g(o, 'temperature_2m', i), feels: g(o, 'apparent_temperature', i) ?? g(o, 'temperature_2m', i),
      hum: g(o, 'relative_humidity_2m', i), dew: g(o, 'dew_point_2m', i), rain: g(o, 'precipitation_probability', i) ?? 0,
      mm: g(o, 'precipitation', i) ?? 0, code: g(o, 'weather_code', i) ?? 0, cloud: g(o, 'cloud_cover', i) ?? 0,
      pres: g(o, 'pressure_msl', i), vis: g(o, 'visibility', i), wind: g(o, 'wind_speed_10m', i) ?? 0,
      dir: g(o, 'wind_direction_10m', i) ?? 0, gust: g(o, 'wind_gusts_10m', i) ?? 0, uv: g(o, 'uv_index', i) ?? 0,
    });
    const one = Object.fromEntries(Object.entries(C).map(([k, v]) => [k, [v]]));
    const hours = H.time.map((t, i) => ({ t, date: t.slice(0, 10), h: +t.slice(11, 13), ...row(H, i) })).filter(x => x.temp != null);
    const days = D.time.map((date, i) => ({ date, code: g(D, 'weather_code', i) ?? 0, hi: g(D, 'temperature_2m_max', i), lo: g(D, 'temperature_2m_min', i),
      rain: g(D, 'precipitation_probability_max', i) ?? 0, mm: g(D, 'precipitation_sum', i) ?? 0, rise: D.sunrise?.[i], set: D.sunset?.[i],
      uv: g(D, 'uv_index_max', i) ?? 0, gust: g(D, 'wind_gusts_10m_max', i) ?? 0 })).filter(d => d.hi != null && d.lo != null);
    return { now: { t: C.time, ...row(one, 0) }, hours, days, offset: raw.utc_offset_seconds || 0,
      // "Southerly" only means something on the NSW coast. Elsewhere it is just a cool change.
      coast: raw.latitude == null || (raw.latitude < -31 && raw.latitude > -38 && raw.longitude > 149 && raw.longitude < 154) };
  }

  // The clock at the place on screen, as 2026-12-29T13:40.
  const localISO = (w, ms = Date.now()) => new Date(ms + w.offset * 1000).toISOString().slice(0, 16);
  const mins = iso => +iso.slice(11, 13) * 60 + +iso.slice(14, 16);
  const clock = h => { h = ((h % 24) + 24) % 24; return h === 0 ? 'midnight' : h === 12 ? 'noon' : (h % 12) + (h < 12 ? 'am' : 'pm'); };
  const clockMin = iso => { const h = +iso.slice(11, 13), m = iso.slice(14, 16); return `${h % 12 || 12}:${m}${h < 12 ? 'am' : 'pm'}`; };
  const r = Math.round;

  // Cached forecasts get old, so "now" becomes the current hour's forecast after an hour.
  function nowRow(w, iso) {
    const hr = w.hours.find(x => x.t.slice(0, 13) === iso.slice(0, 13));
    const age = Date.parse(iso + 'Z') - Date.parse(w.now.t.slice(0, 16) + 'Z');
    return Math.abs(age) > 3600e3 && hr ? hr : { ...hr, ...Object.fromEntries(Object.entries(w.now).filter(([k, v]) => v != null && k !== 'rain' && k !== 'uv')) };
  }

  const southerly = d => d >= 135 && d <= 235;
  // A cool change: the wind swings south with gusts and the temperature falls, or it simply falls fast.
  function findChange(hs) {
    for (let i = 1; i < hs.length; i++) {
      const before = hs[i - 1], after = min([hs[i].temp, (hs[i + 1] || hs[i]).temp]), drop = before.temp - after;
      // Name the hour it really falls, which can be the next one.
      const nx = hs[i + 1], x = nx && hs[i].temp - nx.temp > before.temp - hs[i].temp ? nx : hs[i];
      const evening = hs[i].h >= 19 || hs[i].h < 9;
      // The wind and the cool don't always land in the same hour, so look one either side.
      const blow = hs.slice(Math.max(0, i - 1), i + 2).find(x => southerly(x.dir) && x.gust >= 35), was = hs[Math.max(0, i - 2)];
      if (blow && !southerly(was.dir) && drop >= 4) return { h: x.h, t: x.t, drop: r(drop), gust: r(blow.gust), south: true };
      if (!evening && drop >= 6 && before.temp >= 22) return { h: x.h, t: x.t, drop: r(drop), gust: r(x.gust), south: false };
    }
    return null;
  }
  const isWet = x => (x.rain >= 50 && x.mm >= 0.2) || x.mm >= 1;
  const isStorm = x => x.code >= 95 && x.rain >= 40;

  // The hours that matter from here: the rest of the waking day, or the next six if it is late.
  function ahead(w, iso) {
    const from = iso.slice(0, 13), all = w.hours.filter(x => x.t.slice(0, 13) >= from), h = +iso.slice(11, 13);
    if (h >= 19) return all.slice(0, 6);
    if (h < 5) return all.slice(0, 18 - h + 4);
    return all.filter(x => x.date === iso.slice(0, 10) && x.h <= 22);
  }

  // Jeremy's seven bands, from feels-like.
  const RANK = ['freezing', 'cold', 'chilly', 'mild', 'nice', 'warm', 'hot'];
  const bandFor = f => RANK[[-5, 5, 12, 18, 24, 30].findIndex(x => f < x)] || 'hot';
  const isRainCode = c => (c >= 51 && c <= 67) || (c >= 80 && c <= 82) || (c >= 95 && c <= 99);
  const isSnowCode = c => (c >= 71 && c <= 77) || c === 85 || c === 86;
  // The verdict takes turns through the band's lines. The rain, sun and gloom lines join while it is raining, sunny, or grey and dry.
  function verdict(n, sunUp, turn, words) {
    const lines = [...words.MOOD_LINES[bandFor(r(n.feels))]];
    if (isRainCode(n.code)) lines.push(words.RAIN_MOOD_LINE); else if (n.code <= 1 && sunUp) lines.push(words.SUN_MOOD_LINE);
    else if (sunUp && !isSnowCode(n.code) && (n.cloud >= 80 || n.code === 45 || n.code === 48)) lines.push(words.GLOOM_MOOD_LINE);
    return lines[turn % lines.length];
  }
  // Gates "it's like a lawt", and nothing else.
  const isLawt = rows => rows.reduce((t, x) => t + x.mm, 0) >= 5 || rows.some(x => x.mm >= 1.5 || [65, 67, 82, 95, 96, 99].includes(x.code));

  // The one thing worth knowing, in a sentence.
  function highlight(w, iso) {
    const hs = ahead(w, iso), n = nowRow(w, iso), change = findChange(hs), key = iso.slice(0, 13);
    const later = x => (x.t.slice(0, 13) === key ? 'now' : 'around ' + clock(x.h));
    const storm = hs.find(isStorm);
    if (storm) return `Storms possible ${later(storm)}. Gusts to ${r(max(hs.map(x => x.gust)))} km/h.`;
    if (change) return `${change.south && w.coast ? 'Southerly' : 'Cool change'} around ${clock(change.h)}. It drops ${change.drop}° fast, so take a layer.`;
    const raining = n.mm >= 0.2 || isWet(hs[0] || n), wet = hs.find(isWet);
    if (raining) { const stop = hs.slice(1).find((x, i, a) => !isWet(x) && !isWet(a[i + 1] || x)); return stop ? `Raining on and off. It should ease around ${clock(stop.h)}.` : 'Rain for the rest of the day.'; }
    if (wet) return `Dry until ${clock(wet.h)}, then rain. ${wet.rain}% chance.`;
    const g = hs.reduce((a, x) => (x.gust > a.gust ? x : a), hs[0]);
    if (g.gust >= 60) return `Gusts to ${r(g.gust)} km/h ${later(g)}.`;
    const uv = hs.reduce((a, x) => (x.uv > a.uv ? x : a), hs[0]);
    if (uv.uv >= 8) { const safe = hs.find(x => x.t > uv.t && x.uv < 3); return `UV peaks at ${r(uv.uv)} ${later(uv)}.${safe ? ` Safe again from ${clock(safe.h)}.` : ''}`; }
    const today = w.days.findIndex(d => d.date === iso.slice(0, 10)), t = w.days[today], y = w.days[today - 1], m = w.days[today + 1], h = +iso.slice(11, 13);
    if (h >= 17 && m) return `Tomorrow: ${r(m.hi)}°${m.rain >= 50 ? ` and ${m.rain}% chance of rain` : m.rain >= 20 ? ' with a small chance of rain' : ' and dry'}.`;
    if (t && y && Math.abs(t.hi - y.hi) >= 3) return `Top of ${r(t.hi)}°, ${Math.abs(r(t.hi) - r(y.hi))}° ${t.hi > y.hi ? 'warmer' : 'cooler'} than yesterday.`;
    return t ? `Top of ${r(t.hi)}°, dry all day.` : '';
  }

  // What to wear: the band's outfit and Jeremy's add-ons, plus when to put a layer on or take it off.
  function wear(w, iso, bandWear) {
    const hs = ahead(w, iso), n = nowRow(w, iso), band = bandFor(r(n.feels)), rank = RANK.indexOf(band), rest = hs.slice(1);
    const item = ([icon, name, note], when = '') => ({ icon, name, note, when }), out = bandWear[band].map(x => item(x));
    const turn = findChange(hs), cool = rest.find(x => x.feels < 18), hot = rest.find(x => x.feels >= 24);
    if (rank >= 4 && cool) {
      const low = bandFor(r(min(rest.map(x => x.feels)))), at = turn && turn.t < cool.t ? turn : cool;
      out.splice(1, 0, item(bandWear[RANK.indexOf(low) > 3 ? 'mild' : low][0], 'after ' + clock(at.h)));
    } else if (rank >= 4 && turn) out.splice(1, 0, { icon: 'jacket', name: 'Jacket', note: `It drops ${turn.drop}° around ${clock(turn.h)}.`, when: 'after ' + clock(turn.h) });
    else if (rank <= 3 && hot) {
      const at = rest.find(x => x.feels >= 21) || hot;
      out[0].when = 'until ' + clock(at.h); out.splice(1, 0, item(bandWear.nice[0], 'after ' + clock(at.h)));
    }
    const uv = max(hs.map(x => x.uv)), gust = max(hs.map(x => x.gust)), wind = max(hs.map(x => x.wind)), wet = hs.find(isWet), chance = max(hs.map(x => x.rain));
    const blowy = hs.find(x => x.gust >= 40 || x.wind >= 30);
    if (isSnowCode(n.code)) out.push({ icon: 'boots', name: 'Snow boots', note: 'Grip over style today.', when: '' });
    else if (isRainCode(n.code) || wet === hs[0]) out.push({ icon: 'umbrella', name: 'Umbrella', note: 'Actual rain. Not optional.', when: '' });
    else if (wet || chance >= 40) out.push({ icon: 'umbrella', name: 'Umbrella later', note: `${chance}% chance it turns.`, when: 'from ' + clock((wet || hs.find(x => x.rain >= 40)).h) });
    if (uv >= 6) out.push({ icon: 'sunnies', name: 'Sunnies', note: `UV hits ${r(uv)} today.`, when: '' });
    if (gust >= 40 || wind >= 30) out.push({ icon: 'hat', name: 'Secure hats', note: `Gusts to ${r(gust)} km/h. Hold onto things.`, when: blowy === hs[0] ? '' : 'from ' + clock(blowy.h) });
    if (uv >= 3) { const end = hs.find((x, i) => i && x.uv < 3 && hs[i - 1].uv >= 3); out.push({ icon: 'spf', name: 'SPF 50', note: 'Top it up every two hours.', when: end ? 'until ' + clock(end.h) : '' }); }
    return out;
  }

  // The nicest two hours left today, otherwise tomorrow.
  function bestWindow(w, iso) {
    const today = iso.slice(0, 10), next = w.days[w.days.findIndex(d => d.date === today) + 1]?.date;
    const cost = x => Math.abs(x.feels - 23) * 1.2 + Math.max(0, x.uv - 3) * 1.8 + x.rain * 0.25 + x.mm * 8 + Math.max(0, x.gust - 25) * 0.4;
    const pick = (date, from) => {
      const hs = w.hours.filter(x => x.date === date && x.h >= Math.max(6, from) && x.h <= 19); let best = null;
      for (let i = 0; i + 1 < hs.length; i++) { const c = (cost(hs[i]) + cost(hs[i + 1])) / 2; if (!best || c < best.c) best = { c, a: hs[i], b: hs[i + 1] }; }
      return best;
    };
    const t = pick(today, +iso.slice(11, 13) + 1), m = next && pick(next, 6);
    const best = t && t.c < 18 ? { ...t, day: 'Today' } : m ? { ...m, day: 'Tomorrow' } : null;
    if (!best || best.c > 40) return { title: 'Best window', text: 'Not much of one. Stay in, no guilt.' };
    const uv = Math.max(best.a.uv, best.b.uv), why = [`${r((best.a.temp + best.b.temp) / 2)}°`, uv < 3 ? 'low UV' : `UV ${r(uv)}`, Math.max(best.a.rain, best.b.rain) < 25 ? 'dry' : 'maybe a shower'];
    const end = clock(best.b.h + 1);
    return { title: 'Best window', text: `${best.day}, ${clock(best.a.h).replace(/am$|pm$/, m => (end.endsWith(m) ? '' : m))} to ${end}. ${why.join(', ')}.` };
  }

  // Tonight, 9pm to 6am: fan, window or doona.
  function tonight(w, iso) {
    const h = +iso.slice(11, 13), today = iso.slice(0, 10), base = h < 5 ? w.days[w.days.findIndex(d => d.date === today) - 1]?.date : today;
    const next = w.days[w.days.findIndex(d => d.date === base) + 1]?.date, key = iso.slice(0, 13);
    const hs = w.hours.filter(x => ((x.date === base && x.h >= 21) || (x.date === next && x.h <= 6)) && x.t.slice(0, 13) >= key);
    if (!hs.length) return { title: 'Tonight', text: 'Check back later.' };
    const lo = min(hs.map(x => x.temp)), muggy = max(hs.map(x => x.dew ?? 0)) >= 19, shut = hs.some(isWet) || max(hs.map(x => x.gust)) >= 50;
    const win = shut ? 'window shut' : 'window open';
    const bed = lo >= 21 || muggy ? `Fan on, ${win}.` : lo >= 16 ? `Fan off, ${win}.` : lo >= 11 ? 'Window shut, doona on.' : 'Big doona night.';
    return { title: 'Tonight', text: `${bed} Down to ${r(lo)}°.` };
  }

  // How the lettering feels: 0 is tall and thin (crisp), 1 is wide and heavy (hot and sticky).
  const weight = n => clamp(0.7 * clamp((n.feels - 6) / 24, 0, 1) + 0.3 * clamp(((n.dew ?? 10) - 3) / 17, 0, 1), 0, 1);

  // Height of the sun in degrees, good to about half a degree.
  function sunHeight(ms, lat, lon) {
    const R = Math.PI / 180, d = ms / 864e5 - 10957.5, g = (357.529 + 0.98560028 * d) * R, qq = 280.459 + 0.98564736 * d;
    const L = (qq + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * R, e = 23.439 * R, dec = Math.asin(Math.sin(e) * Math.sin(L));
    const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)), gmst = (18.697374558 + 24.06570982441908 * d) * 15 * R, ha = gmst + lon * R - ra;
    return Math.asin(Math.sin(lat * R) * Math.sin(dec) + Math.cos(lat * R) * Math.cos(dec) * Math.cos(ha)) / R;
  }
  // 0 new, 0.5 full.
  const moonPhase = ms => ((((ms / 864e5 - 10962.76) / 29.530588853) % 1) + 1) % 1;
  const moonName = p => (p < 0.03 || p > 0.97 ? 'New moon' : p < 0.22 ? 'Waxing crescent' : p < 0.28 ? 'First quarter' : p < 0.47 ? 'Waxing gibbous' : p < 0.53 ? 'Full moon' : p < 0.72 ? 'Waning gibbous' : p < 0.78 ? 'Last quarter' : 'Waning crescent');

  function skyFor(x, sun) {
    if (sun < -6) return 'night';
    if (x.code >= 95 || x.mm >= 0.3 || (x.code >= 51 && x.rain >= 50)) return 'storm';
    if (sun < 5) return 'dusk';
    if (x.feels < 13) return 'cold';
    if (x.cloud >= 80) return 'grey';
    return x.feels >= 26 ? 'hot' : 'day';
  }

  const uvWord = u => (u >= 11 ? 'extreme' : u >= 8 ? 'very high' : u >= 6 ? 'high' : u >= 3 ? 'moderate' : 'low');
  // NSW one-hour PM2.5 bands.
  const airWord = p => (p < 25 ? 'Good' : p < 50 ? 'Fair' : p < 100 ? 'Poor' : p < 300 ? 'Very poor' : 'Extremely poor');
  const compass = d => ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][r(d / 45) % 8];
  const sky = c => (c >= 95 ? 'storm' : c >= 71 && c <= 77 || c === 85 || c === 86 ? 'snow' : c >= 51 ? 'rain' : c >= 45 ? 'fog' : c === 3 ? 'cloud' : c === 2 ? 'partly' : 'sun');

  return { URLS, normalise, localISO, mins, clock, clockMin, nowRow, findChange, isWet, isLawt, isRainCode, isSnowCode, bandFor, ahead, verdict, highlight, wear, bestWindow, tonight, weight, sunHeight, moonPhase, moonName, skyFor, uvWord, airWord, compass, sky, clamp };
})();
if (typeof module !== 'undefined') module.exports = WX;

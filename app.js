/* Fweather 2027: the screens. The thinking is in core.js, the words in content.js. */
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const R = Math.round;
const store = {
  get(k, d) { try { const v = localStorage.getItem('fw27.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('fw27.' + k, JSON.stringify(v)); } catch { /* private mode or full: carry on */ } },
};
const placeKey = p => p.lat.toFixed(3) + ',' + p.lon.toFixed(3);
const goodPlace = p => p && typeof p.name === 'string' && isFinite(p.lat) && isFinite(p.lon);

// The list is the pinned places, then the last three searches, then "Where I am" if it has been used.
const RECENT_MAX = 3;
const samePlace = (a, b) => Math.hypot(a.lat - b.lat, a.lon - b.lon) < 0.015;
const pinnedLike = p => PINNED.find(x => samePlace(x, p));
let recent = store.get('recent', null), here = store.get('here', null), current = store.get('current', null), places = [], at = 0;
if (!Array.isArray(recent)) {
  // First run of this version: keep what was saved before, newest first, or the old Weather Hub's place.
  const saved = store.get('places', []).filter(goodPlace), was = saved[store.get('at', 0)]; let old = null; try { old = JSON.parse(localStorage.getItem('fwea.place')); } catch { /* no old app here */ }
  const start = was || (goodPlace(old) ? { name: old.name, lat: +old.lat, lon: +old.lon } : CONFIG.home);
  here = saved.find(p => p.here) || null; recent = [start, ...saved.slice().reverse()].filter((p, i, all) => !p.here && !pinnedLike(p) && all.findIndex(x => samePlace(x, p)) === i).slice(0, RECENT_MAX);
  current = placeKey(start.here ? start : pinnedLike(start) || start); store.set('recent', recent); store.set('here', here); store.set('current', current);
}
recent = recent.filter(goodPlace).slice(0, RECENT_MAX); if (!goodPlace(here)) here = null;
function listPlaces(key = current) { places = [...PINNED, ...recent, ...(here ? [here] : [])]; at = Math.max(0, places.findIndex(p => placeKey(p) === key)); }
listPlaces();
let w = null, fetchedAt = 0, extra = {}, warns = null, dayIndex = 0, hour = null, turn = store.get('turn', 0), voice = null, testDate = null, loading = 0, failed = false;
const place = () => places[at];
const iso = () => WX.localISO(w);
const todayIndex = () => Math.max(0, w.days.findIndex(d => d.date === iso().slice(0, 10)));

/* ---------- Loading ---------- */
async function getJSON(url, ms = 12000) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
  try { const res = await fetch(url, { signal: c.signal }); if (!res.ok) throw new Error('HTTP ' + res.status); return await res.json(); } finally { clearTimeout(t); }
}
function fromCache() {
  const c = store.get('wx.' + placeKey(place()), null); w = null; fetchedAt = 0; extra = { temps: extra.temps };
  if (c && Date.now() - c.at < 5 * 864e5) { try { w = WX.normalise(c.raw); fetchedAt = c.at; if (!w.days.some(d => d.date === iso().slice(0, 10))) w = null; } catch { w = null; } }
}
async function load() {
  const p = place(), id = ++loading;
  const forecast = getJSON(WX.URLS.forecast(p)).then(raw => {
    const next = WX.normalise(raw); if (id !== loading) return;
    w = next; fetchedAt = Date.now(); failed = false; store.set('wx.' + placeKey(p), { at: fetchedAt, raw }); render();
  }).catch(() => { if (id === loading) { failed = true; render(); } });
  // The extras are nice to have: if one fails, its square is simply left out.
  const side = (name, job) => job.then(v => { if (id === loading) { extra[name] = v; if (w) renderAll(); } }).catch(() => {});
  side('air', getJSON(WX.URLS.air(p)).then(j => j.current)); side('sea', getJSON(WX.URLS.sea(p)).then(j => j.current)); side('models', getJSON(WX.URLS.models(p)).then(j => j.daily));
  if (places.length > 1) side('temps', getJSON(WX.URLS.temps(places)).then(j => Object.fromEntries((Array.isArray(j) ? j : [j]).map((x, i) => [placeKey(places[i]), x.current.temperature_2m]))));
  if (CONFIG.server) getJSON(CONFIG.server.replace(/\/$/, '') + '/warnings').then(j => { warns = j; if (w) { renderGlance(); renderWarnings(); } }).catch(() => { warns = { error: true }; if (w) renderWarnings(); });
  await forecast;
}

/* ---------- Pictures ---------- */
const ICON = {
  coat: '<path d="M8 3 4 5 3 17h3l1-6v10h10V11l1 6h3L20 5l-4-2"/><path d="m8 3 4 6 4-6"/><path d="M12 9v12"/><path d="M9.5 14h.01M9.5 17h.01"/>',
  puffer: '<path d="M7 4.5c0-.8.7-1.5 1.5-1.5h7c.8 0 1.5.7 1.5 1.5V20a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1z"/><path d="M7 8.5h10M7 12.5h10M7 16.5h10M12 3v18"/><path d="M7 7 4 9v8h3M17 7l3 2v8h-3"/>',
  sweater: '<path d="M8 3 4 5 2 17h3l2-8v12h10V9l2 8h3L20 5l-4-2c-.5 1.5-2 2.5-4 2.5S8.5 4.5 8 3z"/><path d="M7 18.5h10"/>',
  tshirt: '<path d="M8 3 3 6l2 4 3-1.5V21h8V8.5l3 1.5 2-4-5-3c-.5 1.5-2 2.5-4 2.5S8.5 4.5 8 3z"/>',
  shorts: '<path d="M5 4h14l1 12h-6l-2-6-2 6H4z"/><path d="M5 7h14"/>',
  trousers: '<path d="M6 3h12l1 18h-5l-2-12-2 12H5z"/><path d="M6 6h12"/>',
  scarf: '<path d="M5 6c2-2 12-2 14 0v3c-2 2-12 2-14 0z"/><path d="M14 10.5V20l3-1v-8.5"/>',
  gloves: '<path d="M7 21h9"/><path d="M8 18h8l1-8a4.5 4.5 0 0 0-9 0v2.5L6.5 11c-1.2-.9-2.8.4-2 1.7z"/>',
  boots: '<path d="M7 3h6v10l5.5 2.7c.9.4 1.5 1.3 1.5 2.3V20H7z"/><path d="M7 17h13"/>',
  hat: '<path d="M7 14l1.5-7c.3-1.2 1.3-2 2.5-2h2c1.2 0 2.2.8 2.5 2L17 14"/><path d="M3 15c0-1 2-1.5 9-1.5s9 .5 9 1.5-3 2.5-9 2.5-9-1.5-9-2.5z"/>',
  sunnies: '<path d="M2 10h20"/><path d="M3.5 10v2a3.5 3.5 0 0 0 7 0v-2M13.5 10v2a3.5 3.5 0 0 0 7 0v-2"/>',
  umbrella: '<path d="M3 12a9 9 0 0 1 18 0z"/><path d="M12 3V2M12 12v7a2 2 0 0 1-4 0"/>',
  water: '<path d="M10 2h4v3h-4z"/><path d="M9 5h6l1 3v12a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V8z"/><path d="M8 12h8"/>',
  partyhat: '<path d="M12 5.5 5.5 21h13z"/><circle cx="12" cy="3.5" r="1.5"/><path d="M8.6 13.4c2.2.9 4.6.9 6.8 0M7 17.5c3.2 1.2 6.8 1.2 10 0"/>',
  santahat: '<path d="M3.5 16.5h15v3.5h-15z"/><path d="M5 16.5C6.5 10.5 9.8 6.5 14.3 6.5c2.6 0 4.4 1.7 4.9 4.6M16.8 16.5c-.3-2.4.3-4.3 1.6-5.4"/><circle cx="19.4" cy="12.6" r="1.6"/>',
  jacket: '<path d="M8 3 4 6 2.500 18H6l1-6v9h10v-9l1 6h3.500L20 6l-4-3-4 4zM12 7v14"/>',
  spf: '<path d="M9 3h6v4H9zM7 7h10v14H7zM10 12h4M10 15h4"/>',
  sun: '<circle cx="12" cy="12" r="4.500"/><path d="M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400"/>',
  partly: '<circle cx="9" cy="8.500" r="3.500"/><path d="M9 2.500v1M3 8.500h1M4.800 4.300l.7.7M13.200 4.300l-.7.7"/><path class="mv" d="M8.500 20h9a3.500 3.500 0 0 0 .3-7 5 5 0 0 0-9.300 1 3 3 0 0 0 0 6z"/>',
  cloud: '<path d="M7 18.500h10a4 4 0 0 0 .4-8 6 6 0 0 0-11.200 1.200A3.500 3.500 0 0 0 7 18.500z"/>',
  fog: '<path d="M4 8h16M6 12h12M4 16h16"/>',
  rain: '<path d="M7 14.500h10a3.700 3.700 0 0 0 .4-7.400 5.600 5.600 0 0 0-10.500 1A3.200 3.200 0 0 0 7 14.500z"/><path class="mv" d="M8.500 17.500l-1 3M12.500 17.500l-1 3M16.500 17.500l-1 3"/>',
  storm: '<path d="M7 14h10a3.700 3.700 0 0 0 .4-7.400 5.600 5.600 0 0 0-10.500 1A3.200 3.200 0 0 0 7 14z"/><path class="mv" d="M12.500 14l-2.500 4h3.500l-2 3.500"/>',
  snow: '<path d="M12 3v18M4.200 7.500l15.600 9M4.200 16.500l15.600-9"/>',
};
const icon = (k, s) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" aria-hidden="true">${ICON[k]}</svg>`;
// A round picture. The coloured letter sits underneath, so it shows if the picture is missing.
const portrait = (c, s) => `<span class="face" style="width:${s}px;height:${s}px;background:${c.c1}" aria-hidden="true"><i style="font-size:${s / 2}px">${c.initial}</i>${PORTRAITS[c.key] ? `<img src="${PORTRAITS[c.key]}" alt="" onerror="this.remove()">` : ''}</span>`;
function moonSVG(p, size) {
  // Lit side: right while waxing north of the equator, left here in the south.
  const south = place().lat < 0, k = Math.cos(2 * Math.PI * p), wax = p < 0.5, lit = wax !== south ? 1 : 0, rx = Math.abs(k) * 48;
  const bulge = (k > 0) === (lit === 1) ? 0 : 1;
  return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true"><circle cx="50" cy="50" r="48" fill="#33437F"/><path d="M50 2A48 48 0 0 ${lit} 50 98A${rx} 48 0 0 ${bulge} 50 2z" fill="#E9EEFF"/></svg>`;
}
// ---------- The moving sky ----------
// Each part is its own layer, so only what changed is redrawn and nothing restarts when the forecast refreshes.
// Everything moves by transform or opacity only. The timings are in app.css.
const puff = (x, y, k) => `<path transform="translate(${x} ${y}) scale(${k})" d="M0 60c0-24 24-32 42-22C52 10 98 6 112 30c26-14 52 2 54 30z"/>`;
// A strip of cloud 520 wide, drawn so its ends meet, repeated three times and slid along by one strip.
function cloudStrip(list) {
  const one = `<svg viewBox="0 0 520 260" width="520" height="260">${list.map(([x, y, k]) => puff(x, y, k) + puff(x - 520, y, k)).join('')}</svg>`; return one + one + one;
}
const FAR_CLOUDS = [[330, 128, .75], [120, 104, .6], [440, 172, .7]], NEAR_CLOUDS = [[-10, 150, 1.05], [250, 122, .9], [400, 158, 1]];
const starSet = n => Array.from({ length: 9 }, (_, i) => `<circle cx="${(i * 137 + n * 53) % 390}" cy="${(i * 71 + n * 29) % 170}" r="${1 + ((i + n) % 3) * .5}"/>`).join('');
const land = id => `<svg viewBox="0 0 390 260" preserveAspectRatio="xMidYMax slice"><defs><linearGradient id="${id}" x1="1" x2="0"><stop stop-color="#FFE9A0"/><stop offset="1" stop-color="#FFE9A0" stop-opacity="0"/></linearGradient></defs><g class="tower"><path class="beam" fill="url(#${id})" d="M358 146L28 112v68z"/></g>
    <path d="M0 214C30 190 70 198 104 184c34-14 74-2 92 24 8 11 15 16 26 18v20H0z" fill="var(--near)"/><rect y="226" width="390" height="34" fill="var(--sea)"/>
    <path class="glint" d="M24 240h60M118 250h50"/><path class="glint two" d="M206 238h40M296 252h34"/>
    <g class="tower"><path d="M351.800 179l2.200-29h8l2.200 29z" fill="#fff"/><rect x="352" y="143" width="12" height="7" fill="var(--lamp)"/></g><path d="M390 172L340 175 332 194 316 198 308 216 286 222 276 236H390z" fill="var(--rock)"/></svg>`;
function drawScene(el, x, sky) {
  if (!el.firstChild) {
    el.innerHTML = `<div class="stars"><svg viewBox="0 0 390 260" preserveAspectRatio="xMidYMax slice">${[0, 1, 2].map(n => `<g>${starSet(n)}</g>`).join('')}</svg></div><div class="flash"></div><div class="clouds"><i class="cfar">${cloudStrip(FAR_CLOUDS)}</i><i class="cnear">${cloudStrip(NEAR_CLOUDS)}</i></div><div class="land">${land('beam-' + el.id)}</div><div class="shine"><i></i><i></i><i></i></div><div class="mist"><i></i><i></i><i></i></div><div class="snow"><i class="far"></i><i class="near"></i></div><div class="rain"><i class="far"></i><i class="near"></i></div>`;
  }
  const snow = WX.isSnowCode(x.code), wet = !snow && (x.mm >= 0.2 || (x.code >= 51 && x.rain >= 50)), n = R(x.cloud / 25) + (wet || snow ? 1 : 0);
  // Set only on change, since a new speed would make a cloud jump.
  const set = (key, v) => { if (el.dataset[key] !== v) el.dataset[key] = v; };
  set('scene', sky); set('clouds', String(Math.min(4, n))); set('rain', wet ? (x.mm >= 3 ? 'heavy' : x.mm < 0.7 ? 'light' : 'mid') : ''); set('snow', snow ? '1' : ''); set('fog', x.code === 45 || x.code === 48 ? '1' : ''); set('storm', x.code >= 95 ? '1' : '');
  const wind = x.wind >= 35 ? 'strong' : x.wind >= 15 ? 'breeze' : 'calm'; set('wind', wind); set('from', x.dir > 180 && x.dir < 360 ? 'west' : 'east');
}
// The sun and moon. The sun sends out flat rings, wider the hotter it feels.
function drawOrb(el, up, feels, ms, size) {
  const kind = up ? 'sun' : 'moon' + R(WX.moonPhase(ms) * 60);
  if (el.dataset.kind !== kind) { el.dataset.kind = kind; el.innerHTML = up ? '<i class="ring"></i><i class="ring two"></i><i class="disc"></i>' : moonSVG(WX.moonPhase(ms), size); }
  if (up) el.style.setProperty('--reach', (1.12 + WX.clamp((feels - 12) / 24, 0, 1) * .24).toFixed(2));
}

/* ---------- Special days ---------- */
const phoneDate = () => testDate || new Date();
// Days to her birthday: 0 on the day, 1 to 3 before it, otherwise null.
function birthdayAway() {
  const d = phoneDate(), days = Math.round((new Date(d.getFullYear(), BIRTHDAY.month - 1, BIRTHDAY.day) - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5);
  return days >= 0 && days <= COUNTDOWN_DAYS ? days : null;
}
function special() { const d = phoneDate(); return birthdayAway() === 0 ? 'birthday' : d.getMonth() + 1 === CHRISTMAS.month && d.getDate() === CHRISTMAS.day ? 'christmas' : ''; }
function celebrate() {
  const s = special(); if (!(s === 'birthday' || s === 'christmas') || calm()) return;
  document.querySelector('.fall')?.remove(); const el = document.createElement('div'); el.className = 'fall'; const cols = ['#fff', '#FFD23F', '#FF7A59', '#8FC7FF'];
  el.innerHTML = Array.from({ length: 60 }, (_, i) => { const snow = s === 'christmas', z = 4 + Math.random() * 5; return `<i style="left:${Math.random() * 100}%;width:${z}px;height:${snow ? z : z * 1.6}px;border-radius:${snow ? '50%' : '1px'};background:${snow ? '#fff' : cols[i % 4]};--d:${(snow ? 4 : 2.6) + Math.random() * 2}s;--w:${Math.random()}s;--x:${R(Math.random() * 120 - 60)}px;--r:${snow ? 0 : R(Math.random() * 720)}deg"></i>`; }).join('');
  document.body.append(el); setTimeout(() => el.remove(), 7500);
}

/* ---------- 1. Glance ---------- */
// Never the same line twice running.
function another(key, lines) { const k = 'last.' + key, last = store.get(k, -1); let i = Math.floor(Math.random() * lines.length); if (lines.length > 1 && i === last) i = (i + 1) % lines.length; store.set(k, i); return lines[i]; }
function lineFor(c) {
  const sp = special(), n = WX.nowRow(w, iso()), rain = w.days[todayIndex()].rain, band = WX.bandFor(R(n.feels));
  if (sp === 'birthday') return another(c.key + '.b', BIRTHDAY_CHARACTER_LINES[c.key]);
  if (sp === 'christmas') return another(c.key + '.x', CHRISTMAS_CHARACTER_LINES[c.key]);
  if (!WX.isSnowCode(n.code) && (WX.isRainCode(n.code) || rain >= 60)) return another(c.key + '.r', RAIN_LINES[c.key]).replace('{RAIN}', rain);
  return another(c.key + '.' + band, CHARACTER_LINES[c.key][band]);
}
// One character a day, like a daily column.
const dailyVoice = () => { const d = phoneDate(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5) % CHARACTERS.length; };
let voiceLine = '', noteTimer = null;
function speak(i = dailyVoice()) { voice = i; voiceLine = lineFor(CHARACTERS[i]); }
// The sentence under the verdict can be borrowed for a note, then goes back to the weather. ms 0 holds it.
function showNote(text, ms) { clearTimeout(noteTimer); noteTimer = ms ? setTimeout(endNote, ms) : 0; $('highlight').textContent = text; }
function endNote() { clearTimeout(noteTimer); noteTimer = null; document.querySelectorAll('#wear .on').forEach(x => x.classList.remove('on')); if (w) $('highlight').textContent = WX.highlight(w, iso()); }
function fitVerdict() {
  const el = $('verdict'), small = innerHeight < 700; let s = small ? 34 : 44; const room = el.parentElement.clientWidth - 48;
  const tall = small ? 68 : Math.min(92, innerHeight * .108);
  el.style.transition = 'none'; // measure the final shape, not one still stretching
  do { el.style.fontSize = s + 'px'; s -= 2; } while (s > 22 && (el.scrollHeight > tall || el.scrollWidth > room + 1)); el.style.transition = '';
}
// The sun comes up into place on opening and on refresh.
let arriving = true;
function renderGlance() {
  const t = iso(), n = WX.nowRow(w, t), sp = special(), away = birthdayAway(), p = place(), ms = Date.now();
  const sun = WX.sunHeight(ms, p.lat, p.lon), sky = sp === 'birthday' || sp === 'christmas' ? sp : WX.skyFor(n, sun), v = WX.weight(n);
  document.body.dataset.sky = sky; document.body.dataset.panel = sky === 'cold' || sky === 'grey' ? 'light' : 'dark';
  $('placeName').textContent = p.name;
  const old = Date.now() - fetchedAt > 75 * 60000;
  $('when').textContent = old ? `Forecast from ${ago()}` : `${dayName(t.slice(0, 10), true)}, ${WX.clockMin(t)}`;
  $('temp').textContent = R(n.temp) + '°'; $('temp').style.setProperty('--wt-t', R(250 + 600 * v)); $('temp').style.fontStretch = R(64 + 16 * v) + '%';
  $('feels').textContent = `Feels like ${R(n.feels)}°${(n.dew ?? 0) >= 19 && n.feels >= 24 ? ', sticky' : n.gust >= 45 ? ', blowy' : ''}`;
  const uv = R(n.uv ?? 0); $('uv').textContent = uv >= 3 ? `UV ${uv}. ${SUNSCREEN_LINE}` : `UV ${uv}, low`;
  const el = $('verdict'); el.textContent = sp === 'birthday' ? BIRTHDAY_VERDICTS[turn % BIRTHDAY_VERDICTS.length] : WX.verdict(n, sun > -1, turn, { MOOD_LINES, RAIN_MOOD_LINE, SUN_MOOD_LINE, GLOOM_MOOD_LINE });
  $('countdown').hidden = away == null; $('countdown').textContent = away == null ? '' : countdownLine(away);
  el.style.setProperty('--wt', R(280 + 620 * v)); el.style.setProperty('--wd', R(62 + 63 * v) + '%'); fitVerdict();
  if (noteTimer == null) $('highlight').textContent = WX.highlight(w, t);
  const near = inNSW() && warns?.items?.find(x => x.near); $('alertBar').hidden = !near; if (near) $('alertBar').textContent = near.title;
  drawScene($('scene'), n, sky);
  // The sun (or moon) keeps to the right, clear of the words: high beside the temperature, or low over the sea.
  const orb = $('orb'), day = sun > -1, high = day ? sun > 22 : true, size = high ? Math.min(150, innerHeight * .165) : 96, hidden = day && (sky === 'storm' || sky === 'grey');
  orb.style.cssText = hidden ? 'display:none' : `width:${size}px;height:${size}px;right:${high ? (day ? -20 : 26) : 70}px;` + (high ? `top:calc(var(--top) + ${R(innerHeight * .07 + 22)}px)` : `top:${$('scene').offsetTop + $('scene').offsetHeight * WX.clamp(.62 - sun / 60, .2, .8) - 48}px`);
  drawOrb(orb, day, n.feels, ms, 100); if (!day) orb.style.width = orb.style.height = '92px';
  orb.classList.toggle('low', day && !high); $('scene').classList.toggle('sunlow', day && !high && !hidden);
  if (arriving) { arriving = false; orb.classList.remove('arrive'); void orb.offsetWidth; orb.classList.add('arrive'); }
  const items = WX.wear(w, t, BAND_WEAR).slice(0, 5);
  if (sp === 'birthday') items.push({ icon: 'partyhat', name: 'Party hat', note: "It's Fwea's birthday. Wear it.", when: '' }); if (sp === 'christmas') items.push({ icon: 'santahat', name: 'Santa hat', note: "It's Christmas. Wear it, even if it's 30°.", when: '' });
  // Five fit across. The special hat takes the last place.
  if (items.length > 5) items.splice(4, items.length - 5);
  $('wear').style.setProperty('--n', Math.max(4, items.length));
  $('wear').innerHTML = items.map(i => `<li><button class="${i.when && i.icon !== 'spf' ? 'timed' : ''}" data-note="${esc(i.note)}">${icon(i.icon, 36)}<span>${i.name}<small>${i.when}</small></span></button></li>`).join('');
  if (voice == null) speak(); const c = CHARACTERS[voice];
  $('voice').innerHTML = `${portrait(c, 40)}<span><b>${esc(c.name)}</b> ${esc(voiceLine)}</span>`;
  // The lighthouse needs about 120px, or only its foot would show.
  $('scene').classList.toggle('short', $('scene').offsetHeight < 122 * Math.max(1, innerWidth / 390));
  $('scene').classList.toggle('tiny', $('scene').offsetHeight < 92 * Math.max(1, innerWidth / 390)); paintStrip();
}
function dayName(date, short) {
  const d = new Date(date + 'T12:00:00Z'); return d.toLocaleDateString('en-AU', { weekday: short ? 'short' : 'long', timeZone: 'UTC' });
}
const ago = () => fetchedAt ? new Date(fetchedAt).toLocaleString('en-AU', { ...(Date.now() - fetchedAt > 18 * 3600e3 ? { weekday: 'short' } : {}), hour: 'numeric', minute: '2-digit' }).replace(/\s(am|pm)/i, (_, m) => m.toLowerCase()) : '';

/* ---------- 2. Day ---------- */
const X = h => 6 + h * 330 / 23;
const uvCol = u => (u >= 11 ? '#B06BF0' : u >= 8 ? '#F0603C' : u >= 6 ? '#F59A2E' : u >= 3 ? '#E9B91F' : u >= 1 ? '#4FAE74' : 'var(--track)');
function dayRows() { const d = w.days[dayIndex]; return w.hours.filter(x => x.date === d.date); }
function renderDay() {
  const d = w.days[dayIndex], rows = dayRows(), ti = todayIndex(), today = dayIndex === ti, nowH = +iso().slice(11, 13); if (!rows.length) return;
  $('dayTitle').textContent = today ? 'Today' : dayIndex === ti + 1 ? (birthdayAway() === 1 ? BIRTHDAY_EVE_VERDICT : TOMORROW_VERDICT) : new Date(d.date + 'T12:00:00Z').toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'short', timeZone: 'UTC' });
  $('prevDay').disabled = dayIndex <= ti; $('nextDay').disabled = dayIndex >= w.days.length - 1;
  const lo = Math.min(...rows.map(x => x.temp)), hi = Math.max(...rows.map(x => x.temp)), Y = t => 84 - (t - lo) / Math.max(6, hi - lo) * 56, gm = Math.max(60, ...rows.map(x => x.gust));
  const dim = x => (today && x.h < nowH ? .45 : 1), bar = (x, y, h, f) => `<rect x="${(X(x.h) - 5).toFixed(1)}" y="${(y - h).toFixed(1)}" width="10" height="${h.toFixed(1)}" rx="2" fill="${f}" opacity="${dim(x)}"/>`;
  $('lanes').innerHTML = `<svg viewBox="0 0 342 282" role="img" aria-label="${R(lo)} to ${R(hi)} degrees, up to ${Math.max(...rows.map(x => x.rain))}% chance of rain, gusts to ${R(Math.max(...rows.map(x => x.gust)))} kilometres an hour, UV up to ${R(Math.max(...rows.map(x => x.uv)))}">
    <text x="0" y="12">Temperature</text><text class="v" id="vT" x="342" y="12" text-anchor="end"></text><path d="${rows.map((x, i) => (i ? 'L' : 'M') + X(x.h).toFixed(1) + ' ' + Y(x.temp).toFixed(1)).join('')}" fill="none" stroke="var(--c-temp)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="0" y="110">Rain probability${WX.isLawt(rows) ? ", " + LAWT : ''}</text><text class="v" id="vR" x="342" y="110" text-anchor="end"></text>${rows.map(x => bar(x, 160, Math.max(2, x.rain * .42), 'var(--c-rain)')).join('')}
    <text x="0" y="180">Wind gusts</text><text class="v" id="vW" x="342" y="180" text-anchor="end"></text>${rows.map(x => bar(x, 230, Math.max(2, x.gust / gm * 40), 'var(--c-wind)')).join('')}
    <text x="0" y="250">UV</text><text class="v" id="vU" x="342" y="250" text-anchor="end"></text>${rows.map(x => bar(x, 274, 14, uvCol(x.uv))).join('')}
    <path id="cursor" d="" stroke="var(--p-ink)" stroke-width="1.5" stroke-dasharray="3 4"/></svg>`;
  if (hour == null) hour = today ? nowH : 12;
  const base = today ? iso() : d.date + 'T05:00', tips = [WX.bestWindow(w, base), WX.tonight(w, today ? iso() : d.date + 'T20:00')];
  if (!today) { tips[0].text = tips[0].text.replace(/^Today, (.)/, (_, c) => c.toUpperCase()).replace(/^Tomorrow, /, 'The day after, '); tips[1].title = 'That night'; }
  $('tips').innerHTML = tips.map(x => `<div><b>${x.title}</b>${x.text}</div>`).join(''); $('scrub').value = hour; renderHour();
}
function note(x, prev, d) {
  const c = WX.findChange(dayRows());
  if (x.code >= 95 && x.rain >= 40) return 'Storms about.';
  if (c && c.h === x.h) return `${c.south && w.coast ? 'The southerly is through' : 'The change is here'}. Layer on.`;
  if (WX.isWet(x)) return x.mm >= 3 ? 'Proper rain.' : 'Rain around.';
  if (x.rain >= 40) return `${x.rain}% chance of a shower.`;
  if (x.gust >= 50) return `Blowy. Gusts to ${R(x.gust)}.`;
  if (x.uv >= 8) return `UV ${R(x.uv)}. Hat, SPF, shade.`;
  if (WX.sky(x.code) === 'fog') return Math.abs(x.feels - x.temp) >= 2 ? `Foggy. Feels like ${R(x.feels)}°.` : 'Foggy.';
  if (Math.abs(x.feels - x.temp) >= 2) return `Feels like ${R(x.feels)}°.`;
  return { sun: x.h >= 19 || x.h < 6 ? 'Clear.' : 'Sunny.', partly: 'Some cloud.', cloud: 'Cloudy.', fog: 'Foggy.', rain: 'Maybe a shower.', storm: 'Unsettled.', snow: 'Snow?!' }[WX.sky(x.code)];
}
function renderHour() {
  const rows = dayRows(), x = rows.find(r => r.h === hour) || rows[rows.length - 1], p = place(); if (!x) return;
  const ms = Date.parse(x.t + ':00Z') - w.offset * 1000, sun = WX.sunHeight(ms, p.lat, p.lon), up = sun > -1, sky = WX.skyFor(x, sun), el = $('daySky'), d = w.days[dayIndex];
  el.dataset.sky = sky; paintStrip(); drawScene($('dayScene'), x, sky);
  const rise = WX.mins(d.rise || 'T06:00'.padStart(16, '0')), set = WX.mins(d.set || 'T18:00'.padStart(16, '0')), f = up ? WX.clamp((x.h * 60 - rise) / (set - rise), 0, 1) : .5, o = $('dayOrb'), H = el.offsetHeight || 260, W = el.offsetWidth || 390;
  const hide = up && (sky === 'storm' || sky === 'grey'); o.style.cssText = hide ? 'display:none' : `width:76px;height:76px;left:${R(W * (.56 + .26 * f))}px;top:${Math.max(74, R(H * (.62 - .4 * (up ? Math.sin(f * Math.PI) : .9))))}px;transition:left .3s,top .3s`;
  drawOrb(o, up, x.feels, ms, 76);
  $('dayTime').textContent = WX.clock(x.h).replace(/^[a-z]/, c => c.toUpperCase()); $('dayTemp').textContent = R(x.temp) + '°'; $('dayNote').textContent = note(x);
  $('vT').textContent = R(x.temp) + '°'; $('vR').textContent = x.rain + '%' + (x.mm >= 0.1 ? `, ${x.mm.toFixed(1)} mm` : ''); $('vW').textContent = `${R(x.gust)} km/h ${WX.compass(x.dir)}`; $('vU').textContent = `${R(x.uv)} ${WX.uvWord(R(x.uv))}`;
  $('cursor').setAttribute('d', `M${X(x.h)} 20V278`); $('scrub').setAttribute('aria-valuetext', `${WX.clock(x.h)}, ${R(x.temp)} degrees, ${x.rain}% chance of rain`);
}
function setDay(i) { dayIndex = WX.clamp(i, todayIndex(), w.days.length - 1); hour = null; renderDay(); }

/* ---------- 3. Everything ---------- */
function renderAll() {
  const t = iso(), n = WX.nowRow(w, t), ti = todayIndex(), days = w.days.slice(ti), lo = Math.min(...days.map(d => d.lo)), hi = Math.max(...days.map(d => d.hi)), span = Math.max(1, hi - lo), today = w.days[ti];
  const list = days.map((d, i) => `<li><button data-day="${ti + i}" aria-label="${i ? dayName(d.date) : 'Today'}: ${R(d.lo)} to ${R(d.hi)} degrees, ${d.rain}% chance of rain"><span>${i ? dayName(d.date, true) : 'Today'}</span><span class="ico ${WX.sky(d.code)}" style="--i:${i}">${icon(WX.sky(d.code), 22)}</span><span class="pc">${d.rain >= 10 ? d.rain + '%' : ''}</span><span class="lo">${R(d.lo)}°</span><span class="bar"><i style="left:${(d.lo - lo) / span * 100}%;width:${Math.max(4, (d.hi - d.lo) / span * 100)}%;background:${d.hi >= 30 ? 'var(--c-hot)' : d.hi >= 25 ? 'var(--c-temp)' : 'var(--c-rain)'}"></i></span><span class="hi">${R(d.hi)}°</span></button></li>`).join(''); if ($('days').drawn !== list) { $('days').innerHTML = list; $('days').drawn = list; }
  const m = extra.models && Object.entries(extra.models).filter(([k]) => k.startsWith('temperature_2m_max')).map(([, v]) => v[0]).filter(v => typeof v === 'number');
  if (m?.length >= 2) { const a = R(Math.min(...m)), b = R(Math.max(...m)); $('agree').textContent = b - a <= 2 ? `The forecasts agree today: ${a === b ? a : a + ' to ' + b}°.` : `The forecasts disagree today: anywhere from ${a} to ${b}°.`; } else $('agree').textContent = '';
  const i = w.hours.findIndex(x => x.t.slice(0, 13) === t.slice(0, 13)), past = w.hours[i - 3], dp = past && n.pres != null ? n.pres - past.pres : 0, next24 = w.hours.slice(i, i + 24).reduce((a, x) => a + x.mm, 0), uvNow = w.hours[i]?.uv ?? 0, y = w.days[ti - 1];
  const F = [];
  if (extra.air?.pm2_5 != null) F.push(['Air quality', WX.airWord(extra.air.pm2_5), `PM2.5 at ${R(extra.air.pm2_5)}`]);
  F.push(['UV now', `${R(uvNow)} ${WX.uvWord(R(uvNow))}`, `Peaks at ${R(today.uv)} today`]);
  F.push(['Wind', `${WX.compass(n.dir)} ${R(n.wind)} km/h`, `Gusts to ${R(n.gust)}`]);
  F.push(['Rain, next 24 hours', next24 < 0.1 ? 'None' : next24.toFixed(next24 < 10 ? 1 : 0) + ' mm', `${today.rain}% chance today`]);
  if (n.hum != null) F.push(['Humidity', R(n.hum) + '%', `Dew point ${R(n.dew)}°`]);
  if (n.pres != null) F.push(['Pressure', R(n.pres) + ' hPa', dp > 1 ? 'Rising' : dp < -1 ? 'Falling' : 'Steady']);
  if (n.vis != null) F.push(['Visibility', n.vis >= 1000 ? R(n.vis / 1000) + ' km' : R(n.vis) + ' m', n.vis >= 10000 ? 'Clear' : n.vis >= 4000 ? 'Hazy' : 'Poor']);
  if (extra.sea?.sea_surface_temperature != null) F.push(['Sea', R(extra.sea.sea_surface_temperature) + '°', extra.sea.wave_height != null ? `Waves ${extra.sea.wave_height.toFixed(1)} m nearby` : 'Nearby']);
  if (F.length % 2) F.push(['Since yesterday', y ? (R(today.hi) - R(y.hi) > 0 ? '+' : '') + (R(today.hi) - R(y.hi)) + '°' : '-', y ? `${R(y.hi)}° then, ${R(today.hi)}° today` : '']);
  $('facts').innerHTML = F.map(([k, v, s]) => `<div><div class="k">${k}</div><div class="v">${v}</div><div class="n">${s}</div></div>`).join('');
  const rise = WX.mins(today.rise), set = WX.mins(today.set), f = WX.clamp((WX.mins(t) - rise) / (set - rise), 0, 1), px = 10 + 322 * f, py = 92 - 4 * 80 * f * (1 - f), up = f > 0 && f < 1, len = set - rise, mp = WX.moonPhase(Date.now());
  $('sunmoon').innerHTML = `<svg class="arc" viewBox="0 0 342 106" aria-hidden="true"><path d="M10 92Q171 -68 332 92" fill="none" stroke="var(--track)" stroke-width="4"/><path d="M0 92H342" stroke="var(--line)" stroke-width="2"/>${up ? `<path d="M10 92Q${10 + 161 * f} ${92 - 160 * f} ${px} ${py}" fill="none" stroke="var(--c-temp)" stroke-width="4" stroke-linecap="round"/><circle cx="${px}" cy="${py}" r="12" fill="var(--c-temp)"/>` : ''}</svg>
    <div class="row"><span>Up ${WX.clockMin(today.rise)}</span><span class="sub">${Math.floor(len / 60)}h ${len % 60}m of light</span><span>Down ${WX.clockMin(today.set)}</span></div><div class="moon">${moonSVG(mp, 48)}<div><b>${WX.moonName(mp)}</b><div class="sub">${R((1 - Math.cos(2 * Math.PI * mp)) * 50)}% lit</div></div></div>`;
  $('places').innerHTML = placeRows('all'); if ($('placeSheet').open) renderPlaceSheet();
  $('updated').textContent = `${failed ? "Couldn't refresh. " : ''}Updated ${ago()}.`;
}
// which: 'pinned', 'recent' or 'all'. Only searches can be removed.
function placeRows(which) {
  return places.map((p, i) => {
    const mine = i < PINNED.length ? 'pinned' : p.here ? 'here' : 'recent'; if (which !== 'all' && which !== mine) return '';
     const c = extra.temps?.[placeKey(p)] ?? (i === at && w ? WX.nowRow(w, iso()).temp : null); return `<li class="${i === at ? 'on' : ''}"><button class="go" data-place="${i}"${i === at ? ' aria-current="true"' : ''}><span>${esc(p.name)}</span><span>${c == null ? '' : R(c) + '°'}</span></button>${which === 'recent' ? `<button class="rm" data-rm="${i}" aria-label="Remove ${esc(p.name)}"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>` : ''}</li>`; }).join('');
}
// The warnings are for NSW, so they stay away when another part of the world is on screen.
const inNSW = (p = place()) => p.lat < -28 && p.lat > -37.6 && p.lon > 140.9 && p.lon < 154;
function renderWarnings() {
  $('warnings').hidden = !inNSW(); if (!inNSW()) return;
  if (!CONFIG.server) { $('warnings').innerHTML = `<p class="sub"><a style="all:unset;cursor:pointer;text-decoration:underline" href="https://www.bom.gov.au/weather-and-climate/warnings-and-alerts" target="_blank" rel="noopener">Check BOM warnings for NSW</a></p>`; return; }
  if (!warns) return; const link = u => (/^https?:\/\/([a-z0-9-]+\.)*(bom|rfs\.nsw)\.gov\.au\//.test(u) ? u : 'https://www.bom.gov.au/weather-and-climate/warnings-and-alerts');
  if (warns.error || !warns.items) { $('warnings').innerHTML = `<a href="https://www.bom.gov.au/weather-and-climate/warnings-and-alerts" target="_blank" rel="noopener">Warnings didn't load<small>Check the BOM directly</small></a>`; return; }
  const list = [...warns.items].sort((a, b) => (b.near ? 1 : 0) - (a.near ? 1 : 0)), f = warns.fire;
  $('warnings').innerHTML = list.map(x => `<a class="${x.near ? 'near' : ''}" href="${esc(link(x.link))}" target="_blank" rel="noopener">${esc(x.title)}<small>${x.near ? 'Bureau of Meteorology' : 'NSW, may not be near Sydney. Bureau of Meteorology'}</small></a>`).join('') + (f ? `<p class="sub">Fire danger, Greater Sydney: ${esc(f.today.toLowerCase())} today, ${esc(f.tomorrow.toLowerCase())} tomorrow.${f.ban ? ' <b>Total fire ban today.</b>' : ''} From NSW RFS.</p>` : '');
}

/* ---------- Radar ---------- */
const radar = { z: 8, frames: [], i: 0, timer: null, loaded: false, at: 0 };
function tiles(z, size, w0, h0, scale, src) {
  // World pixels at the view's zoom; tiles may be stretched when the source stops at zoom 7.
  const p = place(), world = size * 2 ** z, k = Math.PI / 180, cx = (p.lon + 180) / 360 * world, cy = (1 - Math.asinh(Math.tan(p.lat * k)) / Math.PI) / 2 * world, s = size * scale, out = [];
  const x0 = Math.floor((cx - w0 / 2 / scale) / size), x1 = Math.floor((cx + w0 / 2 / scale) / size), y0 = Math.floor((cy - h0 / 2 / scale) / size), y1 = Math.floor((cy + h0 / 2 / scale) / size), n = 2 ** z;
  for (let x = x0; x <= x1; x++) for (let y = Math.max(0, y0); y <= Math.min(n - 1, y1); y++) out.push(`<img alt="" src="${src(z, ((x % n) + n) % n, y)}" style="left:${(x * size - cx) * scale + w0 / 2}px;top:${(y * size - cy) * scale + h0 / 2}px;width:${s}px;height:${s}px">`);
  return out.join('');
}
async function loadRadar() {
  radar.loaded = true; $('radarMsg').hidden = true;
  try { const j = await getJSON(WX.URLS.radar()); if (!j.radar?.past?.length || !/^https:\/\/[a-z0-9.-]+\.rainviewer\.com$/.test(j.host)) throw 0; radar.host = j.host; radar.frames = j.radar.past.filter(f => /^\/[\w/.-]+$/.test(f.path)); radar.at = Date.now(); radar.i = radar.frames.length - 1; drawRadar(); }
  catch { radar.frames = []; radar.loaded = false; drawRadar(); $('radarMsg').hidden = false; $('radarMsg').innerHTML = `Radar isn't loading. <a href="https://www.bom.gov.au/weather-and-climate/rain-radar-and-weather-maps" target="_blank" rel="noopener">Open the BOM's</a>`; }
}
function drawRadar() {
  const box = $('radar'), W = box.clientWidth, H = box.clientHeight; if (!W) return; const z = radar.z, rz = Math.min(7, z - 1), sc = 2 ** (z - 1 - rz);
  $('map').innerHTML = '<div class="base"></div><div class="tint"></div>' + radar.frames.map((f, i) => `<div class="frame" data-i="${i}"></div>`).join('') + '<div class="pin"></div>';
  radar.tile = i => tiles(rz, 512, W, H, sc, (z, x, y) => `${radar.host}${radar.frames[i].path}/512/${z}/${x}/${y}/2/1_1.png`);
  drawMap(z, W, H); $('zin').disabled = z >= 9; $('zout').disabled = z <= 6; $('radarScrub').max = Math.max(0, radar.frames.length - 1); showFrame(radar.i);
}
// OpenStreetMap turns away pages opened as a file, because they can't say where they are from, and it sends the
// refusal as a picture. So ask for one tile first, and only draw the map if the answer is yes.
async function drawMap(z, W, H) {
  const src = (z, x, y) => `https://tile.openstreetmap.org/${z}/${x}/${y}.png`, html = tiles(z, 256, W, H, 1, src), base = document.querySelector('#map .base'); let ok = false;
  if (location.protocol !== 'file:') { try { ok = (await fetch(html.match(/src="([^"]+)"/)[1])).ok; } catch { /* no map */ } }
  if (!base.isConnected) return;
  $('mapMsg').hidden = ok; if (ok) base.innerHTML = html;
  else $('mapMsg').textContent = location.protocol === 'file:' ? 'Rain only. The map shows once this is on the web.' : "Rain only. The map isn't loading.";
}
function showFrame(i) {
  if (!radar.frames.length) { $('radarTime').textContent = ''; return; }
  radar.i = WX.clamp(i, 0, radar.frames.length - 1); document.querySelectorAll('#map .frame').forEach((el, k) => { if (k === radar.i && !el.innerHTML) el.innerHTML = radar.tile(k); el.classList.toggle('on', k === radar.i); });
  const t = radar.frames[radar.i].time, m = R((Date.now() / 1000 - t) / 60), label = new Date(t * 1000 + (w?.offset || 0) * 1000).toISOString(); $('radarTime').textContent = `${WX.clockMin(label)}${m < 100 ? `, ${m} min ago` : ''}`; $('radarScrub').value = radar.i; $('radarScrub').setAttribute('aria-valuetext', $('radarTime').textContent);
}
function playRadar(on = !radar.timer) {
  clearInterval(radar.timer); radar.timer = null; if (on && radar.frames.length) { if (radar.i === radar.frames.length - 1) showFrame(0); radar.timer = setInterval(() => { if (radar.i >= radar.frames.length - 1) return playRadar(false); showFrame(radar.i + 1); }, 550); }
  $('play').innerHTML = radar.timer ? '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>' : '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M7 4l13 8-13 8z"/></svg>'; $('play').setAttribute('aria-label', radar.timer ? 'Pause radar' : 'Play radar');
}

/* ---------- Drawing it all ---------- */
function render() {
  if (!w) { $('placeName').textContent = place().name; if (failed) { $('temp').textContent = '–'; $('verdict').textContent = 'no signal'; $('highlight').textContent = "The forecast didn't load. Pull down to try again."; $('wear').innerHTML = ''; fitVerdict(); } return; }
  const ti = todayIndex(); if (dayIndex < ti) dayIndex = ti; renderGlance(); renderDay(); renderAll(); renderWarnings(); placeTour();
}

/* ---------- Moving between screens ----------
   Home and Day are exactly one screen each and Everything is long. The page snaps to the top of each (app.css),
   one at a time. If a phone ever leaves it resting part way, settle() finishes the move to the nearest one. */
const SCREENS = ['glance', 'day', 'all'];
let settleTimer = null, touching = false;
const topOf = i => $(SCREENS[i]).offsetTop;
const pageAt = (y = scrollY) => (y >= topOf(2) - 2 ? 2 : [0, 1, 2].reduce((best, i) => (Math.abs(topOf(i) - y) < Math.abs(topOf(best) - y) ? i : best), 0));
function go(id) { scrollTo({ top: topOf(SCREENS.indexOf(id)), behavior: calm() ? 'auto' : 'smooth' }); }
function settle() { const i = pageAt(); if (!touching && !touring() && scrollY < topOf(2) - 2 && Math.abs(scrollY - topOf(i)) > 2) go(SCREENS[i]); }
// The strip at the very top takes the colour of whichever screen is under it.
function paintStrip() { const i = [2, 1, 0].find(n => scrollY + 6 >= topOf(n)) ?? 0, s = $('strip'); s.dataset.sky = (i === 1 ? $('daySky') : document.body).dataset.sky; s.classList.toggle('flat', i === 2); }
addEventListener('scroll', paintStrip, { passive: true });
const settleSoon = () => { clearTimeout(settleTimer); settleTimer = setTimeout(settle, 180); };
addEventListener('scroll', settleSoon, { passive: true });
addEventListener('touchstart', () => { touching = true; }, { passive: true });
['touchend', 'touchcancel'].forEach(n => addEventListener(n, () => { touching = false; settleSoon(); }, { passive: true }));
addEventListener('keydown', e => { if (touring()) { if (e.key === 'Escape') endTour(); else if (e.key === 'ArrowRight' || (e.key === 'Enter' && e.target === $('tourCard'))) $('tourNext').click(); else if (e.key === 'ArrowLeft') $('tourBack').click(); else if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].includes(e.key)) e.preventDefault(); return; }
  if (e.key === 'Escape' && pageAt() && !document.querySelector('dialog[open]')) go(SCREENS[pageAt() - 1]); });
// Mouse wheel or trackpad: one push turns one page, and the leftover momentum is ignored. Touch uses the snapping above.
let wheelSum = 0, wheelLast = 0, wheelLock = 0;
addEventListener('wheel', e => {
  if (touring()) { e.preventDefault(); return; }
  if (e.ctrlKey || document.querySelector('dialog[open]')) return;
  const now = performance.now(), gap = now - wheelLast, i = pageAt(), inside = i === 2 && (e.deltaY > 0 || scrollY > topOf(2) + 2); wheelLast = now;
  if (wheelLock && now < wheelLock && !(gap > 150 && now > wheelLock - 700)) { e.preventDefault(); return; }
  wheelLock = 0; if (inside || Math.abs(e.deltaY) < Math.abs(e.deltaX)) { wheelSum = 0; return; }
  e.preventDefault(); wheelSum = gap > 250 ? e.deltaY : wheelSum + e.deltaY; if (Math.abs(wheelSum) < 24) return;
  const to = i + Math.sign(wheelSum); wheelSum = 0; if (to < 0) return; wheelLock = now + 1200; go(SCREENS[to]);
}, { passive: false });
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
function choose(i) { at = i; current = placeKey(places[i]); store.set('current', current); store.set('recent', recent); store.set('here', here); dayIndex = 0; hour = null; voice = null; fromCache(); render(); if (radar.loaded) drawRadar(); load(); }

/* ---------- Places ---------- */
const sheet = $('placeSheet');
function renderPlaceSheet() {
  $('placeList').innerHTML = placeRows('pinned'); $('recentList').innerHTML = placeRows('recent'); $('recentHead').hidden = !recent.length;
  $('useHere').setAttribute('aria-pressed', !!place().here);
}
function openPlaces() { renderPlaceSheet(); $('results').innerHTML = ''; $('searchMsg').textContent = ''; $('search').value = ''; sheet.showModal(); }
// A search goes to the top of the recent three, unless it is really one of the pinned places.
function addPlace(p) {
  const pin = !p.here && pinnedLike(p);
  if (p.here) here = p; else if (!pin) recent = [p, ...recent.filter(x => !samePlace(x, p))].slice(0, RECENT_MAX);
  listPlaces(placeKey(pin || p)); tidyCache(); sheet.close(); go('glance'); choose(at);
}
// Forget saved forecasts for places no longer in the list.
function tidyCache() { try { const keep = places.map(p => 'fw27.wx.' + placeKey(p)); Object.keys(localStorage).filter(k => k.startsWith('fw27.wx.') && !keep.includes(k)).forEach(k => localStorage.removeItem(k)); } catch { /* fine */ } }
let found = [];
$('searchForm').addEventListener('submit', async e => {
  e.preventDefault(); const s = $('search').value.trim(); if (s.length < 2) return; $('searchMsg').textContent = 'Looking…'; $('results').innerHTML = '';
  try {
    const j = await getJSON(WX.URLS.search(s)), near = x => Math.hypot(x.latitude - place().lat, x.longitude - place().lon);
    found = (j.results || []).sort((a, b) => (b.country_code === 'AU') - (a.country_code === 'AU') || near(a) - near(b)).slice(0, 8).map(x => ({ name: x.name, lat: x.latitude, lon: x.longitude, where: [x.admin1, x.country_code === 'AU' ? '' : x.country].filter(Boolean).join(', ') }));
    $('searchMsg').textContent = found.length ? '' : 'nowhere by that name, try again'; $('results').innerHTML = found.map((p, i) => `<li><button class="go" data-found="${i}"><span>${esc(p.name)}</span><small>${esc(p.where)}</small></button></li>`).join('');
  } catch { $('searchMsg').textContent = "Search didn't work. Check the connection and try again."; }
});
$('useHere').addEventListener('click', () => {
  if (!navigator.geolocation) { $('searchMsg').textContent = "This phone won't share its location. Search instead."; return; }
  $('searchMsg').textContent = 'Finding you…';
  navigator.geolocation.getCurrentPosition(g => { addPlace({ name: 'Where I am', lat: +g.coords.latitude.toFixed(2), lon: +g.coords.longitude.toFixed(2), here: true }); }, () => { $('searchMsg').textContent = 'Location is off. Turn it on in Settings, or search instead.'; }, { timeout: 12000, maximumAge: 6e5 });
});
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.go) go(d.go); else if (d.day) { setDay(+d.day); go('day'); } else if (d.found) { const { name, lat, lon } = found[+d.found]; addPlace({ name, lat, lon }); }
  else if (d.place) { sheet.open && sheet.close(); go('glance'); choose(+d.place); }
  else if (d.rm) {
    const gone = places[+d.rm], was = +d.rm === at; recent = recent.filter(p => p !== gone); listPlaces(was ? placeKey(PINNED[0]) : current); tidyCache();
    if (was) choose(at); else { store.set('recent', recent); renderAll(); } renderPlaceSheet();
  }
});
$('placeBtn').addEventListener('click', openPlaces); $('addPlace').addEventListener('click', openPlaces); $('closePlaces').addEventListener('click', () => sheet.close());
[sheet, $('voiceSheet')].forEach(d => d.addEventListener('click', e => { const b = d.getBoundingClientRect(); if (e.target === d && (e.clientY < b.top || e.clientY > b.bottom || e.clientX < b.left || e.clientX > b.right)) d.close(); }));
$('alertBar').addEventListener('click', () => go('all'));

/* ---------- Voices ---------- */
const cast = $('voiceSheet');
$('cast').innerHTML = CHARACTERS.map((c, i) => `<button data-cast="${i}" aria-label="${c.name}">${portrait(c, 52)}</button>`).join('');
function renderVoice() {
  const c = CHARACTERS[voice]; document.querySelectorAll('#cast button').forEach((b, i) => b.setAttribute('aria-pressed', i === voice));
  $('voiceBody').innerHTML = `${portrait(c, 104)}<b>${esc(c.name)}</b><small>${esc(c.role)}</small><p>${esc(voiceLine)}</p>`;
}
function openVoices() { if (!w) return; if (voice == null) speak(); renderVoice(); if (!cast.open) cast.showModal(); }
$('voice').addEventListener('click', openVoices); $('chatBtn').addEventListener('click', openVoices);
$('cast').addEventListener('click', e => { const b = e.target.closest('button'); if (b && w) { speak(+b.dataset.cast); renderVoice(); renderGlance(); } });
$('again').addEventListener('click', () => { speak(voice); renderVoice(); renderGlance(); }); $('closeVoices').addEventListener('click', () => cast.close());
/* ---------- Shrek's walkthrough: the first open, or "replay the intro" ----------
   A lit hole over the real screen and a card beside it. Everything is placed on the page itself, not fixed to the
   window, because iOS can clip fixed layers short of the bottom. The app is inert until the tour ends. */
let tourStep = -1, tourMove = 0;
const touring = () => tourStep >= 0;
function startTour() {
  document.querySelectorAll('dialog[open]').forEach(d => d.close()); store.set('seenIntro', true); endNote();
  if (w && dayIndex !== todayIndex()) setDay(todayIndex());
  $('tourFace').innerHTML = portrait({ key: 'shrek', c1: '#C5CB22', initial: 'S' }, 52);
  $('tour').hidden = false; $('tour').style.height = $('app').offsetHeight + 'px'; $('app').inert = true; document.documentElement.classList.add('touring'); showStep(0);
}
function endTour() {
  tourStep = -1; cancelAnimationFrame(tourMove); $('tour').hidden = true; $('app').inert = false; document.documentElement.classList.remove('touring'); go('glance'); $('chatBtn').focus({ preventScroll: true }); $('chatBtn').blur();
}
// The box around everything the step points at, in window terms. Nothing there yet (no forecast) means no box.
function tourBox(sel) {
  const rs = sel ? [...document.querySelectorAll(sel)].map(e => { const t = document.createRange(); t.selectNodeContents(e); return e.matches('#temp, #feels, #uv') ? t.getBoundingClientRect() : e.getBoundingClientRect(); }).filter(b => b.width && b.height) : [];
  if (!rs.length || !w) return null;
  const pad = 8, l = Math.max(6, Math.min(...rs.map(b => b.left)) - pad), t = Math.min(...rs.map(b => b.top)) - pad, x = Math.min($('app').getBoundingClientRect().right - 6, Math.max(...rs.map(b => b.right)) + pad), y = Math.max(...rs.map(b => b.bottom)) + pad;
  return { l, t, w: x - l, h: y - t, b: y };
}
function placeTour() {
  if (!touring()) return;
  const box = tourBox(TOUR[tourStep].at), light = $('tourLight'), card = $('tourCard'), H = innerHeight, W = innerWidth, top = scrollY, safe = probe.offsetHeight + 10, ch = card.offsetHeight, cw = card.offsetWidth;
  $('tour').style.height = Math.max(innerHeight, $('app').offsetHeight) + 'px';
  light.classList.toggle('none', !box);
  light.style.cssText = box ? `left:${box.l}px;top:${top + box.t}px;width:${box.w}px;height:${box.h}px` : `left:${W / 2}px;top:${top + H / 2}px;width:0;height:0`;
  if (box) { const a = Math.max(5, box.t), z = Math.min(H - 5, box.b); light.style.top = top + a + 'px'; light.style.height = z - a + 'px'; }
  // Below if it fits, otherwise above, otherwise as close as the screen allows.
  let y = (H - ch) / 2, side = ''; if (box) { if (box.b + 16 + ch <= H - 12) { y = box.b + 16; side = 'below'; } else { y = box.t - 16 - ch; side = 'above'; } }
  const yy = WX.clamp(y, safe, Math.max(safe, H - ch - 12)); if (Math.abs(yy - y) > 1) side = '';
  card.style.left = (W - cw) / 2 + 'px'; card.style.top = top + yy + 'px'; card.dataset.side = side;
  if (box) card.style.setProperty('--tip', WX.clamp(box.l + box.w / 2 - (W - cw) / 2, 28, cw - 28) + 'px');
}
function showStep(i) {
  const s = TOUR[i], first = tourStep < 0, from = scrollY; tourStep = i;
  $('tourSay').textContent = s.say; $('tourCount').textContent = `${i + 1} of ${TOUR.length}`; $('tourBack').hidden = !i; $('tourSkip').hidden = i === TOUR.length - 1; $('tourNext').textContent = i === TOUR.length - 1 ? 'Done' : 'Next';
  let to = topOf(SCREENS.indexOf(s.on)); if (s.on === 'all' && s.at) { const b = tourBox(s.at); if (b && b.b + from - to > innerHeight * .62) to = from + b.t - probe.offsetHeight - 16; }
  if (Math.abs(to - from) < 3) { placeTour(); $('tourCard').focus({ preventScroll: true }); return; }
  // Hide while the page turns, then light up the next thing once it has stopped.
  $('tour').classList.add('moving'); scrollTo({ top: to, behavior: calm() || first ? 'auto' : 'smooth' }); cancelAnimationFrame(tourMove);
  let last = -1, still = 0; const t0 = performance.now();
  const wait = () => { still = Math.abs(scrollY - last) < 1 ? still + 1 : 0; last = scrollY; if ((still > 6 && (Math.abs(scrollY - to) < 4 || performance.now() - t0 > 900)) || performance.now() - t0 > 2500) { if (Math.abs(scrollY - to) > 4) scrollTo(0, to); placeTour(); $('tour').classList.remove('moving'); $('tourCard').focus({ preventScroll: true }); } else tourMove = requestAnimationFrame(wait); };
  tourMove = requestAnimationFrame(wait);
}
$('tourNext').addEventListener('click', () => (tourStep >= TOUR.length - 1 ? endTour() : showStep(tourStep + 1)));
$('tourBack').addEventListener('click', () => { if (tourStep > 0) showStep(tourStep - 1); });
$('tourSkip').addEventListener('click', endTour);
$('tour').addEventListener('touchmove', e => e.preventDefault(), { passive: false });
$('infoBtn').addEventListener('click', startTour);

/* ---------- Tap an outfit item for its note. Hold the temperature on a weekday for Mawie. ---------- */
$('wear').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; document.querySelectorAll('#wear button').forEach(x => x.classList.toggle('on', x === b)); showNote(b.dataset.note, 3200); });
let hold = null, held = false, hx = 0, hy = 0;
$('temp').addEventListener('pointerdown', e => {
  const lines = MAWIE_LINES[phoneDate().getDay()]; if (!lines || !w) return; hx = e.clientX; hy = e.clientY; clearTimeout(hold);
  hold = setTimeout(() => { held = true; const t = store.get('mawie', 0); store.set('mawie', t + 1); $('temp').classList.add('held'); showNote(lines[t % lines.length], 0); }, 500);
});
addEventListener('pointermove', e => { if (hold && !held && Math.hypot(e.clientX - hx, e.clientY - hy) > 8) clearTimeout(hold); });
const letGo = () => { clearTimeout(hold); if (!held) return; held = false; $('temp').classList.remove('held'); noteTimer = setTimeout(endNote, 3000); };
addEventListener('pointerup', letGo); addEventListener('pointercancel', letGo); $('temp').addEventListener('contextmenu', e => e.preventDefault());

$('prevDay').addEventListener('click', () => setDay(dayIndex - 1)); $('nextDay').addEventListener('click', () => setDay(dayIndex + 1));
$('scrub').addEventListener('input', e => { hour = +e.target.value; if (w) renderHour(); });
const drag = e => { if (!w || !(e.buttons || e.type === 'pointerdown')) return; const b = $('lanes').getBoundingClientRect(); hour = WX.clamp(R(((e.clientX - b.left) / b.width * 342 - 6) / 330 * 23), 0, 23); $('scrub').value = hour; renderHour(); };
$('lanes').addEventListener('pointerdown', drag); $('lanes').addEventListener('pointermove', drag);
$('play').addEventListener('click', () => playRadar()); $('radarScrub').addEventListener('input', e => { playRadar(false); showFrame(+e.target.value); });
$('zin').addEventListener('click', () => { radar.z = Math.min(9, radar.z + 1); drawRadar(); }); $('zout').addEventListener('click', () => { radar.z = Math.max(6, radar.z - 1); drawRadar(); }); playRadar(false);
if ('IntersectionObserver' in window) new IntersectionObserver(es => { if (!es[0].isIntersecting) playRadar(false); else if (!radar.loaded || Date.now() - radar.at > 10 * 60000) loadRadar(); }, { rootMargin: '200px' }).observe($('radar')); else loadRadar();

/* ---------- Motion: rest what can't be seen, play the small icons once, and a sun you can poke ---------- */
if ('IntersectionObserver' in window) {
  const rest = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('resting', !e.isIntersecting)), { rootMargin: '-2px' }); [$('glance'), $('daySky')].forEach(el => rest.observe(el));
  new IntersectionObserver(es => { const d = $('days'); if (es[0].isIntersecting) { d.classList.add('play'); clearTimeout(d.timer); d.timer = setTimeout(() => d.classList.remove('play'), 3000); } }, { threshold: .25 }).observe($('days'));
}
[['glance', 'orb'], ['daySky', 'dayOrb']].forEach(([area, id]) => $(area).addEventListener('click', e => {
  if (e.target.closest('button')) return; const o = $(id), b = o.getBoundingClientRect(); if (!b.width || Math.hypot(e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2) > b.width / 2) return;
  o.classList.remove('arrive', 'boop'); void o.offsetWidth; o.classList.add('boop');
}));

/* ---------- Hidden date tester: five quick taps on the version ---------- */
let taps = []; $('version').textContent = 'Fweather 2027 · ' + CONFIG.version;
$('version').addEventListener('click', () => { const t = Date.now(); taps = [...taps.filter(x => t - x < 3000), t]; if (taps.length >= 5) $('tester').hidden = false; });
$('testDate').addEventListener('change', e => { testDate = e.target.value ? new Date(e.target.value + 'T12:00:00') : null; voice = null; if (w) { renderGlance(); renderDay(); } go('glance'); celebrate(); });

/* ---------- Pull to refresh ---------- */
let y0 = null, pulled = 0; const pull = $('pull');
addEventListener('touchstart', e => { y0 = !touring() && scrollY <= 0 && !sheet.open && !$('voiceSheet').open && e.touches.length === 1 && !e.target.closest('input') ? e.touches[0].clientY : null; pulled = 0; }, { passive: true });
addEventListener('touchmove', e => { if (y0 == null) return; pulled = e.touches[0].clientY - y0; if (pulled > 0) { pull.style.transform = `translateY(${Math.min(90, pulled * .5) - 40}px)`; pull.style.opacity = Math.min(1, pulled / 120); } }, { passive: true });
addEventListener('touchend', async () => { if (y0 == null) return; y0 = null; if (pulled > 120) { pull.classList.add('busy'); pull.style.transform = 'translateY(56px)'; turn++; voice = null; arriving = true; endNote(); store.set('turn', turn); await load(); celebrate(); pull.classList.remove('busy'); } pull.style.transform = ''; pull.style.opacity = ''; });

/* ---------- Alerts (only when a server is set in config.js) ---------- */
const alertsReady = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const server = p => CONFIG.server.replace(/\/$/, '') + p;
const post = (p, body) => fetch(server(p), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); });
const bytes = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
async function alertState() {
  if (!CONFIG.server) return; $('alertsBlock').hidden = false; if (!alertsReady) { $('alertsBtn').hidden = true; $('alertsMsg').textContent = 'Add Fweather to the Home Screen and open it from there to turn these on.'; return; }
  const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription(); $('alertsBtn').textContent = sub ? 'Turn off alerts' : 'Turn on alerts'; $('alertsBtn').dataset.on = sub ? '1' : '';
}
$('alertsBtn').addEventListener('click', async () => {
  const msg = $('alertsMsg'); msg.textContent = '';
  try {
    if ($('alertsBtn').dataset.on) { const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription(); if (sub) { await post('/unsubscribe', { endpoint: sub.endpoint }).catch(() => {}); await sub.unsubscribe(); } msg.textContent = 'Alerts are off.'; }
    else {
      if (await Notification.requestPermission() !== 'granted') { msg.textContent = 'Notifications are blocked. Turn them on in Settings, under Fweather.'; return; }
      const reg = await navigator.serviceWorker.ready, { key } = await getJSON(server('/key')), sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(key) }), { name, lat, lon } = place();
      try { await post('/subscribe', { sub: sub.toJSON(), place: { name, lat, lon } }); } catch (e) { await sub.unsubscribe(); throw e; }
      msg.textContent = `Alerts are on for ${name}.`;
    }
  } catch { msg.textContent = "That didn't work. Try again in a minute."; }
  alertState();
});

/* ---------- The real screen height ----------
   On iOS, Home Screen apps with a see-through status bar can report the screen one status bar short. The page
   still paints to the edge, so the first two screens are sized from a measurement instead. */
const probe = document.createElement('div'); probe.style.cssText = 'position:absolute;top:0;height:env(safe-area-inset-top,0px);visibility:hidden'; document.body.append(probe);
function fitScreen() {
  let h = innerHeight; if (navigator.standalone === true || matchMedia('(display-mode: standalone)').matches) h = Math.max(h, Math.min(innerWidth < innerHeight ? Math.max(screen.width, screen.height) : Math.min(screen.width, screen.height), h + probe.offsetHeight));
  document.documentElement.style.setProperty('--app-h', h + 'px');
  // Still drawing behind the clock means the icon was added before v14, and iOS keeps that setting until it is added again.
  const old = navigator.standalone === true && probe.offsetHeight > 20; document.documentElement.classList.toggle('under', old);
  $('version').textContent = 'Fweather 2027 · ' + CONFIG.version + (old ? ' · old icon, delete it and add it again' : '');
}
fitScreen(); addEventListener('pageshow', fitScreen);

/* ---------- Go ---------- */
turn++; store.set('turn', turn); fromCache(); render(); load(); celebrate(); if (!store.get('seenIntro', false)) startTour();
document.fonts?.ready.then(() => { if (w) fitVerdict(); placeTour(); });
setInterval(() => { if (w && document.visibilityState === 'visible') { renderGlance(); if (Date.now() - fetchedAt > 15 * 60000) load(); } }, 60000);
let seenDay = new Date().toDateString();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return playRadar(false);
  if (Date.now() - fetchedAt > 15 * 60000) { turn++; voice = null; store.set('turn', turn); if (seenDay !== new Date().toDateString()) { seenDay = new Date().toDateString(); dayIndex = 0; hour = null; celebrate(); } if (!touring()) scrollTo(0, 0); render(); load(); }
});
addEventListener('resize', () => { fitScreen(); if (w) { renderGlance(); renderHour(); } if (touring()) showStep(tourStep); });
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').then(alertState).catch(() => {});

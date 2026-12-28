/* Fweather 2027 alert server. One file for a free Cloudflare Worker. Setup is in README.md.
   Needs: a KV binding called STORE, a variable called ALLOWED_ORIGIN, and a cron trigger every 15 minutes.
   GET /warnings   BOM warnings for NSW and the fire danger for Greater Sydney
   GET /key        the public key the app needs to ask for alerts
   POST /subscribe, /unsubscribe
   Not an emergency service: feeds can be late or down. Keep Apple's or the BOM app's alerts on as well. */

const BOM = 'https://www.bom.gov.au/fwo/IDZ00054.warnings_nsw.xml';
const RFS = 'https://www.rfs.nsw.gov.au/feeds/fdrToban.xml';
const UA = 'Fweather/2027 (personal, non-commercial weather app)';
const MAX_PHONES = 10;
// Only real push services, so nobody can point this server at something else.
const PUSH_HOSTS = [/^web\.push\.apple\.com$/, /^fcm\.googleapis\.com$/, /(^|\.)push\.services\.mozilla\.com$/, /(^|\.)notify\.windows\.com$/];

/* ---------- Small helpers ---------- */
const enc = new TextEncoder();
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const join = (...a) => { const out = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { out.set(x, i); i += x.length; } return out; };
const tag = (xml, t) => { const m = xml.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`)); return m ? m[1].replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim() : ''; };
async function get(url, ms = 9000) { const r = await fetch(url, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(ms) }); if (!r.ok) throw new Error(`${new URL(url).host} ${r.status}`); return r; }

/* ---------- Warnings ---------- */
const SYDNEY = /sydney|metropolitan|hawkesbury|nepean|parramatta|georges river|cooks river|northern beaches/i;
const OVER = /\b(final|cancel)/i;
export function parseWarnings(xml) {
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, x]) => {
    const title = tag(x, 'title').replace(/^\d+\/\d+:\d+\s+\w+\s+/, ''), at = Date.parse(tag(x, 'pubDate')) || 0;
    const marine = /marine|coastal waters/i.test(title), near = SYDNEY.test(title) && !marine && !OVER.test(title);
    // Some titles only say "(NSW)". Serious ones are worth a look, since Sydney may be in them.
    const maybe = !near && !marine && !OVER.test(title) && /\(NSW\)|for New South Wales/i.test(title) && /severe|thunderstorm|heatwave|tsunami|cyclone/i.test(title);
    return { title, link: tag(x, 'link').replace(/^http:/, 'https:'), at, near, maybe };
  }).filter(x => x.title);
}
export function parseFire(xml) {
  const d = [...xml.matchAll(/<District>([\s\S]*?)<\/District>/g)].map(m => m[1]).find(x => /Greater Sydney/i.test(tag(x, 'Name')));
  return d ? { today: tag(d, 'DangerLevelToday'), tomorrow: tag(d, 'DangerLevelTomorrow'), ban: /^yes/i.test(tag(d, 'FireBanToday')) } : null;
}
async function warnings() {
  const [bom, rfs] = await Promise.allSettled([get(BOM).then(r => r.text()), get(RFS).then(r => r.text())]);
  if (bom.status === 'rejected') console.log('BOM feed:', bom.reason.message);
  if (rfs.status === 'rejected') console.log('RFS feed:', rfs.reason.message);
  return { items: bom.status === 'fulfilled' && /<rss/i.test(bom.value) ? parseWarnings(bom.value) : null, fire: rfs.status === 'fulfilled' ? parseFire(rfs.value) : null, at: Date.now() };
}

/* ---------- Forecast: Open-Meteo first, MET Norway if it is busy ---------- */
export function fromOpenMeteo(j) { const H = j.hourly; return { offset: j.utc_offset_seconds, hours: H.time.map((t, i) => ({ t, h: +t.slice(11, 13), temp: H.temperature_2m[i], rain: H.precipitation_probability[i] ?? 0, mm: H.precipitation[i] ?? 0, dir: H.wind_direction_10m[i] ?? 0, gust: H.wind_gusts_10m[i] ?? 0 })) }; }
export function fromMetNo(j, offset) {
  return { offset, hours: j.properties.timeseries.filter(x => x.data.next_1_hours).slice(0, 48).map(x => {
    const t = new Date(Date.parse(x.time) + offset * 1000).toISOString().slice(0, 16), d = x.data.instant.details, mm = x.data.next_1_hours.details.precipitation_amount ?? 0;
    // No rain chance here, so a decent amount counts as likely. Gusts are roughly 1.5 times the steady wind.
    return { t, h: +t.slice(11, 13), temp: d.air_temperature, rain: mm >= 0.4 ? 65 : 0, mm, dir: d.wind_from_direction ?? 0, gust: (d.wind_speed ?? 0) * 3.6 * 1.5 };
  }) };
}
function sydneyOffset(now) { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'Australia/Sydney', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(now).map(x => [x.type, +x.value])); return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(now / 60000) * 60000) / 1000); }
async function forecast(p, now) {
  try { return fromOpenMeteo(await (await get(`https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lon}&timezone=auto&forecast_days=2&hourly=temperature_2m,precipitation_probability,precipitation,wind_direction_10m,wind_gusts_10m`)).json()); }
  catch (e) { console.log('Open-Meteo:', e.message); return fromMetNo(await (await get(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${p.lat}&lon=${p.lon}`)).json(), sydneyOffset(now)); }
}

/* ---------- What deserves an alert ---------- */
const south = d => d >= 135 && d <= 235;
const clock = h => (h === 0 ? 'midnight' : h === 12 ? 'noon' : (h % 12) + (h < 12 ? 'am' : 'pm'));
export function decide(f, warn, p, sent, now) {
  const local = new Date(now + f.offset * 1000).toISOString(), date = local.slice(0, 10), mins = +local.slice(11, 13) * 60 + +local.slice(14, 16), quiet = mins >= 22 * 60 || mins < 6 * 60 + 30;
  const i = f.hours.findIndex(x => x.t.slice(0, 13) === local.slice(0, 13)), out = [], hs = f.hours, wet = x => x && x.rain >= 60 && x.mm >= 0.3, fresh = (k, ms) => !sent[k] || now - sent[k] > ms;
  if (!quiet && i > 0) {
    if (!wet(hs[i]) && wet(hs[i + 1]) && fresh('rain', 5 * 3600e3)) out.push({ key: 'rain', title: 'Rain soon', body: `Likely around ${clock(hs[i + 1].h)} in ${p.name}. Grab the umbrella.` });
    for (const k of [i + 1, i + 2]) {
      const a = hs[k - 1], b = hs[k], c = hs[k + 1] || b; if (!b) break; const drop = Math.round(a.temp - Math.min(b.temp, c.temp)), blow = [a, b, c].some(x => south(x.dir) && x.gust >= 35);
      if (blow && !south((hs[k - 2] || a).dir) && drop >= 4 && !sent['south ' + date]) { out.push({ key: 'south ' + date, title: 'Southerly on the way', body: `Around ${clock((b.temp - c.temp > a.temp - b.temp ? c : b).h)}. It drops ${drop}°, so take a layer.` }); break; }
    }
  }
  for (const x of warn || []) {
    if (!x.near && !x.maybe) continue; const key = 'warn ' + x.title.toLowerCase(), serious = /severe|tsunami|cyclone|emergency/i.test(x.title);
    if ((quiet && !serious) || !fresh(key, 20 * 3600e3)) continue;
    out.push({ key, title: x.title, body: x.near ? 'From the Bureau of Meteorology. Tap for Fweather, then the warning.' : 'This one covers parts of NSW. Check whether Sydney is in it.' });
  }
  return out;
}

/* ---------- Web push: RFC 8291 encryption and a signed VAPID header ---------- */
const hkdf = async (salt, ikm, info, len) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']), len * 8));
export async function encrypt(text, sub, test) {
  const ua = un64(sub.keys.p256dh), auth = un64(sub.keys.auth), curve = { name: 'ECDH', namedCurve: 'P-256' };
  const pair = test?.pair || await crypto.subtle.generateKey(curve, true, ['deriveBits']), pub = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey)), salt = test?.salt || crypto.getRandomValues(new Uint8Array(16));
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', ua, curve, false, []) }, pair.privateKey, 256));
  const ikm = await hkdf(auth, shared, join(enc.encode('WebPush: info\0'), ua, pub), 32), key = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16), iv = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
  const body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await crypto.subtle.importKey('raw', key, 'AES-GCM', false, ['encrypt']), join(enc.encode(text), new Uint8Array([2]))));
  return join(salt, new Uint8Array([0, 0, 16, 0, 65]), pub, body);
}
// The server makes its own keys the first time and keeps them, so there is nothing secret to copy around.
async function vapid(env) {
  let k = await env.STORE.get('vapid', 'json');
  if (!k) { const p = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']); k = { pub: b64(await crypto.subtle.exportKey('raw', p.publicKey)), jwk: await crypto.subtle.exportKey('jwk', p.privateKey) }; await env.STORE.put('vapid', JSON.stringify(k)); }
  return k;
}
export async function vapidHeader(k, endpoint, contact, now) {
  const part = o => b64(enc.encode(JSON.stringify(o))), data = `${part({ typ: 'JWT', alg: 'ES256' })}.${part({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: contact })}`;
  const key = await crypto.subtle.importKey('jwk', { ...k.jwk, key_ops: ['sign'] }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  return `vapid t=${data}.${b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(data)))}, k=${k.pub}`;
}
async function push(env, sub, msg, now) {
  const r = await fetch(sub.endpoint, { method: 'POST', headers: { authorization: await vapidHeader(await vapid(env), sub.endpoint, env.ALLOWED_ORIGIN, now), 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', ttl: '3600', urgency: 'high' }, body: await encrypt(JSON.stringify(msg), sub) });
  if (!r.ok) console.log('Push:', r.status, (await r.text()).slice(0, 200)); return r.status;
}

/* ---------- Every 15 minutes ---------- */
export async function tick(env, now = Date.now()) {
  const { keys } = await env.STORE.list({ prefix: 'sub:' }); if (!keys.length) return;
  const warn = await warnings(), seen = {};
  for (const { name } of keys) {
    const s = await env.STORE.get(name, 'json'); if (!s) continue;
    try {
      const at = s.place.lat + ',' + s.place.lon, f = await (seen[at] ??= forecast(s.place, now)), todo = decide(f, warn.items, s.place, s.sent, now); let gone = false;
      for (const a of todo) { const code = await push(env, s.sub, { title: a.title, body: a.body, tag: a.key }, now); if (code === 404 || code === 410) { gone = true; break; } if (code < 300) s.sent[a.key] = now; }
      if (gone) await env.STORE.delete(name);
      else if (todo.length) { for (const k in s.sent) if (now - s.sent[k] > 3 * 864e5) delete s.sent[k]; await env.STORE.put(name, JSON.stringify(s)); }
    } catch (e) { console.log(name.slice(0, 12), e.message); }
  }
}

/* ---------- Requests ---------- */
const idFor = async endpoint => 'sub:' + b64(await crypto.subtle.digest('SHA-256', enc.encode(endpoint)));
export async function handle(req, env) {
  const url = new URL(req.url), origin = req.headers.get('origin'), ok = !!env.ALLOWED_ORIGIN && origin === env.ALLOWED_ORIGIN;
  const head = { 'content-type': 'application/json', vary: 'origin', ...(ok ? { 'access-control-allow-origin': origin, 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'GET, POST' } : {}) };
  const say = (o, status = 200, more = {}) => new Response(JSON.stringify(o), { status, headers: { ...head, ...more } });
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: head });
  if (req.method === 'GET' && url.pathname === '/') return say({ ok: true, app: 'Fweather 2027 alerts', store: !!env.STORE, origin: env.ALLOWED_ORIGIN || 'not set' });
  if (req.method === 'GET' && url.pathname === '/warnings') return say(await warnings(), 200, { 'cache-control': 'public, max-age=300' });
  if (!ok) return say({ error: 'Not from the app' }, 403);
  if (req.method === 'GET' && url.pathname === '/key') return say({ key: (await vapid(env)).pub });
  if (req.method === 'POST') {
    const text = await req.text(); let b; try { if (text.length > 4000) throw 0; b = JSON.parse(text); } catch { return say({ error: 'Bad request' }, 400); }
    if (url.pathname === '/unsubscribe' && typeof b.endpoint === 'string') { await env.STORE.delete(await idFor(b.endpoint)); return say({ ok: true }); }
    if (url.pathname === '/subscribe') {
      const p = b.place, s = b.sub; let host = ''; try { const u = new URL(s.endpoint); host = u.protocol === 'https:' ? u.hostname : ''; } catch { /* stays empty */ }
      let keysOk = false; try { keysOk = un64(s.keys.p256dh).length === 65 && un64(s.keys.auth).length === 16; } catch { /* bad keys */ }
      if (!PUSH_HOSTS.some(h => h.test(host)) || !keysOk || !p || typeof p.name !== 'string' || !(Math.abs(p.lat) <= 90) || !(Math.abs(p.lon) <= 180)) return say({ error: 'Bad request' }, 400);
      const id = await idFor(s.endpoint), { keys } = await env.STORE.list({ prefix: 'sub:' }); if (keys.length >= MAX_PHONES && !keys.some(k => k.name === id)) return say({ error: 'Full' }, 403);
      // Warnings already out are on screen, so they don't also buzz the phone.
      const now = Date.now(), sent = Object.fromEntries(((await warnings()).items || []).filter(x => x.near || x.maybe).map(x => ['warn ' + x.title.toLowerCase(), now]));
      await env.STORE.put(id, JSON.stringify({ sub: { endpoint: s.endpoint, keys: { p256dh: s.keys.p256dh, auth: s.keys.auth } }, place: { name: p.name.slice(0, 60), lat: +(+p.lat).toFixed(3), lon: +(+p.lon).toFixed(3) }, sent }));
      return say({ ok: true });
    }
  }
  return say({ error: 'Not found' }, 404);
}
export default { fetch: handle, scheduled: (e, env, ctx) => ctx.waitUntil(tick(env)) };

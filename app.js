/* Bullet Journal — trasforma Google Calendar in un bullet journal.
   Dati personali (attività, note, abitudini) salvati solo su questo dispositivo. */
(() => {
'use strict';

// ---------- utilità date ----------
const pad = n => String(n).padStart(2, '0');
const dk = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const mk = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
const fromDk = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d || 1); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const addMonths = (d, n) => new Date(d.getFullYear(), d.getMonth() + n, 1);
const startOfDay = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const startOfWeek = d => { const x = startOfDay(d); const wd = (x.getDay() + 6) % 7; return addDays(x, -wd); };
const sameDay = (a, b) => dk(a) === dk(b);
const today = () => startOfDay(new Date());
const fmt = (d, o) => d.toLocaleDateString('it-IT', o);
const hhmm = d => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
// orari dei codici turno (es. AVP = 05:00–11:00), definiti dall'utente in Impostazioni
// turni definitivi importati da InTurno (con cambi e variazioni): hanno la precedenza sugli orari dei codici
function inturnoDay(day) {
  try { const own = S && S.trainer && S.trainer.turni && S.trainer.turni.giorni; if (own && own[day]) return own[day]; } catch {}
  try { const sh = JSON.parse(localStorage.getItem('inturno.perBullet') || 'null'); return sh && sh.giorni ? sh.giorni[day] || null : null; } catch { return null; }
}
const hFmt = h => { const x = ((h % 24) + 24) % 24; return `${pad(Math.floor(x))}:${pad(Math.round((x % 1) * 60))}`; };
function codeTime(title, day) {
  const codes = (S && S.settings && S.settings.codes) || [];
  const t = String(title || '').trim();
  if (day && /^[A-Za-z0-9]{1,6}$/.test(t)) { const it = inturnoDay(day); if (it && it.k === 'lavoro') return `${hFmt(it.s)}–${hFmt(it.e)}`; }
  const c = codes.find(c => c.code && (new RegExp('(^|[^A-Za-z0-9])' + c.code.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^A-Za-z0-9])', 'i')).test(t));
  if (!c) return '';
  return c.from && c.to ? `${c.from}–${c.to}` : c.from || (c.note || '');
}
const WD = ['L', 'M', 'M', 'G', 'V', 'S', 'D'];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// ---------- stato ----------
const KEY = 'bujo.v1';
const defaults = () => ({
  logs: {},            // 'YYYY-MM-DD' → voci del giorno; 'YYYY-MM' → voci del mese / log futuro
  habits: [],          // [{id,name}]
  habitLog: {},        // 'YYYY-MM-DD' → [habitId]
  mood: {},            // 'YYYY-MM-DD' → 1..5
  eventMarks: {},      // 'eventId|YYYY-MM-DD' → 'done' | 'cancelled'
  settings: { clientId: '', calendars: null, showDeclined: false }
});
let S;
try { S = Object.assign(defaults(), JSON.parse(localStorage.getItem(KEY) || '{}')); }
catch { S = defaults(); }
S.settings = Object.assign(defaults().settings, S.settings || {});
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { flash('Spazio esaurito: impossibile salvare.'); } };

const clientId = () => (S.settings.clientId || (window.BUJO_CONFIG || {}).googleClientId || '').trim();
const isDemo = () => !clientId();

// ---------- UI di base ----------
const $ = s => document.querySelector(s);
const page = $('#page');
let view = 'menu';
let cursor = today();
let renderToken = 0;

function flash(msg, ms = 3500) {
  const el = $('#status'); el.textContent = msg; el.classList.remove('hidden');
  clearTimeout(flash.t); if (ms) flash.t = setTimeout(() => el.classList.add('hidden'), ms);
}

$('#tabs').addEventListener('click', e => {
  const b = e.target.closest('button[data-view]'); if (!b) return;
  setView(b.dataset.view, b.dataset.view === 'day' ? today() : cursor);
});
function setView(v, c) {
  view = v; if (c) cursor = c;
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('active', b.dataset.view === v));
  render();
}
$('#syncBtn').addEventListener('click', async () => {
  evCache.clear();
  if (!isDemo()) { await rinnova(); const miss = accounts.find(x => !tokOf(x)); if (miss) await signIn(true, miss); }
  render();
});

// ---------- Google Calendar ----------
// ---------- account Google collegati (ognuno separato, nessun dato condiviso tra loro) ----------
let accounts = Array.isArray(S.settings.accounts) && S.settings.accounts.length ? S.settings.accounts : [{ id: 'a0', email: '' }];
S.settings.accounts = accounts;
const toks = {};
try { Object.assign(toks, JSON.parse(localStorage.getItem('bujo.toks') || sessionStorage.getItem('bujo.toks') || '{}')); } catch {}
try { const t = JSON.parse(sessionStorage.getItem('bujo.tok') || 'null'); if (t && !toks.a0) toks.a0 = t; } catch {}
const saveToks = () => { try { localStorage.setItem('bujo.toks', JSON.stringify(toks)); } catch {} };
const tokOf = a => { const t = toks[a.id]; return t && t.exp > Date.now() ? t.v : null; };
const anyToken = () => accounts.some(tokOf);
// accesso che resta: con il "client secret" (scritto una volta in Impostazioni, resta solo qui) Google dà una chiave
// di rinnovo per ogni account, e l'app rinnova da sola l'accesso, che altrimenti dura un'ora
let gsec = '', rts = {};
try { gsec = localStorage.getItem('bujo.gsec') || ''; rts = JSON.parse(localStorage.getItem('bujo.grt') || '{}') || {}; } catch {}
const saveRts = () => { try { localStorage.setItem('bujo.grt', JSON.stringify(rts)); } catch {} };
async function gtoken(p) {
  const q = Object.assign({ client_id: clientId(), client_secret: gsec }, p);
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: Object.keys(q).map(k => k + '=' + encodeURIComponent(q[k])).join('&') });
  return r.json();
}
let rinnovo = null;
function rinnova() {
  if (rinnovo) return rinnovo;
  const da = accounts.filter(a => !tokOf(a) && rts[a.id]); if (!gsec || !da.length) return Promise.resolve();
  rinnovo = (async () => {
    for (const a of da) {
      try {
        const r = await gtoken({ grant_type: 'refresh_token', refresh_token: rts[a.id] });
        if (r.access_token) { toks[a.id] = { v: r.access_token, exp: Date.now() + (Number(r.expires_in) - 60) * 1000 }; saveToks(); calList = null; evCache.clear(); }
        else if (r.error === 'invalid_grant') { delete rts[a.id]; saveRts(); flash(`Google chiede di rientrare con ${a.email}: tocca Accedi.`, 7000); }
      } catch (e) { /* senza rete: si riprova alla prossima apertura */ }
    }
  })().then(() => { rinnovo = null; }, () => { rinnovo = null; });
  return rinnovo;
}
const SCOPE = 'https://www.googleapis.com/auth/calendar.readonly https://www.googleapis.com/auth/calendar.events';
let calList = null;

function gisReady() {
  return new Promise(res => {
    const check = () => (window.google && google.accounts && google.accounts.oauth2) ? res() : setTimeout(check, 150);
    check();
  });
}
// interactive: con finestra di Google; pick: scegli un account (per aggiungerne uno nuovo)
async function signIn(interactive, acc = accounts[0], pick = false) {
  if (isDemo()) return false;
  if (!(window.google && google.accounts && google.accounts.oauth2)) await gisReady();
  return new Promise(res => {
    const cfg = {
      client_id: clientId(), scope: SCOPE,
      callback: async r => {
        if (r.error) { if (interactive) flash('Accesso a Google non riuscito: ' + r.error); return res(false); }
        if (r.code) {
          let x = {}; try { x = await gtoken({ grant_type: 'authorization_code', code: r.code, redirect_uri: 'postmessage' }); } catch (e) { x = { error: 'connessione' }; }
          if (!x.access_token) { flash(x.error === 'invalid_client' ? 'Il client secret non è giusto: ricontrollalo in Impostazioni.' : 'Accesso a Google non riuscito: ' + (x.error_description || x.error || ''), 9000); return res(false); }
          r = x;
        }
        const tok = { v: r.access_token, exp: Date.now() + (Number(r.expires_in) - 60) * 1000 };
        const tieni = a => { if (r.refresh_token) { rts[a.id] = r.refresh_token; saveRts(); } };
        // quale account ha scelto davvero?
        let email = '';
        try { const rr = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary', { headers: { Authorization: 'Bearer ' + tok.v } }); if (rr.ok) email = (await rr.json()).id || ''; } catch {}
        const other = accounts.find(x => x !== acc && x.email && x.email === email);
        if (!pick && acc.email && email && email !== acc.email) {
          // ha scelto un altro account: non tocco niente, e se è un account già collegato aggiorno quello
          if (other) { toks[other.id] = tok; saveToks(); tieni(other); }
          flash(`Hai scelto ${email}. Per ricollegare ${acc.email} tocca di nuovo Accedi e scegli proprio quell'account.`, 7000);
          calList = null; evCache.clear(); return res(false);
        }
        if (pick && other) {
          // nuovo account ma è uno già collegato: rinfresco quello e tolgo solo il posto vuoto appena creato
          toks[other.id] = tok; saveToks(); tieni(other);
          accounts = S.settings.accounts = accounts.filter(x => x !== acc); save();
          flash(email + ' è già collegato. Per aggiungerne un altro scegli un account diverso.', 7000);
          calList = null; evCache.clear(); return res(false);
        }
        toks[acc.id] = tok; saveToks(); tieni(acc);
        if (email) acc.email = email;
        save(); calList = null; evCache.clear(); res(true);
      },
      error_callback: () => res(false)
    };
    if (acc.email && !pick) { cfg.login_hint = acc.email; cfg.hint = acc.email; }
    if (gsec && interactive) { cfg.ux_mode = 'popup'; cfg.select_account = pick || !acc.email; google.accounts.oauth2.initCodeClient(cfg).requestCode(); return; }
    const tc = google.accounts.oauth2.initTokenClient(cfg);
    tc.requestAccessToken({ prompt: pick || (interactive && !acc.email) ? 'select_account' : (interactive ? '' : 'none') });
  });
}
async function addAccount() {
  const acc = { id: 'a' + Date.now().toString(36), email: '' };
  accounts.push(acc); S.settings.accounts = accounts;
  const ok = await signIn(true, acc, true);
  if (!ok || !toks[acc.id]) { accounts = S.settings.accounts = accounts.filter(x => x !== acc); save(); return false; }
  flash('Collegato: ' + (acc.email || 'nuovo account'));
  return true;
}
function removeAccount(id) {
  const acc = accounts.find(a => a.id === id); if (!acc) return;
  const t = tokOf(acc); if (t && window.google) google.accounts.oauth2.revoke(t, () => {});
  delete toks[id]; saveToks(); delete rts[id]; saveRts();
  if (accounts.length > 1) accounts = S.settings.accounts = accounts.filter(a => a.id !== id);
  else acc.email = '';
  if (Array.isArray(S.settings.calendars)) S.settings.calendars = S.settings.calendars.filter(k => !k.startsWith(id + '|'));
  save(); calList = null; evCache.clear();
}
// crea un evento nel calendario principale del primo account (visite e cose importanti, con promemoria di Google)
async function gcalInsert(body) {
  if (isDemo()) throw new Error('demo');
  await rinnova();
  const acc = accounts[0];
  if (!tokOf(acc)) { const ok = await signIn(true, acc); if (!ok) throw new Error('auth'); }
  const r = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', { method: 'POST', headers: { Authorization: 'Bearer ' + tokOf(acc), 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (r.status === 401 || r.status === 403) { delete toks[acc.id]; saveToks(); throw new Error('auth'); }
  if (!r.ok) throw new Error('Errore Google ' + r.status);
  evCache.clear();
  return r.json();
}
// cambia o toglie un evento creato dal journal; true se è a posto (anche quando in Google non c'è più)
async function gcalTocca(id, method, body, acc = accounts[0], cal = 'primary') {
  try {
    const r = await fetch('https://www.googleapis.com/calendar/v3/calendars/' + encodeURIComponent(cal) + '/events/' + encodeURIComponent(id), { method, headers: { Authorization: 'Bearer ' + tokOf(acc), 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    if (r.ok) evCache.clear();
    return r.ok || r.status === 404 || r.status === 410;
  } catch (e) { return false; }
}
async function gapiAs(acc, path, params = {}) {
  const t = tokOf(acc); if (!t) throw new Error('auth');
  const u = new URL('https://www.googleapis.com/calendar/v3/' + path);
  Object.entries(params).forEach(([k, v]) => u.searchParams.set(k, v));
  const r = await fetch(u, { headers: { Authorization: 'Bearer ' + t } });
  if (r.status === 401) { delete toks[acc.id]; saveToks(); throw new Error('auth'); }
  if (!r.ok) throw new Error('Errore Google ' + r.status);
  return r.json();
}
async function getCalendars() {
  if (calList) return calList;
  const all = [];
  for (const acc of accounts) {
    if (!tokOf(acc)) continue;
    try {
      let pageToken;
      do {
        const r = await gapiAs(acc, 'users/me/calendarList', pageToken ? { pageToken } : {});
        (r.items || []).forEach(c => all.push({ key: acc.id + '|' + c.id, id: c.id, acc, name: c.summaryOverride || c.summary, color: c.backgroundColor, selected: !!c.selected, primary: !!c.primary, scrivo: /owner|writer/.test(c.accessRole || '') }));
        pageToken = r.nextPageToken;
      } while (pageToken);
    } catch {}
  }
  calList = all;
  return calList;
}
function activeCalendars(list) {
  if (Array.isArray(S.settings.calendars)) {
    const sel = S.settings.calendars.map(k => k.includes('|') && /^a[0-9a-z]+\|/.test(k) ? k : 'a0|' + k);
    const known = new Set(sel.map(k => k.split('|')[0]));
    // calendari di un account appena aggiunto: di base attivi quelli visibili
    return list.filter(c => sel.includes(c.key) || (!known.has(c.acc.id) && (c.selected || c.primary)));
  }
  return list.filter(c => c.selected || c.primary);
}

const evCache = new Map();
// Turni nel calendario. I vecchi importati da file ("Turno F24 12:00–18:00") hanno l'evento spostato di un'ora:
// vale l'orario scritto nel titolo. Nei giorni in cui c'è il calendario InTurno sempre aggiornato
// ("12–18 Turno", "🔄 ..."), i vecchi importati si nascondono: sono superati.
const T_OLD = /^Turno\s.*?(\d{1,2}):(\d{2})\s*[–-]\s*(\d{1,2}):(\d{2})\s*$/i, T_NEW = /^(🔄\s*)?\d{1,2}(:\d{2})?[–-]\d{1,2}(:\d{2})?\s+Turno$/i;
const REST = /^(Riposo|Ferie|R1|R2|FER)([\s(]|$)/i, isFeed = e => /^InTurno( ·|$)/i.test(e.cal || '') || (!e.allDay && T_NEW.test(String(e.title).trim()));
function fixTurni(list) {
  const via = new Set((S.gdel || []).map(g => g.id));
  if (via.size) list = list.filter(e => !via.has(String(e.id).split('|').pop()));
  const seen = new Set(), live = new Set();
  const out = list.filter(e => { const k = e.id + '|' + e.start.getTime() + '|' + (e.cal || ''); if (seen.has(k)) return false; seen.add(k); return true; });
  out.forEach(e => { if (isFeed(e) && (T_NEW.test(String(e.title).trim()) || e.allDay)) live.add(dk(e.start)); });
  return out.filter(e => isFeed(e) || !live.has(dk(e.start)) || !(T_OLD.test(e.title) || (e.allDay && REST.test(e.title)))).map(e => {
    const m = !e.allDay && T_OLD.exec(String(e.title).trim()); if (!m) return e;
    const s = new Date(e.start), f = new Date(e.start); s.setHours(+m[1], +m[2], 0, 0); f.setHours(+m[3], +m[4], 0, 0); if (f <= s) f.setDate(f.getDate() + 1);
    return Object.assign({}, e, { start: s, end: f });
  });
}
async function fetchEvents(start, end) {
  if (!isDemo() && !window.BUJO_IPAD) await rinnova();
  const key = dk(start) + '_' + dk(end);
  if (evCache.has(key)) return evCache.get(key);
  let events;
  if (isDemo()) events = demoEvents(start, end);
  else if (!anyToken()) {
    // senza Google su questo dispositivo: mostro gli impegni salvati da un dispositivo collegato
    API.needAuth = true; API.missing = window.BUJO_IPAD ? [] : accounts.slice();
    return cachedEvents(start, end);
  }
  else {
    API.needAuth = false; API.missing = accounts.filter(x => !tokOf(x));
    const cals = activeCalendars(await getCalendars());
    const lists = await Promise.all(cals.map(c => fetchCal(c, start, end).catch(() => [])));
    events = fixTurni(lists.flat());
    if (!API.missing.length) cacheEvents(start, end, events);
  }
  events.sort((a, b) => (b.allDay - a.allDay) || (a.start - b.start));
  evCache.set(key, events);
  return events;
}
// copia degli impegni nei dati sincronizzati: così li vedono anche i dispositivi senza Google (vecchio iPad)
const CAL_PAST = 40, CAL_NEXT = 200;
const evOut = e => ({ id: e.id, title: e.title, allDay: e.allDay, start: e.allDay ? dk(e.start) : e.start.toISOString(), end: e.allDay ? dk(e.end) : e.end.toISOString(), location: e.location || '', color: e.color || '', cal: e.cal || '' });
const evIn = x => ({ id: x.id, title: x.title, allDay: !!x.allDay, start: x.allDay ? fromDk(x.start) : new Date(x.start), end: x.allDay ? fromDk(x.end) : new Date(x.end), location: x.location || '', description: '', color: x.color || '#A8834A', cal: x.cal || '' });
function cacheEvents(start, end, events) {
  try {
    const lo = addDays(today(), -CAL_PAST), hi = addDays(today(), CAL_NEXT);
    if (end <= lo || start >= hi) return;
    const old = (S.calCache && S.calCache.items) || [];
    const keep = old.filter(x => { const a = evIn(x); return !(a.start < end && a.end > start) && a.end > lo && a.start < hi; });
    const items = keep.concat(events.filter(e => e.end > lo && e.start < hi).map(evOut));
    items.sort((a, b) => String(a.start).localeCompare(String(b.start)));
    if (JSON.stringify(items) === JSON.stringify(old)) return;
    S.calCache = { agg: new Date().toISOString(), items };
    API.save();
  } catch (e) {}
}
function cachedEvents(start, end) {
  const items = (S.calCache && S.calCache.items) || [];
  return fixTurni(items.map(evIn)).filter(e => e.start < end && e.end > start).sort((a, b) => (b.allDay - a.allDay) || (a.start - b.start));
}
async function fetchCal(c, start, end) {
  {
      const items = []; let pageToken;
      do {
        const p = { timeMin: start.toISOString(), timeMax: end.toISOString(), singleEvents: 'true', orderBy: 'startTime', maxResults: '2500' };
        if (pageToken) p.pageToken = pageToken;
        const r = await gapiAs(c.acc, 'calendars/' + encodeURIComponent(c.id) + '/events', p);
        items.push(...(r.items || [])); pageToken = r.nextPageToken;
      } while (pageToken);
      return items.filter(e => e.status !== 'cancelled').filter(e => {
        if (S.settings.showDeclined) return true;
        const me = (e.attendees || []).find(a => a.self);
        return !me || me.responseStatus !== 'declined';
      }).map(e => {
        const allDay = !!(e.start && e.start.date);
        return {
          id: e.id, title: e.summary || '(senza titolo)', allDay,
          start: allDay ? fromDk(e.start.date) : new Date(e.start.dateTime),
          end: allDay ? fromDk(e.end.date) : new Date(e.end.dateTime),
          location: e.location || '', description: e.description || '',
          color: c.color || '#A8834A', cal: c.name + (accounts.length > 1 && c.acc.email ? ' · ' + c.acc.email : ''), link: e.htmlLink, scrivo: c.scrivo, acc: c.acc.id, calId: c.id, ripete: !!e.recurringEventId
        };
      });
  }
}
// giorni toccati da un evento
function eventDays(e) {
  const days = []; let d = startOfDay(e.start);
  let last = e.allDay ? addDays(e.end, -1) : (e.end.getHours() === 0 && e.end.getMinutes() === 0 && e.end > e.start ? addDays(startOfDay(e.end), -1) : startOfDay(e.end));
  if (last < d) last = d;
  while (d <= last && days.length < 400) { days.push(dk(d)); d = addDays(d, 1); }
  return days;
}
function byDay(events) {
  const m = {};
  events.forEach(e => eventDays(e).forEach(k => (m[k] = m[k] || []).push(e)));
  return m;
}

// eventi di esempio per la modalità demo
function demoEvents(start, end) {
  const out = []; const ideas = [
    ['Turno 06:00–12:00', 6, 6], ['Dentista', 16, 1], ['Calcio Adriano', 17, 2], ['Cena con amiche', 20, 3],
    ['Riunione', 10, 1], ['Spesa', 18, 1], ['Palestra', 19, 1], ['Turno 15:00–21:00', 15, 6], ['Chiamare la banca', 11, 0.5]
  ];
  for (let d = startOfDay(start); d < end; d = addDays(d, 1)) {
    const seed = d.getDate() * 7 + d.getMonth() * 13;
    const n = seed % 3;
    for (let i = 0; i < n; i++) {
      const [t, h, dur] = ideas[(seed + i * 4) % ideas.length];
      const s = new Date(d); s.setHours(h, 0, 0, 0);
      out.push({ id: 'demo' + dk(d) + i, title: t, allDay: false, start: s, end: new Date(+s + dur * 3600e3), location: '', description: '', color: i ? '#7A5C9E' : '#A8834A', cal: 'Demo' });
    }
    if (d.getDate() === 15) out.push({ id: 'demoA' + dk(d), title: 'Compleanno di Fabio 🎂', allDay: true, start: new Date(d), end: addDays(d, 1), color: '#8a6bb0', cal: 'Demo', location: '', description: '' });
  }
  return out;
}

// ---------- voci del journal ----------
const SYMBOL = {
  task: { open: '•', done: '×', migrated: '>', scheduled: '<', cancelled: '•' },
  event: { open: '○', done: '●', cancelled: '○' },
  note: { open: '–', done: '–', cancelled: '–' }
};
const list = key => (S.logs[key] = S.logs[key] || []);
function addEntry(key, type, text, prio, hand) {
  text = text.trim(); if (!text) return;
  const e = { id: uid(), type, text, status: 'open', prio: !!prio, created: Date.now() }; if (hand) e.hand = true;
  list(key).push(e);
  save();
}
function findEntry(id) {
  for (const k in S.logs) { const i = S.logs[k].findIndex(e => e.id === id); if (i >= 0) return { key: k, i, e: S.logs[k][i] }; }
  return null;
}
function openTasksBefore(dayKey) {
  const res = [];
  Object.keys(S.logs).filter(k => k.length === 10 && k < dayKey).sort().forEach(k =>
    S.logs[k].forEach(e => { if (e.type === 'task' && e.status === 'open') res.push({ key: k, e }); }));
  return res;
}
function migrate(id, toKey, mark = 'migrated') {
  const f = findEntry(id); if (!f) return;
  f.e.status = mark;
  list(toKey).push({ id: uid(), type: f.e.type, text: f.e.text, hand: f.e.hand, status: 'open', prio: f.e.prio, created: Date.now(), from: f.key });
  save();
}

// i titoli tutti in MAIUSCOLO del calendario in corsivo si leggono male: a video "M7 Alitalia" (in Google restano com'erano)
const bella = t => String(t || '').replace(/[A-Za-zÀ-ÖØ-öø-ÿ0-9]+/g, p => p.length > 3 && !/\d/.test(p) && p === p.toUpperCase() ? p.charAt(0) + p.slice(1).toLowerCase() : p);
function entryHTML(e) {
  const sym = (SYMBOL[e.type] || SYMBOL.task)[e.status] || '•';
  return `<li class="entry ${e.type} ${e.status}" data-id="${e.id}">
    <button class="bullet" data-act="toggle">${sym}</button>
    <div class="txt">${e.prio ? '<span class="prio">★</span>' : ''}${e.hand ? `<span class="pen">${esc(e.text)}</span>` : esc(e.text)}${e.from ? ` <span class="muted">(da ${fmtKey(e.from)})</span>` : ''}</div>
    <button class="more" data-act="menu">⋯</button></li>`;
}
function fmtKey(k) {
  return k.length === 7 ? fmt(fromDk(k), { month: 'short', year: '2-digit' }) : fmt(fromDk(k), { day: 'numeric', month: 'short' });
}
function eventHTML(e, dayKey, compact) {
  const mark = S.eventMarks[e.id + '|' + dayKey];
  const status = mark || 'open';
  const sym = SYMBOL.event[status];
  const multi = eventDays(e).length > 1;
  const time = e.allDay ? (codeTime(e.title, dayKey) || (multi ? 'tutto il g.' : '')) : (sameDay(e.start, fromDk(dayKey)) ? hhmm(e.start) : 'cont.');
  return `<li class="entry event ${status}" data-ev="${esc(e.id)}" data-day="${dayKey}">
    <button class="bullet" data-act="evtoggle">${sym}</button>
    <div class="txt"><span class="cal" style="background:${esc(e.color)}"></span>${time ? `<span class="time">${time}</span>` : ''}${esc(bella(e.title))}${!compact && e.location ? ` <span class="muted">· ${esc(e.location)}</span>` : ''}</div>
    ${compact ? '' : '<button class="more" data-act="evmenu">⋯</button>'}</li>`;
}
function addBar(key, placeholder) {
  return `<form class="add" data-key="${key}">
    <select name="type" aria-label="Tipo"><option value="task">•</option><option value="event">○</option><option value="note">–</option></select>
    <input name="text" placeholder="${placeholder}" autocomplete="off">
    <button type="button" class="star" data-act="star" aria-label="Priorità">★</button>
    <button type="submit" aria-label="Aggiungi">+</button></form>`;
}

// eventi del calendario tenuti a portata per i menu
let shownEvents = {};

// ---------- viste ----------
const hi = n => window.ICONS.ic(n, 20, 'hi');
// icone nelle schede in alto
document.querySelectorAll('#tabs button').forEach(b => {
  const n = { day: 'today', week: 'week', month: 'calendar', future: 'future', care: 'heart', beauty: 'drop', trainer: 'peso', habits: 'habit', settings: 'gear' }[b.dataset.view];
  b.innerHTML = window.ICONS.ic(n, 17) + (b.dataset.view === 'settings' ? '' : `<span>${b.textContent}</span>`);
  if (b.dataset.view === 'settings') b.setAttribute('aria-label', 'Impostazioni');
});
document.querySelector('.brand').insertAdjacentHTML('afterbegin', window.ICONS.sprigDeco(34));
// ---------- blocco all'apertura: solo gli account autorizzati ----------
const ALLOWED = () => ((window.BUJO_CONFIG || {}).allowed || []).map(x => x.toLowerCase());
function isUnlocked() {
  if (isDemo() || !ALLOWED().length) return true;
  try {
    const u = JSON.parse(localStorage.getItem('bujo.unlock') || 'null');
    if (u && ALLOWED().includes(String(u.email).toLowerCase())) return true;
  } catch {}
  return false;
}
function setUnlocked(email) { try { localStorage.setItem('bujo.unlock', JSON.stringify({ email, t: Date.now() })); } catch {} }
function lockPage() {
  return `<div class="lockpage">${window.ICONS.scene('lettera', 130)}
    <h1>Il mio journal</h1><p>Questo journal è privato.<br>Accedi con il tuo account Google per aprirlo.</p>
    <button class="btn" data-act="unlock">Accedi con Google</button>
    <p class="muted small">Solo gli account autorizzati possono entrare.</p></div>`;
}
function unlock() {
  if (!(window.google && google.accounts && google.accounts.oauth2)) { flash('Un attimo, sto caricando Google… riprova tra qualche secondo.'); return; }
  const tc = google.accounts.oauth2.initTokenClient({
    client_id: clientId(), scope: SCOPE,
    callback: async r => {
      if (r.error) { flash('Accesso non riuscito.'); return; }
      let email = '';
      try { const rr = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary', { headers: { Authorization: 'Bearer ' + r.access_token } }); if (rr.ok) email = ((await rr.json()).id || '').toLowerCase(); } catch {}
      if (!email || !ALLOWED().includes(email)) {
        try { google.accounts.oauth2.revoke(r.access_token, () => {}); } catch {}
        flash('Questo account non è autorizzato ad aprire il journal.', 6000); return;
      }
      setUnlocked(email);
      // collega anche il calendario di quell'account
      const tok = { v: r.access_token, exp: Date.now() + (Number(r.expires_in) - 60) * 1000 };
      let acc = accounts.find(a => (a.email || '').toLowerCase() === email);
      if (!acc) { acc = accounts.find(a => !a.email) || { id: 'a' + Date.now().toString(36), email: '' }; if (!accounts.includes(acc)) accounts.push(acc); acc.email = email; S.settings.accounts = accounts; save(); }
      toks[acc.id] = tok; saveToks(); calList = null; evCache.clear();
      render();
    }
  });
  tc.requestAccessToken({ prompt: 'select_account' });
}
// se su questo telefono è già collegato un account autorizzato, non chiedo di nuovo l'accesso
if (!isUnlocked()) { const mine = accounts.find(a => a.email && ALLOWED().includes(a.email.toLowerCase())); if (mine) setUnlocked(mine.email); }

async function render() {
  const my = ++renderToken;
  const sig = view + '|' + dk(cursor) + '|' + (API.sub ? API.sub() : ''), same = sig === render.sig, y = window.scrollY;
  render.sig = sig;
  const slow = setTimeout(() => { if (my === renderToken && !same) page.innerHTML = '<p class="muted">Caricamento…</p>'; }, 120);
  if (!isUnlocked()) { clearTimeout(slow); page.innerHTML = lockPage(); document.body.classList.add('locked'); return; }
  document.body.classList.remove('locked');
  try {
    const fn = Object.assign({ day: vDay, week: vWeek, month: vMonth, future: vFuture, habits: vHabits, settings: vSettings }, API.views)[view];
    if (!fn) { clearTimeout(slow); page.innerHTML = `<div class="card"><h2>Aggiornamento in corso</h2><p>Questa sezione si sta ancora scaricando. Chiudi e riapri l'app, o ricarica la pagina.</p><button class="btn" onclick="location.reload()">Ricarica</button></div>`; return; }
    const html = await fn();
    clearTimeout(slow);
    if (my !== renderToken) return;
    page.innerHTML = html;
    (API.afterRender || []).forEach(f => { try { f(view, cursor); } catch (e) { console.error(e); } });
    window.scrollTo(0, same ? y : 0);
    const hs = document.getElementById('habitsScroll'), td = hs && hs.querySelector('td.t');
    if (td) hs.scrollLeft = Math.max(0, td.offsetLeft - hs.clientWidth / 2);
  } catch (err) {
    clearTimeout(slow);
    if (my !== renderToken) return;
    if (err.message === 'auth') {
      page.innerHTML = `<div class="card"><h2>Collega Google Calendar</h2>
        <p>Per trasformare la tua agenda nel journal serve l'accesso al tuo Google Calendar.</p>
        <button class="btn" data-act="signin">Accedi con Google</button></div>`;
    } else {
      page.innerHTML = `<div class="card"><h2>Ops</h2><p>${esc(err.message)}</p><button class="btn" data-act="retry">Riprova</button></div>`;
    }
  }
}

function head(title, sub, navs = true) {
  return `<div class="head"><div><h1>${title}</h1>${sub ? `<div class="sub">${sub}</div>` : ''}</div>
    ${navs ? `<div class="nav"><button data-act="prev">‹</button><button class="today" data-act="now">Oggi</button><button data-act="next">›</button></div>` : ''}</div>`;
}

async function vDay() {
  const d = cursor, key = dk(d);
  const evs = (byDay(await fetchEvents(d, addDays(d, 1)))[key] || []);
  evs.forEach(e => shownEvents[e.id] = e);
  const mine = list(key);
  let banner = '';
  if (key === dk(today())) {
    const open = openTasksBefore(key);
    if (open.length) banner = `<div class="banner"><span>Hai <b>${open.length}</b> attività aperte dai giorni passati.</span><button class="btn" data-act="migrateAll">Migra a oggi ></button></div>`;
  }
  const isToday = sameDay(d, today());
  const connect = (API.missing || []).map(x => `<div class="connect"><span>${x.email ? 'Ricollega ' + esc(x.email) : 'Collega Google Calendar per vedere qui i tuoi impegni.'}</span><button class="btn" data-act="signin" data-acc="${x.id}">Accedi</button></div>`).join('');
  return head(isToday ? 'Oggi' : fmt(d, { weekday: 'long' }), fmt(d, { weekday: isToday ? 'long' : undefined, day: 'numeric', month: 'long', year: 'numeric' })) +
    API.dayTop.map(f => f(key, evs)).join('') + banner + connect +
    plannerPage(d, key, evs, mine) +
    API.dayExtras.map(f => f(key)).join('');
}

// ---------- pagina "quaderno" del giorno ----------
const MONTHS_S = ['GEN', 'FEB', 'MAR', 'APR', 'MAG', 'GIU', 'LUG', 'AGO', 'SET', 'OTT', 'NOV', 'DIC'];
const TABC = ['#D9CCE8', '#E6D3B3', '#CDBEDD', '#E9DFC8', '#BFAFD6', '#D8C3A0', '#C9B8DF', '#E3D7EE', '#D4B98A', '#B9A6D3', '#E6DCC8', '#CFC0E2'];
const HL = ['#EEDC9A', '#DCC8F2', '#F0D2E4', '#C9DCEB', '#E9CFA6', '#CFC0F0'];
const MOTTI = ['Un passo alla volta', 'Oggi scelgo la calma', 'Respira, ce la fai', 'Gentile con me stessa', 'Piccole cose, grande cuore', 'Fai spazio alla gioia', 'Vai piano, vai lontano'];
function sideTabs(d) {
  return `<div class="ptabs">${MONTHS_S.map((m, i) => `<button class="${i === d.getMonth() ? 'on' : ''}" style="--tc:${TABC[i]}" data-act="gomonth" data-month="${d.getFullYear()}-${pad(i + 1)}">${m}</button>`).join('')}</div>`;
}
function plannerPage(d, key, evs, mine) {
  const I = window.ICONS, seed = d.getDate() + d.getMonth() * 31;
  S.focus = S.focus || {};
  const tasks = mine.filter(x => x.type === 'task' && x.status !== 'migrated' && x.status !== 'scheduled');
  const top = tasks.filter(x => x.prio).slice(0, 3), rest = tasks.filter(x => !top.includes(x));
  const atH = x => (x.at ? +x.at.split(':')[0] : -1);
  const notes = mine.filter(x => x.type !== 'task' && !x.at);
  const mineAt = mine.filter(x => x.type === 'event' && x.at && x.status !== 'migrated' && x.status !== 'scheduled');
  const moved = mine.filter(x => x.status === 'migrated' || x.status === 'scheduled');
  const allDay = evs.filter(e => e.allDay || !sameDay(e.start, d));
  const gids = new Set(mine.map(x => x.gid).filter(Boolean));
  const timed = evs.filter(e => !e.allDay && sameDay(e.start, d) && !gids.has(String(e.id).split('|').pop()) && !gids.has(e.id));
  const h0 = Math.min(7, ...timed.map(e => e.start.getHours()), ...mineAt.map(atH)), h1 = Math.max(22, ...timed.map(e => e.end.getHours()), ...mineAt.map(atH));
  const check = x => `<li class="entry pl ${x.type} ${x.status}" data-id="${x.id}"><button class="pcirc" data-act="toggle">${x.status === 'done' ? '✓' : ''}</button><span class="hw${x.hand ? ' pen' : ''}">${esc(x.text)}</span><button class="more" data-act="menu">⋯</button></li>`;
  let hours = '';
  for (let h = h0; h <= h1; h++) {
    const here = timed.filter(e => e.start.getHours() === h);
    const mineH = mineAt.filter(x => atH(x) === h);
    hours += `<div class="hr" onclick="" data-act="hradd" data-h="${h}" data-day="${key}"><b>${h}</b><div class="hrl">${here.map((e, i) => `<span class="hl entry event" data-ev="${esc(e.id)}" data-day="${key}" data-act="evmenu" style="--hl:${HL[(h + i) % HL.length]}"><i>${hhmm(e.start)}</i> <span class="hw">${esc(bella(e.title))}</span></span>`).join('')}${mineH.map((x, i) => `<span class="hl entry event mine ${x.status}" data-id="${x.id}" data-act="menu" style="--hl:${HL[(h + i + 2) % HL.length]}"><i>${esc(x.at)}</i> <span class="hw${x.hand ? ' pen' : ''}">${esc(x.text)}</span></span>`).join('')}</div></div>`;
  }
  const v = S.mood[key];
  return `<div class="planner">
    <div class="spiral">${'<i></i>'.repeat(14)}</div>
    ${sideTabs(d)}
    <div class="ppaper">
      <div class="pphead"><div class="ppday"><span>${fmt(d, { weekday: 'long' })}</span><b>${d.getDate()}</b><span>${fmt(d, { month: 'long' })}</span></div>
        <div class="ppstick">${I.scene(I.SCENES[seed % I.SCENES.length], 74)}</div></div>
      ${allDay.length ? `<div class="pallday">${allDay.map((e, i) => `<span class="tag2 entry event" data-ev="${esc(e.id)}" data-day="${key}" data-act="evmenu" style="--hl:${HL[(i + 3) % HL.length]}">${codeTime(e.title, key) ? `<i>${codeTime(e.title, key)}</i> ` : ''}<span class="hw">${esc(bella(e.title))}</span></span>`).join('')}</div>` : ''}
      <div class="pgrid2">
        <div class="pcolL">
          <section class="psec"><h3><span class="lbl" style="--lc:#E3D2EE">Le mie 3 cose</span></h3>
            <ol class="ptop">${[0, 1, 2].map(i => top[i] ? `<li class="entry pl task ${top[i].status}" data-id="${top[i].id}"><button class="pbox2" data-act="toggle">${top[i].status === 'done' ? '✓' : ''}</button><span class="hw${top[i].hand ? ' pen' : ''}">${esc(top[i].text)}</span><button class="more" data-act="menu">⋯</button></li>` : `<li class="emptyl" onclick="" data-act="lineadd" data-k="top" data-day="${key}"><span class="pbox2"></span><span class="line"></span></li>`).join('')}</ol></section>
          <section class="psec"><h3><span class="lbl" style="--lc:#E8DCC3">Da fare</span></h3>
            <ul class="plist">${rest.map(check).join('')}${`<li class="emptyl" onclick="" data-act="lineadd" data-k="task" data-day="${key}"><span class="pcirc"></span><span class="line"></span></li>`.repeat(Math.max(1, 4 - rest.length))}</ul></section>
          <section class="psec"><h3><span class="lbl" style="--lc:#D9CCE8">Note</span></h3><ul class="plist">${notes.map(x => `<li class="entry pl ${x.type} ${x.status}" data-id="${x.id}"><span class="pdash">${x.type === 'event' ? '○' : '–'}</span><span class="hw${x.hand ? ' pen' : ''}">${esc(x.text)}</span><button class="more" data-act="menu">⋯</button></li>`).join('')}<li class="emptyl" onclick="" data-act="lineadd" data-k="note" data-day="${key}"><span class="pdash">–</span><span class="line"></span></li></ul></section>
        </div>
        <div class="pcolR">
          <section class="psec"><h3><span class="lbl" style="--lc:#D3DCEC">Programma</span></h3><div class="phrs">${hours}</div></section>
        </div>
      </div>
      <div class="pgrid2 low">
        <section class="psec focus"><h3><span class="lbl" style="--lc:#EEDFAE">Il mio focus</span></h3>
          <textarea class="hw focusin" data-focus="${key}" rows="2" placeholder="${MOTTI[seed % MOTTI.length]}…">${esc(S.focus[key] || '')}</textarea>
          <div class="motto">${MOTTI[(seed + 3) % MOTTI.length]}</div></section>
        <section class="psec"><h3><span class="lbl" style="--lc:#E9D3E6">Spostato a un altro giorno</span></h3>
          <ul class="plist small">${moved.map(x => `<li><span class="pdash">${x.status === 'scheduled' ? '<' : '>'}</span><span class="hw${x.hand ? ' pen' : ''}">${esc(x.text)}</span></li>`).join('') || '<li class="emptyl"><span class="line"></span></li><li class="emptyl"><span class="line"></span></li>'}</ul></section>
      </div>
      ${API.dayBody.map(f => f(key)).join('')}
      <div class="pmood"><span class="hw">Come mi sento</span>${MOODS.map((m, i) => `<button data-act="mood" data-v="${i + 1}" data-day="${key}" class="${v === i + 1 ? 'on' : ''}" aria-label="${m[1]}">${m[0]}</button>`).join('')}</div>
      ${addBar(key, 'Scrivi una voce… (★ = tra le 3 cose)')}
    </div>
  </div>`;
}

const MOODS = [['giù'], ['così'], ['ok'], ['bene'], ['top']].map((m, i) => [window.ICONS.mood(i + 1, 30), m[0]]);
function moodPicker(key) {
  const v = S.mood[key];
  return `<div class="card"><h2>${hi('face')} Umore</h2><div class="moods">${MOODS.map((m, i) =>
    `<button data-act="mood" data-v="${i + 1}" data-day="${key}" style="${v === i + 1 ? 'background:#efe4d0;border-color:#c9b48d' : ''}"><span class="e">${m[0]}</span>${m[1]}</button>`).join('')}</div></div>`;
}

// cornice quaderno riutilizzabile (spirale + linguette dei mesi)
function notebook(d, inner) {
  return `<div class="planner"><div class="spiral">${'<i></i>'.repeat(14)}</div>${sideTabs(d)}<div class="ppaper">${inner}</div></div>`;
}
const evChip = (x, d, key, i) => {
  const first = sameDay(x.start, d), multi = eventDays(x).length > 1;
  const t = x.allDay ? (codeTime(x.title, key) || '') : first ? `${hhmm(x.start)}–${hhmm(x.end)}` : `fino ${hhmm(x.end)}`;
  shownEvents[x.id] = x;
  return `<span class="hl entry event" data-ev="${esc(x.id)}" data-day="${key}" data-act="evmenu" style="--hl:${HL[i % HL.length]}">${t ? `<i>${t}</i> ` : ''}<span class="hw">${esc(bella(x.title))}</span></span>`;
};
const taskRow = x => `<li class="entry pl ${x.type} ${x.status}" data-id="${x.id}">${x.type === 'task' ? `<button class="pcirc" data-act="toggle">${x.status === 'done' ? '✓' : ''}</button>` : `<span class="pdash">${x.type === 'event' ? '○' : '–'}</span>`}<span class="hw">${x.prio ? '★ ' : ''}${esc(x.text)}</span><button class="more" data-act="menu">⋯</button></li>`;

async function vWeek() {
  const s = startOfWeek(cursor), e = addDays(s, 7), I = window.ICONS;
  const map = byDay(await fetchEvents(s, e));
  const wkey = 'W-' + dk(s); S.focus = S.focus || {};
  const LC = ['#F6D3DD', '#F3E1C8', '#E9DCF2', '#D8E6F2', '#F6D3DD', '#E3EEDC', '#F3E1C8'];
  let days = '';
  for (let i = 0; i < 7; i++) {
    const d = addDays(s, i), k = dk(d), evs = map[k] || [], mine = list(k).filter(x => x.status !== 'migrated');
    days += `<section class="psec wday ${sameDay(d, today()) ? 'tod' : ''}"><h3><button class="lbl" style="--lc:${LC[i]}" data-act="goday" data-day="${k}"><b class="wdn">${d.getDate()}</b> ${fmt(d, { weekday: 'long' })}</button></h3>
      <div class="wchips">${evs.map((x, j) => evChip(x, d, k, i + j)).join('')}</div>
      <ul class="plist">${mine.map(taskRow).join('')}<li class="emptyl" onclick="" data-act="lineadd" data-k="task" data-day="${k}"><span class="line"></span></li></ul></section>`;
  }
  // colonna di destra: priorità, abitudini della settimana, note
  const prio = list(wkey);
  const WDS = ['L', 'M', 'M', 'G', 'V', 'S', 'D'], HC = ['#E7819F', '#CDB8E6', '#9FC5E8', '#A8D5B5', '#F2C96B', '#F4A6BF', '#B7A2C9'];
  const hab = S.habits.length ? `<table class="whab"><tr><th></th>${WDS.map((w, i) => `<th class="${sameDay(addDays(s, i), today()) ? 't' : ''}">${w}</th>`).join('')}</tr>${S.habits.map((h, j) => `<tr><th class="name">${esc(h.name)}</th>${WDS.map((_, i) => { const k = dk(addDays(s, i)), on = (S.habitLog[k] || []).includes(h.id); return `<td><button class="hdot ${on ? 'on' : ''}" style="--hc:${HC[j % HC.length]}" data-act="habit" data-id="${h.id}" data-day="${k}" aria-label="${esc(h.name)}"></button></td>`; }).join('')}</tr>`).join('')}</table>`
    : `<p class="muted">Nessuna abitudine. <a href="#" data-act="goview" data-view="habits">Aggiungile</a> (lettura, acqua, passeggiata…).</p>`;
  const side = `<section class="psec wside"><h3><span class="pill">Priorità</span></h3>
      <ul class="plist">${prio.map(taskRow).join('')}${('<li class="emptyl" onclick="" data-act="lineadd" data-k="top" data-day="' + wkey + '"><span class="pcirc"></span><span class="line"></span></li>').repeat(Math.max(1, 4 - prio.length))}</ul></section>
    <section class="psec wside"><h3><span class="pill">Abitudini</span></h3>${hab}</section>
    <section class="psec wside focus"><h3><span class="pill">Note</span></h3>
      <textarea class="hw focusin lined" data-focus="${wkey}-n" rows="5" placeholder="…">${esc(S.focus[wkey + '-n'] || '')}</textarea></section>`;
  const inner = `<div class="pphead"><div class="ppday"><span>settimana ${weekNum(s)}</span><b class="wk">${s.getDate()} – ${addDays(s, 6).getDate()}</b><span>${fmt(addDays(s, 6), { month: 'long', year: 'numeric' })}</span></div>
      <div class="ppstick">${window.STICKERS && !document.documentElement.classList.contains('th-witch') ? `<span class="stkwrap">${Object.values(window.STICKERS)[s.getDate() % Object.keys(window.STICKERS).length]}</span>` : I.scene(I.SCENES[(s.getDate() + 2) % I.SCENES.length], 74)}</div></div>
    <div class="wkgrid"><div class="wkdays">${days}</div><aside class="wkside">${side}</aside></div>`;
  return head('Settimana', `${fmt(s, { day: 'numeric', month: 'short' })} – ${fmt(addDays(s, 6), { day: 'numeric', month: 'short', year: 'numeric' })}`) + notebook(s, inner);
}
// numero della settimana (ISO)
function weekNum(d) { const t = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 3 - (d.getDay() + 6) % 7), w1 = new Date(t.getFullYear(), 0, 4); return 1 + Math.round(((t - w1) / 864e5 - 3 + (w1.getDay() + 6) % 7) / 7); }

async function vMonth() {
  const s = new Date(cursor.getFullYear(), cursor.getMonth(), 1), e = addMonths(s, 1), I = window.ICONS;
  const map = byDay(await fetchEvents(s, e));
  const mkey = mk(s); S.focus = S.focus || {};
  // mini calendario
  const first = (s.getDay() + 6) % 7, n = new Date(s.getFullYear(), s.getMonth() + 1, 0).getDate();
  let grid = WD.map((w, i) => `<div class="mgh" style="--lc:${TABC[i + 3]}">${w}</div>`).join('') + '<div></div>'.repeat(first);
  for (let i = 1; i <= n; i++) {
    const d = new Date(s.getFullYear(), s.getMonth(), i), k = dk(d), c = (map[k] || []).length + list(k).filter(x => x.type !== 'note').length;
    grid += `<button class="mgd ${sameDay(d, today()) ? 'tod' : ''}" data-act="goday" data-day="${k}"><b>${i}</b><span>${'<i></i>'.repeat(Math.min(3, c))}</span></button>`;
  }
  // elenco giorno per giorno
  let rows = '';
  for (let d = new Date(s); d < e; d = addDays(d, 1)) {
    const k = dk(d), evs = map[k] || [], mine = list(k).filter(x => x.type !== 'note' && x.status !== 'migrated'), wd = (d.getDay() + 6) % 7;
    if (!evs.length && !mine.length) { rows += `<div class="mrow empty ${wd > 4 ? 'we' : ''}"><button class="mn" data-act="goday" data-day="${k}"><b>${d.getDate()}</b><i>${WD[wd]}</i></button><span class="line"></span></div>`; continue; }
    rows += `<div class="mrow ${wd > 4 ? 'we' : ''} ${sameDay(d, today()) ? 'tod' : ''}"><button class="mn" data-act="goday" data-day="${k}"><b>${d.getDate()}</b><i>${WD[wd]}</i></button>
      <div class="mitems"><div class="wchips">${evs.map((x, j) => evChip(x, d, k, d.getDate() + j)).join('')}</div>${mine.length ? `<ul class="plist">${mine.map(taskRow).join('')}</ul>` : ''}</div></div>`;
  }
  const mt = list(mkey);
  const done = Object.keys(S.logs).filter(k => k.startsWith(mkey + '-')).reduce((a, k) => a + S.logs[k].filter(x => x.type === 'task' && x.status === 'done').length, 0);
  const tot = Object.keys(S.logs).filter(k => k.startsWith(mkey + '-')).reduce((a, k) => a + S.logs[k].filter(x => x.type === 'task').length, 0);
  const inner = `<div class="pphead"><div class="ppday"><span>${s.getFullYear()}</span><b class="mo">${fmt(s, { month: 'long' })}</b></div>
      <div class="ppstick">${I.scene(I.SCENES[(s.getMonth() + 1) % I.SCENES.length], 74)}</div></div>
    <div class="mgrid">${grid}</div>
    <section class="psec"><h3><span class="lbl" style="--lc:#D3DCEC">Giorno per giorno</span></h3>${rows}</section>
    <div class="pgrid2 low"><section class="psec"><h3><span class="lbl" style="--lc:#E3D2EE">Obiettivi del mese</span></h3>
      <ul class="plist">${mt.map(taskRow).join('') || '<li class="emptyl"><span class="pcirc"></span><span class="line"></span></li>'}</ul>
      ${tot ? `<div class="motto" style="font-size:20px;text-align:left">${done} su ${tot} fatte ♡</div>` : ''}</section>
      <section class="psec focus"><h3><span class="lbl" style="--lc:#EEDFAE">Da ricordare</span></h3>
      <textarea class="hw focusin" data-focus="M-${mkey}" rows="3" placeholder="…">${esc(S.focus['M-' + mkey] || '')}</textarea></section></div>
    ${addBar(mkey, 'Obiettivo del mese…')}`;
  return head(fmt(s, { month: 'long' }), String(s.getFullYear())) + notebook(s, inner);
}

async function vFuture() {
  const s = new Date(cursor.getFullYear(), cursor.getMonth(), 1), e = addMonths(s, 6);
  const evs = await fetchEvents(s, e);
  let html = head('Log futuro', `${fmt(s, { month: 'long' })} – ${fmt(addMonths(s, 5), { month: 'long', year: 'numeric' })}`) + '<div class="futgrid">';
  for (let i = 0; i < 6; i++) {
    const m = addMonths(s, i), key = mk(m), next = addMonths(m, 1);
    const inMonth = evs.filter(x => x.start >= m && x.start < next);
    const big = inMonth.filter(x => x.allDay);
    const timed = inMonth.length - big.length;
    big.forEach(x => shownEvents[x.id] = x);
    const mine = list(key);
    html += `<div class="card"><h2 style="text-transform:capitalize">${fmt(m, { month: 'long', year: 'numeric' })}</h2>
      <ul class="entries">${big.map(x => `<li class="entry event"><span class="bullet">○</span><div class="txt"><span class="time">${x.start.getDate()}</span>${esc(bella(x.title))}</div></li>`).join('')}${mine.map(entryHTML).join('')}</ul>
      ${timed ? `<p class="muted">+ ${timed} appuntamenti in agenda · <a href="#" data-act="gomonth" data-month="${key}">vedi mese</a></p>` : ''}
      ${addBar(key, 'Aggiungi al futuro…')}</div>`;
  }
  return html + '</div>';
}

async function vHabits() {
  const s = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
  const n = new Date(s.getFullYear(), s.getMonth() + 1, 0).getDate();
  const tk = dk(today());
  let t = '<table><tr><th></th>';
  for (let i = 1; i <= n; i++) t += `<th class="daynum">${i}</th>`;
  t += '</tr>';
  S.habits.forEach(h => {
    t += `<tr><th class="name">${esc(h.name)}<button class="del" data-act="delhabit" data-id="${h.id}">×</button></th>`;
    for (let i = 1; i <= n; i++) {
      const k = dk(new Date(s.getFullYear(), s.getMonth(), i));
      const on = (S.habitLog[k] || []).includes(h.id);
      t += `<td class="${k === tk ? 't' : ''}"><button class="${on ? 'on' : ''}" data-act="habit" data-id="${h.id}" data-day="${k}" aria-label="${esc(h.name)} ${i}"></button></td>`;
    }
    t += '</tr>';
  });
  t += '</table>';
  let moods = '';
  for (let i = 1; i <= n; i++) {
    const v = S.mood[dk(new Date(s.getFullYear(), s.getMonth(), i))];
    moods += `<span class="md" title="${i}">${v ? window.ICONS.mood(v, 22) : '<i></i>'}<small>${i}</small></span>`;
  }
  return head('Abitudini', fmt(s, { month: 'long', year: 'numeric' })) +
    `<div class="card"><div class="habits" id="habitsScroll">${S.habits.length ? t : '<p class="muted">Aggiungi le abitudini da seguire (acqua, passi, lettura…).</p>'}</div>
      <form class="add" data-habit="1"><input name="text" placeholder="Nuova abitudine…" autocomplete="off"><button type="submit">+</button></form></div>
     <div class="card"><h2>${hi('face')} Umore del mese</h2><div class="moodrow">${moods}</div></div>`;
}

async function suggestCodes() {
  // codici trovati nel calendario come eventi di tutto il giorno, senza orario impostato
  try {
    const s = new Date(today().getFullYear(), today().getMonth(), 1), evs = await fetchEvents(s, addMonths(s, 2));
    const known = new Set((S.settings.codes || []).map(c => c.code.toUpperCase()));
    const found = [...new Set(evs.filter(e => e.allDay && /^[A-Za-zÀ-ú0-9]{1,6}$/.test(e.title.trim()) && !/^riposo|^r[12]$|^fer/i.test(e.title.trim())).map(e => e.title.trim().toUpperCase()))].filter(c => !known.has(c)).slice(0, 12);
    return found.length ? `<p class="muted" style="margin-top:8px">Trovati nel calendario: ${found.map(c => `<button class="chipbtn" data-act="addcode" data-c="${esc(c)}">${esc(c)}</button>`).join(' ')}</p>` : '';
  } catch { return ''; }
}
async function vSettings() {
  let cals = '';
  if (isDemo()) cals = '<p class="muted">Modalità demo: stai vedendo eventi di esempio. Inserisci l\'ID client qui sopra per collegare il tuo Google Calendar.</p>';
  else {
    const all = await getCalendars(), act = activeCalendars(all).map(c => c.key);
    cals = accounts.map(acc => {
      const on = !!tokOf(acc), mine = all.filter(c => c.acc === acc);
      return `<div class="accbox"><div class="acchead"><b>${acc.email ? esc(acc.email) : 'Account Google'}</b><span class="muted">${on ? 'collegato' : 'da collegare'}</span></div>
        ${on ? mine.map(c => `<label class="calrow"><input type="checkbox" data-act="cal" value="${esc(c.key)}" ${act.includes(c.key) ? 'checked' : ''}><span class="cal" style="display:inline-block;width:12px;height:12px;border-radius:50%;background:${esc(c.color)}"></span>${esc(c.name)}</label>`).join('') : ''}
        <div class="row" style="display:flex;gap:6px;margin-top:6px">${on ? '' : `<button class="btn" data-act="signin" data-acc="${acc.id}">Accedi</button>`}${acc.email || accounts.length > 1 ? `<button class="btn ghost" data-act="signout" data-acc="${acc.id}">Scollega</button>` : ''}</div></div>`;
    }).join('') +
      `<button class="btn" data-act="addacc" style="margin:6px 0 10px">+ Aggiungi un altro account Google</button>
       <p class="muted">Ogni account resta separato: l'app legge i calendari di ciascuno senza unirli né copiare contatti.</p>
       <label class="calrow"><input type="checkbox" data-act="declined" ${S.settings.showDeclined ? 'checked' : ''}>Mostra anche gli inviti rifiutati</label>`;
  }
  return head('Impostazioni', '', false) +
    (API.syncCard ? API.syncCard() : '') +
    (window.BUJO_IPAD ? `<div class="card"><h2>Google Calendar</h2><p class="muted">Su questo dispositivo Google non si può collegare: gli impegni del calendario arrivano dagli altri dispositivi (iPhone o Mac) quando aprono il journal.</p></div>` : '') +
    (window.BUJO_IPAD ? '' : `<div class="card"><h2>Google Calendar</h2>
      <div class="field"><label for="cid">ID client OAuth di Google</label>
      <input type="text" id="cid" value="${esc(S.settings.clientId)}" placeholder="${esc((window.BUJO_CONFIG || {}).googleClientId || '…apps.googleusercontent.com')}">
      <button class="btn" data-act="savecid" style="margin-top:8px">Salva</button></div>
      <details class="field"${gsec && accounts.every(a => rts[a.id]) ? "" : " open"}><summary><b>Accesso che resta sempre attivo</b> · ${gsec ? (accounts.every(a => rts[a.id]) ? 'attivo ✓' : 'manca un ultimo accesso') : 'da attivare'}</summary>
      <p class="muted">Google di base chiude l'accesso dopo un'ora. Con il <b>client secret</b> l'app lo rinnova da sola. Resta solo su questo dispositivo.</p>
      <input type="password" id="gsec" autocomplete="off" placeholder="${gsec ? 'già salvato' : 'GOCSPX-…'}">
      <button class="btn" data-act="savegsec" style="margin-top:8px">Salva</button>${gsec ? ' <button class="btn ghost" data-act="delgsec">Togli</button>' : ''}
      ${gsec && !accounts.every(a => rts[a.id]) ? `<p>Ora fai l'ultimo accesso:</p>${accounts.filter(a => !rts[a.id]).map(a => `<button class="btn" data-act="signin" data-acc="${a.id}">Accedi ${esc(a.email)}</button>`).join(' ')}` : ''}</details>
      <h2 style="margin-top:10px">Calendari da trasformare</h2>${cals}</div>`) +
    `
     <div class="card"><h2>${hi('clock')} Orari dei codici turno</h2>
      <p class="muted">I turni scritti nel calendario come evento di tutto il giorno (es. AVP) non hanno orario: scrivilo qui e lo vedrai nel giorno, nella settimana e nel mese.</p>
      ${(S.settings.codes || []).map((c, i) => `<div class="coderow"><input value="${esc(c.code)}" data-code="${i}" data-f="code" placeholder="codice"><input type="time" value="${esc(c.from || '')}" data-code="${i}" data-f="from"><span>–</span><input type="time" value="${esc(c.to || '')}" data-code="${i}" data-f="to"><button data-act="delcode" data-i="${i}">×</button></div>`).join('')}
      <button class="btn ghost" data-act="addcode" style="margin-top:6px">+ Aggiungi codice</button>
      ${await suggestCodes()}</div>
     <div class="card"><h2>${hi('printer')} Stampa</h2><p class="muted">Pagine A6, A5 o A4 con margine per forarle e metterle nel raccoglitore.</p><button class="btn" data-act="goprint">Apri stampa</button></div>
     <div class="card"><h2>Legenda</h2><div class="key">
      <b>•</b><span>Attività da fare</span><b>×</b><span>Attività fatta</span><b>></b><span>Migrata (spostata a un altro giorno)</span>
      <b><</b><span>Programmata nel log futuro</span><b>○</b><span>Evento (dal calendario o scritto da te)</span><b>●</b><span>Evento avvenuto</span>
      <b>–</b><span>Nota</span><b style="color:var(--accent)">★</b><span>Priorità</span></div>
      <p class="muted">Tocca il simbolo per segnare fatto; ⋯ per migrare, programmare, modificare o eliminare.</p></div>
     <div class="card"><h2>Dati</h2><p class="muted">Attività, note e abitudini restano solo su questo telefono. Il calendario viene solo letto; ci scrivo solo le visite e le cose importanti che scegli tu, nel primo account.</p>
      <button class="btn ghost" data-act="export">Scarica backup</button> <label class="btn ghost" style="display:inline-block">Ripristina backup<input type="file" accept="application/json" data-act="import" hidden></label></div>`;
}

// ---------- foglio azioni ----------
function sheet(html) { $('#sheetCard').innerHTML = html; $('#sheet').classList.remove('hidden'); }
function closeSheet() { $('#sheet').classList.add('hidden'); }
// finestre interne al posto di prompt/confirm
function askText(title, value = '') {
  return new Promise(res => {
    sheet(`<h3>${esc(title)}</h3><form id="askF" class="add"><input id="askI" value="${esc(value)}" autocomplete="off"><button type="submit">✓</button></form>
      <div style="margin-top:10px"><button class="btn ghost" id="askX">Annulla</button></div>`);
    const i = $('#askI'); i.focus(); i.setSelectionRange(i.value.length, i.value.length);
    $('#askF').onsubmit = ev => { ev.preventDefault(); ev.stopPropagation(); askText.hand = i.getAttribute('data-hand') === '1'; closeSheet(); res(i.value.trim() || null); };
    $('#askX').onclick = () => { closeSheet(); res(null); };
  });
}
function askYes(title) {
  return new Promise(res => {
    sheet(`<h3>${esc(title)}</h3><div style="display:flex;gap:8px"><button class="btn danger" id="yY">Elimina</button><button class="btn ghost" id="yN">Annulla</button></div>`);
    $('#yY').onclick = () => { closeSheet(); res(true); };
    $('#yN').onclick = () => { closeSheet(); res(false); };
  });
}
$('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet') closeSheet(); });

function entryMenu(id) {
  const f = findEntry(id); if (!f) return;
  const e = f.e, isTask = e.type === 'task';
  const base = f.key.length === 10 ? fromDk(f.key) : today();
  sheet(`<h3>${esc(e.text)}</h3><div class="acts" data-id="${id}">
    <button data-act="m-toggle"><b>${e.status === 'done' ? '•' : '×'}</b>${e.status === 'done' ? 'Riapri' : 'Segna fatto'}</button>
    <button data-act="m-prio"><b>★</b>${e.prio ? 'Togli priorità' : 'Priorità'}</button>
    ${isTask ? `<button data-act="m-tomorrow"><b>></b>Migra a ${f.key.length === 10 ? 'domani' : 'oggi'}</button>
    <div><button data-act="m-date" style="width:100%"><b>></b>Migra a un giorno…</button><input type="date" id="mDate" value="${dk(addDays(base, 1))}"></div>
    <div><button data-act="m-future" style="width:100%"><b><</b>Programma in un mese futuro…</button><input type="month" id="mMonth" value="${mk(addMonths(base, 1))}"></div>` : ''}
    <button data-act="m-edit"><b>✎</b>Modifica testo</button>
    <button data-act="m-cancel"><b>⌀</b>${e.status === 'cancelled' ? 'Ripristina' : 'Annulla (non serve più)'}</button>
    <button data-act="m-del" style="color:#a8402a"><b>🗑</b>Elimina</button></div>`);
}
function eventMenu(id, day) {
  const e = shownEvents[id]; if (!e) return;
  const when = e.allDay ? 'Tutto il giorno' : `${fmt(e.start, { weekday: 'short', day: 'numeric', month: 'short' })} ${hhmm(e.start)}–${hhmm(e.end)}`;
  sheet(`<h3>${esc(bella(e.title))}</h3><p class="muted">${when} · ${esc(e.cal)}${e.location ? ' · ' + esc(e.location) : ''}</p>
    ${e.description ? `<p style="font-size:14px;white-space:pre-wrap;max-height:120px;overflow:auto">${esc(e.description.replace(/<[^>]+>/g, ' '))}</p>` : ''}
    <div class="acts" data-ev="${esc(id)}" data-day="${day}">
    ${e.scrivo ? `<button data-act="e-edit"><b>✎</b>Correggi il testo</button>
    <button data-act="e-del" style="color:#a8402a"><b>🗑</b>Elimina${e.ripete ? ' (solo questo giorno)' : ''}</button>` : e.scrivo === undefined && !isDemo() ? `<p class="muted">${window.BUJO_IPAD ? 'Per correggerlo o eliminarlo usa il telefono.' : 'Per correggerlo o eliminarlo collega prima Google Calendar con ⟳ in alto.'}</p>` : '<p class="muted">Questo calendario è in sola lettura: si cambia dove è stato creato.</p>'}
    <button data-act="e-task"><b>•</b>Crea un'attività per questo evento</button>
    <button data-act="e-note"><b>–</b>Aggiungi una nota al giorno</button>
    <button data-act="e-cancel"><b>⌀</b>${S.eventMarks[id + '|' + day] === 'cancelled' ? 'Ripristina' : 'Segna come saltato'}</button>
    ${e.link ? `<button data-act="e-open"><b>↗</b>Apri in Google Calendar</button>` : ''}</div>`);
}

// ---------- eventi di interazione ----------
document.addEventListener('submit', e => {
  const f = e.target; if (!f.matches('form.add') || !(f.dataset.key || f.dataset.habit)) return;
  e.preventDefault();
  const text = f.text.value;
  if (f.dataset.habit) { if (text.trim()) { S.habits.push({ id: uid(), name: text.trim() }); save(); } render(); return; }
  const star = f.querySelector('.star');
  addEntry(f.dataset.key, f.type.value, text, star && star.classList.contains('on'), f.text.getAttribute('data-hand') === '1');
  const type = f.type.value;
  render().then(() => { const nf = document.querySelector(`form.add[data-key="${f.dataset.key}"]`); if (nf) { nf.type.value = type; nf.text.focus(); } });
});

// i riquadri di testo crescono con quello che scrivi (sull'iPad vecchio il testo usciva dal bordo)
function growTa(t) { if (!t || t.tagName !== 'TEXTAREA' || !t.value) return; t.style.overflow = 'hidden'; t.style.height = 'auto'; t.style.height = (t.scrollHeight + 4) + 'px'; }
document.addEventListener('input', e => growTa(e.target));
document.addEventListener('input', e => {
  const t = e.target; if (!t.dataset || !t.dataset.focus) return;
  S.focus = S.focus || {}; S.focus[t.dataset.focus] = t.value; save();
});
document.addEventListener('change', async e => {
  const t = e.target, act = t.dataset.act;
  if (t.dataset.code != null) {
    const c = S.settings.codes[+t.dataset.code]; if (c) { c[t.dataset.f] = t.dataset.f === 'code' ? t.value.trim().toUpperCase() : t.value; save(); }
    return;
  }
  if (act === 'cal') {
    const ids = [...document.querySelectorAll('input[data-act=cal]:checked')].map(x => x.value);
    S.settings.calendars = ids; save(); evCache.clear();
  } else if (act === 'declined') { S.settings.showDeclined = t.checked; save(); evCache.clear(); }
  else if (act === 'import' && t.files[0]) {
    try { const data = JSON.parse(await t.files[0].text()); S = Object.assign(defaults(), data); S.settings = Object.assign(defaults().settings, data.settings || {}); save(); flash('Backup ripristinato.'); render(); }
    catch { flash('File di backup non valido.'); }
  }
});

// un impegno con l'orario va anche in Google Calendar, con l'avviso 10 minuti prima:
// la notifica arriva sull'iPhone e sull'Apple Watch anche con il Bullet chiuso
async function toGoogle(e, day) {
  if (window.BUJO_IPAD || isDemo() || !accounts.length || !tokOf(accounts[0])) return;
  try {
    const [h, m] = e.at.split(':').map(Number), s0 = fromDk(day); s0.setHours(h, m || 0, 0, 0);
    const s1 = new Date(s0.getTime() + 3600e3), tz = 'Europe/Rome';
    const iso = x => `${dk(x)}T${pad(x.getHours())}:${pad(x.getMinutes())}:00`;
    const r = await gcalInsert({ summary: e.text, description: 'Dal Bullet Journal', start: { dateTime: iso(s0), timeZone: tz }, end: { dateTime: iso(s1), timeZone: tz }, reminders: { useDefault: false, overrides: e.rem === 0 ? [] : [{ method: 'popup', minutes: e.rem || 10 }] }, ...(e.rep ? { recurrence: ['RRULE:FREQ=' + e.rep] } : {}) });
    const quando = e.rem === 0 ? '' : (e.rem || 10) >= 1440 ? ': ti avviso il giorno prima' : (e.rem || 10) >= 60 ? `: ti avviso ${Math.round((e.rem || 10) / 60)} ${(e.rem || 10) >= 120 ? 'ore' : 'ora'} prima` : `: ti avviso ${e.rem || 10} minuti prima`;
    e.gid = r.id; save(); flash('Messo anche in Google Calendar' + quando + ' ♡');
  } catch (err) { /* resta nel journal anche se Google non risponde */ }
}

// impegni con l'orario arrivati da altri dispositivi (es. iPad vecchio, che Google non lo vede):
// li porta in Google Calendar il primo dispositivo collegato a Google che si apre
let pushing = false;
async function pushPending() {
  if (!window.BUJO_IPAD && !isDemo()) await rinnova();
  if (pushing || window.BUJO_IPAD || isDemo() || !accounts.length || !tokOf(accounts[0])) return;
  pushing = true;
  try {
    const oggi = dk(today());
    for (const k of Object.keys(S.logs || {})) {
      if (k < oggi) continue;
      for (const e of S.logs[k]) if (e.at && e.type === 'event' && !e.gid && e.status !== 'migrated' && e.status !== 'scheduled') await toGoogle(e, k);
    }
    for (const k of Object.keys(S.logs || {})) for (const e of S.logs[k]) if (e.gup && e.gid && await gcalTocca(e.gid, 'PATCH', { summary: e.text })) { delete e.gup; save(); }
    for (const g of S.gdel || []) if (!g.ok && await gcalTocca(g.id, 'DELETE')) { g.ok = 1; save(); }
  } finally { pushing = false; }
}
setTimeout(pushPending, 4000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(pushPending, 4000); });

// ---------- scrivere direttamente sulle righe della pagina ----------
const LINEK = { top: ['task', true, 'Una delle 3 cose…'], task: ['task', false, 'Cosa devi fare?'], note: ['note', false, 'Una nota…'] };
const CESTINO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 7h14M10 7V4.5h4V7M7 7l1 12.5h8L17 7M10.5 10.5v5.5M13.5 10.5v5.5"/></svg>';
// correzioni ed eliminazioni valgono anche per la copia messa in Google Calendar (subito, o appena ci si collega)
function correggi(id, t, mano) {
  const f = findEntry(id); if (!f || !t) return;
  if (f.e.text !== t) { f.e.text = t; if (f.e.gid) f.e.gup = 1; }
  if (mano) f.e.hand = true;
  save(); pushPending();
}
function elimina(id) {
  const f = findEntry(id); if (!f) return;
  if (f.e.gid) S.gdel = (S.gdel || []).concat({ id: f.e.gid }).slice(-100);
  S.logs[f.key].splice(f.i, 1); save(); pushPending();
}
// tocco sul testo di una voce già scritta: si corregge o si elimina lì
document.addEventListener('click', e => {
  const t = e.target.closest('.entry[data-id] .hw, .entry[data-id] .txt'); if (!t || e.target.closest('.linein')) return;
  const li = t.closest('.entry'), f = findEntry(li.dataset.id); if (!f) return;
  e.preventDefault(); e.stopImmediatePropagation();
  let host = li;
  if (li.classList.contains('hl')) { host = document.createElement('span'); host.className = 'hlnew'; li.parentNode.replaceChild(host, li); }
  lineEditor(host, { id: f.e.id, testo: f.e.text, mano: f.e.hand, day: f.key.length === 10 ? f.key : dk(today()), type: f.e.type, ph: 'Correggi…' });
});
function lineEditor(host, o) {
  if (host.querySelector('.linein')) return;
  const aperta = document.querySelector('.linein'); if (aperta && aperta.chiudi) aperta.chiudi(true);
  const ic = API.simboli || { TASTI: '⌨', PENNA: '✎' };
  const prima = host.innerHTML;
  host.classList.add('editing');
  // prima si sceglie: tastiera o penna (toccando la riga si apre la tastiera)
  host.innerHTML = `<form class="linein"><input name="t" autocomplete="off" placeholder="${esc(o.ph)}" value="${esc(o.testo || '')}">${o.id ? '<span class="lbt">' : ''}<button type="button" class="lkey" aria-label="Tastiera">${ic.TASTI}</button><button type="button" class="lpen" aria-label="Penna">${ic.PENNA}</button>${o.id ? `<button type="button" class="ldel" aria-label="Elimina">${CESTINO}</button>` : ''}<button type="submit" class="lok" aria-label="Salva">✓</button>${o.id ? '</span>' : ''}</form>`;
  const f = host.querySelector('form'), inp = f.t;
  let done = false;
  const metti = (t, mano) => {
    if (!t) return;
    if (o.id) return correggi(o.id, t, mano);
    const e = { id: uid(), type: o.type, text: t, status: 'open', prio: !!o.prio, created: Date.now() }; if (o.at) e.at = o.at; if (mano) e.hand = true;
    list(o.day).push(e); save();
    if (o.at) toGoogle(e, o.day);
  };
  const commit = zitto => {
    if (done) return; done = true;
    document.removeEventListener('touchstart', fuori); document.removeEventListener('mousedown', fuori);
    metti(inp.value.trim(), !!o.mano);
    if (!zitto) return render();
    // si sta aprendo un'altra riga: questa torna com'era, con quello che c'era scritto
    host.classList.remove('editing'); host.innerHTML = !o.id && inp.value.trim() ? `<span class="hw">${esc(inp.value.trim())}</span>` : prima;
  };
  const fuori = ev => { if (!document.body.contains(f)) return commit(true); if (ev.target.closest && ev.target.closest('[data-act="lineadd"],[data-act="hradd"]')) return; if (!f.contains(ev.target) && document.activeElement !== inp) setTimeout(() => commit(), 350); };
  f.chiudi = commit;
  document.addEventListener('touchstart', fuori); document.addEventListener('mousedown', fuori);
  f.addEventListener('submit', ev => { ev.preventDefault(); commit(); });
  inp.addEventListener('focus', () => f.classList.add('scrive'));
  inp.addEventListener('blur', () => setTimeout(() => { if (!host.contains(document.activeElement)) commit(); }, 250));
  f.querySelector('.lkey').addEventListener('click', () => { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); });
  const del = f.querySelector('.ldel');
  if (del) { del.addEventListener('mousedown', ev => ev.preventDefault()); del.addEventListener('click', async () => {
    if (done) return; done = true;
    document.removeEventListener('touchstart', fuori); document.removeEventListener('mousedown', fuori);
    if (await askYes('Eliminare «' + (o.testo || '') + '»?')) elimina(o.id);
    render();
  }); }
  f.querySelector('.lpen').addEventListener('mousedown', ev => ev.preventDefault());
  f.querySelector('.lpen').addEventListener('click', () => {
    if (done || !API.scrivi) return;
    done = true; document.removeEventListener('touchstart', fuori); document.removeEventListener('mousedown', fuori);
    API.scrivi({ titolo: o.ph.replace('…', ''), testo: inp.value, day: fromDk(o.day), tipo: o.type, fine: (t, mano) => { metti(t, mano || !!o.mano); render(); }, annulla: () => { metti(inp.value.trim(), !!o.mano); render(); } });
  });
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act="lineadd"],[data-act="hradd"]'); if (!b || e.target.closest('.linein')) return;
  if (b.dataset.act === 'hradd') {
    if (e.target.closest('.entry')) return; // tocco su un impegno già scritto
    const h = String(b.dataset.h).padStart(2, '0'), host = b.querySelector('.hrl');
    const slot = document.createElement('span'); slot.className = 'hlnew'; host.appendChild(slot);
    return lineEditor(slot, { day: b.dataset.day, type: 'event', at: h + ':00', ph: `Alle ${h}:00…` });
  }
  const k = LINEK[b.dataset.k] || LINEK.task;
  lineEditor(b, { day: b.dataset.day, type: k[0], prio: k[1], ph: k[2] });
});

document.addEventListener('click', async e => {
  const b = e.target.closest('[data-act]'); if (!b || b.tagName === 'INPUT') return;
  const act = b.dataset.act;
  const li = b.closest('.entry');
  const acts = b.closest('.acts');
  if (b.tagName === 'A') e.preventDefault();

  switch (act) {
    case 'prev': case 'next': {
      const dir = act === 'next' ? 1 : -1;
      cursor = view === 'day' ? addDays(cursor, dir) : view === 'week' ? addDays(cursor, 7 * dir) : addMonths(cursor, dir * (view === 'future' ? 6 : 1));
      if (view !== 'day' && view !== 'week') cursor = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
      return render();
    }
    case 'now': cursor = today(); return render();
    case 'goprint': return setView('print');
    case 'unlock': return unlock();
    case 'addcode': { (S.settings.codes = S.settings.codes || []).push({ code: b.dataset.c || '', from: '', to: '' }); save(); return render(); }
    case 'delcode': { S.settings.codes.splice(+b.dataset.i, 1); save(); evCache.clear(); return render(); }
    case 'goday': return setView('day', fromDk(b.dataset.day));
    case 'goview': e.preventDefault(); setView(b.dataset.view); break;
    case 'gomonth': return setView('month', fromDk(b.dataset.month));
    case 'star': b.classList.toggle('on'); return;
    case 'signin': { const acc = accounts.find(x => x.id === b.dataset.acc) || accounts.find(x => !tokOf(x)) || accounts[0]; await signIn(true, acc); return render(); }
    case 'addacc': { await addAccount(); return render(); }
    case 'signout': { const acc = accounts.find(x => x.id === b.dataset.acc) || accounts[0]; if (!(await askYes('Scollegare ' + (acc.email || 'questo account') + '?'))) return; removeAccount(acc.id); return render(); }
    case 'retry': evCache.clear(); return render();
    case 'savegsec': { const v = $('#gsec').value.trim(); if (!v) return flash('Incolla prima il client secret.'); gsec = v; try { localStorage.setItem('bujo.gsec', v); } catch {} flash('Salvato. Ora accedi un\'ultima volta con ogni account.', 6000); return render(); }
    case 'delgsec': { gsec = ''; rts = {}; try { localStorage.removeItem('bujo.gsec'); } catch {} saveRts(); return render(); }
    case 'savecid':
      S.settings.clientId = $('#cid').value.trim(); save(); Object.keys(toks).forEach(k => delete toks[k]); saveToks(); calList = null; evCache.clear();
      flash(S.settings.clientId ? 'ID salvato. Ora accedi con Google.' : 'Modalità demo attiva.'); return render();
    case 'export': {
      const blob = new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `bullet-journal-${dk(today())}.json`; a.click();
      return;
    }
    case 'migrateAll': {
      const k = dk(today());
      openTasksBefore(k).forEach(({ e: x }) => migrate(x.id, k));
      flash('Attività migrate a oggi.'); return render();
    }
    case 'mood': S.mood[b.dataset.day] = S.mood[b.dataset.day] === +b.dataset.v ? undefined : +b.dataset.v; save(); return render();
    case 'habit': {
      const k = b.dataset.day, arr = S.habitLog[k] = S.habitLog[k] || [];
      const i = arr.indexOf(b.dataset.id); i >= 0 ? arr.splice(i, 1) : arr.push(b.dataset.id); save();
      b.classList.toggle('on'); return;
    }
    case 'delhabit':
      if (await askYes('Eliminare questa abitudine?')) { S.habits = S.habits.filter(h => h.id !== b.dataset.id); save(); render(); }
      return;
    case 'toggle': {
      const f = findEntry(li.dataset.id); if (!f) return;
      if (f.e.status === 'migrated' || f.e.status === 'scheduled') return flash('Voce già spostata: la trovi ' + (f.e.status === 'scheduled' ? 'nel log futuro.' : 'nel giorno di destinazione.'));
      f.e.status = f.e.status === 'open' ? 'done' : 'open'; save(); return render();
    }
    case 'menu': return entryMenu(li.dataset.id);
    case 'evtoggle': {
      const k = li.dataset.ev + '|' + li.dataset.day;
      S.eventMarks[k] = S.eventMarks[k] === 'done' ? undefined : 'done';
      if (!S.eventMarks[k]) delete S.eventMarks[k]; save(); return render();
    }
    case 'evmenu': return eventMenu(li.dataset.ev, li.dataset.day);
  }

  if (acts && acts.dataset.id) {
    const f = findEntry(acts.dataset.id); if (!f) return closeSheet();
    const x = f.e;
    if (act === 'm-edit' || act === 'm-del') closeSheet();
    if (act === 'm-toggle') x.status = x.status === 'done' ? 'open' : 'done';
    else if (act === 'm-prio') x.prio = !x.prio;
    else if (act === 'm-tomorrow') migrate(x.id, f.key.length === 10 ? dk(addDays(fromDk(f.key), 1)) : dk(today()));
    else if (act === 'm-date') { const v = $('#mDate').value; if (!v) return; migrate(x.id, v); }
    else if (act === 'm-future') { const v = $('#mMonth').value; if (!v) return; migrate(x.id, v, 'scheduled'); }
    else if (act === 'm-edit') { const t = await askText('Modifica', x.text); if (t && t.trim()) correggi(x.id, t.trim(), askText.hand); }
    else if (act === 'm-cancel') x.status = x.status === 'cancelled' ? 'open' : 'cancelled';
    else if (act === 'm-del') { if (!(await askYes('Eliminare questa voce?'))) return; elimina(x.id); }
    save(); closeSheet(); return render();
  }
  if (acts && acts.dataset.ev) {
    const ev = shownEvents[acts.dataset.ev], day = acts.dataset.day, k = acts.dataset.ev + '|' + day;
    closeSheet();
    if (act === 'e-task') { const t = await askText('Nuova attività', 'Preparare: ' + ev.title); if (t) addEntry(day, 'task', t); }
    else if (act === 'e-note') { const t = await askText('Nota su ' + ev.title); if (t) addEntry(day, 'note', ev.title + ': ' + t); }
    else if (act === 'e-cancel') { if (S.eventMarks[k] === 'cancelled') delete S.eventMarks[k]; else S.eventMarks[k] = 'cancelled'; save(); }
    else if (act === 'e-edit' || act === 'e-del') {
      const id = String(ev.id), del = act === 'e-del';
      const t = del ? null : await askText('Correggi', ev.title);
      if (del ? !(await askYes(`Eliminare «${ev.title}» anche da Google Calendar?`)) : !t || t === ev.title) return;
      await rinnova();
      const acc = accounts.find(x => x.id === ev.acc);
      const ok = acc && tokOf(acc) && await gcalTocca(id, del ? 'DELETE' : 'PATCH', del ? null : { summary: t }, acc, ev.calId);
      evCache.clear();
      flash(ok ? (del ? 'Eliminato anche da Google Calendar.' : 'Corretto anche in Google Calendar.') : 'Google non ha accettato la modifica: ricollega l\'account con ⟳ e riprova.', 5000);
    }
    else if (act === 'e-open') { window.open(ev.link, '_blank'); }
    closeSheet(); return render();
  }
});

// ---------- API per i moduli (es. Beauty) ----------
const API = window.BUJO = {
  pushPending: () => pushPending(),
  // compleanni dal calendario "Compleanni" di Google (quelli dei Contatti Google)
  gBirthdays: async () => {
    const out = [], seen = new Set(), list = await getCalendars().catch(() => []);
    const cals = list.filter(c => /#contacts@|#birthdays?@|addressbook/i.test(c.id) || /compleann|birthday/i.test(c.name || ''));
    if (!cals.length) accounts.filter(a => tokOf(a)).forEach(acc => cals.push({ id: 'addressbook#contacts@group.v.calendar.google.com', acc }));
    const t0 = new Date(), t1 = new Date(t0.getTime() + 366 * 864e5);
    for (const c of cals) {
      let pageToken;
      try { do {
        const r = await gapiAs(c.acc, 'calendars/' + encodeURIComponent(c.id) + '/events', Object.assign({ timeMin: t0.toISOString(), timeMax: t1.toISOString(), singleEvents: 'true', maxResults: '2500' }, pageToken ? { pageToken } : {}));
        (r.items || []).forEach(e => {
          const d = (e.start && (e.start.date || e.start.dateTime) || '').slice(0, 10); if (!d) return;
          const n = String(e.summary || '').replace(/^(buon\s+)?compleanno\s+(di|del|della|dello)\s+/i, '').replace(/[’']s birthday$/i, '').replace(/\s*[-–]\s*compleanno$/i, '').trim();
          if (!n || seen.has(n + d.slice(5))) return; seen.add(n + d.slice(5));
          const by = e.birthdayProperties && e.birthdayProperties.contact ? '' : '';
          out.push({ nome: n, comp: d.slice(5), anno: by });
        });
        pageToken = r.nextPageToken;
      } while (pageToken); } catch {}
    }
    return out;
  },
  state: () => S, save, render: () => render(), flash, sheet, closeSheet, askText, askYes, esc, uid,
  dk, mk, fromDk, addDays, addMonths, today, fmt, sameDay, startOfWeek, setView,
  views: {}, dayExtras: [], dayTop: [], dayBody: [], gcalInsert, inturnoDay, calSaved: () => (S.calCache && S.calCache.agg) || '', isDemo, fetchEvents, byDay
};

// ---------- avvio ----------
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
if (isDemo()) flash('Modalità demo: eventi di esempio. Collega Google Calendar da ⚙︎.', 5000);
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => render()); else render();
// prova a ricollegarsi a Google in silenzio (se hai già dato il consenso)
// niente ricollegamento automatico: Safari lo bloccherebbe come finestra a comparsa.
// Il collegamento parte solo quando tocchi Accedi o ⟳.
// tornando sull'app dopo un po', ricarica gli eventi
document.addEventListener('visibilitychange', () => { if (!document.hidden) { evCache.clear(); const a = document.activeElement; if (view !== 'settings' && !(a && /^(INPUT|TEXTAREA)$/.test(a.tagName))) render(); } });
(API.afterRender = API.afterRender || []).push(() => { setTimeout(() => document.querySelectorAll('#page textarea').forEach(growTa), 0); });
})();

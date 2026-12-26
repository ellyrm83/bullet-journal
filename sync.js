/* Sincronizzazione con il repository privato GitHub "bullet-dati".
   - Tutti i dispositivi (iPhone, iPad, Mac) condividono una copia dei dati (stato.json):
     ognuno la scarica, la unisce con le proprie modifiche e la rimette su GitHub.
   - Claude scrive gli aggiornamenti in da-claude.json; il telefono li applica una volta sola.
   La chiave d'accesso resta solo su questo telefono (localStorage "bujo.gh"), mai nei dati sincronizzati. */
(() => {
'use strict';
const A = window.BUJO;
const KEY = 'bujo.gh';
const cfg = () => { try { return Object.assign({ repo: 'ellyrm83/bullet-dati', token: '' }, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { return { repo: 'ellyrm83/bullet-dati', token: '' }; } };
const setCfg = c => { try { localStorage.setItem(KEY, JSON.stringify(c)); } catch {} };
const enc = s => { const b = new TextEncoder().encode(s); let x = ''; for (let i = 0; i < b.length; i += 0x8000) x += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(x); };
const dec = b64 => new TextDecoder().decode(Uint8Array.from(atob(String(b64).replace(/\s/g, '')), c => c.charCodeAt(0)));
// chiave ricevuta con il link "Collega un altro dispositivo" (…#t=github_pat_…)
(() => {
  const m = /[#&]t=([^&]+)/.exec(location.hash || '');
  if (!m) return;
  const tok = decodeURIComponent(m[1]);
  if (/^(github_pat_|ghp_)/.test(tok)) setCfg({ repo: cfg().repo, token: tok });
  try { history.replaceState(null, '', location.pathname); } catch { location.hash = ''; }
})();
// la chiave GitHub vale come accesso al journal (serve sui dispositivi dove Google non si può usare)
function unlockByKey() {
  try {
    if (localStorage.getItem('bujo.unlock')) { const u = JSON.parse(localStorage.getItem('bujo.unlock')); if (u && Date.now() - u.t < 25 * 864e5) return false; }
    const al = ((window.BUJO_CONFIG || {}).allowed || []);
    localStorage.setItem('bujo.unlock', JSON.stringify({ email: al[0] || '', t: Date.now() }));
    return true;
  } catch { return false; }
}
let status = { last: '', msg: '', busy: false };
try { status.last = localStorage.getItem('bujo.gh.last') || ''; } catch {}

async function gh(path, opts = {}) {
  const c = cfg(); if (!c.token) throw new Error('nokey');
  const r = await fetch(`https://api.github.com/repos/${c.repo}/contents/${path}`, Object.assign({}, opts, {
    headers: Object.assign({ Authorization: 'Bearer ' + c.token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }, opts.headers || {}),
    cache: 'no-store'
  }));
  if (r.status === 404) return null;
  if (r.status === 401 || r.status === 403) throw new Error('auth');
  if (!r.ok) throw new Error('GitHub ' + r.status);
  return r.json();
}
// ---------- copia sincronizzata: tutto lo stato tranne ciò che riguarda solo questo dispositivo ----------
const PH = '(foto sul dispositivo)';
const LOCAL_SETTINGS = ['clientId', 'accounts', 'calendars'];
const isPh = v => v === PH || v === '(foto sul telefono)';
// le foto restano sul dispositivo dove sono state fatte: nella copia diventano un segnaposto
function stripPhotos(v, key) {
  if (key === 'photo' && v !== undefined && v !== null) return PH; // le foto non viaggiano mai tra i dispositivi
  if (typeof v === 'string') return v.startsWith('data:') || isPh(v) ? PH : v;
  if (Array.isArray(v)) return v.map(x => stripPhotos(x));
  if (v && typeof v === 'object') { const o = {}; for (const k in v) o[k] = stripPhotos(v[k], k); return o; }
  return v;
}
function clean(d) {
  const c = stripPhotos(JSON.parse(JSON.stringify(d || {})));
  if (c.settings) LOCAL_SETTINGS.forEach(k => delete c.settings[k]);
  return c;
}
const syncView = clean;
function snapshot(dati) { return { salvato: new Date().toISOString(), app: 'bullet-journal', dati }; }

// ---------- unione a tre vie (base = ultima copia sincronizzata da questo dispositivo) ----------
const same = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);
const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
const idList = v => Array.isArray(v) && v.length > 0 && v.every(x => isObj(x) && x.id != null);
function merge(base, loc, rem, key) {
  if (same(loc, rem)) return loc;
  if (same(base, loc)) return rem;      // cambiato solo altrove
  if (same(base, rem)) return loc;      // cambiato solo qui
  // cambiato da entrambe le parti
  if (key === 'syncApplied' && Array.isArray(loc) && Array.isArray(rem)) return Array.from(new Set(rem.concat(loc))).slice(-300);
  if (isObj(loc) && isObj(rem)) {
    const b = isObj(base) ? base : {}, out = {};
    new Set(Object.keys(loc).concat(Object.keys(rem))).forEach(k => {
      const v = merge(b[k], loc[k], rem[k], k);
      if (v !== undefined) out[k] = v;
    });
    return out;
  }
  const la = Array.isArray(loc) ? loc : [], ra = Array.isArray(rem) ? rem : [];
  const idOrEmpty = v => v === undefined || (Array.isArray(v) && (!v.length || idList(v)));
  if (idOrEmpty(loc) && idOrEmpty(rem) && (la.length || ra.length)) {
    const bm = new Map((Array.isArray(base) ? base : []).filter(isObj).map(x => [String(x.id), x]));
    const lm = new Map(la.map(x => [String(x.id), x])), rm = new Map(ra.map(x => [String(x.id), x]));
    const order = la.map(x => String(x.id)); ra.forEach(x => { const id = String(x.id); if (!lm.has(id)) order.push(id); });
    const out = [];
    order.forEach(id => { const v = merge(bm.get(id), lm.get(id), rm.get(id)); if (v !== undefined) out.push(v); });
    return out;
  }
  return loc === undefined ? rem : loc; // stesso dato cambiato in due posti: vince questo dispositivo
}
// rimette le foto vere di questo dispositivo dove la copia ha il segnaposto
function restore(res, loc) {
  if (isPh(res)) return typeof loc === 'string' && !isPh(loc) ? loc : '';
  if (Array.isArray(res)) {
    const lm = Array.isArray(loc) && idList(loc) ? new Map(loc.map(x => [String(x.id), x])) : null;
    return res.map((x, i) => restore(x, lm && isObj(x) && x.id != null ? lm.get(String(x.id)) : (Array.isArray(loc) ? loc[i] : undefined)));
  }
  if (isObj(res)) { const o = {}; for (const k in res) o[k] = restore(res[k], isObj(loc) ? loc[k] : undefined); return o; }
  return res;
}
const BASEKEY = 'bujo.base';
const getBase = () => { try { return JSON.parse(localStorage.getItem(BASEKEY) || 'null'); } catch { return null; } };
const setBase = v => { try { localStorage.setItem(BASEKEY, JSON.stringify(v)); } catch {} };

async function pullTurni() {
  const f = await gh('turni.json'); if (!f) return false;
  try { const d = JSON.parse(dec(f.content)); if (!d.giorni) return false; const S = A.state(), t = S.trainer = S.trainer || {};
    if (t.turni && t.turni.agg === d.agg) return false; t.turni = d; A.save(); return true; } catch { return false; }
}
// voci scritte a mano su un vecchio iPad con la versione precedente (bullet-dati/da-ipad.json)
async function pullIpad() {
  const f = await gh('da-ipad.json'); if (!f) return 0;
  let list = []; try { list = JSON.parse(dec(f.content)); } catch { return 0; }
  if (!Array.isArray(list)) return 0;
  const S = A.state(); S.syncApplied = S.syncApplied || []; S.logs = S.logs || {};
  let n = 0;
  for (const v of list) {
    if (!v || !v.id || !v.giorno || S.syncApplied.includes(v.id)) continue;
    const l = S.logs[v.giorno] = S.logs[v.giorno] || [];
    if (!l.some(x => x.id === v.id)) l.push({ id: v.id, type: ['task', 'note', 'event'].includes(v.tipo) ? v.tipo : 'note', text: String(v.testo || ''), status: 'open', prio: false, created: Date.now() });
    S.syncApplied.push(v.id); n++;
  }
  if (n) { S.syncApplied = S.syncApplied.slice(-300); origSave(); }
  return n;
}
async function pullClaude() {
  const f = await gh('da-claude.json'); if (!f) return 0;
  let list = []; try { list = JSON.parse(dec(f.content)); } catch { return 0; }
  if (!Array.isArray(list)) list = [list];
  const S = A.state(); S.syncApplied = S.syncApplied || [];
  let n = 0;
  for (const u of list) {
    if (!u || !u.id || S.syncApplied.includes(u.id)) continue;
    try { if (A.trApplyObj) A.trApplyObj(u.dati || {}); S.syncApplied.push(u.id); n++; } catch (e) { console.warn('aggiornamento non applicato', u.id, e); }
  }
  if (n) { S.syncApplied = S.syncApplied.slice(-300); origSave(); }
  return n;
}
// scarica la copia comune, la unisce con quella di questo dispositivo e la rimette su GitHub
async function exchange() {
  const S = A.state();
  const f = await gh('stato.json');
  let remote = null;
  if (f) {
    let txt = '';
    if (f.content) txt = dec(f.content);
    else { // file oltre 1 MB: GitHub non lo manda dentro la risposta, lo scarico a parte
      const c = cfg(), r = await fetch(`https://api.github.com/repos/${c.repo}/contents/stato.json`, { headers: { Authorization: 'Bearer ' + c.token, Accept: 'application/vnd.github.raw', 'X-GitHub-Api-Version': '2022-11-28' }, cache: 'no-store' });
      if (r.ok) txt = await r.text();
    }
    try { remote = JSON.parse(txt).dati || null; } catch { remote = null; }
  }
  const loc = syncView(S), base = getBase() || {};
  const merged = remote ? merge(base, loc, clean(remote)) : loc;
  const changedHere = !same(merged, loc);
  if (changedHere) {
    const full = restore(merged, S);
    const keep = {}; if (S.settings) LOCAL_SETTINGS.forEach(k => { if (S.settings[k] !== undefined) keep[k] = S.settings[k]; });
    Object.keys(S).forEach(k => { if (!(k in full)) delete S[k]; });
    Object.assign(S, full);
    S.settings = Object.assign({}, S.settings || {}, keep);
    origSave();
  }
  if (!remote || !same(merged, remote)) {
    const body = { message: 'Bullet: dati del ' + new Date().toLocaleString('it-IT'), content: enc(JSON.stringify(snapshot(merged), null, 1)) };
    if (f && f.sha) body.sha = f.sha;
    await gh('stato.json', { method: 'PUT', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } });
  }
  setBase(merged);
  return changedHere;
}
async function sync(manual) {
  if (!cfg().token || status.busy) return;
  status.busy = true;
  try {
    const nt = await pullTurni().catch(() => false);
    const n = (await pullClaude()) + (await pullIpad().catch(() => 0));
    let changed = false;
    try { changed = await exchange(); }
    catch (e) { if (/409|422/.test(e.message)) changed = await exchange(); else throw e; } // file cambiato nel frattempo da un altro dispositivo: riprovo
    if (unlockByKey()) changed = true;
    status.last = new Date().toISOString(); status.msg = n ? `${n} aggiornament${n === 1 ? 'o' : 'i'} da Claude applicat${n === 1 ? 'o' : 'i'}` : 'Tutto sincronizzato';
    try { localStorage.setItem('bujo.gh.last', status.last); } catch {}
    if (n || nt || changed || manual) { if (n || manual) A.flash(n ? `Claude ha aggiornato il Bullet (${n}) ♡` : 'Sincronizzato ♡'); renderWhenFree(); if (A.pushPending) A.pushPending(); }
  } catch (e) {
    status.msg = e.message === 'auth' ? 'La chiave non funziona: controlla che sia giusta e con Contents "Read and write".' : e.message === 'nokey' ? '' : 'Non riesco a collegarmi: ' + e.message;
    if (manual) A.flash(status.msg, 6000);
  } finally { status.busy = false; }
}
// salvataggi: dopo ogni modifica (con un attimo di pausa), all'apertura e quando chiudi l'app
let t = null;
const later = (ms = 8000) => { clearTimeout(t); t = setTimeout(() => sync(false), ms); };
const origSave = A.save;
A.save = (...a) => { const r = origSave.apply(null, a); later(); return r; };
document.addEventListener('visibilitychange', () => { if (document.hidden) { clearTimeout(t); sync(false); } else later(800); });
// mentre l'app è aperta controllo ogni tanto se è cambiato qualcosa su un altro dispositivo
// non ridisegno la pagina mentre stai scrivendo: aspetto che tu abbia finito
function renderWhenFree() {
  if (document.querySelector('.linein') || document.getElementById('scrivi')) { setTimeout(renderWhenFree, 3000); return; }
  const a = document.activeElement;
  if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) { a.addEventListener('blur', () => setTimeout(renderWhenFree, 300), { once: true }); return; }
  A.render();
}
setInterval(() => { if (!document.hidden) sync(false); }, 90000);
setTimeout(() => sync(false), 1200);

// ---------- riquadro nelle Impostazioni ----------
A.syncCard = () => {
  const c = cfg(), esc = A.esc, last = status.last ? new Date(status.last).toLocaleString('it-IT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
  return `<div class="card bform"><h2>Dispositivi e sincronizzazione</h2>
    ${c.token ? `<p class="muted">Collegato a <b>${esc(c.repo)}</b>${last ? ` · ultima sincronizzazione ${esc(last)}` : ''}${status.msg ? `<br>${esc(status.msg)}` : ''}</p>
      <div class="tdaynav"><button class="btn" data-sy="now">Sincronizza ora</button><button class="btn ghost" data-sy="off">Scollega</button></div>
      <p class="muted">Per usare il journal anche su iPad, Mac o un altro iPhone: manda il link con AirDrop e aprilo lì. I dati restano uguali su tutti i dispositivi.</p>
      <button class="btn ghost" data-sy="ipad">Collega un altro dispositivo</button>`
    : `<p class="muted">Incolla la chiave di GitHub (inizia con <b>github_pat_</b>). Resta solo su questo dispositivo.</p>
      <label>Chiave<input type="password" id="syTok" autocomplete="off" placeholder="github_pat_…"></label>
      <label>Repository<input id="syRepo" value="${esc(c.repo)}"></label>
      <button class="btn" data-sy="save">Collega</button>`}
    <p class="muted">Tutti i tuoi dispositivi vedono gli stessi dati. Così anche Claude può scrivere nel Bullet quello che gli racconti e leggere diario e progressi, e hai il backup automatico.</p></div>`;
};
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-sy]'); if (!b) return;
  const k = b.dataset.sy;
  if (k === 'save') {
    const tok = (document.getElementById('syTok').value || '').trim(), repo = (document.getElementById('syRepo').value || '').trim() || 'ellyrm83/bullet-dati';
    if (!/^(github_pat_|ghp_)/.test(tok)) return A.flash('La chiave deve iniziare con github_pat_');
    setCfg({ repo, token: tok }); A.flash('Collegamento in corso…'); await sync(true); return A.render();
  }
  if (k === 'now') return sync(true);
  if (k === 'ipad') {
    // link all'app con la chiave dentro: va aperto solo sui propri dispositivi
    const home = location.href.split('#')[0].split('?')[0].replace(/ipad\/(index\.html)?$/, '').replace(/index\.html$/, '');
    const url = home + '#t=' + encodeURIComponent(cfg().token);
    if (navigator.share) { try { await navigator.share({ title: 'Il mio Bullet Journal', url }); } catch {} return; }
    try { await navigator.clipboard.writeText(url); A.flash('Link copiato: aprilo in Safari sull\'altro dispositivo.', 6000); } catch { A.flash('Non riesco a copiare il link.'); }
    return;
  }
  if (k === 'off') { if (!(await A.askYes('Scollegare la sincronizzazione? I dati restano sul telefono e su GitHub.'))) return; setCfg({ repo: cfg().repo, token: '' }); status.msg = ''; return A.render(); }
});
A.syncNow = () => sync(true);
})();

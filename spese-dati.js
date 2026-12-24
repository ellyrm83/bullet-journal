/* Archivio delle spese, condiviso tra il Bullet Journal (scheda in Oggi) e l'app "Quanto resta" (cartella spese/).
   - Copia locale in localStorage "bujo.spese"; copia comune nel repository privato, file spese.json.
   - Usa la stessa chiave GitHub del journal ("bujo.gh"). Senza chiave funziona solo su questo dispositivo.
   - Ogni voce ha l'ora dell'ultima modifica (u): tra due dispositivi vince la più recente, voce per voce.
   Qui dentro c'è solo codice: importi e nomi non vanno mai scritti in questo repository. */
(() => {
'use strict';
const KEY = 'bujo.spese', FILE = 'spese.json';
const cfg = () => { try { return Object.assign({ repo: 'ellyrm83/bullet-dati', token: '' }, JSON.parse(localStorage.getItem('bujo.gh') || '{}')); } catch (e) { return { repo: 'ellyrm83/bullet-dati', token: '' }; } };
const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } };
const write = v => { localStorage.setItem(KEY, JSON.stringify(v)); };
const enc = s => { const b = new TextEncoder().encode(s); let x = ''; for (let i = 0; i < b.length; i += 0x2000) x += String.fromCharCode.apply(null, b.subarray(i, i + 0x2000)); return btoa(x); };
const dec = s => decodeURIComponent(escape(atob(String(s).replace(/\s/g, ''))));
const subs = [];
let busy = false, again = false, timer = null, state = '';
const tell = () => subs.forEach(f => { try { f(); } catch (e) { console.error(e); } });

function all() { const v = read(), o = {}; Object.keys(v).forEach(k => { if (v[k] && v[k].d) o[k] = v[k].d; }); return o; }
function put(id, d) { const v = read(); v[id] = { u: Date.now(), d }; write(v); tell(); later(); }
function del(id) { const v = read(); v[id] = { u: Date.now(), d: null }; write(v); tell(); later(); }
function merge(a, b) {
  const o = {}, old = Date.now() - 180 * 864e5;
  Object.keys(Object.assign({}, a, b)).forEach(k => {
    const x = a[k], y = b[k], w = !x ? y : !y ? x : (y.u > x.u ? y : x);
    if (w && (w.d || w.u > old)) o[k] = w;
  });
  return o;
}
const sig = v => JSON.stringify(Object.keys(v).sort().map(k => [k, v[k].u]));
async function gh(opts) {
  const c = cfg();
  const r = await fetch(`https://api.github.com/repos/${c.repo}/contents/${FILE}`, Object.assign({ cache: 'no-store' }, opts || {}, { headers: { Authorization: 'Bearer ' + c.token, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' } }));
  if (r.status === 404 && !opts) return null;
  if (r.status === 401 || r.status === 403 || r.status === 404) throw new Error('auth');
  if (!r.ok) throw new Error('GitHub ' + r.status);
  return r.json();
}
async function exchange() {
  const f = await gh();
  // se la copia comune non si legge mi fermo: non va mai sovrascritta alla cieca
  const rem = f ? JSON.parse(dec(f.content)).voci || {} : {};
  const here = read(), m = merge(here, rem);
  if (sig(m) !== sig(here)) { write(m); tell(); }
  if (sig(m) !== sig(rem)) {
    const body = { message: 'Spese: aggiornamento', content: enc(JSON.stringify({ salvato: new Date().toISOString(), voci: m }, null, 1)) };
    if (f) body.sha = f.sha;
    await gh({ method: 'PUT', body: JSON.stringify(body) });
  }
}
async function sync() {
  if (!cfg().token) { state = 'nokey'; tell(); return; }
  if (busy) { again = true; return; }
  busy = true;
  try {
    try { await exchange(); } catch (e) { if (/409|422/.test(e.message)) await exchange(); else throw e; }
    state = 'ok';
  } catch (e) { state = e.message === 'auth' ? 'auth' : 'rete'; }
  busy = false; tell();
  if (again) { again = false; later(); }
}
function later() { clearTimeout(timer); timer = setTimeout(sync, 2500); }
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (timer) sync(); } else later(); });

window.SPESE = {
  all, put, del, sync, state: () => state, onChange: f => { subs.push(f); },
  setKey: t => { try { localStorage.setItem('bujo.gh', JSON.stringify(Object.assign(cfg(), { token: t }))); } catch (e) {} return sync(); }
};
setTimeout(sync, 400);
})();

/* Sincronizzazione con il repository privato GitHub "bullet-dati".
   - Il telefono salva lì una copia dei dati (stato.json): backup e lettura da parte di Claude.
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
// dati da salvare: tutto lo stato del journal, senza impostazioni tecniche e senza foto pesanti
function snapshot() {
  const S = A.state();
  const copy = JSON.parse(JSON.stringify(S));
  if (copy.settings) { delete copy.settings.clientId; delete copy.settings.accounts; }
  if (copy.beauty) { (copy.beauty.products || []).forEach(p => { if (p.photo) p.photo = '(foto sul telefono)'; }); if (copy.beauty.skin) Object.values(copy.beauty.skin).forEach(s => { if (s && s.photo) s.photo = '(foto sul telefono)'; }); }
  return { salvato: new Date().toISOString(), app: 'bullet-journal', dati: copy };
}
async function pullTurni() {
  const f = await gh('turni.json'); if (!f) return false;
  try { const d = JSON.parse(dec(f.content)); if (!d.giorni) return false; const S = A.state(), t = S.trainer = S.trainer || {};
    if (t.turni && t.turni.agg === d.agg) return false; t.turni = d; A.save(); return true; } catch { return false; }
}
// voci scritte a mano sull'iPad (bullet-dati/da-ipad.json): le aggiungo al journal una volta sola
async function pullIpad() {
  if (window.BUJO_IPAD) return 0;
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
  if (n) { S.syncApplied = S.syncApplied.slice(-300); A.save(); }
  return n;
}
async function pull() {
  const nt = await pullTurni().catch(() => false);
  const ni = await pullIpad().catch(() => 0);
  const f = await gh('da-claude.json'); if (!f) return (nt ? 1 : 0) + ni;
  let list = []; try { list = JSON.parse(dec(f.content)); } catch { return 0; }
  if (!Array.isArray(list)) list = [list];
  const S = A.state(); S.syncApplied = S.syncApplied || [];
  let n = 0;
  for (const u of list) {
    if (!u || !u.id || S.syncApplied.includes(u.id)) continue;
    try { if (A.trApplyObj) A.trApplyObj(u.dati || {}); S.syncApplied.push(u.id); n++; } catch (e) { console.warn('aggiornamento non applicato', u.id, e); }
  }
  if (n) { S.syncApplied = S.syncApplied.slice(-300); A.save(); }
  return n + (nt ? 1 : 0) + ni;
}
async function push() {
  const old = await gh('stato.json');
  const body = { message: 'Bullet: dati del ' + new Date().toLocaleString('it-IT'), content: enc(JSON.stringify(snapshot(), null, 1)) };
  if (old && old.sha) body.sha = old.sha;
  await gh('stato.json', { method: 'PUT', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } });
}
async function sync(manual) {
  if (!cfg().token || status.busy) return;
  status.busy = true;
  try {
    const n = await pull();
    // sull'iPad (versione di sola consultazione) non salvo: i dati veri sono quelli del telefono
    if (!window.BUJO_IPAD) await push();
    status.last = new Date().toISOString(); status.msg = n ? `${n} aggiornament${n === 1 ? 'o' : 'i'} da Claude applicat${n === 1 ? 'o' : 'i'}` : 'Tutto sincronizzato';
    try { localStorage.setItem('bujo.gh.last', status.last); } catch {}
    if (n || manual) { A.flash(n ? `Claude ha aggiornato il Bullet (${n}) ♡` : 'Sincronizzato ♡'); A.render(); }
  } catch (e) {
    status.msg = e.message === 'auth' ? 'La chiave non funziona: controlla che sia giusta e con Contents "Read and write".' : e.message === 'nokey' ? '' : 'Non riesco a collegarmi: ' + e.message;
    if (manual) A.flash(status.msg, 6000);
  } finally { status.busy = false; }
}
// salvataggi: dopo ogni modifica (con un attimo di pausa), all'apertura e quando chiudi l'app
let t = null;
const later = () => { clearTimeout(t); t = setTimeout(() => sync(false), 8000); };
const origSave = A.save;
A.save = (...a) => { const r = origSave.apply(null, a); later(); return r; };
document.addEventListener('visibilitychange', () => { if (document.hidden) { clearTimeout(t); sync(false); } else later(); });
setTimeout(() => sync(false), 1500);

// ---------- riquadro nelle Impostazioni di Beauty & Fit ----------
A.syncCard = () => {
  const c = cfg(), esc = A.esc, last = status.last ? new Date(status.last).toLocaleString('it-IT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
  return `<div class="bcard bform"><h2>Sincronizzazione con Claude</h2>
    ${c.token ? `<p class="muted">Collegato a <b>${esc(c.repo)}</b>${last ? ` · ultima sincronizzazione ${esc(last)}` : ''}${status.msg ? `<br>${esc(status.msg)}` : ''}</p>
      <div class="tdaynav"><button class="bbtn sm sage" data-sy="now">Sincronizza ora</button><button class="bbtn sm ghost" data-sy="off">Scollega</button></div>
      ${window.BUJO_IPAD ? '' : `<p class="muted">Vuoi consultare il journal sul vecchio iPad? Manda il link all'iPad con AirDrop e aprilo lì.</p>
      <button class="bbtn sm ghost" data-sy="ipad">Collega l'iPad</button>`}`
    : `<p class="muted">Incolla la chiave di GitHub (inizia con <b>github_pat_</b>). Resta solo su questo telefono.</p>
      <label>Chiave<input type="password" id="syTok" autocomplete="off" placeholder="github_pat_…"></label>
      <label>Repository<input id="syRepo" value="${esc(c.repo)}"></label>
      <button class="bbtn sage" data-sy="save">Collega</button>`}
    <p class="muted">Così Claude può scrivere nel Bullet quello che gli racconti e leggere diario e progressi. In più hai il backup automatico dei dati.</p></div>`;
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
    // link alla versione per iPad con la chiave dentro: va aperto solo sul proprio iPad
    const url = new URL('ipad/', location.href).href.split('#')[0] + '#t=' + encodeURIComponent(cfg().token);
    if (navigator.share) { try { await navigator.share({ title: 'Bullet Journal per iPad', url }); } catch {} return; }
    try { await navigator.clipboard.writeText(url); A.flash('Link copiato: incollalo in Safari sull\'iPad.', 6000); } catch { A.flash('Non riesco a copiare il link.'); }
    return;
  }
  if (k === 'off') { if (!(await A.askYes('Scollegare la sincronizzazione? I dati restano sul telefono e su GitHub.'))) return; setCfg({ repo: cfg().repo, token: '' }); status.msg = ''; return A.render(); }
});
A.syncNow = () => sync(true);
})();

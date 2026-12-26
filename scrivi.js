/* Tastiera o penna, in ogni casella di testo (tutti i dispositivi).
   Toccando una casella compaiono i simboli della tastiera e della penna. Con la penna si apre un foglio a righe:
   la scrittura viene riconosciuta e riscritta nella casella in corsivo o in stampatello minuscolo.
   Il riconoscimento usa il servizio di scrittura a mano di Google (i tratti vengono inviati a Google).
   Se il riconoscimento non funziona, il foglio si salva come immagine in bullet-dati/scritti/ e lo trascrive Claude.
   Nelle caselle di chiavi, codici ed email la penna non compare: i tratti andrebbero a Google. */
(() => {
'use strict';
const A = window.BUJO;
const REPO_DEF = 'ellyrm83/bullet-dati';
const gcfg = () => { try { return Object.assign({ repo: REPO_DEF }, JSON.parse(localStorage.getItem('bujo.gh') || '{}')); } catch (e) { return { repo: REPO_DEF }; } };
const b64 = s => btoa(unescape(encodeURIComponent(s)));

async function gh(path, opts = {}) {
  const c = gcfg(); if (!c.token) throw new Error('nokey');
  const r = await fetch(`https://api.github.com/repos/${c.repo || REPO_DEF}/contents/${path}`, Object.assign({}, opts, {
    headers: Object.assign({ Authorization: 'Bearer ' + c.token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }, opts.headers || {}),
    cache: 'no-store'
  }));
  if (r.status === 404) return null;
  if (r.status === 401 || r.status === 403) throw new Error('auth');
  if (!r.ok) throw new Error('GitHub ' + r.status);
  return r.json();
}
async function put(path, contentB64, sha, message) {
  const body = { message, content: contentB64 }; if (sha) body.sha = sha;
  return gh(path, { method: 'PUT', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } });
}
// ---------- riconoscimento della scrittura ----------
const HW_URLS = [
  'https://inputtools.google.com/request?ime=handwriting&app=mobilesearch&cs=1&oe=UTF-8',
  'https://www.google.com/inputtools/request?ime=handwriting&app=mobilesearch&cs=1&oe=UTF-8'
];
async function recognize(ink, w, h) {
  const body = JSON.stringify({ options: 'enable_pre_space', requests: [{ writing_guide: { writing_area_width: w, writing_area_height: h }, ink, language: 'it' }] });
  let lastErr;
  for (const url of HW_URLS) {
    for (const ct of ['text/plain;charset=UTF-8', 'application/json; charset=utf-8']) {
      try {
        const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': ct }, body });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const j = await r.json();
        if (j && j[0] === 'SUCCESS' && j[1] && j[1][0] && j[1][0][1]) return j[1][0][1];
        throw new Error('risposta vuota');
      } catch (e) { lastErr = e; }
    }
  }
  throw lastErr || new Error('riconoscimento non disponibile');
}

// chi scrive in maiuscolo ritrova il testo in minuscolo (sigle corte e codici come F24 restano come sono)
function minuscolo(t, inizio) {
  t = String(t || '').replace(/\s+/g, ' ').trim();
  const parole = t.split(' '), lett = p => p.replace(/[^A-Za-zÀ-ÖØ-öø-ÿ]/g, '');
  const maiusc = p => { const l = lett(p); return l.length > 0 && l === l.toUpperCase() && l !== l.toLowerCase(); };
  const codice = p => /\d/.test(p);
  const conta = parole.filter(p => lett(p) && !codice(p));
  const tutto = conta.length > 0 && conta.every(maiusc) && (conta.length > 1 || lett(conta[0]).length > 3);
  let r = parole.map(p => codice(p) ? p : tutto || (maiusc(p) && lett(p).length > 3) ? p.toLowerCase() : p).join(' ');
  if (inizio) r = r.charAt(0).toUpperCase() + r.slice(1);
  return r;
}

// ---------- carattere della scrittura a mano ----------
const PENNE = [['corsivo', 'Corsivo'], ['stampatello', 'Stampatello minuscolo']];
const penna = () => (A.state().settings || {}).penna === 'stampatello' ? 'stampatello' : 'corsivo';
function paintPenna() { const c = document.documentElement.classList; c.toggle('pen-stampatello', penna() === 'stampatello'); }

const TASTI = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 10h.01M9 10h.01M12 10h.01M15 10h.01M18 10h.01M6 14h.01M18 14h.01M9 14h6"/></svg>';
const PENNA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M15.5 4.5l4 4L9 19H5v-4z"/><path d="M13.5 6.5l4 4"/></svg>';

// ---------- foglio ----------
const TIPI = [['task', 'Attività'], ['note', 'Nota'], ['event', 'Evento']];
let st = null;

/* o.fine(testo, conLaPenna) riceve il testo; o.testo = quello già nella casella; o.titolo = nome della casella;
   o.day e o.tipo servono solo per salvare il foglio come immagine se la lettura non riesce */
function open(o) {
  if (document.getElementById('scrivi')) return;
  st = { fine: o.fine, annulla: o.annulla, day: o.day || null, tipo: o.tipo || 'note', base: String(o.testo || '').trim(), scritto: false, strokes: [], cur: null, timer: null, busy: false };
  const el = document.createElement('div');
  el.id = 'scrivi';
  el.innerHTML = `<div class="scr-card">
    <div class="scr-head"><b>${A.esc(o.titolo || 'Scrivi qui')}</b><button class="scr-x" data-s="close" aria-label="Chiudi">✕</button></div>
    <canvas class="scr-can"></canvas>
    <div class="scr-row"><button class="scr-b" data-s="undo">↶ Annulla tratto</button><button class="scr-b" data-s="clear">Pulisci</button><button class="scr-b" data-s="avanti">Continua su foglio pulito</button></div>
    <div class="scr-info muted"></div>
    <div class="scr-cands"></div>
    <textarea class="scr-txt pen" rows="2" aria-label="Testo riscritto" placeholder="Qui compare il testo riscritto"></textarea>
    <div class="scr-row">${PENNE.map(([k, l]) => `<button class="scr-b scr-f ${k}" data-f="${k}">${l}</button>`).join('')}<span class="scr-sp"></span><button class="btn" data-s="save">Fatto ✓</button></div>
    <div class="scr-row scr-foto hidden"><button class="scr-b" data-s="foto">Salva il foglio come immagine</button></div>
    <p class="muted small">La scrittura viene letta dal servizio di Google.</p>
  </div>`;
  document.body.appendChild(el);
  document.body.classList.add('scr-open');
  const ta = el.querySelector('.scr-txt'); ta.value = st.base;
  ta.addEventListener('input', () => { st.base = ta.value; pulisci(); });
  setupCanvas(el.querySelector('.scr-can'));
  el.addEventListener('click', onClick);
  paintHead();
}
function close() {
  if (st) clearTimeout(st.timer);
  const el = document.getElementById('scrivi'); if (el) el.parentNode.removeChild(el);
  document.body.classList.remove('scr-open'); st = null;
}
function paintHead() {
  paintPenna();
  document.querySelectorAll('#scrivi .scr-f').forEach(b => b.classList.toggle('on', b.getAttribute('data-f') === penna()));
}
function info(t) { const el = document.querySelector('#scrivi .scr-info'); if (el) el.textContent = t || ''; }

function setupCanvas(cv) {
  const ratio = window.devicePixelRatio || 1;
  const w = Math.max(280, cv.parentNode.clientWidth - 30), h = Math.round(Math.min(320, window.innerHeight * 0.36));
  cv.width = w * ratio; cv.height = h * ratio; cv.style.width = w + 'px'; cv.style.height = h + 'px';
  const ctx = cv.getContext('2d'); ctx.scale(ratio, ratio);
  st.cv = cv; st.ctx = ctx; st.w = w; st.h = h;
  redraw();
  const pos = e => { const r = cv.getBoundingClientRect(), p = e.touches ? e.touches[0] : e; return [p.clientX - r.left, p.clientY - r.top]; };
  const down = e => { e.preventDefault(); clearTimeout(st.timer); const [x, y] = pos(e); st.cur = [[x], [y], [Date.now() - (st.t0 || (st.t0 = Date.now()))]]; st.strokes.push(st.cur); };
  const move = e => { if (!st || !st.cur) return; e.preventDefault(); const [x, y] = pos(e); st.cur[0].push(x); st.cur[1].push(y); st.cur[2].push(Date.now() - st.t0); redraw(); };
  const up = () => { if (!st || !st.cur) return; st.cur = null; redraw(); plan(900); };
  cv.addEventListener('touchstart', down); cv.addEventListener('touchmove', move); cv.addEventListener('touchend', up); cv.addEventListener('touchcancel', up);
  cv.addEventListener('mousedown', down); cv.addEventListener('mousemove', e => { if (st && st.cur) move(e); });
  cv.addEventListener('mouseup', up); cv.addEventListener('mouseleave', up);
}
function redraw() {
  const { ctx, w, h } = st;
  ctx.clearRect(0, 0, w, h); ctx.fillStyle = '#fffdf8'; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#e8dff0'; ctx.lineWidth = 1;
  for (let y = 44; y < h; y += 44) { ctx.beginPath(); ctx.moveTo(10, y); ctx.lineTo(w - 10, y); ctx.stroke(); }
  ctx.strokeStyle = '#3d2a4d'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  st.strokes.forEach(s => { ctx.beginPath(); ctx.moveTo(s[0][0], s[1][0]); if (s[0].length === 1) ctx.lineTo(s[0][0] + 0.1, s[1][0] + 0.1); for (let i = 1; i < s[0].length; i++) ctx.lineTo(s[0][i], s[1][i]); ctx.stroke(); });
}
const plan = ms => { clearTimeout(st.timer); st.timer = setTimeout(run, ms); };
const unisci = t => (st.base ? st.base.replace(/\s+$/, '') + ' ' : '') + t;
function pulisci() { clearTimeout(st.timer); st.strokes = []; st.t0 = 0; st.letto = ''; redraw(); showCands([]); info(''); }
function mostra(t) { document.querySelector('#scrivi .scr-txt').value = t; }
// legge i tratti e riscrive subito il testo nella casella; true se ha letto
async function run() {
  const mio = st;
  if (!mio || !mio.strokes.length) return false;
  if (mio.busy) { plan(400); return false; }
  const n = mio.strokes.length, primo = !mio.base;
  mio.busy = true; info('Leggo…');
  try {
    const c = await recognize(mio.strokes, mio.w, mio.h);
    if (st !== mio) return false;
    if (n !== mio.strokes.length || mio.cur) return false; // intanto ha scritto altro: si rilegge tutto
    const l = c.map(t => minuscolo(t, primo)).filter((t, i, a) => t && a.indexOf(t) === i).slice(0, 5);
    if (!l.length) throw new Error('vuoto');
    mio.letto = l[0]; mio.lettoN = n; mio.scritto = true; mostra(unisci(l[0]));
    showCands(l.slice(1)); info(l.length > 1 ? 'Se non è giusto, tocca una di queste:' : '');
    return true;
  } catch (e) {
    if (st !== mio) return false;
    showCands([]); info('Non riesco a leggere la scrittura: controlla la connessione e riprova con «Fatto».');
    if (mio.day) document.querySelector('#scrivi .scr-foto').classList.remove('hidden');
    return false;
  } finally { mio.busy = false; }
}
function showCands(list) {
  const el = document.querySelector('#scrivi .scr-cands'); if (!el) return;
  el.innerHTML = list.map(t => `<button class="scr-c pen" data-c="${A.esc(t)}">${A.esc(t)}</button>`).join('');
}
function conferma(t) { st.base = unisci(t); mostra(st.base); pulisci(); }
async function onClick(e) {
  const b = e.target.closest('button'); if (!b || !st) return;
  const s = b.getAttribute('data-s'), f = b.getAttribute('data-f'), c = b.getAttribute('data-c');
  if (f) { A.state().settings.penna = f; A.save(); return paintHead(); }
  if (c != null) return conferma(c);
  if (s === 'close') { const a = st.annulla; close(); if (a) a(); return; }
  if (s === 'undo') { st.strokes.pop(); st.letto = ''; mostra(st.base); showCands([]); info(''); redraw(); if (st.strokes.length) plan(600); return; }
  if (s === 'clear') { pulisci(); mostra(st.base); return; }
  if (s === 'avanti') { if (await finito()) { if (st.letto) conferma(st.letto); } return; }
  if (s === 'save') { if (await finito()) { const t = document.querySelector('#scrivi .scr-txt').value.trim(), g = st.fine, h = st.scritto; close(); g(t, h); } return; }
  if (s === 'foto') return saveImage();
}
// aspetta la lettura in corso e legge gli ultimi tratti
async function finito() {
  const mio = st; clearTimeout(mio.timer);
  while (mio.busy) await new Promise(r => setTimeout(r, 100));
  if (st !== mio) return false;
  clearTimeout(mio.timer);
  if (!mio.strokes.length || (mio.letto && mio.lettoN === mio.strokes.length)) return true;
  return run();
}
async function saveImage() {
  if (!st.strokes.length) { A.flash('Il foglio è vuoto.'); return; }
  const tipo = (TIPI.find(x => x[0] === st.tipo) || TIPI[0])[1];
  const now = new Date(), pad = n => (n < 10 ? '0' : '') + n;
  const nome = `scritti/${A.dk(st.day)}_${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}_${st.tipo}.png`;
  info('Salvo il foglio…');
  if (!gcfg().token) { A.flash('Per salvare il foglio collega prima la sincronizzazione (Menu → Impostazioni).', 6000); return; }
  try {
    await put(nome, st.cv.toDataURL('image/png').split(',')[1], null, `iPad: foglio scritto a mano (${tipo}, ${A.dk(st.day)})`);
    const a = st.annulla; close(); if (a) a();
    A.flash('Foglio salvato. Chiedi a Claude di trascriverlo nel journal ♡', 5000);
  } catch (err) { info(''); A.flash('Non riesco a salvare il foglio: controlla la connessione.', 6000); }
}
A.scrivi = open;
A.simboli = { TASTI, PENNA };

// ---------- tastiera o penna su ogni casella ----------
const VIETATE = /\bcid\b|tok|key|chiave|github|client|mail|link|codice|code|http|password/i;
function scrivibile(el) {
  if (!el || el.disabled || el.readOnly || el.closest('#scrivi,.linein,#tCode,.ipadkey')) return false;
  if (el.tagName !== 'TEXTAREA' && !(el.tagName === 'INPUT' && /^(text|search)$/.test(el.type))) return false;
  if (/numeric|decimal|tel|email|url/.test(el.getAttribute('inputmode') || '')) return false;
  return !VIETATE.test([el.id, el.name, el.placeholder, el.getAttribute('data-f')].join(' '));
}
let bar = null, campo = null;
function posto() {
  if (!bar || !campo) return;
  const r = campo.getBoundingClientRect(), sopra = r.top > 46;
  bar.style.left = Math.max(6, r.right - 92 + window.pageXOffset) + 'px';
  bar.style.top = (sopra ? r.top - 42 : r.bottom + 4) + window.pageYOffset + 'px';
}
function via() { if (bar) { bar.parentNode.removeChild(bar); bar = null; } campo = null; }
function nomeCampo(el) {
  const l = el.closest('label'); let t = '';
  if (l) [].forEach.call(l.childNodes, n => { if (n.nodeType === 3) t += n.nodeValue; });
  return (t.trim() || el.placeholder || el.getAttribute('aria-label') || '').slice(0, 60);
}
function conPenna(el) {
  via(); el.blur();
  const form = el.form, nome = el.name;
  open({
    titolo: nomeCampo(el), testo: el.value,
    fine: (t, mano) => {
      // se nel frattempo la pagina è stata ridisegnata, ritrovo la stessa casella
      let c = el;
      if (!document.body.contains(c)) c = (el.id && document.getElementById(el.id)) || (form && form.getAttribute('data-key') && document.querySelector(`form[data-key="${form.getAttribute('data-key')}"] [name="${nome}"]`));
      if (!c) { A.flash('La pagina è cambiata mentre scrivevi. Il testo era: ' + t, 9000); return; }
      c.value = t;
      if (mano) { c.setAttribute('data-hand', '1'); c.classList.add('pen'); }
      ['input', 'change'].forEach(n => { const ev = document.createEvent('Event'); ev.initEvent(n, true, false); c.dispatchEvent(ev); });
    }
  });
}
document.addEventListener('focusin', e => {
  if (!scrivibile(e.target)) return;
  via(); campo = e.target;
  bar = document.createElement('div'); bar.id = 'modo';
  bar.innerHTML = `<button type="button" class="on" data-m="t" aria-label="Tastiera">${TASTI}</button><button type="button" data-m="p" aria-label="Penna">${PENNA}</button>`;
  // si agisce al primo contatto, così la casella non perde il cursore
  const tocca = ev => { ev.preventDefault(); ev.stopPropagation(); const b = ev.target.closest('button'); if (b && b.getAttribute('data-m') === 'p' && campo) conPenna(campo); };
  bar.addEventListener('touchstart', tocca); bar.addEventListener('mousedown', tocca);
  document.body.appendChild(bar); posto();
  setTimeout(posto, 350);
});
document.addEventListener('focusout', () => setTimeout(() => { if (campo && document.activeElement !== campo) via(); }, 150));
window.addEventListener('scroll', posto, true); window.addEventListener('resize', posto);
paintPenna();
})();

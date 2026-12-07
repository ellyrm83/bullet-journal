/* iPad: "Scrivi a mano".
   Scrivi con la penna (o il dito) su un foglio a righe; la scrittura viene riconosciuta e diventa testo.
   Il riconoscimento usa il servizio di scrittura a mano di Google (i tratti vengono inviati a Google).
   Se il riconoscimento non funziona, il foglio viene salvato come immagine in bullet-dati e lo trascrive Claude.
   Le voci salvate vanno in bullet-dati/da-ipad.json: il telefono le aggiunge al journal alla sincronizzazione. */
(() => {
'use strict';
const A = window.BUJO;
const REPO_DEF = 'ellyrm83/bullet-dati';
const gcfg = () => (window.BUJO_IPAD_GH ? window.BUJO_IPAD_GH.get() : {}) || {};
const b64 = s => btoa(unescape(encodeURIComponent(s)));
const unb64 = s => decodeURIComponent(escape(atob(String(s).replace(/\s/g, ''))));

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
// aggiunge le voci a da-ipad.json (riprova una volta se il file è cambiato nel frattempo)
async function appendVoci(voci) {
  for (let tent = 0; tent < 2; tent++) {
    const f = await gh('da-ipad.json');
    let list = []; if (f) { try { list = JSON.parse(unb64(f.content)); } catch (e) { list = []; } }
    if (!Array.isArray(list)) list = [];
    list = list.concat(voci).slice(-300);
    try { await put('da-ipad.json', b64(JSON.stringify(list, null, 1)), f && f.sha, 'iPad: scritto a mano'); return; }
    catch (e) { if (tent) throw e; }
  }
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

// ---------- interfaccia ----------
const TIPI = [['task', '•', 'Attività'], ['note', '–', 'Nota'], ['event', '○', 'Evento']];
let st = null;

function open() {
  if (document.getElementById('scrivi')) return;
  st = { day: A.today(), tipo: 'task', strokes: [], cur: null, timer: null, hwOk: true, busy: false };
  const el = document.createElement('div');
  el.id = 'scrivi';
  el.innerHTML = `<div class="scr-card">
    <div class="scr-head"><b>Scrivi a mano</b><button class="scr-x" data-s="close" aria-label="Chiudi">✕</button></div>
    <div class="scr-row"><button class="scr-b" data-s="prev">‹</button><span class="scr-day"></span><button class="scr-b" data-s="next">›</button>
      <span class="scr-sp"></span>${TIPI.map(([k, s, l]) => `<button class="scr-b scr-t" data-t="${k}">${s} ${l}</button>`).join('')}</div>
    <canvas class="scr-can"></canvas>
    <div class="scr-row"><button class="scr-b" data-s="undo">↶ Annulla tratto</button><button class="scr-b" data-s="clear">Pulisci</button><span class="scr-sp"></span><span class="scr-info muted"></span></div>
    <div class="scr-cands"></div>
    <label class="scr-lab">Testo (puoi correggerlo con la tastiera)<textarea class="scr-txt" rows="3"></textarea></label>
    <div class="scr-row"><button class="btn" data-s="save">Salva nel journal</button><span class="scr-sp"></span><button class="scr-b" data-s="foto">Salva il foglio come immagine</button></div>
    <p class="muted small">La scrittura viene riconosciuta dal servizio di Google. Le voci salvate arrivano sul telefono alla prossima sincronizzazione.</p>
  </div>`;
  document.body.appendChild(el);
  document.body.classList.add('scr-open');
  setupCanvas(el.querySelector('.scr-can'));
  el.addEventListener('click', onClick);
  paintHead();
}
function close() {
  const el = document.getElementById('scrivi'); if (el) el.parentNode.removeChild(el);
  document.body.classList.remove('scr-open'); st = null;
}
function paintHead() {
  const el = document.getElementById('scrivi'); if (!el) return;
  el.querySelector('.scr-day').textContent = A.sameDay(st.day, A.today()) ? 'Oggi, ' + A.fmt(st.day, { day: 'numeric', month: 'long' }) : A.fmt(st.day, { weekday: 'long', day: 'numeric', month: 'long' });
  el.querySelectorAll('.scr-t').forEach(b => b.classList.toggle('on', b.getAttribute('data-t') === st.tipo));
}
function info(t) { const el = document.querySelector('#scrivi .scr-info'); if (el) el.textContent = t || ''; }

function setupCanvas(cv) {
  const ratio = window.devicePixelRatio || 1;
  const w = Math.max(280, cv.parentNode.clientWidth - 2), h = Math.round(Math.min(320, window.innerHeight * 0.38));
  cv.width = w * ratio; cv.height = h * ratio; cv.style.width = w + 'px'; cv.style.height = h + 'px';
  const ctx = cv.getContext('2d'); ctx.scale(ratio, ratio);
  st.cv = cv; st.ctx = ctx; st.w = w; st.h = h;
  redraw();
  const pos = e => { const r = cv.getBoundingClientRect(), p = e.touches ? e.touches[0] : e; return [p.clientX - r.left, p.clientY - r.top]; };
  const down = e => { e.preventDefault(); clearTimeout(st.timer); const [x, y] = pos(e); st.cur = [[x], [y], [Date.now() - (st.t0 || (st.t0 = Date.now()))]]; st.strokes.push(st.cur); };
  const move = e => { if (!st || !st.cur) return; e.preventDefault(); const [x, y] = pos(e); st.cur[0].push(x); st.cur[1].push(y); st.cur[2].push(Date.now() - st.t0); redraw(); };
  const up = () => { if (!st || !st.cur) return; st.cur = null; redraw(); clearTimeout(st.timer); st.timer = setTimeout(run, 900); };
  cv.addEventListener('touchstart', down); cv.addEventListener('touchmove', move); cv.addEventListener('touchend', up);
  cv.addEventListener('mousedown', down); cv.addEventListener('mousemove', e => { if (st && st.cur) move(e); }); window.addEventListener('mouseup', up);
}
function redraw() {
  const { ctx, w, h } = st;
  ctx.clearRect(0, 0, w, h); ctx.fillStyle = '#fffdf8'; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#e8dff0'; ctx.lineWidth = 1;
  for (let y = 44; y < h; y += 44) { ctx.beginPath(); ctx.moveTo(10, y); ctx.lineTo(w - 10, y); ctx.stroke(); }
  ctx.strokeStyle = '#3d2a4d'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  st.strokes.forEach(s => { ctx.beginPath(); ctx.moveTo(s[0][0], s[1][0]); if (s[0].length === 1) ctx.lineTo(s[0][0] + 0.1, s[1][0] + 0.1); for (let i = 1; i < s[0].length; i++) ctx.lineTo(s[0][i], s[1][i]); ctx.stroke(); });
}
async function run() {
  if (!st || !st.strokes.length || st.busy) return;
  if (!st.hwOk) { info('Riconoscimento non disponibile: puoi salvare il foglio come immagine.'); return; }
  st.busy = true; info('Leggo…');
  try {
    const c = await recognize(st.strokes, st.w, st.h);
    showCands(c.slice(0, 5)); info('Tocca la parola giusta per aggiungerla');
  } catch (e) {
    st.hwOk = false; showCands([]);
    info('Non riesco a riconoscere la scrittura su questo iPad: salva il foglio come immagine e lo trascrivo io.');
  } finally { if (st) st.busy = false; }
}
function showCands(list) {
  const el = document.querySelector('#scrivi .scr-cands'); if (!el) return;
  el.innerHTML = list.map((t, i) => `<button class="scr-c${i ? '' : ' first'}" data-c="${A.esc(t)}">${A.esc(t)}</button>`).join('');
}
function addText(t) {
  const ta = document.querySelector('#scrivi .scr-txt');
  ta.value = (ta.value ? ta.value.replace(/\s+$/, '') + ' ' : '') + t;
  st.strokes = []; st.t0 = 0; redraw(); showCands([]); info('');
}
async function onClick(e) {
  const b = e.target.closest('button'); if (!b || !st) return;
  const s = b.getAttribute('data-s'), t = b.getAttribute('data-t'), c = b.getAttribute('data-c');
  if (t) { st.tipo = t; return paintHead(); }
  if (c != null) return addText(c);
  if (s === 'close') return close();
  if (s === 'prev' || s === 'next') { st.day = A.addDays(st.day, s === 'prev' ? -1 : 1); return paintHead(); }
  if (s === 'undo') { st.strokes.pop(); redraw(); clearTimeout(st.timer); if (st.strokes.length) st.timer = setTimeout(run, 600); else showCands([]); return; }
  if (s === 'clear') { st.strokes = []; st.t0 = 0; redraw(); showCands([]); info(''); return; }
  if (s === 'save') return save();
  if (s === 'foto') return saveImage();
}
async function save() {
  const ta = document.querySelector('#scrivi .scr-txt');
  if (st.strokes.length && st.hwOk) { info('Finisco di leggere…'); await run(); }
  const testo = (ta.value || '').trim();
  if (!testo) { A.flash('Scrivi qualcosa e tocca la parola riconosciuta, oppure salva il foglio come immagine.', 5000); return; }
  const voce = { id: 'ip' + A.uid(), giorno: A.dk(st.day), tipo: st.tipo, testo, creato: new Date().toISOString() };
  info('Salvo…');
  try {
    await appendVoci([voce]);
    addLocal(voce);
    ta.value = ''; info('Salvato ♡');
    A.flash('Salvato: arriverà sul telefono alla prossima sincronizzazione ♡', 4500);
  } catch (err) {
    info(''); A.flash(err.message === 'auth' ? 'La chiave GitHub non funziona.' : 'Non riesco a salvare: controlla la connessione.', 6000);
  }
}
async function saveImage() {
  if (!st.strokes.length) { A.flash('Il foglio è vuoto.'); return; }
  const tipo = (TIPI.find(x => x[0] === st.tipo) || TIPI[0])[2];
  const now = new Date(), pad = n => (n < 10 ? '0' : '') + n;
  const nome = `scritti/${A.dk(st.day)}_${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}_${st.tipo}.png`;
  info('Salvo il foglio…');
  try {
    await put(nome, st.cv.toDataURL('image/png').split(',')[1], null, `iPad: foglio scritto a mano (${tipo}, ${A.dk(st.day)})`);
    st.strokes = []; st.t0 = 0; redraw(); showCands([]); info('Foglio salvato ♡');
    A.flash('Foglio salvato. Chiedi a Claude di trascriverlo nel journal ♡', 5000);
  } catch (err) { info(''); A.flash('Non riesco a salvare il foglio: controlla la connessione.', 6000); }
}
// le voci scritte sull'iPad compaiono subito anche qui (la copia vera arriva dal telefono)
function addLocal(v) {
  const S = A.state(); S.logs = S.logs || {};
  const l = S.logs[v.giorno] = S.logs[v.giorno] || [];
  if (!l.some(x => x.id === v.id)) l.push({ id: v.id, type: v.tipo, text: v.testo, status: 'open', prio: false, created: Date.now() });
  try { localStorage.setItem('bujo.v1', JSON.stringify(S)); } catch (e) {}
  A.render();
}
A.ipadScrivi = open;
A.ipadAddLocal = addLocal;
})();

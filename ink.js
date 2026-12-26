/* "Penna": scrivere, evidenziare e attaccare adesivi direttamente sulle pagine Oggi, Settimana e Mese,
   come su un planner digitale. Pensato per l'iPad con la penna: quando la penna c'è, il dito scorre la pagina.
   Quello che scrivi resta su quella pagina (per giorno, settimana o mese) e si sincronizza con gli altri dispositivi. */
(() => {
'use strict';
const A = window.BUJO, I = window.ICONS;
if (!window.PointerEvent) return; // iPad vecchi (iOS 9): niente penna sulle pagine, resta "Scrivi a mano"
const { dk, mk, esc } = A;
const VIEWS = { day: 'Oggi', week: 'Settimana', month: 'Mese' };
const witch = () => document.documentElement.classList.contains('th-dark'); // penne chiare solo sul tema scuro
const PENS = () => witch() ? ['#ece4f3', '#e7c27a', '#c9a2f0', '#ff8fb1'] : ['#2f2438', '#3a5ea8', '#b23a48', '#6E5491'];
const HLS = ['#f5ff5c', '#ff7ad9', '#5cffc8', '#7ab8ff'];
const STICK = [
  ...Object.keys(window.STICKERS || {}).map(n => ({ id: 'd:' + n, html: () => window.STICKERS[n] })),
  ...['tazza', 'cestino', 'finestra', 'cagnolino', 'lettera', 'ombrello'].map(n => ({ id: 's:' + n, html: () => I.scene(n, 120) })),
  { id: 'luna', html: () => I.sprigDeco(70) }, { id: 'stella', html: () => I.flowerDeco(40) },
  ...['Relax', 'Self care', 'Importante!', 'Brava!', 'Ce la faccio', 'Giorno libero', 'Turno', 'Da fare'].map(t => ({ id: 'w:' + t, word: t, html: () => `<span class="iword">${esc(t)}</span>` }))
];
const stickHtml = id => { const s = STICK.find(x => x.id === id); return s ? s.html() : ''; };

// ---------- dati ----------
const store = () => { const S = A.state(); return (S.ink = S.ink || {}); };
let cur = null; // { key, layer, canvas, ctx, W }
const keyFor = (view, d) => view === 'day' ? 'day:' + dk(d) : view === 'week' ? 'week:' + dk(A.startOfWeek(d)) : 'month:' + mk(d);
const pageData = k => { const s = store(); return (s[k] = s[k] || { strokes: [], st: [] }); };
const tidy = k => { const s = store(); if (s[k] && !s[k].strokes.length && !s[k].st.length) delete s[k]; };

// ---------- disegno ----------
function drawStroke(ctx, st, W) {
  const p = st.p; if (!p.length) return;
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = st.c; ctx.fillStyle = st.c;
  if (st.t === 'hl') { ctx.globalAlpha = witch() ? .5 : .42; ctx.globalCompositeOperation = witch() ? 'screen' : 'multiply'; ctx.lineCap = 'square'; }
  const lw = st.w * W;
  if (p.length === 1) { ctx.beginPath(); ctx.arc(p[0][0] * W, p[0][1] * W, lw / 2, 0, 7); ctx.fill(); ctx.restore(); return; }
  if (st.t === 'hl') {
    ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(p[0][0] * W, p[0][1] * W);
    for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0] * W, p[i][1] * W);
    ctx.stroke();
  } else {
    // tratto morbido, più spesso dove si preme di più
    for (let i = 1; i < p.length; i++) {
      const a = p[i - 1], b = p[i], pr = (a[2] + b[2]) / 2 || .5;
      ctx.lineWidth = lw * (.55 + pr * .9);
      ctx.beginPath(); ctx.moveTo(a[0] * W, a[1] * W);
      const n = p[i + 1];
      if (n) ctx.quadraticCurveTo(b[0] * W, b[1] * W, (b[0] + n[0]) / 2 * W, (b[1] + n[1]) / 2 * W); else ctx.lineTo(b[0] * W, b[1] * W);
      ctx.stroke();
    }
  }
  ctx.restore();
}
function redraw() {
  if (!cur) return;
  const { canvas, ctx } = cur, d = store()[cur.key];
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(cur.dpr, 0, 0, cur.dpr, 0, 0);
  if (d) d.strokes.forEach(s => drawStroke(ctx, s, cur.W));
  if (live) drawStroke(ctx, live, cur.W);
}
function placeStickers() {
  if (!cur) return;
  const box = cur.layer.querySelector('.isticks'), d = store()[cur.key];
  box.innerHTML = (d ? d.st : []).map((s, i) => `<div class="istick ${sel === i ? 'sel' : ''}" data-i="${i}" style="left:${s.x * cur.W}px;top:${s.y * cur.W}px;width:${s.s * cur.W}px;transform:translate(-50%,-50%) rotate(${s.r || 0}deg)">${stickHtml(s.id)}</div>`).join('');
}

// ---------- livello sopra la pagina ----------
function mount(view, d) {
  cur = null;
  const pg = document.getElementById('page');
  pg.querySelectorAll(':scope > .inklayer').forEach(x => x.remove());
  document.body.classList.toggle('inkable', !!VIEWS[view]);
  if (!VIEWS[view]) { if (mode) stop(); return; }
  const key = keyFor(view, d);
  const layer = document.createElement('div');
  layer.className = 'inklayer';
  layer.innerHTML = '<canvas></canvas><div class="isticks"></div>';
  pg.appendChild(layer);
  const canvas = layer.querySelector('canvas');
  cur = { key, layer, canvas, ctx: canvas.getContext('2d'), W: 1, dpr: Math.min(2, window.devicePixelRatio || 1) };
  size();
  if (mode) layer.classList.add('on');
}
function size() {
  if (!cur) return;
  const pg = document.getElementById('page'), W = pg.clientWidth, H = Math.max(pg.scrollHeight, window.innerHeight);
  cur.W = W;
  cur.layer.style.height = H + 'px';
  cur.canvas.width = Math.round(W * cur.dpr); cur.canvas.height = Math.round(H * cur.dpr);
  cur.canvas.style.width = W + 'px'; cur.canvas.style.height = H + 'px';
  redraw(); placeStickers();
}
A.afterRender = A.afterRender || [];
A.afterRender.push((view, d) => { mount(view, d); requestAnimationFrame(size); setTimeout(size, 400); });
let rz; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(size, 150); });

// ---------- barra degli strumenti ----------
let mode = false, tool = 'pen', color = 0, hcolor = 0, thick = 1, penSeen = false, sel = -1, live = null;
const undo = [];
const fab = document.createElement('button');
fab.className = 'inkfab'; fab.setAttribute('aria-label', 'Scrivi sulla pagina'); fab.innerHTML = I.ic('pen', 24);
document.body.appendChild(fab);
const bar = document.createElement('div');
bar.className = 'inkbar'; bar.hidden = true;
document.body.appendChild(bar);
function barHtml() {
  const cols = tool === 'hl' ? HLS : PENS(), ci = tool === 'hl' ? hcolor : color;
  const T = [['pen', 'Penna', 'pen'], ['hl', 'Evidenziatore', 'highlight'], ['era', 'Gomma', 'eraser'], ['st', 'Adesivi', 'sparkle'], ['hand', 'Scorri', 'hand']];
  return `<div class="irow">${T.map(([k, l, i]) => `<button data-ink="tool" data-t="${k}" class="${tool === k ? 'on' : ''}" aria-label="${l}">${I.ic(i, 21)}<small>${l}</small></button>`).join('')}
      <button data-ink="undo" aria-label="Annulla">↶<small>Annulla</small></button><button data-ink="done" class="idone">Fine</button></div>
    ${tool === 'pen' || tool === 'hl' ? `<div class="irow sub">${cols.map((c, i) => `<button data-ink="col" data-i="${i}" class="isw ${ci === i ? 'on' : ''}" style="background:${c}" aria-label="colore"></button>`).join('')}
      <span class="isep"></span>${[0, 1, 2].map(i => `<button data-ink="thick" data-i="${i}" class="ith ${thick === i ? 'on' : ''}" aria-label="spessore"><i style="height:${[2, 4, 7][i]}px"></i></button>`).join('')}
      <span class="isep"></span><button data-ink="clear" class="itxt">Cancella tutto</button></div>` : ''}
    ${tool === 'st' ? `<div class="irow sub ist">${STICK.map(s => `<button data-ink="add" data-id="${esc(s.id)}" class="${s.word ? 'iwordb' : ''}">${s.html()}</button>`).join('')}</div>
      ${sel >= 0 ? `<div class="irow sub"><button data-ink="ss" data-d="-1" class="itxt">Più piccolo</button><button data-ink="ss" data-d="1" class="itxt">Più grande</button><button data-ink="sr" class="itxt">Ruota</button><button data-ink="sdel" class="itxt">Togli</button></div>` : '<p class="ihint">Tocca un adesivo per attaccarlo, poi trascinalo dove vuoi.</p>'}` : ''}
    ${tool === 'hand' ? '<p class="ihint">Scorri la pagina con il dito. Con la penna dell\'iPad non serve: il dito scorre da solo.</p>' : ''}`;
}
function paint() { bar.innerHTML = barHtml(); if (cur) cur.layer.classList.toggle('stmode', tool === 'st'); placeStickers(); }
function start() {
  mode = true; document.body.classList.add('inking'); bar.hidden = false; fab.hidden = true;
  if (cur) cur.layer.classList.add('on'); paint();
}
function stop() {
  mode = false; sel = -1; document.body.classList.remove('inking'); bar.hidden = true; fab.hidden = false;
  if (cur) { cur.layer.classList.remove('on', 'stmode'); tidy(cur.key); placeStickers(); }
  A.save();
}
fab.addEventListener('click', start);
bar.addEventListener('click', e => {
  const b = e.target.closest('[data-ink]'); if (!b || !cur) return;
  const d = pageData(cur.key), ds = b.dataset;
  switch (ds.ink) {
    case 'tool': tool = ds.t; sel = -1; break;
    case 'col': if (tool === 'hl') hcolor = +ds.i; else color = +ds.i; break;
    case 'thick': thick = +ds.i; break;
    case 'undo': { const u = undo.pop(); if (u && u.key === cur.key) { d.strokes = u.strokes; d.st = u.st; redraw(); } else if (u) undo.push(u); break; }
    case 'clear': if (!confirm('Cancellare tutto quello che hai scritto e attaccato su questa pagina?')) return; snap(); d.strokes = []; d.st = []; redraw(); break;
    case 'add': { snap(); const y = (window.scrollY + window.innerHeight * .4 - cur.layer.getBoundingClientRect().top - window.scrollY) / cur.W;
      d.st.push({ id: ds.id, x: .5, y: Math.max(.05, y), s: ds.id.startsWith('w:') ? .32 : .26, r: Math.round(Math.random() * 10 - 5) }); sel = d.st.length - 1; break; }
    case 'ss': { const s = d.st[sel]; if (s) s.s = Math.max(.08, Math.min(.9, s.s * (ds.d === '1' ? 1.2 : .83))); break; }
    case 'sr': { const s = d.st[sel]; if (s) s.r = ((s.r || 0) + 15) % 360; break; }
    case 'sdel': snap(); d.st.splice(sel, 1); sel = -1; break;
    case 'done': return stop();
  }
  A.save(); paint();
});
function snap() { const d = pageData(cur.key); undo.push({ key: cur.key, strokes: d.strokes.slice(), st: d.st.map(x => ({ ...x })) }); if (undo.length > 40) undo.shift(); }

// ---------- penna, dito, gomma ----------
let drag = null, scrollFrom = null;
const pt = e => { const r = cur.canvas.getBoundingClientRect(); return [(e.clientX - r.left) / cur.W, (e.clientY - r.top) / cur.W]; };
document.addEventListener('pointerdown', e => {
  if (!mode || !cur || !cur.layer.contains(e.target)) return;
  if (e.pointerType === 'pen') penSeen = true;
  const stEl = e.target.closest('.istick');
  if (tool === 'st') {
    if (stEl) { sel = +stEl.dataset.i; const s = pageData(cur.key).st[sel], [x, y] = pt(e); drag = { dx: s.x - x, dy: s.y - y }; snap(); paint(); e.preventDefault(); }
    else { sel = -1; paint(); }
    return;
  }
  // con la penna dell'iPad il dito serve a scorrere; anche lo strumento "Scorri"
  if (tool === 'hand' || (penSeen && e.pointerType === 'touch')) { scrollFrom = { y: e.clientY, s: window.scrollY, id: e.pointerId }; return; }
  e.preventDefault();
  cur.canvas.setPointerCapture?.(e.pointerId);
  const [x, y] = pt(e);
  if (tool === 'era') { snap(); erase(x, y); live = { erase: true }; return; }
  snap();
  live = { t: tool === 'hl' ? 'hl' : 'pen', c: tool === 'hl' ? HLS[hcolor] : PENS()[color], w: (tool === 'hl' ? [14, 22, 32] : [1.6, 2.6, 4.2])[thick] / cur.W, p: [[+x.toFixed(4), +y.toFixed(4), e.pressure || .5]] };
}, { passive: false });
document.addEventListener('pointermove', e => {
  if (!mode || !cur) return;
  if (scrollFrom && e.pointerId === scrollFrom.id) { window.scrollTo(0, scrollFrom.s - (e.clientY - scrollFrom.y)); return; }
  if (drag) { const s = pageData(cur.key).st[sel], [x, y] = pt(e); if (s) { s.x = x + drag.dx; s.y = y + drag.dy; placeStickers(); } e.preventDefault(); return; }
  if (!live) return;
  e.preventDefault();
  const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
  for (const ev of evs) {
    const [x, y] = pt(ev);
    if (live.erase) { erase(x, y); continue; }
    const l = live.p[live.p.length - 1];
    if (Math.hypot((x - l[0]) * cur.W, (y - l[1]) * cur.W) < 1.2) continue;
    if (live.t === 'hl') { live.p.push([+x.toFixed(4), +(live.p[0][1]).toFixed(4), .5]); } // l'evidenziatore va dritto
    else live.p.push([+x.toFixed(4), +y.toFixed(4), ev.pressure || .5]);
  }
  redraw();
}, { passive: false });
const end = e => {
  if (scrollFrom && e.pointerId === scrollFrom.id) { scrollFrom = null; return; }
  if (drag) { drag = null; A.save(); return; }
  if (!live || !cur) return;
  if (!live.erase) pageData(cur.key).strokes.push(live);
  live = null; redraw(); A.save();
};
document.addEventListener('pointerup', end);
document.addEventListener('pointercancel', end);
function erase(x, y) {
  const d = pageData(cur.key), r = 12 / cur.W, n = d.strokes.length;
  d.strokes = d.strokes.filter(s => !s.p.some(p => Math.hypot(p[0] - x, p[1] - y) < r + s.w / 2));
  if (d.strokes.length !== n) redraw();
}
// il pennino sullo schermo non deve far scorrere né selezionare il testo
document.addEventListener('touchmove', e => { if (mode && cur && cur.layer.contains(e.target) && (live || drag || scrollFrom)) e.preventDefault(); }, { passive: false });
})();

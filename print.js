/* Stampa: pagine A6 / A5 / A4 con margine libero per la foratura (raccoglitore ad anelli).
   Fronte/retro: il margine fori si alterna tra pagine dispari (a sinistra) e pari (a destra). */
(() => {
'use strict';
const A = window.BUJO, I = window.ICONS;
const { esc, dk, fromDk, addDays, addMonths, today, fmt, startOfWeek } = A;
const $ = s => document.querySelector(s);
const WD = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'];
const SYM = { task: { open: '•', done: '×', migrated: '>', scheduled: '<', cancelled: '•' }, event: { open: '○', done: '●', cancelled: '○' }, note: { open: '–', done: '–', cancelled: '–' } };

// ---------- motore comune ----------
const SIZES = { A6: [105, 148], A5: [148, 210], A4: [210, 297] };
function render(pages, o) {
  const size = SIZES[o.size] ? o.size : 'A5';
  const m = o.holes ? Math.max(6, Math.min(40, +o.margin || (size === 'A6' ? 15 : size === 'A5' ? 30 : 25))) : (size === 'A6' ? 7 : 12);
  const v = size === 'A6' ? 7 : 12, out = size === 'A6' ? 6 : 12, dim = `${SIZES[size][0]}mm ${SIZES[size][1]}mm`;
  // Il margine della pagina è dentro ogni foglio (padding): così i segni dei fori possono stare nel margine.
  // Fronte/retro: fogli dispari con i fori a sinistra, pari a destra.
  const css = `@page{size:${dim};margin:0}`;
  const el = $('#print');
  el.className = 'print sz-' + size;
  el.innerHTML = `<style>${css}</style>` + pages.join('');
  el.querySelectorAll('.ppage').forEach((pg, i) => {
    const right = o.duplex && o.holes && i % 2 === 1;
    const L = right ? out : m, R = right ? m : out;
    pg.style.padding = `${v}mm ${R}mm ${v}mm ${L}mm`;
    pg.style.boxSizing = 'border-box'; pg.style.minHeight = (SIZES[size][1] - 0.6) + 'mm'; // un foglio intero, così i segni arrivano fino in fondo
    // gli angoli decorati restano dentro i margini, come prima
    pg.querySelectorAll(':scope > .pcorner.tl').forEach(c => { c.style.top = v + 'mm'; c.style.left = L + 'mm'; });
    pg.querySelectorAll(':scope > .pcorner.br').forEach(c => { c.style.bottom = v + 'mm'; c.style.right = R + 'mm'; });
    pg.querySelectorAll(':scope > .psc').forEach(c => { c.style.top = v + 'mm'; c.style.right = R + 'mm'; });
  });
  if (o.holes && o.rings !== 'no') holeMarks(el, size, m, o);
}
// ---------- segni dei fori ----------
// Interassi standard: 6 anelli A6 19-19-57-19-19 mm, A5 19-19-70-19-19 mm; 2 e 4 fori ISO 838 a 80 mm.
const RINGS = {
  6: { A6: [-66.5, -47.5, -28.5, 28.5, 47.5, 66.5], A5: [-73, -54, -35, 35, 54, 73], A4: [-73, -54, -35, 35, 54, 73] },
  4: { A6: [-60, -20, 20, 60], A5: [-80, -40, 40, 80], A4: [-120, -40, 40, 120] },
  2: { A6: [-40, 40], A5: [-40, 40], A4: [-40, 40] }
};
function holeMarks(el, size, m, o) {
  const H = SIZES[size][1], ys = (RINGS[o.rings] || RINGS[6])[size];
  const c = Math.max(3, Math.min(7, m - 3)); // centro del foro, in mm dal bordo del foglio
  el.querySelectorAll('.ppage').forEach((pg, i) => {
    const right = o.duplex && i % 2 === 1;
    const d = document.createElement('div');
    d.className = 'pholes ' + (right ? 'r' : 'l');
    d.style.cssText = `${right ? 'right' : 'left'}:${c}mm;top:0;height:${H}mm`;
    d.innerHTML = ys.map(y => `<i style="top:${H / 2 + y}mm"></i>`).join('');
    pg.appendChild(d);
  });
}
// ---------- decorazioni stampabili (tutte originali) ----------
const PAL = ['#F3D4CC', '#D6E3D2', '#F2E6BC', '#E3DAEC', '#F6DDD3', '#D7E5EA'];
const fl = (x, y, r, c, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot})">${[0, 72, 144, 216, 288].map(a => `<ellipse cy="${-r * .55}" rx="${r * .36}" ry="${r * .55}" fill="${c}" stroke="#b9928a" stroke-width=".4" transform="rotate(${a})"/>`).join('')}<circle r="${r * .26}" fill="#f4dc95" stroke="#c4a659" stroke-width=".3"/></g>`;
const lf = (x, y, rot, s = 1) => `<path transform="translate(${x} ${y}) rotate(${rot}) scale(${s})" d="M0 0c3-4 9-5 12-3-3 4-8 5-12 3z" fill="#bcd0b6" stroke="#8fa98a" stroke-width=".35"/>`;
const cornerFlo = (cls, seed = 0) => `<svg class="pcorner ${cls}" viewBox="0 0 60 60" aria-hidden="true"><path d="M2 58C10 40 22 24 50 6" fill="none" stroke="#9fb39a" stroke-width=".8" stroke-linecap="round"/>
  ${lf(8, 46, -60)}${lf(14, 38, 20)}${lf(20, 30, -50)}${lf(30, 22, 15)}${lf(38, 15, -40, .8)}${lf(10, 50, 60, .8)}
  ${fl(24, 28, 7, PAL[seed % 6])}${fl(42, 11, 5, PAL[(seed + 2) % 6], 20)}${fl(9, 44, 5.5, PAL[(seed + 4) % 6], -15)}
  <circle cx="33" cy="30" r="1.3" fill="#e8b2a6"/><circle cx="18" cy="20" r="1" fill="#f0d68f"/><circle cx="48" cy="22" r=".9" fill="#c9b6dd"/></svg>`;
const cornerWitch = (cls, seed = 0) => { const I = window.ICONS; return `<svg class="pcorner ${cls} wsc" viewBox="0 0 60 60" aria-hidden="true"><path class="ln" d="M2 58C14 44 30 30 52 8"/><path class="fl" d="M${30 + seed % 3 * 3} ${22 + seed % 2 * 4}a8 8 0 1 1-6.5-9.5 6.5 6.5 0 0 0 6.5 9.5z"/>${I.star(48, 12, 4)}${I.star(14, 44, 3)}${I.dots([[40, 34, 1.2], [22, 30, 1], [52, 26, 1]])}</svg>`; };
const corner = (cls, seed) => (window.ICONS.witch && window.ICONS.witch() ? cornerWitch(cls, seed) : cornerFlo(cls, seed));
const tape = (i = 0) => `<span class="ptape tp${i % 4}"></span>`;
const heartsDoodle = () => `<svg class="pdood" viewBox="0 0 40 12" aria-hidden="true"><path d="M5 7c-1.5-2-4-.6-2.6 1.4L5 10.5l2.6-2.1C9 6.4 6.5 5 5 7z" fill="#ecb2a6"/><circle cx="14" cy="8" r=".9" fill="#c9b6dd"/><path d="M20 4l.8 1.9 1.9.8-1.9.8-.8 1.9-.8-1.9-1.9-.8 1.9-.8z" fill="#f0d68f"/><circle cx="27" cy="7" r=".9" fill="#b8cbb3"/><path d="M35 7c-1.5-2-4-.6-2.6 1.4L35 10.5l2.6-2.1C39 6.4 36.5 5 35 7z" fill="#d9c3e3"/></svg>`;
let pageN = 0;
const page = (title, sub, inner, sc) => {
  const n = pageN++;
  return `<section class="ppage fancy">${corner('tl', n)}${corner('br', n + 3)}
    <header class="pban">${tape(n)}<h1>${title}</h1>${sub ? `<div class="psub">${sub}</div>` : ''}</header>
    ${sc ? `<div class="psc">${I.scene(sc, 120)}</div>` : ''}
    <div class="pbody">${inner}</div>
    <footer>${heartsDoodle()}</footer></section>`;
};
const pbox = (title, inner, c = 0, cls = '') => `<div class="pbox ${cls}" style="--bc:${PAL[c % 6]}"><div class="pbh">${title}</div><div class="pbi">${inner}</div></div>`;
const dots = h => `<div class="dots" style="height:${h}"></div>`;
const lines = n => `<div class="plines">${'<div></div>'.repeat(n)}</div>`;
const moodRow = (s = 14) => `<div class="pmoods">${[1, 2, 3, 4, 5].map(i => I.mood(i, s)).join('')}</div>`;
const box = '<span class="box"></span>';
const drops = n => `<div class="pdrops">${Array.from({ length: n }, () => `<svg viewBox="0 0 10 13"><path d="M5 1C7.5 4 9 6.2 9 8.2A4 4 0 0 1 1 8.2C1 6.2 2.5 4 5 1z" fill="#eaf2f6" stroke="#8fb0c0" stroke-width=".6"/></svg>`).join('')}</div>`;
const iconRow = ['drop', 'sun', 'book', 'leaf', 'heart', 'moon', 'sparkle', 'face', 'pen', 'star'];

// ---------- pagine con i tuoi dati ----------
async function evsFor(s, e) { try { return A.byDay(await A.fetchEvents(s, e)); } catch { return {}; } }
function dayEntries(k, map) {
  const S = A.state(), ev = (map[k] || []).map(e => `<li><b>○</b>${e.allDay ? '' : `<span class="pt">${String(e.start.getHours()).padStart(2, '0')}:${String(e.start.getMinutes()).padStart(2, '0')}</span>`}${esc(e.title)}</li>`);
  const mine = (S.logs[k] || []).map(x => `<li><b>${(SYM[x.type] || SYM.task)[x.status] || '•'}</b>${x.prio ? '★ ' : ''}${esc(x.text)}</li>`);
  return ev.concat(mine).join('');
}
async function pDays(o) {
  const n = Math.max(1, Math.min(31, +o.days || 1)), from = fromDk(o.from), map = await evsFor(from, addDays(from, n));
  const S = A.state(), pages = [];
  for (let i = 0; i < n; i++) {
    const d = addDays(from, i), k = dk(d), md = S.mood[k];
    pages.push(page(fmt(d, { weekday: 'long' }), fmt(d, { day: 'numeric', month: 'long', year: 'numeric' }),
      `<ul class="plog">${dayEntries(k, map)}</ul>${dots(o.size === 'A6' ? '38mm' : '70mm')}<div class="pdrow"><span>Umore</span>${md ? I.mood(md, 14) : moodRow()}</div>`, I.SCENES[i % I.SCENES.length]));
  }
  return pages;
}
async function pWeek(o) {
  const s = startOfWeek(fromDk(o.from)), map = await evsFor(s, addDays(s, 7));
  const day = i => { const d = addDays(s, i), k = dk(d); return `<div class="pwday"><h3>${fmt(d, { weekday: 'short', day: 'numeric' })}</h3><ul class="plog">${dayEntries(k, map)}</ul></div>`; };
  const sub = `${fmt(s, { day: 'numeric', month: 'short' })} – ${fmt(addDays(s, 6), { day: 'numeric', month: 'short', year: 'numeric' })}`;
  if (o.size === 'A4') return [page('Settimana', sub, [0, 1, 2, 3, 4, 5, 6].map(day).join(''), 'finestra')];
  return [page('Settimana', sub, [0, 1, 2, 3].map(day).join(''), 'finestra'), page('Settimana', sub, [4, 5, 6].map(day).join('') + `<div class="pwday"><h3>Note</h3>${dots('16mm')}</div>`)];
}
async function pMonth(o) {
  const f = fromDk(o.from), s = new Date(f.getFullYear(), f.getMonth(), 1), e = addMonths(s, 1), map = await evsFor(s, e), S = A.state();
  let rows = '';
  for (let d = new Date(s); d < e; d = addDays(d, 1)) {
    const k = dk(d), w = (d.getDay() + 6) % 7, it = [...(map[k] || []).map(x => (x.allDay ? '' : String(x.start.getHours()).padStart(2, '0') + ':' + String(x.start.getMinutes()).padStart(2, '0') + ' ') + esc(x.title)), ...(S.logs[k] || []).filter(x => x.type !== 'note').map(x => esc(x.text))];
    rows += `<div class="pm ${w > 4 ? 'we' : ''}"><b>${d.getDate()}</b><i>${WD[w][0]}</i><span>${it.join(' · ')}</span></div>`;
  }
  const mt = (S.logs[dk(s).slice(0, 7)] || []).map(x => `<li><b>${(SYM[x.type] || SYM.task)[x.status] || '•'}</b>${esc(x.text)}</li>`).join('');
  return [page(fmt(s, { month: 'long' }), String(s.getFullYear()), `<div class="pmonth">${rows}</div>`, 'cestino'), page('Obiettivi del mese', fmt(s, { month: 'long', year: 'numeric' }), `<ul class="plog">${mt}</ul>${lines(o.size === 'A6' ? 12 : 20)}`)];
}
function pHabits(o) {
  const S = A.state(), f = fromDk(o.from), s = new Date(f.getFullYear(), f.getMonth(), 1), n = new Date(s.getFullYear(), s.getMonth() + 1, 0).getDate();
  const hs = S.habits.length ? S.habits.map(h => h.name) : ['', '', '', '', '', ''];
  const tbl = `<table class="ptrack"><tr><th></th>${Array.from({ length: n }, (_, i) => `<th>${i + 1}</th>`).join('')}</tr>${hs.map(h => `<tr><td class="hn">${esc(h)}</td>${Array.from({ length: n }, (_, i) => { const k = dk(new Date(s.getFullYear(), s.getMonth(), i + 1)); const on = S.habits.find(x => x.name === h) && (S.habitLog[k] || []).includes(S.habits.find(x => x.name === h).id); return `<td>${on ? '●' : '○'}</td>`; }).join('')}</tr>`).join('')}</table>`;
  return [page('Abitudini', fmt(s, { month: 'long', year: 'numeric' }), tbl, 'tazza')];
}
function pVisite(o) {
  const c = (A.state().care || {}), v = (c.visits || []).filter(x => !x.done).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const rows = v.map(x => `<div class="pv"><div class="pvd"><b>${fromDk(x.date).getDate()}</b>${fmt(fromDk(x.date), { month: 'short' })}</div><div><b>${esc(x.title)}</b>${x.time ? ' · ' + esc(x.time) : ''}<br><small>${esc(x.place || '')}${x.bring ? ' · porta: ' + esc(x.bring) : ''}</small>${x.notes ? `<br><small>Domande: ${esc(x.notes)}</small>` : ''}</div></div>`).join('');
  return [page('Visite mediche', 'in programma', rows + blankVisits(v.length ? 2 : 4), 'finestra')];
}
const blankVisits = n => Array.from({ length: n }, () => `<div class="pv blank"><div class="pvd"><b>&nbsp;</b>&nbsp;</div><div class="pvl"><div></div><div></div></div></div>`).join('');
function pImportanti(o) {
  const c = (A.state().care || {}), x = (c.important || []).filter(i => !i.done);
  return [page('Cose importanti', 'da non dimenticare', `<ul class="pcheck">${x.map(i => `<li>${box}${i.prio ? '★ ' : ''}${esc(i.text)}${i.date ? ` <small>entro ${fmt(fromDk(i.date), { day: 'numeric', month: 'short' })}</small>` : ''}</li>`).join('')}${'<li>' + box + '<span class="ul"></span></li>'.repeat(o.size === 'A6' ? 6 : 10)}</ul>`, 'lettera')];
}
function pCura(o) {
  const c = (A.state().care || {}), g = c.gestures || ['Acqua', 'Pausa', 'Aria aperta', 'Pasto con calma', 'Un messaggio a chi amo', 'A letto presto'];
  const s = startOfWeek(fromDk(o.from));
  return [page('Prenditi cura di te', `settimana dal ${fmt(s, { day: 'numeric', month: 'short' })}`, `<table class="ptrack wk"><tr><th></th>${WD.map(w => `<th>${w}</th>`).join('')}</tr>${g.map(t => `<tr><td class="hn">${esc(t)}</td>${WD.map(() => `<td>${I.ic('heart', 9)}</td>`).join('')}</tr>`).join('')}</table><p class="pnote">Colora il cuoricino quando ti prendi cura di te.</p>`, 'tazza')];
}
function pJar(o) {
  const c = (A.state().care || {}), j = (c.jar || []).slice(-(o.size === 'A6' ? 8 : 14));
  return [page('Cose belle', 'il mio barattolo', `${j.map(x => `<div class="pj"><small>${fmt(fromDk(x.date), { day: 'numeric', month: 'short' })}</small>${esc(x.text)}</div>`).join('')}${'<div class="pj blank"><small>__/__</small></div>'.repeat(Math.max(3, (o.size === 'A6' ? 8 : 14) - j.length))}`, 'cestino')];
}

// ---------- kit di pagine vuote ----------
function kit(o) {
  pageN = 0;
  const a6 = o.size === 'A6', y = new Date().getFullYear(), P = [];
  const hours = a6 ? [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22] : [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23];
  // copertina
  P.push(`<section class="ppage cover">${corner('tl', 1)}${corner('tr', 2)}${corner('bl', 4)}${corner('br', 5)}
    <div class="wreathbox"><svg class="wreath" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="50" fill="none" stroke="#a9bea4" stroke-width=".9"/>
    ${Array.from({ length: 20 }, (_, i) => { const a = i / 20 * Math.PI * 2, x = 60 + 50 * Math.cos(a), yy = 60 + 50 * Math.sin(a); return i % 3 === 0 ? fl(x, yy, 7, PAL[i % 6], i * 20) : lf(x, yy, a * 57 + (i % 2 ? 40 : -40), 1.1); }).join('')}</svg>${I.scene('cestino', 120)}</div>
    <h1>Il mio journal</h1><div class="cy">${y}</div>
    <div class="pname">di ______________________</div></section>`);
  // legenda
  P.push(page('Legenda', 'come leggo le mie pagine', `<div class="pkey2">${[['•', 'da fare', 0], ['×', 'fatto', 1], ['>', 'spostato', 2], ['<', 'nel futuro', 3], ['○', 'evento', 4], ['●', 'è successo', 5], ['–', 'nota', 0], ['★', 'importante', 2], ['♡', 'per me', 4]].map(([s, t, c]) => `<div><b style="background:${PAL[c]}">${s}</b>${t}</div>`).join('')}</div>
    ${pbox('Il mio umore', `<div class="moodkey">${['giù', 'così', 'ok', 'bene', 'top'].map((t, i) => `<div>${I.mood(i + 1, a6 ? 16 : 22)}<span>${t}</span></div>`).join('')}</div>`, 1)}`, 'lettera'));
  // giornaliera
  P.push(page('Oggi', 'data ___ / ___ / ______', `<div class="pcols">
      ${pbox('Programma', `<div class="phours">${hours.map(h => `<div><b>${h}</b><span></span></div>`).join('')}</div>`, 0, 'col')}
      <div class="col">${pbox('Da fare', `<ul class="pcheck">${('<li>' + box + '<span class="ul"></span></li>').repeat(a6 ? 6 : 8)}</ul>`, 2)}
        ${pbox('Acqua', drops(8), 5)}${pbox('Umore', moodRow(a6 ? 13 : 18), 3)}</div></div>
    ${pbox('Una cosa bella di oggi', lines(2), 4)}`, 'tazza'));
  // settimana (2 pagine)
  const wd = (d, i) => pbox(d, `<div class="wdots"></div>`, i, 'wk');
  P.push(page('Settimana', 'dal _____ al _____', ['Lunedì', 'Martedì', 'Mercoledì'].map(wd).join('') + pbox('Obiettivi della settimana', `<ul class="pcheck">${('<li>' + box + '<span class="ul"></span></li>').repeat(3)}</ul>`, 3), 'finestra'));
  P.push(page('Settimana', '', ['Giovedì', 'Venerdì', 'Sabato', 'Domenica'].map((d, i) => wd(d, i + 3)).join(''), 'ombrello'));
  // mese: calendario + log
  P.push(page('Il mio mese', 'mese di ____________', `<div class="pgrid">${['L', 'M', 'M', 'G', 'V', 'S', 'D'].map((w, i) => `<div class="gh" style="background:${PAL[i % 6]}">${w}</div>`).join('')}${'<div class="gc"><i></i></div>'.repeat(35)}</div>
    <div class="pcols">${pbox('Obiettivi', `<ul class="pcheck">${('<li>' + box + '<span class="ul"></span></li>').repeat(3)}</ul>`, 1, 'col')}${pbox('Da ricordare', lines(3), 4, 'col')}</div>`, 'cestino'));
  P.push(page('Mese a colpo d\'occhio', '', `<div class="pmonth2">${Array.from({ length: 31 }, (_, i) => `<div style="--bc:${PAL[i % 6]}"><b>${i + 1}</b><i></i><span></span></div>`).join('')}</div>`));
  // abitudini
  const half = (a, b) => `<table class="ptrack2 half"><tr><th></th><th></th>${Array.from({ length: b - a + 1 }, (_, i) => `<th>${a + i}</th>`).join('')}</tr>${iconRow.slice(0, a6 ? 7 : 10).map((ic, r) => `<tr style="--bc:${PAL[r % 6]}"><td class="ti">${I.ic(ic, 9)}</td><td class="hn"></td>${'<td><span></span></td>'.repeat(b - a + 1)}</tr>`).join('')}</table>`;
  P.push(page('Abitudini', 'mese di ____________', half(1, 16) + half(17, 31) + `<p class="pnote">Scrivi l'abitudine accanto all'icona e colora un cerchietto ogni giorno.</p>`, 'tazza'));
  // umore del mese
  P.push(page('Umore del mese', 'mese di ____________', `<div class="hgrid">${Array.from({ length: 31 }, (_, i) => `<div><svg viewBox="0 0 24 22"><path d="M12 20S2 13.5 2 7.5A5 5 0 0 1 12 5a5 5 0 0 1 10 2.5C22 13.5 12 20 12 20z" fill="#fff" stroke="#d6a79c" stroke-width="1"/></svg><small>${i + 1}</small></div>`).join('')}</div>
    ${pbox('Colori', `<div class="moodkey">${['giù', 'così', 'ok', 'bene', 'top'].map((t, i) => `<div><span class="sw" style="background:${['#E3DAEC', '#DCCFC2', '#F2E6BC', '#F3D4CC', '#D6E3D2'][i]}"></span>${I.mood(i + 1, 12)}<span>${t}</span></div>`).join('')}</div>`, 2)}`, 'ombrello'));
  // visite (2 schede per pagina)
  const vcard = i => `<div class="pvcard" style="--bc:${PAL[i % 6]}"><div class="vh">${I.ic('calendar', 10)} Visita</div>
    <div class="vf"><span>Data</span><i></i><span>Ora</span><i></i></div><div class="vf"><span>Medico</span><i></i></div><div class="vf"><span>Dove</span><i></i></div>
    <div class="vf"><span>Da portare</span><i></i></div><div class="vf"><span>Domande</span><i></i></div><div class="vf"><span>Com'è andata</span><i></i></div></div>`;
  P.push(page('Visite mediche', 'per non dimenticare niente', vcard(0) + vcard(3), 'finestra'));
  // cose importanti
  P.push(page('Cose importanti', 'da non dimenticare', `<div class="pimp">${Array.from({ length: a6 ? 9 : 14 }, (_, i) => `<div><svg viewBox="0 0 24 24"><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z" fill="#fff" stroke="#d4b06a" stroke-width="1.2"/></svg><span class="ul"></span><em>entro ___/___</em></div>`).join('')}</div>`, 'lettera'));
  // cura di sé
  const gest = [['drop', 'Acqua'], ['leaf', 'Aria aperta'], ['sun', 'Una pausa vera'], ['heart', 'Un messaggio a chi amo'], ['book', 'Qualcosa solo per me'], ['moon', 'A letto presto'], ['sparkle', '']];
  P.push(page('Prenditi cura di te', 'settimana dal _______', `<table class="ptrack2 wk"><tr><th></th><th></th>${['L', 'M', 'M', 'G', 'V', 'S', 'D'].map(w => `<th>${w}</th>`).join('')}</tr>${gest.map(([ic, t], r) => `<tr style="--bc:${PAL[r % 6]}"><td class="ti">${I.ic(ic, 10)}</td><td class="hn">${t}</td>${'<td><svg viewBox="0 0 24 22"><path d="M12 20S2 13.5 2 7.5A5 5 0 0 1 12 5a5 5 0 0 1 10 2.5C22 13.5 12 20 12 20z" fill="#fff" stroke="#d6a79c" stroke-width="1.4"/></svg></td>'.repeat(7)}</tr>`).join('')}</table>
    ${pbox('Questa settimana mi regalo…', lines(2), 4)}`, 'tazza'));
  // cose belle: note adesive
  P.push(page('Cose belle', 'il mio barattolo', `<div class="pnotes">${Array.from({ length: a6 ? 6 : 8 }, (_, i) => `<div class="sn" style="--bc:${PAL[i % 6]};--r:${[-2, 1.5, -1, 2, -1.5, 1, -2, 1.5][i]}deg"><small>___/___</small><div class="ln"></div><div class="ln"></div></div>`).join('')}</div>`, 'cestino'));
  // routine viso con illustrazioni dei prodotti
  const rv = (title, steps, sc) => page('Routine viso', title, `<table class="prv"><tr><th></th><th></th>${['L', 'M', 'M', 'G', 'V', 'S', 'D'].map(w => `<th>${w}</th>`).join('')}</tr>${steps.map(([lab, kind, col]) => `<tr><td class="ra">${I.art(kind, col, a6 ? 22 : 30)}</td><td class="rl"><b>${lab}</b><i></i></td>${'<td>' + box + '</td>'.repeat(1)}${('<td>' + box + '</td>').repeat(6)}</tr>`).join('')}</table>`, sc);
  const C = I.C;
  P.push(rv('mattina ☀', [['Detersione', 'pump', C.cipria], ['Tonico', 'spray', C.menta], ['Siero', 'dropper', C.pesca], ['Contorno occhi', 'eye', C.beige], ['Crema', 'jar', C.rosa], ['Protezione solare', 'spf', C.burro]], 'finestra'));
  P.push(rv('sera ☾', [['Struccaggio', 'makeup', C.cipria], ['Detersione', 'pump', C.cipria], ['Trattamento', 'ampoule', C.lavanda], ['Siero', 'dropper', C.lavanda], ['Crema notte', 'jar', C.lavanda], ['Maschera', 'mask', C.salvia]], 'cagnolino'));
  return P;
}

// ---------- vista "Stampa" ----------
A.views.print = () => `<div class="head"><div><h1>Stampa</h1><div class="sub">pagine da forare per il raccoglitore</div></div></div>
  <form id="printF" class="card pform">
    <label>Cosa stampare<select name="kind">
      <optgroup label="Pagine vuote"><option value="kit">Kit completo di pagine vuote (14 pagine)</option></optgroup>
      <optgroup label="Il tuo journal"><option value="giorni">Pagine giornaliere</option><option value="settimana">Settimana</option><option value="mese">Mese</option><option value="abitudini">Abitudini del mese</option></optgroup>
      <optgroup label="Per te"><option value="visite">Visite mediche</option><option value="importanti">Cose importanti</option><option value="cura">Prenditi cura di te (settimana)</option><option value="barattolo">Barattolo delle cose belle</option></optgroup>
      <optgroup label="Beauty"><option value="b-operativo">Routine con checkbox</option><option value="b-estetico">Routine stile journal</option><option value="b-prodotti">Scheda prodotti</option><option value="b-calendario">Calendario beauty</option><option value="b-routine">Routine settimanale</option><option value="b-diario">Diario della pelle</option></optgroup>
    </select></label>
    <div class="two"><label>Formato<select name="size"><option value="A6" selected>A6 (10,5×14,8 cm)</option><option value="A5">A5</option><option value="A4">A4</option></select></label>
      <label>Dal giorno<input type="date" name="from" value="${dk(today())}"></label></div>
    <label>Quanti giorni (solo pagine giornaliere)<input type="number" name="days" min="1" max="31" value="7"></label>
    <label class="chk"><input type="checkbox" name="holes" checked> Lascia il margine per i fori</label>
    <div class="two"><label>Raccoglitore<select name="rings"><option value="6" selected>6 anelli</option><option value="4">4 fori (80 mm)</option><option value="2">2 fori (80 mm)</option><option value="no">Senza segni</option></select></label>
      <label>Margine fori (mm)<input type="number" name="margin" min="6" max="40" value="15"></label></div>
    <label class="chk"><input type="checkbox" name="duplex" checked> Fronte/retro (margine alternato)</label>
    <button class="btn" type="submit">${I.ic('printer', 16)} Crea e stampa</button>
    <p class="muted">Nella finestra di stampa scegli il formato carta <b>A6</b> (o la stampante), scala 100%. Su iPhone: Condividi → Stampa; per il PDF allarga l'anteprima con due dita e poi Condividi. Da computer con Chrome il formato si imposta da solo.</p>
  </form>
  <div class="card"><h2>Consigli per forare</h2><p class="muted">Ogni pagina esce con i cerchietti dove forare, alle distanze standard del raccoglitore scelto (6 anelli: 19-19-57-19-19 mm in A6). Fronte/retro: i segni stanno sul lato giusto di ogni facciata. Con la perforatrice regolabile centra la punta nei cerchietti; stampa prima una pagina di prova e appoggiala sul raccoglitore.</p></div>`;

document.addEventListener('submit', async e => {
  if (e.target.id !== 'printF') return;
  e.preventDefault();
  const fd = new FormData(e.target), k = fd.get('kind');
  const o = { kind: k, size: fd.get('size'), from: fd.get('from') || dk(today()), days: fd.get('days'), holes: !!fd.get('holes'), duplex: !!fd.get('duplex'), margin: +fd.get('margin'), rings: fd.get('rings') || '6' };
  try {
    if (k.startsWith('b-')) { window.BEAUTY.buildPrint(Object.assign({}, o, { kind: k.slice(2) })); }
    else {
      const fn = { kit, giorni: pDays, settimana: pWeek, mese: pMonth, abitudini: pHabits, visite: pVisite, importanti: pImportanti, cura: pCura, barattolo: pJar }[k];
      render(await fn(o), o);
    }
    setTimeout(() => { try { window.BUJO_THEME && window.BUJO_THEME.light && window.BUJO_THEME.light(); window.print(); } catch { A.flash('Stampa non disponibile qui.'); } }, 300);
  } catch (err) { A.flash('Non sono riuscita a preparare la stampa.'); }
});

window.PRINT = { render, kit, build: async o => { const fn = { kit, giorni: pDays, settimana: pWeek, mese: pMonth, abitudini: pHabits, visite: pVisite, importanti: pImportanti, cura: pCura, barattolo: pJar }[o.kind]; render(await fn(o), o); } };
})();

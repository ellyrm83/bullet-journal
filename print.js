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
  const css = o.duplex && o.holes
    ? `@page{size:${dim};margin:${v}mm ${out}mm ${v}mm ${m}mm}@page :left{margin-left:${out}mm;margin-right:${m}mm}@page :right{margin-left:${m}mm;margin-right:${out}mm}`
    : `@page{size:${dim};margin:${v}mm ${out}mm ${v}mm ${m}mm}`;
  const el = $('#print');
  el.className = 'print sz-' + size;
  el.innerHTML = `<style>${css}</style>` + pages.join('');
}
const page = (title, sub, inner, sc) => `<section class="ppage">${sc ? `<div class="psc">${I.scene(sc, 120)}</div>` : ''}<header><h1>${title}</h1><div class="psub">${sub || ''}</div></header>${inner}<footer>${I.ic('heart', 9)} il mio journal</footer></section>`;
const dots = h => `<div class="dots" style="height:${h}"></div>`;
const lines = n => `<div class="plines">${'<div></div>'.repeat(n)}</div>`;
const moodRow = () => `<div class="pmoods">${[1, 2, 3, 4, 5].map(i => I.mood(i, 14)).join('')}</div>`;
const box = '<span class="box"></span>';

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
    const k = dk(d), w = (d.getDay() + 6) % 7, it = [...(map[k] || []).map(x => esc(x.title)), ...(S.logs[k] || []).filter(x => x.type !== 'note').map(x => esc(x.text))];
    rows += `<div class="pm ${w > 4 ? 'we' : ''}"><b>${d.getDate()}</b><i>${WD[w][0]}</i><span>${it.slice(0, 2).join(' · ')}</span></div>`;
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
  const a6 = o.size === 'A6', y = new Date().getFullYear();
  const P = [];
  P.push(`<section class="ppage cover">${I.scene('cestino', 200)}<h1>Il mio journal</h1><div class="psub">${y}</div><div class="pname">di ________________</div></section>`);
  P.push(page('Legenda', '', `<div class="pkey">${[['•', 'attività'], ['×', 'fatta'], ['>', 'migrata'], ['<', 'nel futuro'], ['○', 'evento'], ['●', 'evento avvenuto'], ['–', 'nota'], ['★', 'priorità']].map(([s, t]) => `<div><b>${s}</b>${t}</div>`).join('')}</div>${moodRow()}<p class="pnote">giù · così · ok · bene · top</p>`, 'lettera'));
  P.push(page('Oggi', 'data ____ / ____ / ________', `${dots(a6 ? '84mm' : '130mm')}<div class="pdrow"><span>Umore</span>${moodRow()}</div><div class="pdrow"><span>Acqua</span>${'<i class="drop"></i>'.repeat(8)}</div>`, 'tazza'));
  P.push(page('Settimana', 'dal ____ al ____', ['Lun', 'Mar', 'Mer', 'Gio'].map(d => `<div class="pwday"><h3>${d}</h3>${dots(a6 ? '18mm' : '34mm')}</div>`).join(''), 'finestra'));
  P.push(page('Settimana', '', ['Ven', 'Sab', 'Dom', 'Note'].map(d => `<div class="pwday"><h3>${d}</h3>${dots(a6 ? '18mm' : '34mm')}</div>`).join('')));
  P.push(page('Mese', '______________', `<div class="pmonth">${Array.from({ length: 31 }, (_, i) => `<div class="pm"><b>${i + 1}</b><i>_</i><span></span></div>`).join('')}</div>`, 'cestino'));
  P.push(page('Abitudini', 'mese di __________', `<table class="ptrack"><tr><th></th>${Array.from({ length: 31 }, (_, i) => `<th>${i + 1}</th>`).join('')}</tr>${Array.from({ length: a6 ? 7 : 10 }, () => `<tr><td class="hn"></td>${'<td>○</td>'.repeat(31)}</tr>`).join('')}</table>`, 'tazza'));
  P.push(page('Umore del mese', 'mese di __________', `<div class="pmoodgrid">${Array.from({ length: 31 }, (_, i) => `<div><small>${i + 1}</small><span></span></div>`).join('')}</div>${moodRow()}`, 'ombrello'));
  P.push(page('Visite mediche', '', blankVisits(a6 ? 4 : 7), 'finestra'));
  P.push(page('Cose importanti', 'da non dimenticare', `<ul class="pcheck">${('<li>' + box + '<span class="ul"></span></li>').repeat(a6 ? 11 : 18)}</ul>`, 'lettera'));
  P.push(page('Prenditi cura di te', 'settimana dal ________', `<table class="ptrack wk"><tr><th></th>${WD.map(w => `<th>${w}</th>`).join('')}</tr>${['Acqua', 'Una pausa vera', 'Aria aperta', 'Pasto con calma', 'Un messaggio a chi amo', 'A letto presto', ''].map(t => `<tr><td class="hn">${t}</td>${WD.map(() => `<td>${I.ic('heart', 9)}</td>`).join('')}</tr>`).join('')}</table>`, 'tazza'));
  P.push(page('Cose belle', 'il mio barattolo', '<div class="pj blank"><small>__/__</small></div>'.repeat(a6 ? 9 : 15), 'cestino'));
  P.push(page('Routine viso', 'mattina', `<ul class="pcheck">${['Detersione', 'Tonico', 'Siero', 'Contorno occhi', 'Crema', 'Protezione solare', ''].map(t => `<li>${box}${t}<span class="ul"></span></li>`).join('')}</ul>`, 'finestra'));
  P.push(page('Routine viso', 'sera', `<ul class="pcheck">${['Struccaggio', 'Detersione', 'Trattamento', 'Siero', 'Contorno occhi', 'Crema notte', 'Maschera'].map(t => `<li>${box}${t}<span class="ul"></span></li>`).join('')}</ul>`, 'cagnolino'));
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
    <label>Margine fori (mm)<input type="number" name="margin" min="6" max="40" value="15"></label>
    <label class="chk"><input type="checkbox" name="duplex" checked> Fronte/retro (margine alternato)</label>
    <button class="btn" type="submit">${I.ic('printer', 16)} Crea e stampa</button>
    <p class="muted">Nella finestra di stampa scegli il formato carta <b>A6</b> (o la stampante), scala 100%. Su iPhone: Condividi → Stampa; per il PDF allarga l'anteprima con due dita e poi Condividi. Da computer con Chrome il formato si imposta da solo.</p>
  </form>
  <div class="card"><h2>Consigli per forare</h2><p class="muted">Per un raccoglitore A6 a 6 anelli bastano 12–15 mm di margine; per uno a 2 o 4 anelli 10–12 mm. Stampa una pagina di prova e appoggiala sul raccoglitore prima di stampare tutto.</p></div>`;

document.addEventListener('submit', async e => {
  if (e.target.id !== 'printF') return;
  e.preventDefault();
  const fd = new FormData(e.target), k = fd.get('kind');
  const o = { kind: k, size: fd.get('size'), from: fd.get('from') || dk(today()), days: fd.get('days'), holes: !!fd.get('holes'), duplex: !!fd.get('duplex'), margin: +fd.get('margin') };
  try {
    if (k.startsWith('b-')) { window.BEAUTY.buildPrint(Object.assign({}, o, { kind: k.slice(2) })); }
    else {
      const fn = { kit, giorni: pDays, settimana: pWeek, mese: pMonth, abitudini: pHabits, visite: pVisite, importanti: pImportanti, cura: pCura, barattolo: pJar }[k];
      render(await fn(o), o);
    }
    setTimeout(() => { try { window.print(); } catch { A.flash('Stampa non disponibile qui.'); } }, 300);
  } catch (err) { A.flash('Non sono riuscita a preparare la stampa.'); }
});

window.PRINT = { render, kit, build: async o => { const fn = { kit, giorni: pDays, settimana: pWeek, mese: pMonth, abitudini: pHabits, visite: pVisite, importanti: pImportanti, cura: pCura, barattolo: pJar }[o.kind]; render(await fn(o), o); } };
})();

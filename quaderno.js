/* Il mio quaderno: dici quante pagine ha il tuo bullet journal di carta e l'app ti prepara
   tutte le pagine, una per una, su una griglia a puntini, da copiare a mano.
   Ogni pagina è disegnata in quadretti (1 puntino = 5 mm) e ha sotto le istruzioni per copiarla.
   Dentro ci sono già i tuoi dati veri: turni e impegni, compleanni, lune, abitudini, obiettivi. */
(() => {
'use strict';
const A = window.BUJO, I = window.ICONS;
const { esc, dk, fromDk, addDays, addMonths, today, fmt } = A;
const $ = s => document.querySelector(s);
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const WD = ['L', 'M', 'M', 'G', 'V', 'S', 'D'];
const pad = n => String(n).padStart(2, '0');
const Q = () => { const S = A.state(), q = S.quaderno = S.quaderno || {}; q.pagine = q.pagine || 100; q.inizio = q.inizio || `${today().getFullYear()}-${pad(today().getMonth() + 1)}`; q.formato = q.formato || 'A5';
  q.sez = q.sez || { calendario: 1, lista: 1, settimane: 1, abitudini: 1, umore: 1, luna: 1, soldi: 1, casa: 0, menu: 0 }; return q; };
const SEZ = [['calendario', 'Calendario del mese'], ['lista', 'Obiettivi e cose del mese'], ['settimane', 'Una pagina per ogni settimana'], ['abitudini', 'Abitudini del mese'], ['umore', 'Umore e gratitudine'], ['luna', 'Rituale di luna nuova'], ['soldi', 'Soldi del mese'], ['casa', 'Casa in ordine'], ['menu', 'Menù delle settimane']];
const FMT = { A5: [148, 210], A6: [105, 148], B5: [176, 250] };

// ---------- disegno su griglia a puntini ----------
function Pg(f) {
  const [W, H] = FMT[f] || FMT.A5, C = Math.floor((W - 10) / 5), R = Math.floor((H - 10) / 5);
  const x0 = (W - C * 5) / 2, y0 = (H - R * 5) / 2;
  const X = c => x0 + c * 5, Y = r => y0 + r * 5;
  const out = [];
  const g = {
    W, H, C, R,
    t(c, r, s, o = {}) { out.push(`<text x="${X(c)}" y="${Y(r)}" font-size="${o.s || 3.4}" ${o.mid ? 'text-anchor="middle"' : o.end ? 'text-anchor="end"' : ''} class="${o.cls || ''}" fill="${o.col || '#4a3540'}">${esc(s)}</text>`); },
    box(c, r, w, h, o = {}) { out.push(`<rect x="${X(c)}" y="${Y(r)}" width="${w * 5}" height="${h * 5}" rx="${o.rx ?? 1.2}" fill="${o.fill || 'none'}" stroke="${o.col || '#7A2E4C'}" stroke-width="${o.sw || .35}"/>`); },
    line(c1, r1, c2, r2, o = {}) { out.push(`<line x1="${X(c1)}" y1="${Y(r1)}" x2="${X(c2)}" y2="${Y(r2)}" stroke="${o.col || '#c9a5b3'}" stroke-width="${o.sw || .3}" ${o.dash ? 'stroke-dasharray="1 1"' : ''}/>`); },
    circ(c, r, rad, o = {}) { out.push(`<circle cx="${X(c)}" cy="${Y(r)}" r="${rad * 5}" fill="${o.fill || 'none'}" stroke="${o.col || '#7A2E4C'}" stroke-width="${o.sw || .35}"/>`); },
    raw(s) { out.push(s); }, X, Y,
    svg() {
      let dots = '';
      for (let c = 0; c <= C; c++) for (let r = 0; r <= R; r++) dots += `<circle cx="${X(c)}" cy="${Y(r)}" r=".28"/>`;
      return `<svg class="qsvg keep" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg"><rect width="${W}" height="${H}" fill="#fffdf9"/><g fill="#d8cdd2">${dots}</g>${out.join('')}</svg>`;
    }
  };
  return g;
}
const titolo = (g, t, sub) => { g.t(1, 2.4, t, { s: 6.2, cls: 'qh' }); if (sub) g.t(1, 3.6, sub, { s: 2.6, col: '#9a7f8b' }); };

// ---------- dati veri ----------
async function eventiMese(y, m) {
  try { const s = new Date(y, m, 1), e = new Date(y, m + 1, 1); return A.byDay(await A.fetchEvents(s, e)); } catch { return {}; }
}
const corto = t => { t = String(t || '').trim(); const m = t.match(/^(🔄\s*)?(\d{1,2}(:\d{2})?[–-]\d{1,2}(:\d{2})?)\s+Turno$/i); if (m) return m[2].replace(':00', ''); if (/^(riposo|r1|r2)\b/i.test(t)) return 'R'; if (/^(ferie|fer)\b/i.test(t)) return 'FER'; return t.length > 11 ? t.slice(0, 10) + '…' : t; };
function compleanni(y, m) { const x = (A.state().extra || {}).contatti || [], out = {}; x.forEach(c => { if (!c.comp) return; const [mm, dd] = c.comp.slice(-5).split('-').map(Number); if (mm - 1 === m) (out[dd] = out[dd] || []).push(c.nome.split(' ')[0]); }); return out; }
function lune(y, m) { const L = window.LUNE, o = {}; if (!L || !L.phasesBetween) return o; L.phasesBetween(new Date(y, m, 1), new Date(y, m + 1, 0)).forEach(p => { if (p.q === 0 || p.q === 2) o[+p.key.slice(8)] = p.q === 0 ? '●' : '○'; }); return o; }

// ---------- le pagine ----------
const T = {};
T.copertina = (g, o) => { const y = o.y; g.t(g.C / 2, g.R * .38, 'Bullet Journal', { s: 11, mid: 1, cls: 'qh' }); g.t(g.C / 2, g.R * .38 + 3, String(y), { s: 8, mid: 1, col: '#b2557a' }); g.t(g.C / 2, g.R * .38 + 6, (A.state().care || {}).name || 'Elisa', { s: 4.2, mid: 1, col: '#9a7f8b' });
  g.circ(g.C / 2, g.R * .38 - 7, 2.2, { col: '#d4a0b3' }); return ['Scrivi il titolo a metà pagina, grande, in corsivo.', `Sotto, l'anno ${y} e il tuo nome.`, 'Sopra, un piccolo cerchio o una luna come decorazione.']; };
T.indice = (g, o) => { titolo(g, 'Indice', o.n > 1 ? 'seconda parte' : ''); for (let r = 5; r < g.R - 1; r += 2) { g.line(1, r + .4, g.C - 5, r + .4); g.t(g.C - 1, r, '___', { s: 3, end: 1, col: '#c9a5b3' }); }
  return ['Titolo "Indice" in alto a sinistra, sulla seconda riga di puntini.', 'Poi una riga ogni 2 quadretti: a sinistra cosa c\'è, a destra il numero di pagina.', 'Riempilo man mano che usi il quaderno.']; };
T.legenda = g => { titolo(g, 'Legenda'); const K = [['•', 'cosa da fare'], ['×', 'fatta'], ['>', 'spostata a un altro giorno'], ['<', 'spostata nel log futuro'], ['○', 'evento / appuntamento'], ['–', 'nota'], ['★', 'importante'], ['♡', 'cosa bella'], ['☾', 'luna nuova / rituale']];
  K.forEach(([s, l], i) => { g.t(2, 6 + i * 2.4, s, { s: 5, mid: 1, col: '#b2557a' }); g.t(4, 6 + i * 2.4, l, { s: 3.6 }); });
  g.t(1, 6 + K.length * 2.4 + 2, 'Colori', { s: 4.4, cls: 'qh' }); [['rosa', 'lavoro e turni'], ['lilla', 'famiglia'], ['verde', 'salute e allenamento'], ['giallo', 'soldi']].forEach(([c, l], i) => { g.box(2, 6 + K.length * 2.4 + 3 + i * 2, 1, 1); g.t(4, 6 + K.length * 2.4 + 3.8 + i * 2, `${c}: ${l}`, { s: 3.3 }); });
  return ['Un simbolo per riga, ogni 2 quadretti e mezzo, con la spiegazione accanto.', 'Sotto, i colori: un quadratino colorato e cosa significa.']; };
T.anno = (g, o) => { const y = o.y, m0 = o.half * 6; titolo(g, `Il ${y}`, o.half ? 'luglio – dicembre' : 'gennaio – giugno');
  const cw = Math.floor((g.C - 2) / 2), ch = Math.floor((g.R - 6) / 3);
  for (let i = 0; i < 6; i++) { const m = m0 + i, cx = 1 + (i % 2) * (cw + 1), cy = 5 + Math.floor(i / 2) * ch, d1 = new Date(y, m, 1), gg = new Date(y, m + 1, 0).getDate(), off = (d1.getDay() + 6) % 7, cb = compleanni(y, m);
    g.t(cx, cy + .6, MESI[m], { s: 3.6, cls: 'qh' });
    const sx = cw / 7; WD.forEach((w, k) => g.t(cx + k * sx + .3, cy + 1.8, w, { s: 2, col: '#b098a4' }));
    for (let d = 1; d <= gg; d++) { const p = off + d - 1; g.t(cx + (p % 7) * sx + .3, cy + 3 + Math.floor(p / 7) * 1.1, String(d), { s: 2.2, col: cb[d] ? '#d8628a' : '#4a3540' }); }
  } return ['Due colonne per tre righe di mesi: ogni mese occupa metà larghezza.', 'Sotto il nome del mese le iniziali dei giorni, poi i numeri in 7 colonne.', 'I numeri in rosa sono i compleanni dei tuoi contatti: segnali con un cuoricino.']; };
T.futuro = (g, o) => { const y = o.y, m0 = o.m0; titolo(g, 'Log futuro', `${MESI[m0 % 12]} – ${MESI[(m0 + 2) % 12]}`); const h = Math.floor((g.R - 5) / 3);
  for (let i = 0; i < 3; i++) { const m = (m0 + i) % 12, yy = y + Math.floor((m0 + i) / 12), cb = compleanni(yy, m); g.box(1, 5 + i * h, g.C - 2, h - 1); g.t(2, 6.4 + i * h, MESI[m], { s: 3.8, cls: 'qh' });
    const righe = Object.keys(cb).slice(0, h - 3).map(d => `${d} · compleanno di ${cb[d].join(', ')}`); righe.forEach((r, k) => g.t(2, 8 + i * h + k * 1.4, '○ ' + r, { s: 2.6 })); }
  return ['Tre riquadri uguali, uno per mese, larghi tutta la pagina.', 'In ogni riquadro scrivi le cose da ricordare di quel mese: le cose lontane nel tempo vanno qui.', 'Ho già messo i compleanni che conosco.']; };
T.obiettivi = (g, o) => { titolo(g, `I miei obiettivi ${o.y}`); const ob = ((A.state().anno || {}).obiettivi || []).filter(x => !x.chiuso).slice(0, 3);
  const h = Math.floor((g.R - 5) / 3);
  for (let i = 0; i < 3; i++) { const x = ob[i]; g.circ(2, 6 + i * h, .7, { fill: '#fbe1ea' }); g.t(2, 6.4 + i * h, String(i + 1), { s: 3, mid: 1 }); g.t(3.5, 6.4 + i * h, x ? x.t : '', { s: 3.6 }); g.line(3.5, 6.8 + i * h, g.C - 1, 6.8 + i * h);
    for (let k = 0; k < h - 3; k++) { g.box(3.5, 7.8 + i * h + k * 1.4, .8, .8, { rx: .2 }); const p = x && x.passi[k]; if (p) g.t(4.8, 8.5 + i * h + k * 1.4, p.t, { s: 2.6 }); } }
  return ['Tre obiettivi, ognuno con il suo numero in un cerchietto.', 'Sotto ogni obiettivo i piccoli passi, con un quadratino da spuntare.', ob.length ? 'Ho già scritto i tuoi obiettivi e i loro passi.' : 'Scrivi i tuoi obiettivi: li trovi anche nel journal in Obiettivi in passi.']; };
T.ruota = g => { titolo(g, 'Ruota della vita', 'da 1 a 10, ogni mese un colore'); const cx = g.C / 2, cy = 5 + (g.R - 5) / 2 - 2, rr = Math.min(g.C, g.R - 10) / 2 - 1, AR = ['Salute', 'Lavoro', 'Soldi', 'Amore', 'Famiglia', 'Amicizie', 'Crescita', 'Divertimento'];
  for (let k = 1; k <= 5; k++) g.circ(cx, cy, rr * k / 5, { col: k === 5 ? '#7A2E4C' : '#e3c6d3', sw: k === 5 ? .4 : .25 });
  AR.forEach((a, i) => { const an = -Math.PI / 2 + i * Math.PI / 4; g.line(cx, cy, cx + Math.cos(an) * rr, cy + Math.sin(an) * rr, { col: '#c9a5b3' }); const an2 = an + Math.PI / 8; g.t(cx + Math.cos(an2) * (rr + 1.4), cy + Math.sin(an2) * (rr + 1.4) + .3, a, { s: 2.6, mid: 1 }); });
  return ['Un cerchio grande al centro, con 4 cerchi più piccoli dentro (ogni cerchio = 2 punti).', 'Dividilo in 8 spicchi con 4 righe che passano dal centro.', 'Scrivi fuori il nome di ogni parte della vita e colora lo spicchio fino al voto che ti dai.']; };
T.leggi = g => { titolo(g, 'Le leggi della manifestazione', 'una a settimana: spunta quando l\'hai vissuta'); const L = ['Attrazione', 'Vibrazione', 'Intenzione', 'Azione ispirata', 'Distacco', 'Gratitudine', 'Specchio', 'Corrispondenza', 'Causa ed effetto', 'Ritmo', 'Polarità', 'Ricevere'];
  L.forEach((l, i) => { const r = 6 + i * 2.6; g.t(1, r, l, { s: 3.3 }); for (let k = 0; k < 4; k++) g.box(g.C - 5 + k * 1.1, r - .8, .8, .8, { rx: .2 }); g.line(1, r + .8, g.C - 1, r + .8, { dash: 1 }); });
  return ['Dodici righe, una per legge, ogni 2 quadretti e mezzo.', 'A destra quattro quadratini: uno per ogni volta che la vivi nel mese.', 'Nel journal, la legge di ogni giorno ha la sua domanda e il suo gesto.']; };
T.mese = async (g, o) => { const { y, m } = o, d1 = new Date(y, m, 1), gg = new Date(y, m + 1, 0).getDate(), off = (d1.getDay() + 6) % 7, ev = await eventiMese(y, m), cb = compleanni(y, m), lu = lune(y, m);
  titolo(g, MESI[m], String(y)); const cw = Math.floor((g.C - 2) / 7), rows = Math.ceil((off + gg) / 7), rh = Math.floor((g.R - 7) / rows);
  WD.forEach((w, k) => g.t(1 + k * cw + cw / 2, 5.6, w, { s: 2.8, mid: 1, col: '#b2557a' }));
  for (let r = 0; r <= rows; r++) g.line(1, 6 + r * rh, 1 + 7 * cw, 6 + r * rh, { col: '#d4b3c0' });
  for (let k = 0; k <= 7; k++) g.line(1 + k * cw, 6, 1 + k * cw, 6 + rows * rh, { col: '#d4b3c0' });
  for (let d = 1; d <= gg; d++) { const p = off + d - 1, cx = 1 + (p % 7) * cw, cy = 6 + Math.floor(p / 7) * rh, k = `${y}-${pad(m + 1)}-${pad(d)}`;
    g.t(cx + .3, cy + .9, String(d) + (lu[d] ? ' ' + lu[d] : ''), { s: 2.5, col: '#7A2E4C' });
    const items = (ev[k] || []).map(e => corto(e.title)).concat((cb[d] || []).map(n => '♡ ' + n)); items.slice(0, Math.max(1, rh * 2 - 2)).forEach((t, i) => g.t(cx + .3, cy + 1.9 + i * .9, t, { s: 1.8, col: '#4a3540' })); }
  return [`Sette colonne da ${cw} quadretti e ${rows} righe da ${rh}: disegna la griglia con le righe sottili.`, 'In alto a sinistra di ogni casella il numero del giorno.', 'Ho già scritto dentro turni, impegni e compleanni. ● è la luna nuova, ○ la luna piena.']; };
T.lista = (g, o) => { const { y, m } = o, S = A.state(), mm = `${y}-${pad(m + 1)}`, riq = ((S.extra || {}).mese || {})[mm] || {}; titolo(g, `${MESI[m]} · il mese`, 'obiettivi, cose da fare, affermazione');
  const h = Math.floor((g.R - 10) / 2), half = Math.floor((g.C - 3) / 2);
  g.box(1, 5, half, h); g.t(1.6, 6.3, 'Obiettivi del mese', { s: 3.2, cls: 'qh' }); (riq.obiettivi || []).slice(0, h - 2).forEach((x, i) => g.t(1.6, 7.8 + i * 1.3, '• ' + x.t, { s: 2.5 }));
  g.box(2 + half, 5, half, h); g.t(2.6 + half, 6.3, 'Da fare', { s: 3.2, cls: 'qh' });
  g.box(1, 6 + h, half, h); g.t(1.6, 7.3 + h, 'Da comprare', { s: 3.2, cls: 'qh' }); (riq.spesa || []).slice(0, h - 2).forEach((x, i) => g.t(1.6, 8.8 + h + i * 1.3, '• ' + x.t, { s: 2.5 }));
  g.box(2 + half, 6 + h, half, h); g.t(2.6 + half, 7.3 + h, 'Piccole gioie', { s: 3.2, cls: 'qh' });
  g.box(1, g.R - 3.5, g.C - 2, 3, { fill: '#fdf0f4' }); g.t(g.C / 2, g.R - 1.6, 'La mia affermazione del mese: ____________', { s: 2.8, mid: 1, col: '#b2557a' });
  return ['Quattro riquadri uguali, due per riga, con un quadretto di spazio in mezzo.', 'Sotto, una striscia larga tutta la pagina per l\'affermazione del mese.', 'Se nel journal hai riempito "Il mese a riquadri", ho già copiato qui obiettivi e spesa.']; };
T.abitudini = (g, o) => { const { y, m } = o, gg = new Date(y, m + 1, 0).getDate(), S = A.state(), H = (S.habits || []).map(h => h.name); while (H.length < 8) H.push('');
  titolo(g, 'Abitudini', MESI[m]); const rows = Math.min(H.length, Math.floor((g.R - 7) / 2)), lw = 7, cw = (g.C - 2 - lw) / gg;
  for (let d = 1; d <= gg; d++) g.t(1 + lw + (d - .5) * cw, 5.6, String(d), { s: 1.6, mid: 1, col: '#b098a4' });
  H.slice(0, rows).forEach((h, i) => { const r = 6.5 + i * 2; g.t(1, r + .9, h, { s: 2.6 }); for (let d = 0; d < gg; d++) g.circ(1 + lw + (d + .5) * cw, r + .6, Math.min(.32, cw * .38), { col: '#c9a5b3', sw: .25 }); });
  return [`A sinistra ${lw} quadretti per il nome dell'abitudine, a destra un pallino per ogni giorno del mese.`, 'Una riga ogni 2 quadretti.', H.some(Boolean) ? 'Ho scritto le abitudini che segui nel journal.' : 'Scrivi le tue abitudini: acqua, movimento, lettura…']; };
T.umore = (g, o) => { const { y, m } = o, gg = new Date(y, m + 1, 0).getDate(); titolo(g, 'Come mi sento', `${MESI[m]} · e le cose belle`);
  const per = 7, sz = Math.floor((g.C - 2) / per); for (let d = 0; d < gg; d++) { const cx = 1 + (d % per) * sz + sz / 2, cy = 6.5 + Math.floor(d / per) * (sz + .6); g.circ(cx, cy, sz * .38); g.t(cx, cy + .5, String(d + 1), { s: 2.2, mid: 1, col: '#b098a4' }); }
  const top = 6.5 + Math.ceil(gg / per) * (sz + .6) + 1; ['benissimo', 'bene', 'ok', 'così così', 'giù'].forEach((l, i) => { g.box(1 + i * 5.4, top, .8, .8, { rx: .2 }); g.t(2.2 + i * 5.4, top + .7, l, { s: 2.2 }); });
  g.t(1, top + 3, 'Grazie per…', { s: 3.4, cls: 'qh' }); for (let r = top + 4.5; r < g.R - .5; r += 1.6) g.line(1, r, g.C - 1, r, { dash: 1 });
  return ['Un cerchio per ogni giorno del mese, 7 per riga: lo colori con il colore del tuo umore.', 'Sotto la legenda dei colori, poi le righe per la gratitudine.']; };
T.luna = (g, o) => { const { y, m } = o, L = window.LUNE, ps = L && L.phasesBetween ? L.phasesBetween(new Date(y, m, 1), new Date(y, m + 1, 0)) : [], nu = ps.find(p => p.q === 0), pi = ps.find(p => p.q === 2);
  titolo(g, 'Luna nuova', nu ? `${+nu.key.slice(8)} ${MESI[m]} alle ${nu.time}${pi ? ' · luna piena il ' + (+pi.key.slice(8)) : ''}` : MESI[m]);
  g.circ(g.C - 3, 2.6, 1.6, { fill: '#3b2f4e', col: '#3b2f4e' });
  g.t(1, 6.5, 'In questo ciclo io…', { s: 3.4, cls: 'qh' }); for (let r = 8; r < 14; r += 1.6) g.line(1, r, g.C - 1, r, { dash: 1 });
  g.t(1, 15.5, 'Le mie tre intenzioni', { s: 3.4, cls: 'qh' }); [0, 1, 2].forEach(i => { g.t(1, 17.5 + i * 1.8, `${i + 1}.`, { s: 3 }); g.line(2.5, 17.7 + i * 1.8, g.C - 1, 17.7 + i * 1.8, { dash: 1 }); });
  const r0 = 23.5; g.line(1, r0 - 1, g.C - 1, r0 - 1, { col: '#7A2E4C' }); g.circ(g.C - 3, r0 + .6, 1.4, { col: '#c9a96e' });
  g.t(1, r0 + 1, 'Alla luna piena', { s: 3.4, cls: 'qh' }); [['Cosa è arrivato', 0], ['Cosa lascio andare', 1], ['Sono grata per', 2]].forEach(([l, i]) => { const rr = r0 + 3 + i * (g.R - r0 - 4) / 3; g.t(1, rr, l, { s: 2.8, col: '#b2557a' }); g.line(1, rr + 1.4, g.C - 1, rr + 1.4, { dash: 1 }); g.line(1, rr + 2.8, g.C - 1, rr + 2.8, { dash: 1 }); });
  return ['In alto la luna nuova (cerchio pieno) con la data; a metà pagina una riga che divide in due.', 'Sopra: "in questo ciclo io…" e le tre intenzioni. Sotto: la luna piena (cerchio vuoto) e le tre domande.', 'Le date e le ore delle lune sono già calcolate per l\'Italia.']; };
T.soldi = (g, o) => { const { m } = o; titolo(g, 'Soldi', MESI[m]); const half = Math.floor((g.C - 3) / 2);
  [['Entrate', 1, 5], ['Spese fisse', 2 + half, 5]].forEach(([l, c, r]) => { g.box(c, r, half, 9); g.t(c + .6, r + 1.3, l, { s: 3.2, cls: 'qh' }); for (let k = 0; k < 5; k++) g.line(c + .6, r + 3 + k * 1.3, c + half - .6, r + 3 + k * 1.3, { dash: 1 }); });
  g.t(1, 16, 'Spese del mese', { s: 3.4, cls: 'qh' }); g.t(1, 17.5, 'giorno', { s: 2.2, col: '#b098a4' }); g.t(5, 17.5, 'cosa', { s: 2.2, col: '#b098a4' }); g.t(g.C - 1, 17.5, '€', { s: 2.2, end: 1, col: '#b098a4' });
  for (let r = 18.5; r < g.R - 4; r += 1.3) g.line(1, r, g.C - 1, r, { dash: 1 }); g.line(4.5, 17.8, 4.5, g.R - 4, { col: '#e3c6d3' }); g.line(g.C - 5, 17.8, g.C - 5, g.R - 4, { col: '#e3c6d3' });
  g.box(1, g.R - 3, g.C - 2, 2.2, { fill: '#fbf3dc' }); g.t(1.6, g.R - 1.5, 'Mi resta: ________ €', { s: 3.2 });
  return ['In alto due riquadri affiancati: entrate e spese fisse.', 'Sotto una tabella con tre colonne: giorno (4 quadretti), cosa, euro (4 quadretti).', 'In fondo una striscia per quanto ti resta. Nel journal il conto lo fa da solo Quanto resta.']; };
T.casa = (g, o) => { titolo(g, 'Casa in ordine', MESI[o.m]); const C = ((A.state().extra || {}).casa || {}).t || [], per = ['ogni settimana', 'ogni mese'], rows = C.filter(c => c.f >= 7 && c.f <= 30).slice(0, Math.floor((g.R - 7) / 1.5));
  const righe = rows.length ? rows.map(c => c.t) : ['Lavare i pavimenti', 'Cambiare le lenzuola', 'Pulire il bagno', 'Spolverare', 'Pulire il frigo', 'Pulire il forno', 'Pulire i vetri'];
  ['S1', 'S2', 'S3', 'S4'].forEach((s, k) => g.t(g.C - 4.6 + k * 1.1, 5.6, s, { s: 1.8, mid: 1, col: '#b098a4' }));
  righe.forEach((t, i) => { const r = 6.8 + i * 1.5; g.t(1, r, t, { s: 2.6 }); for (let k = 0; k < 4; k++) g.box(g.C - 5 + k * 1.1, r - .8, .8, .8, { rx: .2 }); });
  return ['Una riga per ogni pulizia, ogni quadretto e mezzo.', 'A destra quattro quadratini, uno per settimana.', rows.length ? 'Ho preso le pulizie settimanali e mensili da Casa in ordine.' : 'Se usi Casa in ordine nel journal, qui compaiono le tue.']; };
T.settimana = async (g, o) => { const l = o.lun, ev = await (async () => { try { return A.byDay(await A.fetchEvents(l, addDays(l, 7))); } catch { return {}; } })(), S = A.state();
  titolo(g, `Settimana dal ${l.getDate()} ${MESI[l.getMonth()]}`, `settimana ${o.n}`); const half = Math.floor((g.C - 3) / 2), h = Math.floor((g.R - 5) / 4);
  for (let i = 0; i < 8; i++) { const c = 1 + (i % 2) * (half + 1), r = 5 + Math.floor(i / 2) * h; g.box(c, r, half, h - .6);
    if (i < 7) { const d = addDays(l, i), k = dk(d); g.t(c + .5, r + 1.2, `${['lun', 'mar', 'mer', 'gio', 'ven', 'sab', 'dom'][i]} ${d.getDate()}`, { s: 2.8, cls: 'qh' });
      const it = (ev[k] || []).map(e => (e.allDay ? '' : `${pad(e.start.getHours())}:${pad(e.start.getMinutes())} `) + corto(e.title)).concat((S.logs[k] || []).filter(e => e.status !== 'migrated').map(e => (e.type === 'task' ? '• ' : e.type === 'event' ? '○ ' : '– ') + e.text));
      it.slice(0, Math.max(1, Math.floor((h - 2) / .95))).forEach((t, j) => g.t(c + .5, r + 2.3 + j * .95, t.length > 24 ? t.slice(0, 23) + '…' : t, { s: 1.9 })); }
    else g.t(c + .5, r + 1.2, 'Note e priorità', { s: 2.8, cls: 'qh' }); }
  return [`Otto riquadri, due per riga: ogni riquadro è largo ${half} quadretti e alto ${h - 1}.`, 'Sette giorni più un riquadro per le note e le priorità della settimana.', 'Ho già scritto turni, impegni e cose da fare che conosco.']; };
T.menu = (g, o) => { const l = o.lun; titolo(g, 'Menù della settimana', `dal ${l.getDate()} ${MESI[l.getMonth()]}`); const w = (((A.state().manif || {}).menu) || {})[dk(l)] || {};
  g.t(7, 5.6, 'pranzo', { s: 2.4, col: '#b098a4' }); g.t(7 + (g.C - 8) / 2, 5.6, 'cena', { s: 2.4, col: '#b098a4' });
  for (let i = 0; i < 7; i++) { const k = dk(addDays(l, i)), r = 7 + i * 2.2, x = w[k] || {}; g.t(1, r, ['lun', 'mar', 'mer', 'gio', 'ven', 'sab', 'dom'][i], { s: 2.8, cls: 'qh' }); g.line(6, r + .4, g.C - 1, r + .4, { dash: 1 }); if (x.p) g.t(7, r, x.p, { s: 2.3 }); if (x.c) g.t(7 + (g.C - 8) / 2, r, x.c, { s: 2.3 }); }
  g.t(1, 24, 'Da comprare', { s: 3.2, cls: 'qh' }); (w.spesa || []).slice(0, 20).forEach((s, i) => g.t(1 + (i % 2) * (g.C / 2), 25.6 + Math.floor(i / 2) * 1.3, '☐ ' + s.t, { s: 2.4 }));
  return ['Una riga per giorno, con due colonne: pranzo e cena.', 'Sotto la lista della spesa su due colonne.']; };
T.note = (g, o) => { titolo(g, o.t || 'Note'); return ['Pagina libera a puntini: per appunti, disegni, collezioni.']; };

// ---------- piano delle pagine ----------
function piano() {
  const q = Q(), [y0, m0] = q.inizio.split('-').map(Number), y = y0, s = q.sez, out = [];
  const add = (tipo, o = {}, nome = '') => out.push({ tipo, o, nome });
  add('copertina', { y }, 'Copertina'); add('indice', { n: 1 }, 'Indice'); add('indice', { n: 2 }, 'Indice'); add('legenda', {}, 'Legenda');
  add('anno', { y, half: 0 }, `Il ${y} · 1`); add('anno', { y, half: 1 }, `Il ${y} · 2`);
  add('futuro', { y, m0: m0 - 1 }, 'Log futuro'); add('futuro', { y, m0: m0 + 2 }, 'Log futuro');
  add('obiettivi', { y }, 'Obiettivi'); add('ruota', {}, 'Ruota della vita'); add('leggi', {}, 'Leggi della manifestazione');
  let mi = 0, fine = null, nw = 0;
  while (out.length < q.pagine) {
    const d = new Date(y0, m0 - 1 + mi, 1), yy = d.getFullYear(), m = d.getMonth(), gruppo = [];
    const p = (tipo, o, nome) => gruppo.push({ tipo, o: Object.assign({ y: yy, m }, o), nome });
    if (s.calendario) p('mese', {}, `${MESI[m]} · calendario`);
    if (s.lista) p('lista', {}, `${MESI[m]} · il mese`);
    if (s.abitudini) p('abitudini', {}, `${MESI[m]} · abitudini`);
    if (s.umore) p('umore', {}, `${MESI[m]} · umore`);
    if (s.luna) p('luna', {}, `${MESI[m]} · luna nuova`);
    if (s.soldi) p('soldi', {}, `${MESI[m]} · soldi`);
    if (s.casa) p('casa', {}, `${MESI[m]} · casa`);
    let l = addDays(d, -((d.getDay() + 6) % 7)); if (l < d && mi > 0) l = addDays(l, 7); // il primo mese parte dalla settimana che contiene il giorno 1
    if (s.settimane || s.menu) for (; l.getMonth() === m || l < d; l = addDays(l, 7)) { nw++; if (s.settimane) p('settimana', { lun: l, n: nw }, `settimana del ${l.getDate()} ${MESI[l.getMonth()]}`); if (s.menu) p('menu', { lun: l }, `menù del ${l.getDate()}`); }
    if (!gruppo.length) break;
    if (out.length + gruppo.length > q.pagine) break;
    out.push(...gruppo); fine = d; mi++;
    if (mi > 36) break;
  }
  while (out.length < q.pagine) add('note', { t: 'Note' }, 'Note');
  return { pagine: out.slice(0, q.pagine), fine };
}

// ---------- viste ----------
let sub = 'imposta', pg = 0;
const cur = () => (document.querySelector('#tabs .active') || {}).dataset?.view;
A.sub = (old => () => (cur() === 'quaderno' ? 'quaderno:' + sub + ':' + pg : old()))(A.sub || (() => ''));
function go(s, n = 0) { sub = s || 'imposta'; pg = n; A.setView('quaderno'); window.scrollTo(0, 0); }
A.goto = A.goto || {}; A.goto.quaderno = go;
const shell = (t, s2, body) => `<div class="glow xtra qd"><div class="ghead"><div><h1>${t}</h1>${s2 ? `<div class="gsub">${s2}</div>` : ''}</div></div>${body}</div>`;
function vImposta() {
  const q = Q(), P = piano(), mesi = P.fine ? `${MESI[P.fine.getMonth()]} ${P.fine.getFullYear()}` : '';
  const [y0, m0] = q.inizio.split('-').map(Number), note = P.pagine.filter(p => p.tipo === 'note').length;
  const body = `<div class="gcard"><p>Dimmi com'è il tuo quaderno di carta: ti preparo tutte le pagine, una per una, già con i tuoi turni, impegni, compleanni e lune. Le sfogli sul telefono e le copi a mano.</p>
      <div class="asleep"><label>Pagine del quaderno<input type="number" min="12" max="400" data-qd="pagine" value="${q.pagine}"></label>
        <label>Formato<select data-qd="formato">${Object.keys(FMT).map(f => `<option ${q.formato === f ? 'selected' : ''}>${f}</option>`).join('')}</select></label></div>
      <label class="anote">Si comincia da<input type="month" data-qd="inizio" value="${q.inizio}"></label></div>
    <div class="gcard"><h2>Cosa c'è ogni mese</h2>${SEZ.map(([k, l]) => `<label class="xchk"><input type="checkbox" data-qs="${k}" ${q.sez[k] ? 'checked' : ''}> ${l}</label>`).join('')}
      <p class="muted small">All'inizio ci sono sempre: copertina, indice, legenda, l'anno, il log futuro, obiettivi, ruota della vita e leggi della manifestazione.</p></div>
    <div class="gcard qsum"><b>${q.pagine} pagine</b><span>${P.fine ? `arrivi fino a <b>${mesi}</b>` : 'non basta per un mese intero'}${note ? ` e restano ${note} pagine per le note` : ''}</span>
      <p class="muted small">Se vuoi coprire più mesi, togli qualche pagina mensile; se ne hai di più, aggiungi le settimane o il menù.</p>
      <button class="btn" data-qa="apri" data-n="0">Sfoglia le pagine</button> <button class="btn ghost" data-qa="elenco">Elenco delle pagine</button></div>`;
  return shell('Il mio quaderno', 'il bullet journal da copiare a mano', body);
}
function vElenco() {
  const P = piano().pagine;
  return shell('Le pagine', `${P.length} pagine`, `<div class="gcard">${P.map((p, i) => `<button class="xrow xbtnrow" data-qa="apri" data-n="${i}"><span><b>${i + 1} · ${esc(p.nome)}</b></span>›</button>`).join('')}</div><button class="glink" data-qa="imposta">‹ Impostazioni</button>`);
}
async function vPagina() {
  const q = Q(), P = piano().pagine, n = Math.max(0, Math.min(P.length - 1, pg)), p = P[n], g = Pg(q.formato);
  let hints = [];
  try { hints = await T[p.tipo](g, p.o) || []; } catch (e) { console.error(e); }
  g.t(g.C - .2, g.R + .9, String(n + 1), { s: 2.4, end: 1, col: '#b098a4' });
  return shell(`Pagina ${n + 1}`, esc(p.nome), `<div class="qnav"><button class="gback" data-qa="apri" data-n="${n - 1}" ${n ? '' : 'disabled'}>‹</button><span>${n + 1} di ${P.length}</span><button class="gback" data-qa="apri" data-n="${n + 1}" ${n < P.length - 1 ? '' : 'disabled'}>›</button></div>
    <div class="qpage" id="qPage">${g.svg()}</div>
    <div class="gcard"><h2>Come copiarla</h2><ul class="qhint">${hints.map(h => `<li>${esc(h)}</li>`).join('')}<li>Ogni puntino è a 5 mm dal vicino: conta i puntini per le misure.</li></ul></div>
    <div class="grow"><button class="glink" data-qa="elenco">Tutte le pagine</button><button class="glink" data-qa="imposta">Impostazioni</button><button class="glink" data-qa="stampa" data-n="${n}">Stampa questa</button></div>`);
}
A.views.quaderno = () => (sub === 'pagina' ? vPagina() : sub === 'elenco' ? vElenco() : vImposta());

// ---------- eventi ----------
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-qa]'); if (!b) return;
  const ds = b.dataset;
  if (ds.qa === 'apri') return go('pagina', +ds.n);
  if (ds.qa === 'elenco') return go('elenco');
  if (ds.qa === 'imposta') return go('imposta');
  if (ds.qa === 'stampa') { const svg = $('#qPage').innerHTML; if (!window.PRINT) return; window.PRINT.render([`<div class="ppage qprint">${svg}</div>`], { size: Q().formato === 'A6' ? 'A6' : 'A5', holes: false }); setTimeout(() => { try { window.BUJO_THEME.light && window.BUJO_THEME.light(); window.print(); } catch {} }, 400); }
});
document.addEventListener('change', e => {
  const el = e.target, q = Q();
  if (el.dataset.qd) { q[el.dataset.qd] = el.dataset.qd === 'pagine' ? Math.max(12, Math.min(400, +el.value || 100)) : el.value; A.save(); A.render(); }
  if (el.dataset.qs) { q.sez[el.dataset.qs] = el.checked ? 1 : 0; A.save(); A.render(); }
});
// scorrere col dito tra le pagine
let sx = null;
document.addEventListener('touchstart', e => { if (e.target.closest && e.target.closest('#qPage')) sx = e.touches[0].clientX; }, { passive: true });
document.addEventListener('touchend', e => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 50) go('pagina', Math.max(0, pg + (dx < 0 ? 1 : -1))); }, { passive: true });
})();

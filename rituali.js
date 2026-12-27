/* Rituali (arti magiche), solo da fonti storiche e accreditate:
   - fasi lunari calcolate (Meeus) + quello che ne dicono Plinio il Vecchio e Agrippa;
   - ruota dell'anno: le feste antiche con le loro fonti, e cosa è invece moderno;
   - corrispondenze planetarie da Agrippa (1533) e Culpeper (1652);
   - diario dei rituali: lo scrivi tu.
   Ogni scheda dice da dove viene. */
(() => {
'use strict';
const A = window.BUJO, I = window.ICONS;
const { esc, uid, dk, fromDk, addDays, today, fmt } = A;
const ic = (n, s = 18) => I.ic(n, s);
const L = () => window.LUNE;
const R = () => { const S = A.state(); S.rit = S.rit || {}; S.rit.diario = S.rit.diario || []; return S.rit; };

let sub = 'fasi', arg = null;
const cur = () => (document.querySelector('#tabs .active') || {}).dataset?.view;
A.sub = (old => () => (cur() === 'rituali' ? 'rituali:' + sub + ':' + (arg || '') : old()))(A.sub || (() => ''));
function go(s, a = null) { sub = s || 'fasi'; arg = a; A.setView('rituali'); window.scrollTo(0, 0); }
A.goto = A.goto || {}; A.goto.rituali = go;

const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const dataIt = k => { const d = fromDk(k); return `${d.getDate()} ${MESI[d.getMonth()]}`; };
const src = t => `<p class="rsrc">${ic('book', 13)}<span>${t}</span></p>`;

// ---------- fasi lunari ----------
const QN = ['Luna nuova', 'Primo quarto', 'Luna piena', 'Ultimo quarto'];
// Agrippa, De occulta philosophia II, 32: le qualità della Luna nei suoi quattro quarti (dottrina peripatetica)
const QAG = ['calda e umida', 'calda e secca', 'fredda e secca', 'fredda e umida'];
function phaseNow() {
  const t = today(), list = L().phasesBetween(addDays(t, -9), addDays(t, 40));
  const tk = dk(t); let last = null, next = null;
  for (const p of list) { if (p.key <= tk) last = p; else if (!next) next = p; }
  return { last, next, list: list.filter(p => p.key >= tk).slice(0, 8) };
}
function moonPhaseSvg(q, size = 46) {
  // disegno semplice della fase: nuova, primo quarto, piena, ultimo quarto
  const d = { 0: '', 1: 'M50 4a46 46 0 0 1 0 92z', 2: 'M50 4a46 46 0 1 1 0 92a46 46 0 1 1 0-92z', 3: 'M50 4a46 46 0 0 0 0 92z' }[q];
  return `<svg class="keep" width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="#3b2f4e" stroke="#c9a96e" stroke-width="2"/>${d ? `<path d="${d}" fill="#f3e6c4"/>` : ''}</svg>`;
}
function vFasi() {
  const { last, next, list } = phaseNow();
  const tk = dk(today());
  const crescente = last && (last.q === 0 || last.q === 1);
  const quarto = last ? last.q : 0;
  const body = `
    <div class="gcard rnow">${moonPhaseSvg(last ? last.q : 0, 70)}<div><small>Oggi</small><b>Luna ${crescente ? 'crescente' : 'calante'}</b>
      <span>${last ? `dopo ${QN[last.q].toLowerCase()} del ${dataIt(last.key)}` : ''}${next ? ` · ${QN[next.q].toLowerCase()} il ${dataIt(next.key)} alle ${next.time}` : ''}</span></div></div>
    <div class="gcard"><h2>Cosa dicono le fonti</h2>
      <p><b>${crescente ? 'Luna crescente' : 'Luna calante'}.</b> ${crescente
        ? 'Per i contadini romani si piantava e seminava a luna crescente, o appena prima che iniziasse a crescere.'
        : 'Plinio il Vecchio consiglia di raccogliere, tagliare e mettere via i prodotti della terra a luna calante, non a luna crescente.'}</p>
      <p><b>Questo quarto.</b> Agrippa, seguendo la dottrina dei peripatetici, descrive la Luna come ${QAG[quarto]} in questo quarto.</p>
      <p><b>Luna nuova.</b> Per Agrippa la Luna è più forte quando si unisce al Sole, cioè a luna nuova, perché si riempie della sua virtù.</p>
      ${src('Plinio il Vecchio, <i>Naturalis historia</i> XVIII, 75 · E. Tavenner, «The Roman Farmer and the Moon», <i>TAPA</i> 49 (1918) · Agrippa, <i>De occulta philosophia</i> II, 32 (1533)')}</div>
    <div class="gcard"><h2>Prossime fasi</h2>${list.map(p => `<div class="rrow ${p.key === tk ? 'on' : ''}">${moonPhaseSvg(p.q, 30)}<span><b>${QN[p.q]}</b><small>${fmt(p.date, { weekday: 'long' })} ${dataIt(p.key)} · ore ${p.time}</small></span></div>`).join('')}
      ${src('Date e ore per l\'Italia, calcolate con J. Meeus, <i>Astronomical Algorithms</i> (1998)')}</div>`;
  return shell('Fasi della luna', 'calcolate per l\'Italia', body);
}

// ---------- ruota dell'anno ----------
// Le quattro feste gaeliche sono antiche; solstizi ed equinozi sono astronomici;
// la "ruota" a otto feste è moderna (Gardner e Nichols, anni '50; i nomi Ostara, Litha, Mabon nel 1974).
function feste(y) {
  const S = L().seasons(y);
  return [
    { key: `${y}-02-01`, n: 'Imbolc', st: 'antica', t: 'Festa gaelica d\'inizio primavera, legata nella tradizione irlandese a santa Brigida. Il nome è spiegato già nel Glossario di Cormac (circa 900) con il latte delle pecore.', f: 'Glossario di Cormac (sec. X) · R. Hutton, <i>The Stations of the Sun</i> (1996)' },
    { key: S[0].key, n: 'Equinozio di primavera', alt: 'oggi chiamato anche Ostara', st: 'astronomica', t: 'Giorno e notte uguali. Il nome Ostara viene dalla dea Ēostre, citata solo da Beda nel 725 a proposito del mese di aprile; come festa a sé è moderno.', f: 'Beda, <i>De temporum ratione</i> 15 (725) · Hutton (1996)' },
    { key: `${y}-05-01`, n: 'Beltane', st: 'antica', t: 'Festa gaelica d\'inizio estate. Il Glossario di Cormac racconta i due fuochi accesi dai druidi, tra cui si faceva passare il bestiame per proteggerlo.', f: 'Glossario di Cormac (sec. X) · Hutton (1996)' },
    { key: S[1].key, n: 'Solstizio d\'estate', alt: 'oggi chiamato anche Litha', st: 'astronomica', t: 'Il giorno più lungo. In Europa la tradizione popolare documentata è quella dei falò della vigilia di San Giovanni (23-24 giugno) e della raccolta delle erbe.', f: 'Hutton (1996) · il nome Litha è di A. Kelly (1974)' },
    { key: `${y}-08-01`, n: 'Lughnasadh', st: 'antica', t: 'Festa gaelica del primo raccolto, legata al dio Lugh nella letteratura irlandese medievale; in Inghilterra divenne Lammas, la «messa del pane».', f: 'M. MacNeill, <i>The Festival of Lughnasa</i> (1962) · Hutton (1996)' },
    { key: S[2].key, n: 'Equinozio d\'autunno', alt: 'oggi chiamato anche Mabon', st: 'astronomica', t: 'Di nuovo giorno e notte uguali. Non c\'è una festa antica precisa: il nome Mabon, dal personaggio gallese Mabon ap Modron, è stato dato nel 1974.', f: 'Hutton (1996) · nome di A. Kelly (1974)' },
    { key: `${y}-11-01`, n: 'Samhain', st: 'antica', t: 'Festa gaelica d\'inizio inverno, la più importante dell\'anno irlandese medievale: nei racconti è il momento in cui il mondo degli dèi e quello degli uomini si toccano. Si festeggia dalla sera del 31 ottobre.', f: 'Saghe irlandesi medievali · Hutton (1996)' },
    { key: S[3].key, n: 'Solstizio d\'inverno', alt: 'Yule', st: 'astronomica', t: 'La notte più lunga. Beda racconta che gli Angli pagani iniziavano l\'anno a fine dicembre con la «notte delle madri» (Modranicht); il nome Yule viene dai mesi germanici di Giuli.', f: 'Beda, <i>De temporum ratione</i> 15 (725) · Hutton (1996)' }
  ].sort((a, b) => (a.key < b.key ? -1 : 1));
}
function vRuota() {
  const y = +(arg || today().getFullYear()), tk = dk(today()), F = feste(y);
  const nx = F.find(x => x.key >= tk) || feste(y + 1)[0];
  const body = `<div class="grow gweek"><button class="gback" data-r="ry" data-y="${y - 1}">‹</button><span>${y}</span><button class="gback" data-r="ry" data-y="${y + 1}">›</button></div>
    ${F.map(x => `<div class="gcard rfesta ${x.key === nx.key ? 'now' : ''} ${x.key < tk ? 'past' : ''}">
      <div class="grow"><div><small>${dataIt(x.key)}</small><b>${x.n}</b>${x.alt ? `<em>${x.alt}</em>` : ''}</div><span class="rst ${x.st}">${x.st === 'antica' ? 'festa antica' : 'evento astronomico'}</span></div>
      <p>${x.t}</p>${src(x.f)}</div>`).join('')}
    <div class="gcard rnota"><b>Da sapere.</b> Nessun popolo antico festeggiava tutte e otto queste date insieme. La «ruota dell'anno» a otto feste è stata messa insieme in Inghilterra negli anni '50 da Gerald Gardner e Ross Nichols, unendo i solstizi e gli equinozi alle quattro feste gaeliche.
      ${src('R. Hutton, <i>The Triumph of the Moon</i> (1999) e <i>The Stations of the Sun</i> (1996), Oxford University Press')}</div>`;
  return shell('Ruota dell\'anno', 'le feste e la loro storia', body);
}

// ---------- corrispondenze (Agrippa 1533, Culpeper 1652) ----------
const PIANETI = [
  { p: 'Sole', g: 'domenica', col: 'oro, zafferano, porpora, colori brillanti', met: 'oro', pie: 'carbonchio, crisolito, eliotropio, giacinto, topazio, rubino', pia: 'peonia, celidonia, melissa, zenzero, genziana, dittamo, verbena, alloro, cedro, palma, frassino, edera, vite, menta, zafferano, chiodi di garofano, cannella, pepe, incenso, maggiorana', cul: 'camomilla, rosmarino, iperico' },
  { p: 'Luna', g: 'lunedì', col: 'bianco, chiaro, verde (insieme a Venere e Mercurio)', met: 'argento', pie: 'cristallo, selenite, perle, berillo, pietre bianche e verdi', pia: 'issopo, rosmarino, agnocasto, olivo, palma', cul: 'cavolo, centocchio, sclarea' },
  { p: 'Marte', g: 'martedì', col: 'rossi, colori di fuoco e di fiamma, violetto, colore del sangue e del ferro', met: 'ferro, ottone rosso', pie: 'diamante, magnetite, eliotropio (pietra del sangue), diaspro, ametista', pia: 'elleboro, aglio, euforbio, ravanello, alloro, aconito, ortica, ranuncolo, cipolla, porro, senape, alberi spinosi', cul: 'erba cipollina, assenzio, ortica' },
  { p: 'Mercurio', g: 'mercoledì', col: 'come Luna e Venere', met: 'argento vivo (mercurio), stagno', pie: 'smeraldo, agata, marmo rosso, topazio', pia: 'nocciolo, cinquefoglie, mercorella, fumaria, pimpinella, maggiorana, prezzemolo', cul: 'calaminta, lavanda, finocchio' },
  { p: 'Giove', g: 'giovedì', col: 'zaffiro e azzurro, verdi, porpora chiaro e scuro, oro misto ad argento', met: 'stagno, argento, oro', pie: 'giacinto, berillo, zaffiro, smeraldo, diaspro verde', pia: 'basilico, buglossa, macis, spigo, menta, enula, viola, pioppo, quercia, faggio, nocciolo, fico bianco, pero, melo, vite, susino, olivo, orzo, grano, liquirizia, mandorle, pinoli, pistacchi, peonia, rabarbaro, storace', cul: 'agrimonia, melissa, salvia' },
  { p: 'Venere', g: 'venerdì', col: 'come Luna e Mercurio', met: 'argento, ottone giallo e rosso', pie: 'berillo, crisolito, smeraldo, zaffiro, diaspro verde, corniola, lapislazzuli, corallo', pia: 'verbena, viola, capelvenere, valeriana, timo, ladano, ambra grigia, muschio, sandalo, coriandolo, mirto, pere dolci, fichi, melograni', cul: 'rosa damascena, menta, verbena, artemisia' },
  { p: 'Saturno', g: 'sabato', col: 'nero, colori terrosi, color piombo, bruno', met: 'piombo', pie: 'onice, zaffiro, diaspro bruno, calcedonio, magnetite', pia: 'narciso, dragontea, ruta, cumino, elleboro, benzoino, mandragora, oppio', cul: 'giusquiamo, equiseto, consolida' }
];
function vCorr() {
  const oggi = ['Sole', 'Luna', 'Marte', 'Mercurio', 'Giove', 'Venere', 'Saturno'][today().getDay()];
  const body = `<div class="gcard rnota">Le corrispondenze antiche non sono per «intenzioni» (amore, protezione…): sono per <b>pianeti</b>. Ogni pianeta governa un giorno, colori, metalli, pietre e piante. Oggi è il giorno di <b>${oggi}</b>.</div>
    ${PIANETI.map(x => `<details class="gcard rcorr" ${x.p === oggi ? 'open' : ''}><summary><b>${x.p}</b><small>${x.g}</small></summary>
      <dl><dt>Colori</dt><dd>${x.col}</dd><dt>Metalli</dt><dd>${x.met}</dd><dt>Pietre</dt><dd>${x.pie}</dd><dt>Piante (Agrippa)</dt><dd>${x.pia}</dd><dt>Erbe (Culpeper)</dt><dd>${x.cul}</dd></dl></details>`).join('')}
    <div class="gcard">${src('Pietre, metalli e piante: H. C. Agrippa, <i>De occulta philosophia</i> I, 23-29; colori: I, 49 (1533). Erbe: N. Culpeper, <i>The English Physitian</i> (1652). Giorni e pianeti: settimana planetaria romana.')}
      <p class="muted small">Le piante sono nominate come nelle fonti, che in alcuni casi indicano piante tossiche (elleboro, aconito, mandragora, giusquiamo, oppio): qui sono solo storia, non vanno usate.</p></div>`;
  return shell('Corrispondenze', 'pianeti, giorni, pietre, piante', body);
}

// ---------- diario dei rituali ----------
function vDiario() {
  const r = R(), ed = arg ? r.diario.find(x => x.id === arg) : null, e = ed || {};
  const { last } = phaseNow();
  const fase = last ? (last.q <= 1 ? 'crescente' : 'calante') : '';
  const pianeta = ['Sole', 'Luna', 'Marte', 'Mercurio', 'Giove', 'Venere', 'Saturno'][today().getDay()];
  const body = `<form id="rForm" class="gcard gform" data-id="${e.id || ''}">
      <h2>${ed ? 'Modifica' : 'Nuovo rituale'}</h2>
      <label>Data<input type="date" name="d" value="${esc(e.d || dk(today()))}"></label>
      <label>Nome<input name="t" value="${esc(e.t || '')}" placeholder="es. Rituale di luna nuova"></label>
      <label>Intenzione<textarea name="i" rows="2">${esc(e.i || '')}</textarea></label>
      <label>Candele, colori<input name="c" value="${esc(e.c || '')}"></label>
      <label>Pietre<input name="p" value="${esc(e.p || '')}"></label>
      <label>Erbe<input name="h" value="${esc(e.h || '')}"></label>
      <label>Cosa ho fatto<textarea name="s" rows="3">${esc(e.s || '')}</textarea></label>
      <label>Com'è andata, cosa ho sentito<textarea name="o" rows="3">${esc(e.o || '')}</textarea></label>
      <p class="muted small">${ed ? '' : `Si salvano da soli anche la fase (luna ${fase}) e il giorno planetario (${pianeta}).`}</p>
      <button class="btn" type="submit">Salva</button>${ed ? ` <button type="button" class="glink" data-r="del" data-id="${e.id}">Elimina</button>` : ''}</form>
    <div class="gcard"><h2>I miei rituali</h2>${r.diario.length ? r.diario.slice().sort((a, b) => (a.d < b.d ? 1 : -1)).map(x => `<button class="gentry" data-r="edit" data-id="${x.id}"><small>${dataIt(x.d)}${x.fase ? ' · luna ' + x.fase : ''}${x.pianeta ? ' · ' + x.pianeta : ''}</small><b>${esc(x.t || 'Rituale')}</b><span>${esc((x.i || x.s || '').slice(0, 120))}</span></button>`).join('') : '<p class="muted">Ancora nessun rituale annotato.</p>'}</div>
    <p class="muted small" style="text-align:center">Le candele accese non vanno mai lasciate da sole.</p>`;
  return shell('Diario dei rituali', 'quello che fai, come lo fai', body);
}

// ---------- contenitore ----------
const TABS = [['fasi', 'Fasi', 'moon'], ['ruota', 'Ruota', 'sun'], ['corr', 'Corrispond.', 'sparkle'], ['diario', 'Diario', 'book']];
function shell(title, sub2, body) {
  return `<div class="glow rit"><div class="gnav">${TABS.map(([k, l, i]) => `<button data-r="nav" data-s="${k}" class="${sub === k ? 'on' : ''}">${ic(i, 19)}<span>${l}</span></button>`).join('')}<button data-g="nav" data-s="lune">${ic('moon', 19)}<span>Lune piene</span></button></div>
    <div class="ghead"><div><h1>${title}</h1>${sub2 ? `<div class="gsub">${sub2}</div>` : ''}</div></div>${body}</div>`;
}
A.views.rituali = () => ({ fasi: vFasi, ruota: vRuota, corr: vCorr, diario: vDiario }[sub] || vFasi)();

// in cima alla pagina Oggi: luna nuova, quarti, feste
A.dayTop.push(key => {
  if (!L()) return '';
  const y = +key.slice(0, 4), f = feste(y).find(x => x.key === key);
  const p = L().phasesBetween(addDays(fromDk(key), -1), addDays(fromDk(key), 1)).find(x => x.key === key && x.q !== 2);
  let h = '';
  if (f) h += `<button class="card lunacard" data-r="nav" data-s="ruota">${moonPhaseSvg(2, 44)}<span><b>Oggi: ${f.n}</b><small>${f.st === 'antica' ? 'festa antica' : 'evento astronomico'} · tocca per la storia</small></span><span class="glink">›</span></button>`;
  if (p) h += `<button class="card lunacard" data-r="nav" data-s="fasi">${moonPhaseSvg(p.q, 44)}<span><b>${QN[p.q]} alle ${p.time}</b><small>fasi della luna</small></span><span class="glink">›</span></button>`;
  return h;
});

// ---------- eventi ----------
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-r]'); if (!b) return;
  const ds = b.dataset, r = R();
  if (ds.r === 'nav') return go(ds.s);
  if (ds.r === 'ry') return go('ruota', ds.y);
  if (ds.r === 'edit') return go('diario', ds.id);
  if (ds.r === 'del') { if (!(await A.askYes('Eliminare questo rituale dal diario?'))) return; r.diario = r.diario.filter(x => x.id !== ds.id); A.save(); return go('diario'); }
});
document.addEventListener('submit', e => {
  const f = e.target; if (f.id !== 'rForm') return;
  e.preventDefault();
  const r = R(), fd = new FormData(f), id = f.dataset.id;
  const o = {}; ['d', 't', 'i', 'c', 'p', 'h', 's', 'o'].forEach(k => { o[k] = String(fd.get(k) || '').trim(); });
  if (id) Object.assign(r.diario.find(x => x.id === id), o);
  else {
    const { last } = phaseNow();
    o.id = uid(); o.fase = last ? (last.q <= 1 ? 'crescente' : 'calante') : '';
    o.pianeta = ['Sole', 'Luna', 'Marte', 'Mercurio', 'Giove', 'Venere', 'Saturno'][fromDk(o.d || dk(today())).getDay()];
    r.diario.push(o);
  }
  A.save(); A.flash('Rituale salvato ✦'); go('diario');
});
})();

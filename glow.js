/* "La mia era" — rituali di mattina, pomeriggio e sera, check-in dell'umore,
   sfide a percorsi, diario con domanda del giorno, analisi della settimana,
   reset del mese con mood board e consigli del giorno.
   Tiene conto dei turni: nei giorni di turno presto i rituali del mattino si accorciano.
   Tutto resta sul telefono. */
(() => {
'use strict';
const A = window.BUJO, I = window.ICONS;
const { esc, uid, dk, mk, fromDk, addDays, today, fmt } = A;
const $ = s => document.querySelector(s);
const ic = (n, s = 18) => I.ic(n, s);

// ---------- dati ----------
const BASE = [
  ['Acqua appena sveglia', 'm', 1], ['Colazione vera, seduta', 'm'], ['Skincare del mattino', 'm', 1], ['Un\'intenzione per la giornata', 'm'],
  ['Pranzo senza schermo', 'p'], ['Due passi all\'aria aperta', 'p'], ['Una bottiglia d\'acqua finita', 'p'],
  ['Skincare della sera', 's'], ['Telefono lontano 30 minuti prima di dormire', 's'], ['Tre cose belle nel diario', 's']
];
// self-care diviso per area: pelle, corpo, mente. Le faccende di casa stanno in Casa in ordine.
const AREE = [['pelle', 'Pelle e skincare', 'face'], ['corpo', 'Corpo', 'leaf'], ['mente', 'Mente e cuore', 'heart']];
const CASA_T = /rifare il letto|preparare le cose|riordin|pulire|lavatrice|spesa/i;
function areaDi(r) {
  if (r.a) return r.a;
  const t = r.t || '';
  if (/skincare|viso|pelle|crema|spf|siero|maschera|struccar|capelli|unghie/i.test(t)) return 'pelle';
  if (/acqua|colazion|pranz|cena|pasti|passi|aria|camminat|moviment|allenament|stretch|yoga|letto entro|dormire bene/i.test(t)) return 'corpo';
  return 'mente';
}
function G() {
  const S = A.state();
  const g = S.glow = S.glow || {};
  if (!g.rituals) g.rituals = BASE.map(([t, w, core]) => ({ id: uid(), t, w, core: !!core }));
  if (!g.ordine) { // tolgo dal self-care le faccende di casa: vanno in Casa in ordine
    const via = g.rituals.filter(r => CASA_T.test(r.t)); g.rituals = g.rituals.filter(r => !CASA_T.test(r.t));
    const x = S.extra = S.extra || {};
    if (x.casa && x.casa.t) via.forEach(r => { if (!x.casa.t.some(c => c.t.toLowerCase() === r.t.toLowerCase())) x.casa.t.push({ id: uid(), st: /letto/i.test(r.t) ? 'Camera' : 'Tutta la casa', t: r.t, f: 1, u: '' }); });
    g.ordine = 1;
  }
  g.done = g.done || {};       // dk → { idRituale: true }
  g.check = g.check || {};     // dk → { m: {mood, energy, word}, s: {mood, proud, note} }
  g.journal = g.journal || {}; // dk → { q, a, good: [3] }
  g.reset = g.reset || {};     // mk → { word, worked, letgo, goals:[{t,done}], colors:[], words:[], photos:[] }
  g.ch = g.ch || null;         // sfida attiva { id, start, skips: { dk: true }, ended }
  g.past = g.past || [];       // sfide concluse
  return g;
}
const save = () => A.save();

// ---------- navigazione ----------
let sub = 'oggi', subArg = null;
const curView = () => (document.querySelector('#tabs .active') || {}).dataset?.view;
A.sub = (old => () => (curView() === 'glow' ? 'glow:' + sub + ':' + (subArg || '') : old()))(A.sub || (() => ''));
function go(s, arg = null) { sub = s; subArg = arg; A.setView('glow'); window.scrollTo(0, 0); }
A.goto = A.goto || {}; A.goto.glow = go;

// ---------- sfide (testi originali) ----------
const CH = [
  { id: 'dolce', lvl: 'Dolce', days: 30, skip: 2, name: 'Ritmo gentile', sc: 'tazza', desc: 'Per ripartire senza fretta: poche abitudini piccole, ogni giorno.', r: ['Acqua appena sveglia', '10 minuti di movimento', 'Skincare della sera', '5 minuti di diario'] },
  { id: 'costante', lvl: 'Costante', days: 60, skip: 1, name: 'Energia da protagonista', sc: 'finestra', desc: 'La versione di te che si organizza e si sente in ordine.', r: ['Colazione vera, seduta', '7.000 passi', 'Telefono lontano 30 minuti prima di dormire', 'Un\'intenzione per la giornata'] },
  { id: 'intensa', lvl: 'Intensa', days: 90, skip: 0, name: 'Disciplina morbida', sc: 'cestino', desc: 'Tre mesi per cambiare davvero, con costanza e senza durezza.', r: ['Allenamento o camminata veloce', '2 litri d\'acqua', '10 pagine di lettura', 'Pasti preparati', 'Skincare della sera', 'Niente social prima delle 10'] },
  { id: 'glow7', lvl: '7 giorni', days: 7, skip: 0, name: 'Glow-up in una settimana', sc: 'ombrello', desc: 'Una settimana per sentirti subito meglio.', r: ['Acqua appena sveglia', 'Skincare mattina e sera', '20 minuti di camminata', 'A letto entro le 23'] },
  { id: 'detox', lvl: '7 giorni', days: 7, skip: 0, name: 'Detox digitale', sc: 'lettera', desc: 'Meno schermo, più testa libera.', r: ['Niente social prima delle 10', 'Notifiche spente a cena', 'Telefono fuori dalla camera', 'Un\'ora senza schermi'] },
  { id: 'lenta', lvl: '7 giorni', days: 7, skip: 0, name: 'Vita lenta', sc: 'cagnolino', desc: 'Rallentare, fare una cosa alla volta, godersela.', r: ['Colazione seduta, con calma', 'Una pausa vera di 10 minuti', 'Cucinare qualcosa di buono', 'Tre cose belle nel diario'] }
];
const chOf = id => CH.find(c => c.id === id);
const dayN = ch => Math.floor((today() - fromDk(ch.start)) / 864e5) + 1;
function chStats(ch) {
  const c = chOf(ch.id), g = G();
  let ok = 0, missed = 0;
  for (let i = 0; i < Math.min(dayN(ch), c.days); i++) {
    const k = dk(addDays(fromDk(ch.start), i)), d = g.done[k] || {};
    if (c.r.every((_, j) => d['ch' + j])) ok++;
    else if (!ch.skips?.[k] && k !== dk(today())) missed++;
  }
  return { ok, missed };
}
const weekKey = d => dk(A.startOfWeek(d));
const skipsThisWeek = ch => Object.keys(ch.skips || {}).filter(k => weekKey(fromDk(k)) === weekKey(today())).length;

// ---------- domande del diario (testi originali) ----------
const Q = [
  'Di quale piccola cosa sei fiera oggi?', 'Cosa ti ha fatto sorridere oggi?', 'Cosa vuoi lasciare andare stasera?', 'Che cosa ti ha dato energia oggi, e cosa te l\'ha tolta?',
  'Come vorresti sentirti domani mattina?', 'Una persona a cui sei grata, e perché.', 'Cosa ti ha insegnato la giornata di oggi?', 'Cosa faresti oggi se nessuno ti guardasse?',
  'Qual è stato il momento più tranquillo della giornata?', 'Cosa ti diresti se fossi la tua migliore amica?', 'Una cosa che rimandi da troppo tempo: qual è il primo passo?', 'Cosa vuol dire per te "stare bene", oggi?',
  'Dove hai messo il tuo tempo oggi? Ne sei contenta?', 'Tre parole per descrivere questa settimana.', 'Cosa ti piace di te, oggi?', 'Una cosa che ti fa sentire a casa.',
  'Cosa hai fatto oggi solo per te?', 'Che cosa ti preoccupa? Scrivilo, poi scrivi cosa puoi controllare.', 'Un ricordo bello che torna spesso.', 'Che cosa ti serve, in questo periodo?',
  'Chi sei quando sei al tuo meglio?', 'Cosa ti ha sorpreso oggi?', 'Una cosa che vuoi fare più spesso.', 'Come hai trattato il tuo corpo oggi?',
  'Che cosa hai detto di sì che volevi dire di no?', 'Un complimento che hai ricevuto e a cui hai creduto poco.', 'La parte migliore del lavoro, oggi.', 'Cosa aspetti con gioia nei prossimi giorni?',
  'Che cosa ti ha dato pace oggi?', 'Se oggi fosse un colore, quale sarebbe?'
];
const TIPS = [
  'Prepara i vestiti la sera prima: la mattina dopo hai una decisione in meno.', 'Un bicchiere d\'acqua sul comodino è il rituale più facile del mondo.', 'Rifare il letto ti dà una vittoria nei primi due minuti della giornata.',
  'Tieni il telefono fuori dalla camera: dormi meglio e ti svegli più presente.', 'Una tazza bella rende speciale anche il caffè di fretta.', 'Dieci minuti di ordine prima di cena: la casa ti ringrazia domattina.',
  'Metti la crema solare anche d\'inverno: è il gesto anti-età più serio che c\'è.', 'Un\'intenzione al giorno basta: scegline una sola, piccola.', 'Esci a prendere luce nella prima ora dopo il risveglio.',
  'Prepara una borsa del turno sempre pronta: acqua, snack, crema mani, burrocacao.', 'Annota tre cose belle prima di dormire: il cervello si abitua a cercarle.', 'Profuma la casa con qualcosa che ami: cambia l\'umore in un secondo.',
  'Una passeggiata dopo cena aiuta la digestione e il sonno.', 'Scegli una canzone per ogni mattina della settimana.', 'Fai la spesa con la lista: meno sprechi, più calma.',
  'Le cose belle si usano: non tenere il servizio buono solo per le feste.', 'Se un\'attività richiede meno di due minuti, falla subito.', 'Il weekend inizia meglio con la casa in ordine il venerdì sera.',
  'Doccia tiepida e luci basse la sera: il corpo capisce che è ora di rallentare.', 'Tieni un piccolo kit beauty in borsa per i giorni lunghi.', 'Bevi un tè al posto del secondo caffè del pomeriggio.',
  'Scrivi a qualcuno a cui vuoi bene, senza un motivo.', 'Fai stretching mentre aspetti che si scaldi l\'acqua.', 'Un fiore sul tavolo costa poco e cambia la stanza.',
  'Spegni le notifiche delle app che non ti servono davvero.', 'Fai una foto a una cosa bella ogni giorno.', 'Il riposo è parte del piano, non una ricompensa.', 'Prepara il pranzo per il turno la sera prima.'
];
const seed = d => Math.floor(d / 864e5);
const qOf = k => Q[seed(fromDk(k)) % Q.length];
const tipOf = () => TIPS[seed(today()) % TIPS.length];

// ---------- rituali del giorno ----------
const WHEN = { m: ['Mattina', 'sun'], p: ['Pomeriggio', 'sunset'], s: ['Sera', 'moon'] };
function shiftInfo(k) {
  const it = A.inturnoDay ? A.inturnoDay(k) : null;
  if (!it || it.k !== 'lavoro') return null;
  return { s: it.s, e: it.e, early: it.s < 9, late: it.e >= 22 || it.e < it.s };
}
function ritualsFor(k) {
  const g = G(), sh = shiftInfo(k), list = [];
  g.rituals.forEach(r => { if (!(sh && sh.early && r.w === 'm' && !r.core)) list.push({ id: r.id, t: r.t, w: r.w }); });
  if (g.ch && !g.ch.ended) {
    const c = chOf(g.ch.id), n = Math.floor((fromDk(k) - fromDk(g.ch.start)) / 864e5) + 1;
    if (c && n >= 1 && n <= c.days) c.r.forEach((t, j) => list.push({ id: 'ch' + j, t, w: 'c', tag: c.name }));
  }
  return list;
}
const hh = h => { const x = ((h % 24) + 24) % 24; return `${String(Math.floor(x)).padStart(2, '0')}:${String(Math.round((x % 1) * 60)).padStart(2, '0')}`; };
function shiftNote(k) {
  const sh = shiftInfo(k); if (!sh) return '';
  if (sh.early) return `Turno dalle ${hh(sh.s)}: stamattina basta la routine essenziale. Gli altri li ritrovi domani.`;
  if (sh.late) return `Turno fino alle ${hh(sh.e)}: stasera fai solo quello che riesci, il riposo viene prima.`;
  return `Oggi turno ${hh(sh.s)}–${hh(sh.e)}: incastra la routine prima e dopo, senza fretta.`;
}
function progress(k) {
  const list = ritualsFor(k), d = G().done[k] || {};
  return { n: list.filter(r => d[r.id]).length, tot: list.length };
}
function streak() {
  let n = 0, d = today();
  const okDay = k => { const p = progress(k); return p.tot && p.n / p.tot >= 0.5; };
  if (!okDay(dk(d))) d = addDays(d, -1);
  while (okDay(dk(d)) && n < 999) { n++; d = addDays(d, -1); }
  return n;
}

// ---------- pezzi grafici ----------
const MOODS = ['giù', 'così così', 'ok', 'bene', 'benissimo'];
const ENERGY = ['scarica', 'bassa', 'media', 'carica', 'al massimo'];
const shell = (title, sub2, body, back) => {
  const tabs = [['oggi', 'Oggi', 'today'], ['sfide', 'Sfide', 'star'], ['diario', 'Diario', 'book'], ['settimana', 'Analisi', 'chart'], ['reset', 'Reset', 'sparkle']];
  return `<div class="glow"><div class="gnav">${tabs.map(([k, l, i]) => `<button data-g="nav" data-s="${k}" class="${sub === k || (k === 'oggi' && sub === 'checkin') || (k === 'sfide' && sub === 'sfida') ? 'on' : ''}">${ic(i, 19)}<span>${l}</span></button>`).join('')}</div>
    <div class="ghead">${back ? `<button class="gback" data-g="nav" data-s="${back}">‹</button>` : ''}<div><h1>${title}</h1>${sub2 ? `<div class="gsub">${sub2}</div>` : ''}</div></div>${body}</div>`;
};
const tape = t => `<span class="gtape">${esc(t)}</span>`;
const ring = (n, tot) => { const p = tot ? n / tot : 0, C = 2 * Math.PI * 15; return `<svg class="gring" width="38" height="38" viewBox="0 0 38 38"><circle cx="19" cy="19" r="15" fill="none" stroke="#eadfd3" stroke-width="3.5"/><circle cx="19" cy="19" r="15" fill="none" stroke="#9B7FB8" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="${(C * p).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 19 19)"/></svg>`; };
const stripDays = k => {
  const s = A.startOfWeek(fromDk(k));
  return `<div class="gdays">${[0, 1, 2, 3, 4, 5, 6].map(i => { const d = addDays(s, i), kk = dk(d), p = progress(kk);
    return `<button data-g="day" data-k="${kk}" class="${kk === k ? 'on' : ''} ${kk === dk(today()) ? 'now' : ''}"><small>${fmt(d, { weekday: 'short' }).slice(0, 3)}</small><b>${d.getDate()}</b><i style="--p:${p.tot ? Math.round(p.n / p.tot * 100) : 0}%"></i></button>`; }).join('')}</div>`;
};

// ---------- viste ----------
function vOggi() {
  const g = G(), k = subArg || dk(today()), d = g.done[k] || {}, chk = g.check[k] || {};
  const list = ritualsFor(k), p = progress(k), isToday = k === dk(today());
  const filt = g.filt || 'tutti';
  const vis = list.filter(r => filt === 'tutti' || filt === r.w);
  const QUANDO = { m: 'mattina', p: 'pomeriggio', s: 'sera' };
  const groups = AREE.concat([['c', g.ch && chOf(g.ch.id) ? 'Sfida · ' + chOf(g.ch.id).name : 'Sfida', 'star']])
    .map(([a, l, i]) => [a, l, i, vis.filter(r => (r.w === 'c' ? 'c' : areaDi(r)) === a)])
    .filter(x => x[3].length || x[0] === 'pelle');
  const cnt = w => { const l = list.filter(r => r.w === w); return `${l.filter(r => d[r.id]).length}/${l.length}`; };
  const ch = g.ch && !g.ch.ended ? g.ch : null, cc = ch && chOf(ch.id);
  const body = `
    ${ch && cc ? `<button class="gcard gera" data-g="nav" data-s="sfida">${I.scene(cc.sc, 64)}<div><small>La tua era</small><b>${esc(cc.name)}</b><span>giorno ${Math.min(dayN(ch), cc.days)} di ${cc.days}</span><span class="gbar"><i style="width:${Math.min(100, dayN(ch) / cc.days * 100)}%"></i></span></div></button>`
      : `<button class="gcard gera" data-g="nav" data-s="sfide">${I.scene('finestra', 64)}<div><small>La tua era</small><b>Scegli un percorso</b><span>30, 60 o 90 giorni, o una settimana</span></div></button>`}
    ${stripDays(k)}
    <div class="gchecks">
      <button class="gcard" data-g="checkin" data-w="m"><span class="gci">${ic('sun', 20)}</span><small>Mattina</small><b>${chk.m ? MOODS[chk.m.mood - 1] : 'Com\'è il risveglio?'}</b>${chk.m ? '<em>fatto ✓</em>' : '<em>+ check-in</em>'}</button>
      <button class="gcard" data-g="checkin" data-w="s"><span class="gci">${ic('moon', 20)}</span><small>Sera</small><b>${chk.s ? MOODS[chk.s.mood - 1] : 'Non ancora'}</b>${chk.s ? '<em>fatto ✓</em>' : '<em>dalle 19</em>'}</button>
    </div>
    ${shiftNote(k) ? `<div class="gnote">${ic('clock', 16)} ${esc(shiftNote(k))}</div>` : ''}
    <div class="gcard">
      <div class="grow"><h2>Routine ${isToday ? 'di oggi' : 'del ' + fmt(fromDk(k), { day: 'numeric', month: 'long' })}</h2><span class="gcount">${ring(p.n, p.tot)}<b>${p.n}/${p.tot}</b></span></div>
      <div class="gpills">${[['tutti', 'Tutti'], ['m', 'Mattina'], ['p', 'Pomeriggio'], ['s', 'Sera']].concat(list.some(r => r.w === 'c') ? [['c', 'Sfida']] : []).map(([w, l]) => `<button data-g="filt" data-w="${w}" class="${filt === w ? 'on' : ''}">${l}${w !== 'tutti' ? ` <small>${cnt(w)}</small>` : ''}</button>`).join('')}</div>
      ${groups.map(([a, l, i, rr]) => `<div class="ggroup"><div class="glabel">${ic(i, 15)} ${esc(l)}</div>
        ${rr.map(r => `<button class="grit ${d[r.id] ? 'on' : ''}" data-g="rit" data-id="${r.id}" data-k="${k}"><span class="gdot">${d[r.id] ? '✓' : ''}</span><span>${esc(r.t)}${QUANDO[r.w] && filt === 'tutti' ? ` <small class="muted">· ${QUANDO[r.w]}</small>` : ''}</span></button>`).join('')}
        ${a === 'pelle' ? `<div class="gpelle">${A.ponteBtn ? A.ponteBtn('beauty') : ''}<button class="glink" data-cr="go" data-m="beauty" data-s="oggi">Routine viso passo passo ›</button><button class="glink" data-cr="go" data-m="beauty" data-s="pelle">Scheda pelle ›</button></div>` : ''}</div>`).join('')}
      <button class="glink" data-g="nav" data-s="rituali">Modifica la mia routine ›</button>
    </div>
    <div class="gcard gtip">${tape('Consiglio del giorno')}<p>${esc(tipOf())}</p></div>
    <div class="gcard"><div class="grow"><h2>Il diario di oggi</h2><button class="glink" data-g="nav" data-s="diario">Apri ›</button></div><p class="gq">${esc(((g.journal[k] || {}).a || '').slice(0, 90) || 'Scrivi quello che vuoi, a modo tuo.')}</p>
      ${(g.journal[k] || {}).a ? `<p class="gans">${esc(g.journal[k].a)}</p>` : '<p class="muted">Ancora niente. Bastano due righe.</p>'}</div>
    <div class="gstreak">${ic('sparkle', 16)} ${streak()} ${streak() === 1 ? 'giorno' : 'giorni'} di fila con almeno metà della routine</div>`;
  return shell(`Ciao, ${esc((A.state().care || {}).name || 'Elisa')}`, isToday ? fmt(today(), { weekday: 'long', day: 'numeric', month: 'long' }) : 'Stai guardando un altro giorno', body);
}

function vCheckin() {
  const g = G(), k = dk(today()), w = subArg === 's' ? 's' : 'm', c = (g.check[k] || {})[w] || {};
  const pick = (name, arr, v) => `<div class="gscale">${arr.map((l, i) => `<label class="${v === i + 1 ? 'on' : ''}"><input type="radio" name="${name}" value="${i + 1}" ${v === i + 1 ? 'checked' : ''}>${name === 'mood' ? I.mood(i + 1, 34) : `<span class="gen">${'●'.repeat(i + 1)}</span>`}<small>${l}</small></label>`).join('')}</div>`;
  const body = w === 'm'
    ? `<form id="gCheck" data-w="m" class="gcard gform">${I.scene('tazza', 70, 'sc-right')}<p class="gq">Buongiorno. Come ti senti stamattina?</p>${pick('mood', MOODS, c.mood)}
      <p class="gq">Quanta energia hai?</p>${pick('energy', ENERGY, c.energy)}
      <label>La tua intenzione di oggi<input name="word" value="${esc(c.word || '')}" placeholder="es. una cosa alla volta"></label>
      <button class="btn" type="submit">Salva</button></form>`
    : `<form id="gCheck" data-w="s" class="gcard gform">${I.scene('cagnolino', 70, 'sc-right')}<p class="gq">Com'è andata oggi?</p>${pick('mood', MOODS, c.mood)}
      <label>Di cosa sei fiera?<input name="proud" value="${esc(c.proud || '')}" placeholder="anche una cosa piccola"></label>
      <label>Cosa lasci andare stasera?<textarea name="note" rows="2">${esc(c.note || '')}</textarea></label>
      <button class="btn" type="submit">Salva</button></form>`;
  return shell(w === 'm' ? 'Check-in del mattino' : 'Check-in della sera', fmt(today(), { weekday: 'long', day: 'numeric', month: 'long' }), body, 'oggi');
}

function vRituali() {
  const g = G();
  const body = `<p class="muted" style="margin:-4px 0 10px">Le voci con ★ restano anche nei giorni di turno presto. Tocca l'etichetta (Pelle, Corpo, Mente) per cambiare area. Le faccende di casa, come rifare il letto, stanno in Casa in ordine.</p>
    ${['m', 'p', 's'].map(w => `<div class="gcard"><h2>${ic(WHEN[w][1], 17)} ${WHEN[w][0]}</h2>
      ${g.rituals.filter(r => r.w === w).map(r => `<div class="gedit"><button data-g="core" data-id="${r.id}" class="gstar ${r.core ? 'on' : ''}" aria-label="essenziale">★</button><span>${esc(r.t)}</span><button data-g="area" data-id="${r.id}" class="gchip">${(AREE.find(x => x[0] === areaDi(r)) || AREE[2])[1].split(' ')[0]}</button><button data-g="rdel" data-id="${r.id}" aria-label="elimina">×</button></div>`).join('') || '<p class="muted">Nessun rituale.</p>'}
      <form class="add gadd" data-w="${w}"><input name="t" placeholder="Nuovo rituale" required><button type="submit">+</button></form></div>`).join('')}`;
  return shell('La mia routine', 'mattina, pomeriggio e sera', body, 'oggi');
}

function vSfide() {
  const g = G(), act = g.ch && !g.ch.ended ? g.ch : null;
  const card = c => `<button class="gcard gpath ${act && act.id === c.id ? 'on' : ''}" data-g="ch" data-id="${c.id}">${I.scene(c.sc, 70, 'sc-right')}<span class="glvl">${c.lvl} · ${c.days} giorni</span><b>${esc(c.name)}</b><p>${esc(c.desc)}</p><small>${c.r.length} voci di routine al giorno · ${c.skip ? c.skip + (c.skip === 1 ? ' pausa' : ' pause') + ' a settimana' : 'nessuna pausa'}</small></button>`;
  const body = `${act ? `<button class="btn" data-g="nav" data-s="sfida" style="margin-bottom:12px">Continua il giorno ${Math.min(dayN(act), chOf(act.id).days)} ›</button>` : ''}
    <div class="gpills static"><span>Scegli il tuo percorso</span></div>
    ${CH.filter(c => c.days >= 30).map(card).join('')}
    <h3 class="gh3">Sfide di una settimana</h3>${CH.filter(c => c.days < 30).map(card).join('')}
    ${g.past.length ? `<div class="gcard"><h2>${ic('heart', 17)} Le tue ere passate</h2>${g.past.slice().reverse().map(p => `<div class="gpast"><b>${esc(chOf(p.id)?.name || p.id)}</b><span class="muted">${fmt(fromDk(p.start), { day: 'numeric', month: 'short' })} · ${p.ok} giorni completi su ${chOf(p.id)?.days}</span></div>`).join('')}</div>` : ''}`;
  return shell('Sfide', 'manifesta la tua era', body);
}

function vSfida() {
  const g = G(), ch = g.ch;
  if (!ch || ch.ended) { sub = 'sfide'; return vSfide(); }
  const c = chOf(ch.id), n = Math.min(dayN(ch), c.days), k = dk(today()), d = g.done[k] || {}, st = chStats(ch);
  const sk = skipsThisWeek(ch), canSkip = c.skip - sk > 0 && !ch.skips?.[k];
  const grid = Array.from({ length: c.days }, (_, i) => { const kk = dk(addDays(fromDk(ch.start), i)), dd = g.done[kk] || {};
    const full = c.r.every((_, j) => dd['ch' + j]), part = c.r.some((_, j) => dd['ch' + j]);
    return `<i class="${full ? 'f' : part ? 'p' : ''} ${ch.skips?.[kk] ? 's' : ''} ${kk === k ? 't' : ''}" title="giorno ${i + 1}"></i>`; }).join('');
  const body = `<div class="gcard gera big">${I.scene(c.sc, 90, 'sc-right')}<small>${c.lvl} · attiva</small><b>${esc(c.name)}</b><span>giorno ${n} di ${c.days} · ${c.days - n} giorni ancora</span><span class="gbar"><i style="width:${n / c.days * 100}%"></i></span>
      <span class="muted">${st.ok} giorni completi${c.skip ? ` · ${Math.max(0, c.skip - sk) === 1 ? '1 pausa rimasta' : Math.max(0, c.skip - sk) + ' pause rimaste'} questa settimana` : ''}</span></div>
    <div class="gcard"><h2>Giorno ${n}</h2>${c.r.map((t, j) => `<button class="grit ${d['ch' + j] ? 'on' : ''}" data-g="rit" data-id="ch${j}" data-k="${k}"><span class="gdot">${d['ch' + j] ? '✓' : ''}</span><span>${esc(t)}</span></button>`).join('')}
      ${ch.skips?.[k] ? '<p class="muted">Oggi è un giorno di pausa. Va benissimo.</p>' : canSkip ? '<button class="glink" data-g="skip">Oggi mi prendo una pausa</button>' : ''}</div>
    <div class="gcard"><h2>Il percorso</h2><div class="ggrid">${grid}</div><p class="muted">Pieno = giorno completo · mezzo = iniziato · tratteggiato = pausa</p></div>
    <button class="btn ghost" data-g="chend" style="color:#a8402a">Concludi la sfida</button>`;
  if (n >= c.days && st.ok) setTimeout(() => A.flash(`Ultimo giorno! ${st.ok} giorni completi su ${c.days}. Sei stata bravissima ♡`), 300);
  return shell(esc(c.name), 'la tua era', body, 'sfide');
}

function vDiario() {
  const g = G(), k = subArg || dk(today()), j = g.journal[k] || {}, q = j.q || '', good = j.good || ['', '', ''];
  const s = A.startOfWeek(fromDk(k)), e = addDays(s, 6);
  const week = [0, 1, 2, 3, 4, 5, 6].map(i => dk(addDays(s, i))).filter(x => g.journal[x] && (g.journal[x].a || (g.journal[x].good || []).some(Boolean)));
  const body = `<div class="grow gweek"><button class="gback" data-g="jweek" data-d="-7">‹</button><span>${fmt(s, { day: 'numeric', month: 'short' })} – ${fmt(e, { day: 'numeric', month: 'short' })}</span><button class="gback" data-g="jweek" data-d="7">›</button></div>
    <form id="gJournal" data-k="${k}" class="gcard gform">
      <div class="grow"><b class="gday">${k === dk(today()) ? 'Oggi' : fmt(fromDk(k), { weekday: 'long', day: 'numeric' })}</b><span><button type="button" class="glink" data-g="car" data-k="${k}">Aa carattere</button> <button type="button" class="glink" data-g="newq" data-k="${k}">${ic('wand', 15)} ${q ? 'altra domanda' : 'una domanda?'}</button></span></div>
      ${q ? `<p class="gq">${esc(q)} <button type="button" class="glink" data-g="noq" data-k="${k}" aria-label="togli la domanda">×</button></p>` : ''}<input type="hidden" name="q" value="${esc(q)}">
      <textarea name="a" rows="4" placeholder="${q ? 'Scrivi qui…' : 'Caro diario…'}">${esc(j.a || '')}</textarea>
      <div class="gpaper">${tape('Tre cose belle di oggi')}${good.map((x, i) => `<label class="gnum"><span>${i + 1}</span><input name="good${i}" value="${esc(x)}" placeholder="${['un momento', 'una persona', 'una cosa che hai fatto bene'][i]}"></label>`).join('')}</div>
      <label class="chk"><input type="checkbox" name="jar" checked> Metti le cose belle anche nel barattolo di "Per te"</label>
      <button class="btn" type="submit">Salva</button></form>
    <div class="gcard"><h2>${ic('book', 17)} Questa settimana</h2>${week.length ? week.map(x => `<button class="gentry" data-g="jday" data-k="${x}"><small>${fmt(fromDk(x), { weekday: 'short', day: 'numeric' })}</small>${g.journal[x].q ? `<b>${esc(g.journal[x].q)}</b>` : ''}<span>${esc((g.journal[x].a || (g.journal[x].good || []).filter(Boolean).join(' · ')).slice(0, 140))}</span></button>`).join('') : '<p class="muted">Nessuna pagina scritta in questa settimana.</p>'}</div>`;
  return shell('Il mio diario', 'scrivi a modo tuo', body);
}

function vSettimana() {
  const g = G(), S = A.state(), off = +(subArg || 0), s = addDays(A.startOfWeek(today()), off * 7);
  const ks = [0, 1, 2, 3, 4, 5, 6].map(i => dk(addDays(s, i)));
  const ps = ks.map(progress), tot = ps.reduce((a, p) => a + p.tot, 0), done = ps.reduce((a, p) => a + p.n, 0);
  const moods = ks.map(k => S.mood[k] || (g.check[k]?.s?.mood) || (g.check[k]?.m?.mood) || 0);
  const en = ks.map(k => g.check[k]?.m?.energy || 0).filter(Boolean);
  const best = ps.reduce((b, p, i) => (p.tot && p.n / p.tot > (b.v || 0) ? { i, v: p.n / p.tot } : b), {});
  const jn = ks.filter(k => g.journal[k]?.a).length;
  // rituale più fatto e meno fatto
  const cnt = {}; ks.forEach(k => ritualsFor(k).forEach(r => { cnt[r.t] = cnt[r.t] || [0, 0]; cnt[r.t][1]++; if ((g.done[k] || {})[r.id]) cnt[r.t][0]++; }));
  const arr = Object.entries(cnt).sort((a, b) => b[1][0] / b[1][1] - a[1][0] / a[1][1]);
  const pct = tot ? Math.round(done / tot * 100) : 0;
  const msg = pct >= 80 ? 'Settimana splendida: la costanza si vede.' : pct >= 50 ? 'Buona settimana: più della metà della routine fatta.' : pct > 0 ? 'Settimana piena, forse. Scegli due abitudini da tenere fisse la prossima.' : 'Nessuna voce di routine segnata in questa settimana.';
  const body = `<div class="grow gweek"><button class="gback" data-g="wk" data-d="${off - 1}">‹</button><span>${fmt(s, { day: 'numeric', month: 'short' })} – ${fmt(addDays(s, 6), { day: 'numeric', month: 'short' })}</span><button class="gback" data-g="wk" data-d="${Math.min(0, off + 1)}">›</button></div>
    <div class="gcard gsum"><div><b>${pct}%</b><small>routine fatta</small></div><div><b>${jn}</b><small>pagine di diario</small></div><div><b>${en.length ? ENERGY[Math.round(en.reduce((a, b) => a + b, 0) / en.length) - 1] : '–'}</b><small>energia media</small></div></div>
    <div class="gcard"><h2>Giorno per giorno</h2><div class="gbars">${ks.map((k, i) => `<div><span class="gcol"><i style="height:${ps[i].tot ? Math.round(ps[i].n / ps[i].tot * 100) : 0}%"></i></span>${moods[i] ? I.mood(moods[i], 22) : '<em></em>'}<small>${fmt(fromDk(k), { weekday: 'short' }).slice(0, 3)}</small></div>`).join('')}</div>
      <p class="gq" style="margin-top:10px">${esc(msg)}</p>${best.i != null ? `<p class="muted">Il giorno migliore: ${fmt(fromDk(ks[best.i]), { weekday: 'long' })}.</p>` : ''}</div>
    ${arr.length && tot ? `<div class="gcard"><h2>La tua routine</h2><p class="muted">Il più costante</p><div class="gpill2">${esc(arr[0][0])} · ${arr[0][1][0]}/${arr[0][1][1]}</div>
      <p class="muted">Quello da curare di più</p><div class="gpill2 rose">${esc(arr[arr.length - 1][0])} · ${arr[arr.length - 1][1][0]}/${arr[arr.length - 1][1][1]}</div></div>` : ''}`;
  return shell('Analisi della settimana', 'come sei stata', body);
}

const SW = ['#F3E3DC', '#EAD6E6', '#E3D6EE', '#D9E3EF', '#DCE8D6', '#F4EBCF', '#E8DCCB', '#C9B6A3', '#B7A2C9', '#D9A9A0', '#9AA88B', '#2F2438'];
function vReset() {
  const g = G(), m = subArg || mk(today()), [y, mo] = m.split('-').map(Number), r = g.reset[m] = g.reset[m] || { goals: [], colors: [], words: [], photos: [] };
  const prev = mk(new Date(y, mo - 2, 1)), next = mk(new Date(y, mo, 1));
  const prevR = g.reset[prev];
  const body = `<div class="grow gweek"><button class="gback" data-g="mon" data-m="${prev}">‹</button><span style="text-transform:capitalize">${fmt(new Date(y, mo - 1, 1), { month: 'long', year: 'numeric' })}</span><button class="gback" data-g="mon" data-m="${next}">›</button></div>
    <div class="gcard gboard">${tape('Mood board')}
      <div class="gword">${r.word ? esc(r.word) : '<span class="muted">la parola del mese</span>'}</div>
      <div class="gsw">${(r.colors || []).map(c => `<i style="background:${c}"></i>`).join('')}</div>
      <div class="gtags">${(r.words || []).map((w, i) => `<span class="n${i % 3}">${esc(w)}<button data-g="wdel" data-m="${m}" data-i="${i}">×</button></span>`).join('')}</div>
      <div class="gphotos">${(r.photos || []).map((p, i) => `<figure style="--r:${[-3, 2, -1, 3, -2, 1][i % 6]}deg"><img src="${p}" alt=""><button data-g="pdel" data-m="${m}" data-i="${i}">×</button></figure>`).join('')}
        ${(r.photos || []).length < 6 ? `<label class="gaddph">${ic('camera', 22)}<small>foto</small><input type="file" accept="image/*" data-g="photo" data-m="${m}" hidden></label>` : ''}</div>
      <form class="add gwadd" data-m="${m}"><input name="w" placeholder="Aggiungi una parola o una frase" required><button type="submit">+</button></form>
      <div class="gpick">${SW.map(c => `<button data-g="col" data-m="${m}" data-c="${c}" style="background:${c}" class="${(r.colors || []).includes(c) ? 'on' : ''}" aria-label="colore"></button>`).join('')}</div>
    </div>
    <form id="gReset" data-m="${m}" class="gcard gform"><h2>Il reset del mese</h2>
      ${prevR && (prevR.goals || []).length ? `<p class="muted">Il mese scorso: ${prevR.goals.filter(x => x.done).length} obiettivi raggiunti su ${prevR.goals.length}.</p>` : ''}
      <label>La parola del mese<input name="word" value="${esc(r.word || '')}" placeholder="es. leggerezza"></label>
      <label>Cosa ha funzionato il mese scorso?<textarea name="worked" rows="2">${esc(r.worked || '')}</textarea></label>
      <label>Cosa lascio andare?<textarea name="letgo" rows="2">${esc(r.letgo || '')}</textarea></label>
      <label>Come voglio sentirmi questo mese?<input name="feel" value="${esc(r.feel || '')}"></label>
      <button class="btn" type="submit">Salva</button></form>
    <div class="gcard"><h2>Tre obiettivi</h2>${(r.goals || []).map((x, i) => `<button class="grit ${x.done ? 'on' : ''}" data-g="goal" data-m="${m}" data-i="${i}"><span class="gdot">${x.done ? '✓' : ''}</span><span>${esc(x.t)}</span></button>`).join('')}
      ${(r.goals || []).length < 3 ? `<form class="add ggadd" data-m="${m}"><input name="t" placeholder="Un obiettivo per questo mese" required><button type="submit">+</button></form>` : ''}</div>`;
  return shell('Reset del mese', 'rifletti e riparti', body);
}

// ---------- lune piene dell'anno ----------
function vLune() {
  const L = window.LUNE; if (!L) return shell('Lune piene', '', '<p class="muted">Non disponibile.</p>', 'oggi');
  const y = +(subArg || today().getFullYear()), tk = dk(today()), list = L.fullMoons(y);
  const next = L.fullMoons(today().getFullYear()).concat(L.fullMoons(today().getFullYear() + 1)).find(x => x.key >= tk);
  const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
  const body = `<div class="grow gweek"><button class="gback" data-g="lyr" data-y="${y - 1}">‹</button><span>${y}</span><button class="gback" data-g="lyr" data-y="${y + 1}">›</button></div>
    ${next ? `<div class="gcard lnext">${L.moonSvg(next, 76)}<div><small>Prossima luna piena</small><b>${next.day} ${MESI[next.month]} · ${next.name}</b><span>alle ${next.time} · per ${next.mean}${next.superluna ? ' · <em class="lsup">superluna</em> a ' + next.km.toLocaleString('it-IT') + ' km' : ''}${next.eclipse ? ' · ' + next.eclipse : ''}</span></div></div>` : ''}
    <div class="lgrid">${list.map(x => `<div class="lmoon ${x.superluna ? 'sup' : ''} ${x.key === (next && next.key) ? 'now' : ''} ${x.key < tk ? 'past' : ''}">${L.moonSvg(x, 70)}<b>${x.day} ${MESI[x.month]}</b><small class="lname">${x.name}</small><em>${x.mean}</em>${x.eclipse || x.blue || x.superluna ? `<small class="ltag">${[x.superluna ? 'superluna' : '', x.blue ? 'luna blu' : '', x.eclipse].filter(Boolean).join(' · ')}</small>` : ''}</div>`).join('')}</div>
    <p class="muted" style="text-align:center;font-size:12px">Date e ore per l'Italia. Superluna: luna piena a meno di 363.500 km dalla Terra, più grande e luminosa. Il giorno della luna piena la trovi anche in cima alla pagina Oggi.</p>
    <p class="muted" style="text-align:center;font-size:12px">Da sapere: i nomi (Lupo, Neve…) vengono dalla tradizione nordamericana diffusa dal <i>Farmers' Almanac</i> nel Novecento, e i significati accanto sono moderni, non antichi. Date, ore e distanze sono astronomiche (J. Meeus).</p>`;
  return shell(`Lune piene ${y}`, 'e per cosa è bella ciascuna', body, 'oggi');
}

A.views.glow = () => ({ lune: vLune, oggi: vOggi, checkin: vCheckin, rituali: vRituali, sfide: vSfide, sfida: vSfida, diario: vDiario, settimana: vSettimana, reset: vReset }[sub] || vOggi)();

// ---------- in cima alla pagina Oggi ----------
A.dayTop.push(key => {
  if (key !== dk(today())) return '';
  const g = G(), p = progress(key), c = g.ch && !g.ch.ended && chOf(g.ch.id);
  return `<button class="card gmini" data-g="nav" data-s="oggi">${ring(p.n, p.tot)}<span><b>Self-care e skincare</b><small>${p.n} su ${p.tot}${c ? ` · ${esc(c.name)}, giorno ${Math.min(dayN(g.ch), c.days)}` : ''}</small></span><span class="glink">›</span></button>`;
});

// ---------- foto ridotte (restano sul telefono) ----------
function shrink(file) {
  return new Promise((res, rej) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => { const s = Math.min(1, 480 / Math.max(img.width, img.height)), cv = document.createElement('canvas'); cv.width = img.width * s; cv.height = img.height * s; cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url); res(cv.toDataURL('image/jpeg', 0.72)); };
    img.onerror = rej; img.src = url;
  });
}

// ---------- eventi ----------
document.addEventListener('click', async e => {
  const el = e.target.closest('[data-g]'); if (!el || el.tagName === 'INPUT') return;
  const g = G(), ds = el.dataset;
  switch (ds.g) {
    case 'nav': return go(ds.s);
    case 'day': return go('oggi', ds.k === dk(today()) ? null : ds.k);
    case 'filt': g.filt = ds.w; save(); return A.render();
    case 'checkin': return go('checkin', ds.w);
    case 'rit': { const d = g.done[ds.k] = g.done[ds.k] || {}; d[ds.id] = !d[ds.id]; save(); const p = progress(ds.k); if (d[ds.id] && p.n === p.tot) A.flash('Routine completa. Che giornata ♡'); return A.render(); }
    case 'core': { const r = g.rituals.find(x => x.id === ds.id); r.core = !r.core; save(); return A.render(); }
    case 'area': { const r = g.rituals.find(x => x.id === ds.id); const i = AREE.findIndex(x => x[0] === areaDi(r)); r.a = AREE[(i + 1) % AREE.length][0]; save(); return A.render(); }
    case 'rdel': g.rituals = g.rituals.filter(x => x.id !== ds.id); save(); return A.render();
    case 'ch': {
      const c = chOf(ds.id);
      if (g.ch && !g.ch.ended) {
        if (g.ch.id === ds.id) return go('sfida');
        if (!(await A.askYes(`Hai già "${chOf(g.ch.id).name}" in corso. Vuoi concluderla e iniziare "${c.name}"?`))) return;
        g.past.push({ ...g.ch, ok: chStats(g.ch).ok, ended: dk(today()) });
      } else if (!(await A.askYes(`Iniziare "${c.name}" da oggi? Sono ${c.days} giorni, con ${c.r.length} voci di routine al giorno.`))) return;
      g.ch = { id: c.id, start: dk(today()), skips: {} }; save(); A.flash('Benvenuta nella tua nuova era ♡'); return go('sfida');
    }
    case 'skip': g.ch.skips = g.ch.skips || {}; g.ch.skips[dk(today())] = true; save(); A.flash('Pausa presa. Riposare fa parte del percorso.'); return A.render();
    case 'chend': { if (!(await A.askYes('Concludere la sfida? La ritrovi tra le ere passate.'))) return; g.past.push({ ...g.ch, ok: chStats(g.ch).ok, ended: dk(today()) }); g.ch = null; save(); return go('sfide'); }
    case 'car': { // prima metto al sicuro quello che è scritto, poi apro la scelta del carattere
      const f = $('#gJournal'); if (f) { const j = g.journal[ds.k] = g.journal[ds.k] || {}, v = n => f.elements[n] ? String(f.elements[n].value || '') : ''; j.a = v('a'); j.good = [0, 1, 2].map(i => v('good' + i).trim()); save(); }
      return A.caratteri && A.caratteri.apri();
    }
    case 'noq': { const j = g.journal[ds.k] = g.journal[ds.k] || {}; const t = $('#gJournal textarea')?.value; delete j.q; if (t != null) j.a = t; save(); return A.render(); }
    case 'newq': { const j = g.journal[ds.k] = g.journal[ds.k] || {}; const cur = j.q || ''; let q; do { q = Q[Math.floor(Math.random() * Q.length)]; } while (q === cur); const t = $('#gJournal textarea')?.value; j.q = q; if (t != null) j.a = t; save(); return A.render(); }
    case 'jweek': return go('diario', dk(addDays(fromDk(subArg || dk(today())), +ds.d)) > dk(today()) ? null : dk(addDays(fromDk(subArg || dk(today())), +ds.d)));
    case 'jday': return go('diario', ds.k);
    case 'wk': return go('settimana', ds.d === '0' ? null : ds.d);
    case 'mon': return go('reset', ds.m);
    case 'lyr': return go('lune', ds.y);
    case 'col': { const r = g.reset[ds.m]; r.colors = r.colors || []; r.colors = r.colors.includes(ds.c) ? r.colors.filter(x => x !== ds.c) : r.colors.concat(ds.c).slice(-6); save(); return A.render(); }
    case 'wdel': g.reset[ds.m].words.splice(+ds.i, 1); save(); return A.render();
    case 'pdel': g.reset[ds.m].photos.splice(+ds.i, 1); save(); return A.render();
    case 'goal': { const x = g.reset[ds.m].goals[+ds.i]; x.done = !x.done; save(); if (x.done) A.flash('Obiettivo raggiunto ♡'); return A.render(); }
  }
});
document.addEventListener('change', async e => {
  const el = e.target; if (el.dataset.g !== 'photo' || !el.files[0]) return;
  try { const p = await shrink(el.files[0]); const r = G().reset[el.dataset.m]; r.photos = (r.photos || []).concat(p).slice(0, 6); save(); A.render(); }
  catch { A.flash('Non sono riuscita a leggere la foto.'); }
});
// il diario si salva mentre scrivi (anche se il tasto Salva non arriva)
let jT = null;
const jKeep = e => {
  const f = e.target.form; if (!f || f.id !== 'gJournal') return;
  const g = G(), k = f.dataset.k, j = g.journal[k] = g.journal[k] || {};
  const v = n => { const el = f.elements[n]; return el ? String(el.value || '').trim() : ''; };
  if (!j.pend) j.pend = (j.good || []).slice(); // cosa c'era prima, per il barattolo al momento di Salva
  j.q = v('q'); j.a = v('a'); j.good = [0, 1, 2].map(i => v('good' + i));
  clearTimeout(jT); jT = setTimeout(save, 600);
};
document.addEventListener('input', jKeep);
document.addEventListener('change', jKeep);
document.addEventListener('focusout', jKeep);
document.addEventListener('submit', e => {
  const f = e.target, g = G();
  if (f.id === 'gCheck') {
    e.preventDefault(); const fd = new FormData(f), k = dk(today()), w = f.dataset.w;
    const o = {}; fd.forEach((v, key) => { o[key] = ['mood', 'energy'].includes(key) ? +v : String(v).trim(); });
    if (!o.mood) return A.flash('Scegli prima come ti senti.');
    g.check[k] = g.check[k] || {}; g.check[k][w] = o;
    A.state().mood[k] = o.mood; // lo stesso umore compare anche nel tracker del journal
    save(); A.flash(w === 'm' ? 'Buona giornata ♡' : 'Brava. Ora riposa ♡'); return go('oggi');
  }
  if (f.id === 'gJournal') {
    e.preventDefault(); const fd = new FormData(f), k = f.dataset.k;
    const j = g.journal[k] = g.journal[k] || {}, old = (j.pend || j.good || []).slice(); delete j.pend;
    j.q = fd.get('q'); j.a = String(fd.get('a') || '').trim(); j.good = [0, 1, 2].map(i => String(fd.get('good' + i) || '').trim());
    if (fd.get('jar')) { const S = A.state(); S.care = S.care || {}; S.care.jar = S.care.jar || []; j.good.filter(x => x && !old.includes(x)).forEach(t => S.care.jar.push({ id: uid(), date: k, text: t })); }
    save(); A.flash('Pagina salvata ♡'); return A.render();
  }
  if (f.id === 'gReset') {
    e.preventDefault(); const fd = new FormData(f), r = g.reset[f.dataset.m];
    ['word', 'worked', 'letgo', 'feel'].forEach(k => { r[k] = String(fd.get(k) || '').trim(); }); save(); A.flash('Reset salvato ♡'); return A.render();
  }
  if (f.classList.contains('gadd')) { e.preventDefault(); const t = f.t.value.trim(); if (t) { g.rituals.push({ id: uid(), t, w: f.dataset.w, core: false }); save(); A.render(); } return; }
  if (f.classList.contains('gwadd')) { e.preventDefault(); const t = f.w.value.trim(); const r = g.reset[f.dataset.m]; if (t) { r.words = (r.words || []).concat(t).slice(-12); save(); A.render(); } return; }
  if (f.classList.contains('ggadd')) { e.preventDefault(); const t = f.t.value.trim(); const r = g.reset[f.dataset.m]; if (t) { r.goals = (r.goals || []).concat({ t, done: false }).slice(0, 3); save(); A.render(); } return; }
});
})();

/* Affermazione del giorno · Rituale di luna nuova · Chiudo l'anno e scrivo il nuovo · Menù della settimana */
(() => {
'use strict';
const A = window.BUJO, I = window.ICONS;
const { esc, dk, fromDk, addDays, today, fmt } = A;
const ic = (n, s = 18) => I.ic(n, s);
const $ = s => document.querySelector(s);
const M = () => { const S = A.state(), m = S.manif = S.manif || {}; m.aff = m.aff || { mie: [], giorno: {} }; m.luna = m.luna || {}; m.anno = m.anno || {}; m.menu = m.menu || {}; return m; };
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const dIt = k => { const d = fromDk(k); return `${d.getDate()} ${MESI[d.getMonth()]}`; };
let sub = 'luna', arg = null;
const cur = () => (document.querySelector('#tabs .active') || {}).dataset?.view;
A.sub = (old => () => (cur() === 'manif' ? 'manif:' + sub + ':' + (arg || '') : old()))(A.sub || (() => ''));
function go(s, a = null) { sub = s; arg = a; A.setView('manif'); window.scrollTo(0, 0); }
A.goto = A.goto || {}; A.goto.manif = go;
const shell = (t, s2, body) => `<div class="glow xtra"><div class="ghead"><div><h1>${t}</h1>${s2 ? `<div class="gsub">${s2}</div>` : ''}</div></div>${body}</div>`;
const ta = (key, ph, rows = 3) => `<textarea data-mf="${key}" rows="${rows}" placeholder="${esc(ph)}">${esc(M()[key.split('.')[0]] && val(key) || '')}</textarea>`;
function val(key) { const p = key.split('.'); let o = M(); for (const x of p) { if (o == null) return ''; o = o[x]; } return o || ''; }
function setVal(key, v) { const p = key.split('.'); let o = M(); p.slice(0, -1).forEach(x => { o = o[x] = o[x] || {}; }); o[p[p.length - 1]] = v; }

// ---------------- affermazione del giorno ----------------
const AFF = ['Mi fido di ciò che sto seminando.', 'Sono capace di creare la vita che desidero.', 'Merito la calma che cerco.', 'Ogni giorno divento più forte e più gentile con me.', 'Posso fare una cosa alla volta, e va bene così.', 'Accolgo le cose belle che stanno arrivando.', 'Il mio corpo mi porta ovunque: lo ringrazio.', 'Ho già superato giorni difficili: ce la farò anche oggi.', 'Scelgo di vedere ciò che funziona.', 'Sono abbastanza, così come sono.', 'La mia energia va dove metto l\'attenzione.', 'Lascio andare ciò che non posso controllare.', 'Mi concedo di riposare senza sentirmi in colpa.', 'Sono la persona giusta per la mia vita.', 'Le mie scelte di oggi costruiscono il mio domani.', 'Mi parlo con la stessa dolcezza che uso con chi amo.', 'C\'è spazio per me, per i miei sogni e per il mio tempo.', 'Sono grata per quello che ho e aperta a ciò che arriva.', 'Faccio spazio al nuovo.', 'Non devo essere perfetta per essere felice.', 'Il mio valore non dipende da quanto produco.', 'Ogni piccolo passo conta.', 'So chiedere aiuto quando mi serve.', 'Oggi scelgo la calma.', 'Sono orgogliosa della strada che sto facendo.', 'Il mio tempo è prezioso e lo uso con cura.', 'Mi permetto di desiderare in grande.', 'Sono al sicuro, qui e adesso.', 'Ogni giorno è un nuovo inizio.', 'Ascolto quello che sento e lo rispetto.'];
const affDi = k => { const a = M().aff; if (a.giorno[k]) return a.giorno[k]; const tutte = a.mie.length ? a.mie : AFF, d = fromDk(k); return tutte[(d.getDate() * 7 + d.getMonth() * 31 + d.getFullYear()) % tutte.length]; };
function vAff() {
  const a = M().aff, k = dk(today());
  const body = `<div class="gcard xaff"><small>Affermazione di oggi</small><p>${esc(affDi(k))}</p><button class="glink" data-mf-a="altra">un'altra</button></div>
    <form id="mfAffF" class="gcard"><h2>Le mie affermazioni</h2><p class="muted small">Se ne scrivi di tue, ogni giorno ne scelgo una tra queste. Scrivile al presente, come se fosse già vero.</p>
      <div class="grow"><input name="t" placeholder="es. Mi merito una vita leggera" autocomplete="off"><button class="btn">+</button></div>
      ${a.mie.map((t, i) => `<div class="xrow"><span>${esc(t)}</span><button class="nmdel" data-mf-a="del" data-i="${i}">×</button></div>`).join('') || '<p class="muted small">Per ora uso le mie: tocca "un\'altra" per cambiarla.</p>'}</form>`;
  return shell('Affermazione del giorno', 'una frase da portare con te', body);
}

// ---------------- rituale di luna nuova ----------------
function ciclo() { // luna nuova più recente e luna piena successiva
  const L = window.LUNE; if (!L || !L.phasesBetween) return null;
  const ps = L.phasesBetween(addDays(today(), -32), addDays(today(), 32)), tk = dk(today());
  const nuove = ps.filter(p => p.q === 0), start = nuove.filter(p => p.key <= tk).pop() || nuove[0];
  const piena = ps.find(p => p.q === 2 && p.key > start.key), prossima = nuove.find(p => p.key > start.key);
  return { start, piena, prossima, tk };
}
function vLuna() {
  const c = ciclo(); if (!c) return shell('Rituale di luna nuova', '', '<p class="muted">Le fasi della luna non sono disponibili.</p>');
  const k = arg || c.start.key, r = M().luna[k] = M().luna[k] || {}, attuale = k === c.start.key;
  const dopoPiena = c.piena && c.tk >= c.piena.key;
  const passati = Object.keys(M().luna).filter(x => x !== c.start.key && (M().luna[x].io || M().luna[x].i1)).sort().reverse();
  const body = `<div class="gcard"><small class="muted">${attuale ? 'Questo ciclo' : 'Ciclo passato'}</small><h2 style="margin:2px 0 4px">Luna nuova del ${dIt(k)}</h2>
      ${attuale && c.piena ? `<p class="muted small">Luna piena il ${dIt(c.piena.key)} alle ${c.piena.time} · prossima luna nuova il ${c.prossima ? dIt(c.prossima.key) : '…'}</p>` : ''}
      <details class="xguide"><summary>Come faccio il rituale?</summary><ol>
        <li>Trova dieci minuti tranquilli. Se ti piace, accendi una candela (e non lasciarla mai da sola).</li>
        <li>Respira con calma qualche volta e pensa a cosa vuoi far nascere in questo mese lunare.</li>
        <li>Scrivi al presente, come se stesse già succedendo: «In questo ciclo io…».</li>
        <li>Scegli tre intenzioni piccole e concrete, e per ognuna un primo passo.</li>
        <li>Alla luna piena rileggi: cosa è arrivato, cosa lasci andare, di cosa sei grata.</li></ol>
        <p class="muted small">È un momento per fermarti e scegliere cosa vuoi, al ritmo della luna: funziona perché ti fa guardare dentro e decidere.</p></details></div>
    <div class="gcard"><h2>Alla luna nuova · semino</h2><p class="muted small">Qui lavorano la <b>legge dell'intenzione</b> e dell'<b>azione ispirata</b>: sai cosa vuoi e fai il primo passo.</p>
      <label class="anote">In questo ciclo io…${ta(`luna.${k}.io`, 'Scrivi al presente il presente che vuoi creare', 4)}</label>
      ${[1, 2, 3].map(i => `<label class="anote">Intenzione ${i}${ta(`luna.${k}.i${i}`, i === 1 ? 'es. Mi alleno tre volte a settimana' : '', 1)}</label>`).join('')}
      <label class="anote">Il primo passo di domani${ta(`luna.${k}.passo`, '', 1)}</label></div>
    <div class="gcard ${attuale && !dopoPiena ? 'xlocked' : ''}"><h2>Alla luna piena · raccolgo</h2><p class="muted small">Qui lavorano la <b>gratitudine</b> e il <b>distacco</b>: riconosci cosa è arrivato e lasci andare il resto.</p>${attuale && !dopoPiena ? `<p class="muted small">Si apre il ${c.piena ? dIt(c.piena.key) : ''}: te lo ricordo in cima alla pagina Oggi.</p>` : ''}
      <label class="anote">Cosa è arrivato${ta(`luna.${k}.arrivato`, '', 2)}</label>
      <label class="anote">Cosa lascio andare${ta(`luna.${k}.lascio`, '', 2)}</label>
      <label class="anote">Sono grata per…${ta(`luna.${k}.grazie`, '', 2)}</label></div>
    ${!attuale ? `<button class="glink" data-mf-a="lcur">‹ Torna al ciclo di adesso</button>` : passati.length ? `<div class="gcard"><h2>I cicli passati</h2>${passati.map(x => `<button class="xrow xbtnrow" data-mf-a="lold" data-k="${x}"><span><b>Luna nuova del ${dIt(x)} ${x.slice(0, 4)}</b><small>${esc((M().luna[x].io || M().luna[x].i1 || '').slice(0, 80))}</small></span>›</button>`).join('')}</div>` : ''}`;
  return shell('Rituale di luna nuova', 'semina alla luna nuova, raccogli alla piena', body);
}

// ---------------- chiudo l'anno, scrivo il nuovo ----------------
const Y = today().getMonth() >= 10 ? today().getFullYear() + 1 : today().getFullYear();
const CHIUDO = ['Le tre cose più belle di quest\'anno', 'Cosa ho imparato', 'Di cosa sono fiera', 'Cosa è stato difficile, e come l\'ho superato', 'Chi voglio ringraziare', 'Cosa lascio in questo anno e non mi porto dietro'];
const SCRIVO = ['La mia parola per il nuovo anno', 'Come voglio sentirmi, ogni giorno', 'Tre cose che voglio vivere', 'Cosa farò diversamente', 'Cosa voglio per la mia casa e la mia famiglia', 'Cosa voglio per il mio corpo e la mia salute', 'Cosa voglio nel lavoro e per i miei soldi', 'Una promessa a me stessa'];
function vAnno() {
  const y = +(arg || Y), p = `anno.${y}`;
  const body = `<div class="gcard"><h2>Chiudo il ${y - 1}</h2>${CHIUDO.map((q, i) => `<label class="anote">${q}${ta(`${p}.c${i}`, '', 2)}</label>`).join('')}</div>
    <div class="gcard"><h2>Scrivo il ${y}</h2>${SCRIVO.map((q, i) => `<label class="anote">${q}${ta(`${p}.s${i}`, '', i === 0 ? 1 : 2)}</label>`).join('')}
      <p class="muted small">La lettera per la te di fine anno è nei Quaderni del mio ${Y}.</p></div>
    <div class="grow"><button class="btn" data-mf-a="aprint" data-y="${y}">Stampa</button><button class="glink" data-mf-a="ay" data-y="${y - 1}">‹ ${y - 2}/${y - 1}</button></div>`;
  return shell(`Chiudo il ${y - 1}, scrivo il ${y}`, 'pagine guidate per cambiare anno', body);
}
function stampaAnno(y) {
  const p = M().anno[y] || {}, righe = (t, n) => { const l = String(t || '').split('\n'); return Array.from({ length: Math.max(n, l.length) }, (_, i) => `<div class="pql">${esc(l[i] || '')}</div>`).join(''); };
  const pg1 = `<div class="ppage pquad"><h1 class="pft">Chiudo il ${y - 1}</h1>${CHIUDO.map((q, i) => `<div class="pqh">${q}</div>${righe(p['c' + i], 2)}`).join('')}</div>`;
  const pg2 = `<div class="ppage pquad"><h1 class="pft">Scrivo il ${y}</h1>${SCRIVO.map((q, i) => `<div class="pqh">${q}</div>${righe(p['s' + i], i ? 2 : 1)}`).join('')}</div>`;
  if (!window.PRINT) return;
  window.PRINT.render([pg1, pg2], { size: 'A5', holes: true, rings: 6 });
  setTimeout(() => { try { window.BUJO_THEME.light && window.BUJO_THEME.light(); window.print(); } catch {} }, 400);
}

// ---------------- menù della settimana ----------------
const lunDi = d => addDays(d, -((d.getDay() + 6) % 7));
function vMenu() {
  const l = arg ? fromDk(arg) : lunDi(today()), wk = dk(l), m = M().menu[wk] = M().menu[wk] || {}, tk = dk(today());
  const spesa = m.spesa || [];
  const body = `<div class="grow gweek"><button class="gback" data-mf-a="mw" data-k="${dk(addDays(l, -7))}">‹</button><span>dal ${dIt(wk)}</span><button class="gback" data-mf-a="mw" data-k="${dk(addDays(l, 7))}">›</button></div>
    ${[0, 1, 2, 3, 4, 5, 6].map(i => { const d = addDays(l, i), k = dk(d); return `<div class="gcard xmenu ${k === tk ? 'oggi' : ''}"><h3>${fmt(d, { weekday: 'long' })} <small>${d.getDate()}</small></h3>
      <div class="xmrow"><span>Pranzo</span><input data-mf="menu.${wk}.${k}.p" value="${esc(val(`menu.${wk}.${k}.p`))}" placeholder="—"></div>
      <div class="xmrow"><span>Cena</span><input data-mf="menu.${wk}.${k}.c" value="${esc(val(`menu.${wk}.${k}.c`))}" placeholder="—"></div></div>`; }).join('')}
    <form id="mfSpesaF" class="gcard" data-wk="${wk}"><h2>Da comprare per questa settimana</h2>
      <div class="grow"><input name="t" placeholder="+ aggiungi" autocomplete="off"><button class="btn">+</button></div>
      ${spesa.map((it, i) => `<div class="xit ${it.f ? 'on' : ''}"><button type="button" data-mf-a="st" data-wk="${wk}" data-i="${i}">${it.f ? '✓' : '○'}</button><span>${esc(it.t)}</span><button type="button" class="nmdel" data-mf-a="sdel" data-wk="${wk}" data-i="${i}">×</button></div>`).join('')}
      ${spesa.length ? `<button type="button" class="btn ghost" data-mf-a="scopia" data-wk="${wk}">Copia la lista per Lista Furba</button>` : ''}</form>`;
  return shell('Menù della settimana', 'pranzi, cene e la spesa', body);
}


// ---------------- le leggi della manifestazione ----------------
// 15 leggi ispirate alla serie di Camilla Brossa sulle leggi universali e al suo libro Antropotech
// (identità e specchio, unicità, risonanza, ritmo e velocità consapevole), spiegate con parole mie.
// Sono principi spirituali e di atteggiamento, non leggi della fisica: qui diventano una domanda e un gesto per la giornata.
const LEGGI = [
  { id: 'attrazione', n: 'Legge dell\'attrazione', idea: 'Quello su cui metti attenzione ed energia tende a crescere nella tua vita: nei pensieri, nelle scelte, nelle occasioni che noti.', dom: 'Su cosa voglio mettere la mia attenzione oggi?', gesto: 'Scrivi una cosa che desideri come se fosse già vera, e fai una cosa che la persona che la vive farebbe oggi.', vai: ['nuova me', 'identita', 'home'] },
  { id: 'vibrazione', n: 'Legge della vibrazione', idea: 'Tutto è movimento ed energia: anche il tuo stato d\'animo "colora" il modo in cui vivi e in cui gli altri ti rispondono.', dom: 'Come mi sento adesso, e cosa mi farebbe stare un gradino meglio?', gesto: 'Cambia il tuo stato in 5 minuti: musica, due passi, un respiro lungo, acqua.', vai: ['suoni e respiri', 'extra', 'suoni'] },
  { id: 'intenzione', n: 'Legge dell\'intenzione', idea: 'Prima di arrivare bisogna sapere dove andare: un\'intenzione chiara orienta ogni piccola decisione.', dom: 'Qual è la mia intenzione per questa giornata, in una frase?', gesto: 'Scrivi la tua intenzione del giorno; alla luna nuova scrivi quelle del mese.', vai: ['rituale di luna nuova', 'manif', 'luna'] },
  { id: 'azione', n: 'Legge dell\'azione ispirata', idea: 'Desiderare non basta: le cose si muovono quando fai il passo che senti giusto, anche piccolo.', dom: 'Qual è il passo più piccolo che posso fare oggi verso ciò che voglio?', gesto: 'Fai il passo di oggi del tuo obiettivo e spuntalo.', vai: ['obiettivi in passi', 'anno', 'obiettivi'] },
  { id: 'distacco', n: 'Legge del distacco', idea: 'Desidera con chiarezza, poi lascia andare il bisogno di controllare come e quando arriverà: l\'ansia del risultato ti irrigidisce.', dom: 'Cosa sto cercando di controllare che posso lasciare andare?', gesto: 'Scrivi una cosa che affidi al tempo, e torna a goderti la giornata.', vai: ['diario', 'glow', 'diario'] },
  { id: 'gratitudine', n: 'Legge della gratitudine', idea: 'Riconoscere quello che già c\'è sposta lo sguardo dalla mancanza all\'abbondanza, e ti fa notare di più le cose belle.', dom: 'Per quali tre cose sono grata oggi?', gesto: 'Metti tre cose belle nel barattolo.', vai: ['cose belle', 'care', 'cose'] },
  { id: 'specchio', n: 'Legge dell\'identità e dello specchio', idea: 'Quello che ci colpisce negli altri parla di noi, e anche gli strumenti che usi (telefono, AI, social) amplificano quello che sei: se dentro c\'è confusione, restituiscono confusione più veloce. Prima viene la chiarezza su chi sei.', dom: 'Cosa mi ha colpito in qualcuno oggi, e cosa mi dice di me?', gesto: 'Scrivi in una frase chi sei e cosa vuoi, prima di chiedere qualcosa a qualcuno (o a un\'app).', vai: ['diario', 'glow', 'diario'] },
  { id: 'corrispondenza', n: 'Legge della corrispondenza', idea: '"Come dentro, così fuori": il disordine o la calma dentro di te si riflettono nella casa, nelle giornate, nelle relazioni.', dom: 'Cosa posso mettere in ordine fuori per sentirmi in ordine dentro?', gesto: 'Fai una delle cose di Casa in ordine di oggi.', vai: ['casa in ordine', 'extra', 'casa'] },
  { id: 'causa', n: 'Legge di causa ed effetto', idea: 'Ogni scelta ha una conseguenza: quello che semini oggi è quello che raccogli domani.', dom: 'Quale seme voglio piantare oggi per la me di domani?', gesto: 'Fai una cosa oggi che ringrazierai tra un mese (acqua, sonno, un risparmio, un messaggio).', vai: ['la mia figura', 'anno', 'oggi'] },
  { id: 'ritmo', n: 'Legge del ritmo e della velocità consapevole', idea: 'Tutto ha i suoi cicli: giorno e notte, lune, stagioni, energia e riposo. La fretta che reagisce a tutto ti svuota; la velocità buona nasce da una direzione chiara e da momenti di quiete.', dom: 'Sto correndo perché serve o perché tutto mi mette fretta?', gesto: 'Prenditi dieci minuti di quiete senza telefono, poi scegli una sola cosa importante da fare.', vai: ['fasi della luna', 'rituali', 'fasi'] },
  { id: 'polarita', n: 'Legge della polarità', idea: 'Ogni cosa ha il suo opposto: dentro una difficoltà c\'è spesso il seme di qualcosa di buono.', dom: 'Cosa di buono può nascere da una cosa difficile che sto vivendo?', gesto: 'Riscrivi una preoccupazione trasformandola in ciò che vuoi al suo posto.', vai: ['diario', 'glow', 'diario'] },
  { id: 'ricevere', n: 'Legge del ricevere', idea: 'Per accogliere cose nuove serve spazio e permesso: accettare un aiuto, un complimento, un riposo.', dom: 'Cosa posso permettermi di ricevere oggi, senza sentirmi in colpa?', gesto: 'Di\' "grazie" invece di "ma no, figurati" al prossimo complimento, e concediti una pausa vera.', vai: ['routine del giorno', 'glow', 'oggi'] },
  { id: 'assunzione', n: 'Legge dell\'assunzione', idea: 'Vivi come se quello che desideri fosse già tuo: pensa, parla e scegli come la persona che l\'ha già raggiunto. È l\'atteggiamento che cambia le azioni.', dom: 'Se fosse già vero, cosa farei di diverso oggi?', gesto: 'Fai una scelta piccola come la farebbe la nuova te.', vai: ['nuova me', 'identita', 'home'] },
  { id: 'unicita', n: 'Legge dell\'unicità', idea: 'Quello che ti rende insostituibile non sono le nozioni che chiunque (o una macchina) può sapere, ma il tuo modo unico di guardare, sentire e unire le cose.', dom: 'Cosa so fare o vedere che è solo mio?', gesto: 'Scrivi una tua qualità unica e usala di proposito oggi.', vai: ['diario', 'glow', 'diario'] },
  { id: 'risonanza', n: 'Legge della risonanza', idea: 'Nessuno cresce chiuso in sé: le idee, le persone e le occasioni giuste arrivano dallo scambio, quando apri la porta e condividi.', dom: 'Con chi posso scambiare un\'idea o un aiuto oggi?', gesto: 'Scrivi o chiama una persona che ti ispira, e condividi qualcosa che hai imparato.', vai: ['contatti', 'extra', 'contatti'] }
];
const leggeDi = k => { const d = fromDk(k); return LEGGI[(Math.round(d.getTime() / 864e5) % LEGGI.length + LEGGI.length) % LEGGI.length]; };
function vLeggi() {
  const k = dk(today()), m = M(), g = leggeDi(k), apri = arg && LEGGI.find(x => x.id === arg);
  m.leggi = m.leggi || {};
  const L = apri || g, nota = (m.leggi[k] || {})[L.id] || {};
  const body = `${A.ponteBtn ? A.ponteBtn('crescita') : ''}<div class="gcard xlegge"><small>${apri ? 'La legge' : 'La legge di oggi'}</small><h2>${L.n}</h2><p>${L.idea}</p>
      <div class="xlq"><b>La domanda</b><p>${L.dom}</p><textarea data-mf="leggi.${k}.${L.id}.r" rows="2" placeholder="Scrivi qui la tua risposta…">${esc(nota.r || '')}</textarea></div>
      <div class="xlq"><b>Il gesto di oggi</b><p>${L.gesto}</p>
        <div class="grow"><button class="btn ${nota.ok ? 'ghost' : ''}" data-mf-a="lok" data-k="${k}" data-id="${L.id}">${nota.ok ? '✓ Fatto' : 'L\'ho fatto'}</button><button class="glink" data-mf-a="lvai" data-m="${L.vai[1]}" data-s="${L.vai[2]}">Apri ${L.vai[0]} ›</button></div></div></div>
    <div class="gcard"><h2>Tutte le leggi</h2>${LEGGI.map(x => `<button class="xrow xbtnrow ${x.id === L.id ? 'on' : ''}" data-mf-a="lapri" data-id="${x.id}"><span><b>${x.n}${x.id === g.id ? ' · oggi' : ''}</b><small>${x.dom}</small></span>›</button>`).join('')}</div>
    <p class="muted small" style="text-align:center">Ispirate alle leggi universali di Camilla Brossa e al suo libro <i>Antropotech</i>, spiegate con parole semplici. Sono principi spirituali e di crescita personale, non leggi della fisica: funzionano perché cambiano il modo in cui guardi e scegli. Ogni giorno ne trovi una in cima alla pagina Oggi.</p>`;
  return shell('Leggi universali', '15 leggi, una al giorno: domanda e gesto', body);
}

A.views.manif = () => ({ aff: vAff, luna: vLuna, anno: vAnno, menu: vMenu, leggi: vLeggi }[sub] || vLuna)();

// ---------------- in cima a Oggi ----------------
A.dayTop.push(key => {
  const lg = leggeDi(key);
  let h = `<div class="card xaffc"><small>Affermazione del giorno</small><p>${esc(affDi(key))}</p><button class="xaffl" data-mf-a="nav" data-s="leggi"><b>${lg.n}</b> · ${lg.dom} ›</button></div>`;
  if (key === dk(today())) {
    const c = ciclo();
    if (c && c.start.key === key) h += `<button class="card lunacard" data-mf-a="nav" data-s="luna"><span><b>🌑 Oggi è luna nuova</b><small>il momento di seminare: scrivi le tue intenzioni</small></span><span class="glink">›</span></button>`;
    const wk = dk(lunDi(today())), mm = (M().menu[wk] || {})[key];
    if (mm && (mm.p || mm.c)) h += `<button class="card lunacard" data-mf-a="nav" data-s="menu"><span><b>Il menù di oggi</b><small>${[mm.p && 'pranzo: ' + mm.p, mm.c && 'cena: ' + mm.c].filter(Boolean).map(esc).join(' · ')}</small></span><span class="glink">›</span></button>`;
  }
  return h;
});

// ---------------- eventi ----------------
let tmr = null;
document.addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.mf; if (!k) return; setVal(k, e.target.value); clearTimeout(tmr); tmr = setTimeout(() => A.save(), 500); });
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-mf-a]'); if (!b) return;
  const ds = b.dataset, m = M(), a = ds.mfA;
  if (a === 'nav') return go(ds.s);
  if (a === 'altra') { const t = m.aff.mie.length ? m.aff.mie : AFF, now = affDi(dk(today())); let n; do { n = t[Math.floor(Math.random() * t.length)]; } while (n === now && t.length > 1); m.aff.giorno[dk(today())] = n; A.save(); return A.render(); }
  if (a === 'del') { m.aff.mie.splice(+ds.i, 1); A.save(); return A.render(); }
  if (a === 'lold') return go('luna', ds.k);
  if (a === 'lapri') return go('leggi', ds.id);
  if (a === 'lok') { m.leggi = m.leggi || {}; const d = m.leggi[ds.k] = m.leggi[ds.k] || {}, x = d[ds.id] = d[ds.id] || {}; x.ok = !x.ok; A.save(); if (x.ok) A.flash('Fatto ✦'); return A.render(); }
  if (a === 'lvai') { if (A.goto && A.goto[ds.m]) A.goto[ds.m](ds.s); else A.setView(ds.m); return window.scrollTo(0, 0); }
  if (a === 'lcur') return go('luna');
  if (a === 'ay') return go('anno', ds.y);
  if (a === 'aprint') return stampaAnno(+ds.y);
  if (a === 'mw') return go('menu', ds.k);
  if (a === 'st') { const it = m.menu[ds.wk].spesa[+ds.i]; it.f = !it.f; A.save(); return A.render(); }
  if (a === 'sdel') { m.menu[ds.wk].spesa.splice(+ds.i, 1); A.save(); return A.render(); }
  if (a === 'scopia') { const t = (m.menu[ds.wk].spesa || []).filter(x => !x.f).map(x => x.t).join('\n'); try { await navigator.clipboard.writeText(t); A.flash('Copiata: incollala in Lista Furba ✓'); } catch { A.flash('Non riesco a copiarla da qui.'); } }
});
document.addEventListener('submit', e => {
  const f = e.target, m = M();
  if (f.id === 'mfAffF') { e.preventDefault(); const t = String(f.elements.t.value || '').trim(); if (!t) return; m.aff.mie.push(t); A.save(); return A.render(); }
  if (f.id === 'mfSpesaF') { e.preventDefault(); const t = String(f.elements.t.value || '').trim(); if (!t) return; const w = m.menu[f.dataset.wk] = m.menu[f.dataset.wk] || {}; (w.spesa = w.spesa || []).push({ t, f: false }); A.save(); A.render(); setTimeout(() => { const i = document.querySelector('#mfSpesaF input'); if (i) i.focus(); }, 30); }
});
})();

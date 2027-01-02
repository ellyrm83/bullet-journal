/* Altre sezioni del journal:
   Parla e annoto · Contatti e compleanni · Il mio anno · L'anno a colpo d'occhio · Il mese a riquadri ·
   Casa in ordine · Suoni e respiri · Colore del journal · Copie automatiche (backup di ogni giorno). */
(() => {
'use strict';
const A = window.BUJO, I = window.ICONS;
const { esc, uid, dk, mk, fromDk, addDays, addMonths, today, fmt } = A;
const ic = (n, s = 18) => I.ic(n, s);
const $ = s => document.querySelector(s);
const S = () => A.state();
const X = () => { const s = S(), x = s.extra = s.extra || {}; x.contatti = x.contatti || []; x.date = x.date || []; x.mese = x.mese || {}; x.casa = x.casa || null; return x; };
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const GS = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
const pad = n => String(n).padStart(2, '0');
const dIt = k => { const d = fromDk(k); return `${d.getDate()} ${MESI[d.getMonth()]}`; };

let sub = 'parla', arg = null;
const cur = () => (document.querySelector('#tabs .active') || {}).dataset?.view;
A.sub = (old => () => (cur() === 'extra' ? 'extra:' + sub + ':' + (arg || '') : old()))(A.sub || (() => ''));
function go(s, a = null) { sub = s; arg = a; A.setView('extra'); window.scrollTo(0, 0); }
A.goto = A.goto || {}; A.goto.extra = go;
const shell = (t, s2, body) => `<div class="glow xtra"><div class="ghead"><div><h1>${t}</h1>${s2 ? `<div class="gsub">${s2}</div>` : ''}</div></div>${body}</div>`;

// =====================================================================
// PARLA E ANNOTO: capisce giorno, ora, avviso e ripetizione da una frase
// =====================================================================
const NUM = { un: 1, uno: 1, una: 1, due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, otto: 8, nove: 9, dieci: 10, undici: 11, dodici: 12, quindici: 15, venti: 20, trenta: 30, quaranta: 40, quarantacinque: 45, mezzo: 30, mezza: 30 };
const n = w => (w == null ? null : /^\d+$/.test(w) ? +w : NUM[w] ?? null);
function capisci(frase) {
  let t = ' ' + String(frase || '').trim() + ' ', day = today(), at = '', rem = null, rep = '';
  const low = () => t.toLowerCase();
  const via = re => { t = t.replace(typeof re === 'string' ? new RegExp(re.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') : re, ' '); };
  // avviso
  let m = low().match(/\s(?:e\s)?(?:avvisami|ricordamelo|avvisa|avvertimi|con avviso)\s+(?:(\d+|un|uno|una|due|tre|quattro|cinque|dieci|quindici|venti|trenta|quaranta|quarantacinque|mezz)'?\s*(minut[oi]|or[ae]|giorn[oi])?\s*prima|il giorno prima|la sera prima|mezz'ora prima)/);
  if (m) {
    if (/giorno prima|sera prima/.test(m[0])) rem = 1440;
    else if (/mezz/.test(m[0])) rem = 30;
    else { const q = n(m[1]) || 1, u = m[2] || 'minuti'; rem = /^or/.test(u) ? q * 60 : /^giorn/.test(u) ? q * 1440 : q; }
    via(m[0]);
  }
  if (/\s(senza avviso|non avvisarmi)\s/.test(low())) { rem = 0; via(/\s(senza avviso|non avvisarmi)\s/i); }
  // ripetizione
  m = low().match(/\sogni\s+(giorno|settimana|mese|anno|lunedì|martedì|mercoledì|giovedì|venerdì|sabato|domenica|lunedi|martedi|mercoledi|giovedi|venerdi)\s/);
  if (m) { rep = m[1] === 'giorno' ? 'DAILY' : m[1] === 'mese' ? 'MONTHLY' : m[1] === 'anno' ? 'YEARLY' : 'WEEKLY'; via(m[0]); if (!/settimana/.test(m[1]) && rep === 'WEEKLY') t = ' ' + m[1] + ' ' + t; }
  // giorno
  m = low().match(/\s(oggi|stasera|stamattina|domani|dopodomani)\s/);
  if (m) { if (/domani/.test(m[1])) day = addDays(today(), m[1] === 'domani' ? 1 : 2); if (m[1] === 'stasera' && !/\salle\s/.test(low())) at = '20:00'; via(m[0]); }
  m = low().match(/\stra\s+(\d+|un|una|due|tre|quattro|cinque|sei|sette|otto|dieci|quindici)\s+(giorn[oi]|settiman[ae])\s/);
  if (m) { day = addDays(today(), (n(m[1]) || 1) * (/settiman/.test(m[2]) ? 7 : 1)); via(m[0]); }
  m = low().match(/\s(?:(?:il|lo|la)\s+)?(?:(prossim[oa])\s+)?(lunedì|martedì|mercoledì|giovedì|venerdì|sabato|domenica|lunedi|martedi|mercoledi|giovedi|venerdi)(?:\s+(prossim[oa]))?\s/);
  if (m) { const w = GS.findIndex(g => g.slice(0, 4) === m[2].slice(0, 4)); let d = addDays(today(), 1); while (d.getDay() !== w) d = addDays(d, 1); if (m[1] || m[3]) { /* "prossimo": quello della settimana dopo se è entro 2 giorni */ } day = d; via(m[0]); }
  m = low().match(/\s(?:il\s+|l')?(\d{1,2})\s*(?:°\s*)?(gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre)(?:\s+(\d{4}))?\s/);
  if (m) { const mm = MESI.indexOf(m[2]); let y = m[3] ? +m[3] : today().getFullYear(); let d = new Date(y, mm, +m[1]); if (!m[3] && d < today()) d = new Date(y + 1, mm, +m[1]); day = d; via(m[0]); }
  m = low().match(/\s(?:il\s+)?(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\s/);
  if (m) { let y = m[3] ? (+m[3] < 100 ? 2000 + +m[3] : +m[3]) : today().getFullYear(); let d = new Date(y, +m[2] - 1, +m[1]); if (!m[3] && d < today()) d = new Date(y + 1, +m[2] - 1, +m[1]); day = d; via(m[0]); }
  // ora
  m = low().match(/\s(?:alle|all'|per le|verso le|ore)\s*(\d{1,2}|una|due|tre|quattro|cinque|sei|sette|otto|nove|dieci|undici|dodici)(?:[:.,](\d{2})|\s+e\s+(mezza|mezzo|un quarto|quarto|tre quarti|\d{1,2}))?(?:\s+(di mattina|del mattino|del pomeriggio|di pomeriggio|di sera|della sera|di notte))?\s/);
  if (m) {
    let h = n(m[1]) ?? 0, mi = m[2] ? +m[2] : 0;
    if (m[3]) mi = /mezz/.test(m[3]) ? 30 : /tre quarti/.test(m[3]) ? 45 : /quarto/.test(m[3]) ? 15 : +m[3];
    if (m[4] && /pomeriggio|sera/.test(m[4]) && h < 12) h += 12;
    else if (!m[4] && h >= 1 && h <= 7 && !/\s(stamattina|mattina)\s/.test(low())) h += 12; // "alle 3" di solito è il pomeriggio
    at = `${pad(h % 24)}:${pad(mi)}`; via(m[0]);
  }
  if (rem && !at) at = '09:00'; // chiesto un avviso senza ora: di mattina
  // testo pulito
  t = t.replace(/\s(ricordami di|ricordami che|ricordami|segna(mi)? che|segna(mi)?|devo|metti in agenda|appunta)\s/i, ' ').replace(/\s+/g, ' ').trim().replace(/^[,.;:\s]+|[,.;:\s]+$/g, '');
  if (t) t = t[0].toUpperCase() + t.slice(1);
  return { testo: t, day: dk(day), at, rem: rem == null ? (at ? 30 : null) : rem, rep };
}
let rec = null;
function vParla() {
  const p = arg || null;
  const ok = !!(window.SpeechRecognition || window.webkitSpeechRecognition);
  const body = `<div class="gcard xparla">
      <button class="xmic ${rec ? 'on' : ''}" data-x="mic" ${ok ? '' : 'disabled'}>${ic('mic', 34)}</button>
      <p class="muted">${ok ? (rec ? 'Ti ascolto…' : 'Tocca il microfono e parla.') : 'Qui il microfono non si può usare: tocca la casella e detta con il microfono della tastiera.'}</p>
      <form id="xParlaF"><textarea name="f" rows="3" placeholder="Domani dentista alle 10, avvisami 30 minuti prima">${esc(p ? p.frase : '')}</textarea><button class="btn">Capisci</button></form>
      <div class="xesempi">${['Domani alle 10 visita dal dentista, avvisami un\'ora prima', 'Ricordami di prendere la medicina ogni giorno alle 8', 'Venerdì alle 18 palestra', 'Il 12 marzo compleanno di Martina, avvisami il giorno prima', 'Chiamare il commercialista'].map(e => `<button data-x="es" data-t="${esc(e)}">«${esc(e)}»</button>`).join('')}</div></div>
    ${p ? `<form id="xConfF" class="gcard"><h2>Ecco cosa ho capito</h2><p class="muted small">Puoi correggere prima di salvare.</p>
      <label class="anote">Cosa<input name="t" value="${esc(p.testo)}"></label>
      <div class="asleep"><label>Giorno<input type="date" name="d" value="${p.day}"></label><label>Ora<input type="time" name="a" value="${p.at}"></label></div>
      <div class="asleep"><label>Avviso<select name="r">${[[0, 'nessuno'], [10, '10 minuti prima'], [30, '30 minuti prima'], [60, '1 ora prima'], [120, '2 ore prima'], [1440, 'il giorno prima']].map(([v, l]) => `<option value="${v}" ${(p.rem ?? 30) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <label>Ripeti<select name="p">${[['', 'una volta'], ['DAILY', 'ogni giorno'], ['WEEKLY', 'ogni settimana'], ['MONTHLY', 'ogni mese'], ['YEARLY', 'ogni anno']].map(([v, l]) => `<option value="${v}" ${p.rep === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
      <p class="muted small">Con l'ora lo metto anche in Google Calendar, così l'avviso ti arriva sull'iPhone e sull'Apple Watch.</p>
      <button class="btn">Aggiungi al journal</button></form>` : ''}`;
  return shell('Parla e annoto', 'dillo a voce, al resto penso io', body);
}
function ascolta() {
  const R = window.SpeechRecognition || window.webkitSpeechRecognition; if (!R) return;
  if (rec) { try { rec.stop(); } catch {} rec = null; return A.render(); }
  rec = new R(); rec.lang = 'it-IT'; rec.interimResults = true; rec.continuous = false;
  let fin = '';
  rec.onresult = ev => { let s = ''; for (let i = 0; i < ev.results.length; i++) s += ev.results[i][0].transcript; fin = s; const ta = $('#xParlaF textarea'); if (ta) ta.value = s; };
  rec.onend = () => { rec = null; if (fin.trim()) { arg = Object.assign(capisci(fin), { frase: fin }); } A.render(); };
  rec.onerror = () => { rec = null; A.flash('Non ti ho sentita bene: riprova o scrivi.'); A.render(); };
  try { rec.start(); A.render(); } catch { rec = null; }
}

// =====================================================================
// CONTATTI E COMPLEANNI
// =====================================================================
const MODELLI = [
  ['Auguri', 'Tanti auguri {nome}! 🎂 Ti auguro una giornata bellissima ♡'],
  ['Conferma appuntamento', 'Ciao {nome}, ti scrivo per confermare il nostro appuntamento. A presto!'],
  ['Ti ho chiamato', 'Ciao {nome}, ti ho cercata/o al telefono. Richiamami quando puoi ♡'],
  ['Grazie', 'Grazie di cuore {nome} ♡'],
  ['Buone feste', 'Buone feste {nome}! Un abbraccio grande ✨'],
  ['Ricordare un pagamento', 'Ciao {nome}, ti ricordo gentilmente il pagamento di cui avevamo parlato. Grazie!']
];
const ZOD = [['Capricorno', 1, 19], ['Acquario', 2, 18], ['Pesci', 3, 20], ['Ariete', 4, 19], ['Toro', 5, 20], ['Gemelli', 6, 20], ['Cancro', 7, 22], ['Leone', 8, 22], ['Vergine', 9, 22], ['Bilancia', 10, 22], ['Scorpione', 11, 21], ['Sagittario', 12, 21], ['Capricorno', 12, 31]];
const segno = (m, d) => ZOD.find(([, mm, dd]) => m < mm || (m === mm && d <= dd))[0];
const mmdd = c => (c.comp || '').slice(-5); // "MM-DD" anche se c'è l'anno
function prossimoComp(c) { if (!c.comp) return null; const [mm, dd] = mmdd(c).split('-').map(Number); let d = new Date(today().getFullYear(), mm - 1, dd); if (d < today()) d = new Date(today().getFullYear() + 1, mm - 1, dd); return d; }
const tel = c => String(c.tel || '').replace(/[^\d+]/g, '').replace(/^00/, '+').replace(/^(?!\+)(3\d{8,9})$/, '+39$1');
function leggiVcf(txt) {
  const out = [];
  String(txt).replace(/\r\n[ \t]/g, '').replace(/\n[ \t]/g, '').split(/BEGIN:VCARD/i).slice(1).forEach(card => {
    const righe = card.split(/\r?\n/), c = {};
    const val = l => l.slice(l.indexOf(':') + 1).replace(/\\,/g, ',').replace(/\\;/g, ';').replace(/\\n/gi, ' ').trim();
    righe.forEach(l => {
      const k = l.split(/[;:]/)[0].toUpperCase().replace(/^ITEM\d+\./, '');
      if (k === 'FN' && !c.nome) c.nome = val(l);
      else if (k === 'N' && !c.n) { const p = val(l).split(';'); c.n = [p[1], p[0]].filter(Boolean).join(' '); }
      else if (k === 'TEL') { const t = val(l); if (!c.tel || /CELL|MOBILE|IPHONE/i.test(l)) c.tel = t; }
      else if (k === 'EMAIL' && !c.email) c.email = val(l);
      else if (k === 'BDAY') { const b = val(l).replace(/T.*$/, ''); const m = b.match(/^(\d{4}|--)-?(\d{2})-?(\d{2})$/); if (m) c.comp = (m[1] !== '--' && m[1] !== '1604' ? m[1] + '-' : '') + m[2] + '-' + m[3]; }
      else if (k === 'NOTE' && !c.note) c.note = val(l).slice(0, 140);
    });
    c.nome = c.nome || c.n; delete c.n;
    if (c.nome) out.push(c);
  });
  return out;
}
function unisci(lista) { // aggiunge chi manca e completa chi c'è già (stesso nome), senza cancellare niente
  const x = X(); let nuovi = 0, agg = 0;
  lista.forEach(c => {
    const k = c.nome.trim().toLowerCase(), v = x.contatti.find(o => o.nome.trim().toLowerCase() === k);
    if (v) { let ch = false; ['tel', 'email', 'comp', 'note'].forEach(f => { if (c[f] && !v[f]) { v[f] = c[f]; ch = true; } }); if (ch) agg++; }
    else { x.contatti.push(Object.assign({ id: uid() }, c)); nuovi++; }
  });
  return { nuovi, agg };
}
function vContatti() {
  const x = X(), q = (arg && arg.q) || '', ed = arg && arg.ed ? x.contatti.find(c => c.id === arg.ed) : null;
  if (arg && arg.msg) return vMessaggio(x.contatti.find(c => c.id === arg.msg));
  const list = x.contatti.filter(c => !q || (c.nome + ' ' + (c.note || '')).toLowerCase().includes(q.toLowerCase())).sort((a, b) => a.nome.localeCompare(b.nome));
  const prossimi = x.contatti.filter(c => c.comp).map(c => ({ c, d: prossimoComp(c) })).sort((a, b) => a.d - b.d).slice(0, 5);
  const form = `<form id="xContF" class="gcard" data-id="${ed ? ed.id : ''}"><h2>${ed ? 'Modifica' : 'Nuovo contatto'}</h2>
    <input name="nome" placeholder="Nome" value="${esc(ed ? ed.nome : '')}" required>
    <input name="tel" type="tel" placeholder="Telefono" value="${esc(ed ? ed.tel || '' : '')}">
    <input name="email" type="email" placeholder="Email" value="${esc(ed ? ed.email || '' : '')}">
    <label class="anote">Compleanno<input name="comp" type="date" value="${esc(ed && ed.comp ? (ed.comp.length === 5 ? '2000-' + ed.comp : ed.comp) : '')}"></label>
    <label class="anote">Prossimo contatto<input name="pros" type="date" value="${esc(ed ? ed.pros || '' : '')}"></label>
    <textarea name="note" rows="2" placeholder="Note">${esc(ed ? ed.note || '' : '')}</textarea>
    <button class="btn">${ed ? 'Salva' : 'Aggiungi'}</button>${ed ? ` <button type="button" class="glink" data-x="cdel" data-id="${ed.id}">Elimina</button>` : ''}</form>`;
  const body = `${prossimi.length ? `<div class="gcard"><h2>Prossimi compleanni</h2>${prossimi.map(({ c, d }) => { const g = Math.round((d - today()) / 864e5); return `<div class="xrow"><span><b>${esc(c.nome)}</b><small>${d.getDate()} ${MESI[d.getMonth()]} · ${segno(d.getMonth() + 1, d.getDate())}</small></span><em>${g === 0 ? 'oggi 🎂' : g === 1 ? 'domani' : 'tra ' + g + ' giorni'}</em>${g <= 1 ? `<button class="nmpill" data-x="cmsg" data-id="${c.id}">Auguri</button>` : ''}</div>`; }).join('')}</div>` : ''}
    ${ed ? '' : `<div class="gcard ximp"><h2>Prendi i contatti che hai già</h2>
      <button class="btn" data-x="vcf">Dai contatti dell'iPhone</button> <button class="btn ghost" data-x="gbday">Compleanni da Google</button>
      <details class="xguide"><summary>Come esporto i contatti dall'iPhone</summary><ol><li>Apri l'app <b>Contatti</b> e tocca <b>‹ Elenchi</b> in alto a sinistra.</li><li>Tieni premuto su <b>Tutti i contatti</b> e scegli <b>Esporta</b>.</li><li>Tocca <b>Salva su File</b> e salva il file.</li><li>Torna qui, tocca <b>Dai contatti dell'iPhone</b> e scegli quel file: prendo nome, telefono, email e compleanno.</li></ol>
      <p class="muted small">Facebook non lascia più esportare gli amici né i loro compleanni. Se i contatti di Facebook sono già nella rubrica dell'iPhone, arrivano con il file.</p></details></div>
    <input class="xsearch" data-xq="1" placeholder="Cerca…" value="${esc(q)}">`}
    ${ed ? form : list.map(c => `<div class="gcard xcont"><div class="grow"><button class="xcn" data-x="cedit" data-id="${c.id}"><b>${esc(c.nome)}</b><small>${[c.tel, c.comp ? '🎂 ' + dIt('2000-' + mmdd(c)) : '', c.pros ? 'sentire il ' + dIt(c.pros) : ''].filter(Boolean).map(esc).join(' · ')}</small>${c.note ? `<small>${esc(c.note)}</small>` : ''}</button></div>
      <div class="xbtns">${c.tel ? `<a class="nmpill" href="tel:${tel(c)}">Chiama</a><a class="nmpill" href="https://wa.me/${tel(c).replace('+', '')}">WhatsApp</a>` : ''}<button class="nmpill" data-x="cmsg" data-id="${c.id}">Messaggio</button></div></div>`).join('') + form}`;
  return shell('Contatti e compleanni', 'persone, compleanni, messaggi pronti', body);
}
function vMessaggio(c) {
  if (!c) { arg = null; return vContatti(); }
  const mi = (arg && arg.m) || 0, testo = (arg && arg.t) || MODELLI[mi][1].replace('{nome}', c.nome.split(' ')[0]);
  const num = tel(c).replace('+', ''), enc = encodeURIComponent(testo);
  const body = `<div class="gcard"><h2>Scegli un modello</h2><div class="achips">${MODELLI.map(([l], i) => `<button data-x="mod" data-i="${i}" class="${i === mi ? 'on' : ''}">${l}</button>`).join('')}</div>
    <label class="anote">Il messaggio (puoi cambiarlo)<textarea rows="4" data-xmsg="1">${esc(testo)}</textarea></label>
    <div class="xbtns">${num ? `<a class="btn" href="https://wa.me/${num}?text=${enc}">WhatsApp</a><a class="btn ghost" href="sms:${tel(c)}&body=${enc}">SMS</a>` : ''}${c.email ? `<a class="btn ghost" href="mailto:${esc(c.email)}?body=${enc}">Email</a>` : ''}<button class="btn ghost" data-x="copia">Copia</button></div></div>
    <button class="glink" data-x="cback">‹ Tutti i contatti</button>`;
  return shell('Messaggio per ' + esc(c.nome.split(' ')[0]), '', body);
}

// =====================================================================
// IL MIO ANNO
// =====================================================================
function vAnno() {
  const y = +(arg || today().getFullYear()), s = S(), ys = String(y);
  const giorni = Object.keys(s.logs || {}).filter(k => k.startsWith(ys) && (s.logs[k] || []).length);
  const perMese = Array(12).fill(0); giorni.forEach(k => { perMese[+k.slice(5, 7) - 1]++; });
  const fatti = giorni.reduce((a, k) => a + s.logs[k].filter(e => e.type === 'task' && e.status === 'done').length, 0);
  const sett = new Set(giorni.map(k => { const d = fromDk(k); const t = new Date(d); t.setDate(d.getDate() - (d.getDay() + 6) % 7); return dk(t); })).size;
  const umore = Array(12).fill(0).map((_, m) => { const v = Object.keys(s.mood || {}).filter(k => k.startsWith(`${ys}-${pad(m + 1)}`) && s.mood[k]).map(k => s.mood[k]); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : 0; });
  const an = s.anno || {}, ob = (an.obiettivi || []), diario = Object.keys((s.glow || {}).journal || {}).filter(k => k.startsWith(ys) && s.glow.journal[k].a).length;
  const foto = Object.keys(an.foto || {}).filter(k => k.startsWith(ys)).length;
  const top = perMese.indexOf(Math.max(...perMese)), max = Math.max(1, ...perMese);
  const box = (v, l) => `<div class="xstat"><b>${v}</b><small>${l}</small></div>`;
  const body = `<div class="grow gweek"><button class="gback" data-x="ay" data-y="${y - 1}">‹</button><span>${y}</span><button class="gback" data-x="ay" data-y="${y + 1}">›</button></div>
    <div class="gcard"><p class="muted">Tutto quello che hai vissuto e costruito, in un posto. Guardalo con affetto: sei arrivata fin qui.</p>
      <div class="xstats">${box(giorni.length, 'giorni con almeno un appunto')}${box(sett, 'settimane pianificate')}${box(fatti, 'cose fatte')}${box(`${ob.filter(o => o.chiuso).length}/${ob.length}`, 'obiettivi raggiunti')}${box(diario, 'pagine di diario')}${box(foto, 'foto del giorno')}</div></div>
    <div class="gcard"><h2>Mese per mese</h2><div class="xbars">${perMese.map((v, i) => `<div><i style="height:${Math.round(v / max * 100)}%" class="${i === top && v ? 'top' : ''}"></i><span>${MESI[i][0].toUpperCase()}</span></div>`).join('')}</div>
      ${perMese[top] ? `<p class="muted">Il tuo mese più attivo è stato <b>${MESI[top]}</b>, con ${perMese[top]} giorni annotati.</p>` : ''}</div>
    <div class="gcard"><h2>Come ti sei sentita</h2><div class="xmoods">${umore.map((v, i) => `<div>${v ? I.mood(v, 24) : '<span class="xnomood"></span>'}<span>${MESI[i][0].toUpperCase()}</span></div>`).join('')}</div></div>`;
  return shell('Il mio anno', 'a fine anno, tutto quello che hai fatto', body);
}

// =====================================================================
// L'ANNO A COLPO D'OCCHIO + DATE IMPORTANTI
// =====================================================================
function vAnnuale() {
  const y = +(arg || today().getFullYear()), s = S(), x = X(), tk = dk(today());
  const comp = {}; x.contatti.forEach(c => { if (c.comp) (comp[mmdd(c)] = comp[mmdd(c)] || []).push(c.nome); });
  const imp = {}; x.date.forEach(d => { const k = d.ogniAnno ? d.d.slice(5) : d.d; (imp[k] = imp[k] || []).push(d.t); });
  const mese = m => { const d1 = new Date(y, m, 1), gg = new Date(y, m + 1, 0).getDate(), off = (d1.getDay() + 6) % 7; let h = ''; for (let i = 0; i < off; i++) h += '<span></span>';
    for (let g = 1; g <= gg; g++) { const k = `${y}-${pad(m + 1)}-${pad(g)}`, md = k.slice(5), has = (s.logs[k] || []).length;
      h += `<button data-act="goday" data-day="${k}" class="${k === tk ? 'oggi' : ''} ${has ? 'has' : ''} ${comp[md] ? 'comp' : ''} ${imp[k] || imp[md] ? 'imp' : ''}">${g}</button>`; }
    return `<div class="xmini"><b>${MESI[m]}</b><div class="xmwd">${['L', 'M', 'M', 'G', 'V', 'S', 'D'].map(w => `<span>${w}</span>`).join('')}</div><div class="xmg">${h}</div></div>`; };
  const prossime = x.date.map(d => { let k = d.d; if (d.ogniAnno) { k = `${today().getFullYear()}-${d.d.slice(5)}`; if (k < tk) k = `${today().getFullYear() + 1}-${d.d.slice(5)}`; } return { d, k }; }).filter(o => o.k >= tk).sort((a, b) => (a.k < b.k ? -1 : 1));
  const body = `<div class="grow gweek"><button class="gback" data-x="yy" data-y="${y - 1}">‹</button><span>${y}</span><button class="gback" data-x="yy" data-y="${y + 1}">›</button></div>
    <div class="gcard"><div class="xyear">${[...Array(12).keys()].map(mese).join('')}</div>
      <div class="xleg"><span class="has">appunti</span><span class="comp">compleanni</span><span class="imp">date importanti</span></div></div>
    <form id="xDataF" class="gcard"><h2>Date importanti</h2><input name="t" placeholder="es. Anniversario, scadenza bollo…" required><div class="asleep"><label>Data<input type="date" name="d" required></label><label class="xchk"><input type="checkbox" name="o" checked> ogni anno</label></div><button class="btn">Aggiungi</button>
      ${prossime.map(({ d, k }) => `<div class="xrow"><span><b>${esc(d.t)}</b><small>${dIt(k)} ${k.slice(0, 4)}${d.ogniAnno ? ' · ogni anno' : ''}</small></span><button class="nmdel" data-x="ddel" data-id="${d.id}">×</button></div>`).join('')}</form>`;
  return shell("L'anno a colpo d'occhio", `i 12 mesi del ${y}`, body);
}

// =====================================================================
// IL MESE A RIQUADRI
// =====================================================================
const RIQ = [['salute', 'Salute', '#cfe6d3'], ['famiglia', 'Famiglia', '#f6d2dd'], ['spesa', 'Da comprare', '#d9e6f5'], ['obiettivi', 'Obiettivi del mese', '#f7e1b5'], ['casa', 'Casa', '#e6def2'], ['gioie', 'Piccole gioie', '#fbe3cf'], ['grandi', 'Spese grandi', '#e3ece0'], ['note', 'Note', '#efe9e2']];
function vMese() {
  const m = arg || mk(today()), d1 = fromDk(m + '-01'), x = X(), M = x.mese[m] = x.mese[m] || {}, s = S();
  const gg = new Date(d1.getFullYear(), d1.getMonth() + 1, 0).getDate(), off = (d1.getDay() + 6) % 7, tk = dk(today());
  let cal = ''; for (let i = 0; i < off; i++) cal += '<span></span>';
  for (let g = 1; g <= gg; g++) { const k = `${m}-${pad(g)}`; cal += `<button data-act="goday" data-day="${k}" class="${k === tk ? 'oggi' : ''} ${(s.logs[k] || []).length ? 'has' : ''}">${g}</button>`; }
  const body = `<div class="grow gweek"><button class="gback" data-x="mm" data-m="${mk(addMonths(d1, -1))}">‹</button><span>${MESI[d1.getMonth()]} ${d1.getFullYear()}</span><button class="gback" data-x="mm" data-m="${mk(addMonths(d1, 1))}">›</button></div>
    <div class="gcard"><div class="xmini big"><div class="xmwd">${['L', 'M', 'M', 'G', 'V', 'S', 'D'].map(w => `<span>${w}</span>`).join('')}</div><div class="xmg">${cal}</div></div></div>
    <div class="xriq">${RIQ.map(([k, l, c]) => { const L = M[k] = M[k] || []; return `<div class="xbox" style="--bc:${c}"><h3>${l}</h3>
      ${L.map((it, i) => `<div class="xit ${it.f ? 'on' : ''}"><button data-x="mt" data-m="${m}" data-k="${k}" data-i="${i}">${it.f ? '✓' : '○'}</button><span>${esc(it.t)}</span><button class="nmdel" data-x="mdel" data-m="${m}" data-k="${k}" data-i="${i}">×</button></div>`).join('')}
      <form class="xMeseF" data-m="${m}" data-k="${k}"><input name="t" placeholder="+ aggiungi" autocomplete="off"></form></div>`; }).join('')}</div>
    <button class="btn ghost" data-x="mprint" data-m="${m}">Stampa la pagina del mese</button>`;
  return shell('Il mese a riquadri', 'tutto il mese in una pagina', body);
}
function stampaMese(m) {
  const d1 = fromDk(m + '-01'), M = X().mese[m] || {};
  const page = `<div class="ppage xpm"><h1 class="pft">${MESI[d1.getMonth()]} <i>${d1.getFullYear()}</i></h1><div class="xpmg">${RIQ.map(([k, l, c]) => `<div class="xpmb" style="background:${c}"><b>${l}</b>${(M[k] || []).map(it => `<div>${it.f ? '☑' : '☐'} ${esc(it.t)}</div>`).join('')}${'<div class="xpml"></div>'.repeat(Math.max(0, 4 - (M[k] || []).length))}</div>`).join('')}</div></div>`;
  if (!window.PRINT) return;
  window.PRINT.render([page], { size: 'A5', holes: true, rings: 6 });
  setTimeout(() => { try { window.BUJO_THEME.light && window.BUJO_THEME.light(); window.print(); } catch {} }, 400);
}

// =====================================================================
// CASA IN ORDINE
// =====================================================================
const FREQ = [[1, 'ogni giorno'], [2, 'ogni 2 giorni'], [7, 'ogni settimana'], [14, 'ogni 2 settimane'], [30, 'ogni mese'], [90, 'ogni 3 mesi'], [180, 'ogni 6 mesi']];
const CASA0 = {
  Cucina: [['Lavare i piatti e pulire il lavello', 1], ['Pulire i piani di lavoro', 1], ['Svuotare la spazzatura', 2], ['Pulire il piano cottura', 7], ['Pulire il microonde', 14], ['Pulire il frigo e buttare gli scaduti', 30], ['Pulire il forno', 30], ['Sgrassare la cappa', 90]],
  Bagno: [['Pulire il lavandino', 2], ['Pulire WC e bidet', 7], ['Pulire doccia o vasca', 7], ['Cambiare gli asciugamani', 7], ['Pulire lo specchio', 7], ['Decalcificare rubinetti e soffione', 30]],
  Camera: [['Rifare il letto', 1], ['Cambiare le lenzuola', 7], ['Spolverare', 7], ['Riordinare l\'armadio', 30], ['Girare il materasso', 90], ['Cambio di stagione', 180]],
  Soggiorno: [['Riordinare 10 minuti', 1], ['Spolverare i mobili', 7], ['Pulire divano e cuscini', 30], ['Pulire i vetri', 30]],
  'Tutta la casa': [['Aspirapolvere', 2], ['Lavare i pavimenti', 7], ['Lavatrice', 2], ['Stirare', 7], ['Pulire le porte e gli interruttori', 30], ['Pulire i termosifoni', 90], ['Lavare le tende', 180]],
  'Balcone e ingresso': [['Innaffiare le piante', 2], ['Scopare il balcone', 14], ['Riordinare scarpe e giacche', 7]]
};
function casa() {
  const x = X();
  if (!x.casa) { x.casa = { t: [] }; let i = 0; Object.keys(CASA0).forEach(st => CASA0[st].forEach(([t, f]) => { const j = f === 1 ? 0 : Math.floor(f * ((i++ * 0.618) % 1)); x.casa.t.push({ id: uid(), st, t, f, u: dk(addDays(today(), j - f)) }); })); } // le pulizie partono distribuite, non tutte il primo giorno
  return x.casa;
}
const scade = (c, k) => { if (!c.u) return 0; return Math.round((fromDk(k) - fromDk(c.u)) / 864e5) - c.f; }; // >=0 = da fare
const daFare = k => casa().t.filter(c => c.f && scade(c, k) >= 0 && c.u !== k);
function vCasa() {
  const k = dk(today()), C = casa(), modo = arg || 'oggi';
  const oggi = daFare(k).sort((a, b) => scade(b, k) - scade(a, k) || a.f - b.f);
  const fatti = C.t.filter(c => c.u === k);
  const stanze = [...new Set(C.t.map(c => c.st))];
  const riga = c => `<div class="xit ${c.u === k ? 'on' : ''}"><button data-x="ct" data-id="${c.id}">${c.u === k ? '✓' : '○'}</button><span>${esc(c.t)}<small>${esc(c.st)} · ${FREQ.find(f => f[0] === c.f)?.[1] || 'ogni ' + c.f + ' giorni'}${c.u && c.u !== k && scade(c, k) > 0 ? ' · in ritardo di ' + scade(c, k) + ' g' : ''}</small></span></div>`;
  const body = `<div class="achips" style="margin-bottom:10px"><button data-x="cm" data-m="oggi" class="${modo === 'oggi' ? 'on' : ''}">Oggi</button><button data-x="cm" data-m="stanze" class="${modo === 'stanze' ? 'on' : ''}">Stanze e frequenze</button></div>
    ${modo === 'oggi' ? `<div class="gcard"><h2>Da fare oggi</h2><p class="muted small">${oggi.length ? `Non serve fare tutto: anche ${Math.min(3, oggi.length)} cose bastano. Le più urgenti sono in cima.` : 'Casa in ordine: oggi niente da fare ♡'}</p>
        ${oggi.map(riga).join('')}${fatti.length ? `<h2 style="margin-top:14px">Fatto oggi</h2>${fatti.map(riga).join('')}` : ''}</div>
      <p class="muted small" style="text-align:center">Le cose che non hai mai segnato compaiono qui la prima volta; dopo tornano da sole quando è il momento.</p>` :
    stanze.map(st => `<div class="gcard"><h2>${esc(st)}</h2>${C.t.filter(c => c.st === st).map(c => `<div class="xcasa"><span>${esc(c.t)}</span><select data-xf="${c.id}">${FREQ.map(([v, l]) => `<option value="${v}" ${c.f === v ? 'selected' : ''}>${l}</option>`).join('')}<option value="0" ${!c.f ? 'selected' : ''}>non mi serve</option></select><button class="nmdel" data-x="cdelt" data-id="${c.id}">×</button></div>`).join('')}
      <form class="xCasaF grow" data-st="${esc(st)}"><input name="t" placeholder="+ una cosa da fare qui" autocomplete="off"><button class="btn">+</button></form></div>`).join('') +
      `<form class="xCasaF gcard" data-st=""><h2>Nuova stanza</h2><input name="st" placeholder="es. Studio" required><input name="t" placeholder="la prima cosa da fare" required><button class="btn">Aggiungi</button></form>`}`;
  return shell('Casa in ordine', 'pulizie divise per stanza, al momento giusto', body);
}

// =====================================================================
// SUONI E RESPIRI (generati dal telefono, niente da scaricare)
// =====================================================================
const SND = { ctx: null, nodes: [], cur: '', vol: 0.6, timer: null, fine: 0 };
function ctx() { if (!SND.ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; SND.ctx = new C(); SND.out = SND.ctx.createGain(); SND.out.connect(SND.ctx.destination); } if (SND.ctx.state === 'suspended') SND.ctx.resume(); return SND.ctx; }
function rumore(c, tipo) {
  const len = c.sampleRate * 4, b = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let b0 = 0, b1 = 0, b2 = 0, last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1;
      if (tipo === 'rosa') { b0 = .99765 * b0 + w * .099; b1 = .963 * b1 + w * .2965; b2 = .57 * b2 + w * 1.0527; d[i] = (b0 + b1 + b2 + w * .1848) * .11; }
      else if (tipo === 'marrone') { last = (last + .02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w * .5; } }
  const s = c.createBufferSource(); s.buffer = b; s.loop = true; return s;
}
function stop() { SND.nodes.forEach(n2 => { try { n2.stop ? n2.stop() : n2.disconnect(); } catch {} }); SND.nodes = []; clearInterval(SND.iv); SND.cur = ''; clearTimeout(SND.timer); SND.fine = 0; barra(); }
function suona(tipo) {
  const c = ctx(); if (!c) return A.flash('Questo dispositivo non può suonare da qui.');
  stop(); SND.cur = tipo; SND.out.gain.value = SND.vol;
  const add = n2 => { SND.nodes.push(n2); return n2; };
  const filtro = (src, f, t = 'lowpass', q = .7) => { const bq = c.createBiquadFilter(); bq.type = t; bq.frequency.value = f; bq.Q.value = q; src.connect(bq); return bq; };
  if (tipo === 'pioggia' || tipo === 'rosa' || tipo === 'vento' || tipo === 'onde') {
    const src = add(rumore(c, tipo === 'pioggia' ? 'bianco' : tipo === 'rosa' ? 'rosa' : 'marrone'));
    let node = tipo === 'pioggia' ? filtro(filtro(src, 7000), 400, 'highpass') : tipo === 'vento' ? filtro(src, 500, 'bandpass', .6) : tipo === 'onde' ? filtro(src, 900) : src;
    const g = c.createGain(); g.gain.value = tipo === 'pioggia' ? .35 : tipo === 'onde' ? .9 : .8; node.connect(g); g.connect(SND.out); add(g);
    if (tipo === 'onde' || tipo === 'vento') { const lfo = add(c.createOscillator()), lg = c.createGain(); lfo.frequency.value = tipo === 'onde' ? .09 : .05; lg.gain.value = tipo === 'onde' ? .55 : .35; lfo.connect(lg); lg.connect(g.gain); lfo.start(); }
    src.start();
  } else if (tipo === 'campane') {
    const colpo = () => { const t = c.currentTime, f0 = [174, 196, 220, 261][Math.floor(Math.random() * 4)];
      [1, 2.76, 5.4, 8.93].forEach((m2, i) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f0 * m2; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.32 / (i + 1), t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + 9 - i * 1.6); o.connect(g); g.connect(SND.out); o.start(t); o.stop(t + 9); }); };
    colpo(); SND.iv = setInterval(colpo, 9000);
    const dr = add(rumore(c, 'marrone')), g = c.createGain(); g.gain.value = .08; filtro(dr, 300).connect(g); g.connect(SND.out); dr.start(); add(g);
  } else if (tipo === 'uccellini') {
    const bg = add(rumore(c, 'rosa')), g0 = c.createGain(); g0.gain.value = .06; filtro(bg, 2500).connect(g0); g0.connect(SND.out); bg.start(); add(g0);
    const cinguettio = () => { const t = c.currentTime, n2 = 2 + Math.floor(Math.random() * 5), f = 2500 + Math.random() * 2500;
      for (let i = 0; i < n2; i++) { const o = c.createOscillator(), g = c.createGain(), t0 = t + i * (.09 + Math.random() * .06); o.type = 'sine';
        o.frequency.setValueAtTime(f, t0); o.frequency.exponentialRampToValueAtTime(f * (1.3 + Math.random() * .5), t0 + .05); o.frequency.exponentialRampToValueAtTime(f * .9, t0 + .09);
        g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(.12, t0 + .012); g.gain.exponentialRampToValueAtTime(.0001, t0 + .1);
        const p = c.createStereoPanner ? c.createStereoPanner() : null; if (p) { p.pan.value = Math.random() * 1.6 - .8; o.connect(g); g.connect(p); p.connect(SND.out); } else { o.connect(g); g.connect(SND.out); }
        o.start(t0); o.stop(t0 + .12); } };
    SND.iv = setInterval(() => { if (Math.random() < .55) cinguettio(); }, 700);
  }
  barra();
}
function timerSuono(min) { clearTimeout(SND.timer); SND.fine = min ? Date.now() + min * 6e4 : 0; if (min) SND.timer = setTimeout(stop, min * 6e4); barra(); }
const SNOMI = { pioggia: 'Pioggia', onde: 'Onde del mare', vento: 'Vento', rosa: 'Rumore rosa (per dormire)', campane: 'Campane tibetane', uccellini: 'Uccellini nel bosco' };
function barra() { // il mini lettore resta in basso mentre usi il journal
  let b = document.getElementById('xplayer');
  if (!SND.cur) { if (b) b.remove(); return; }
  if (!b) { b = document.createElement('div'); b.id = 'xplayer'; document.body.appendChild(b); }
  b.innerHTML = `<button data-x="snav">♪ ${SNOMI[SND.cur]}${SND.fine ? ' · ' + Math.max(1, Math.round((SND.fine - Date.now()) / 6e4)) + ' min' : ''}</button><button data-x="sstop" aria-label="ferma">■</button>`;
}
const RESPIRI = [
  { id: '478', n: 'Respiro 4-7-8', d: 'Per addormentarti o calmarti in fretta', f: [['Inspira dal naso', 4], ['Trattieni', 7], ['Espira dalla bocca', 8]] },
  { id: 'quad', n: 'Respirazione quadrata', d: 'Per ritrovare la calma prima di un turno o di un momento difficile', f: [['Inspira', 4], ['Trattieni', 4], ['Espira', 4], ['Resta vuota', 4]] },
  { id: 'coer', n: 'Coerenza cardiaca', d: 'Sei respiri al minuto, per 5 minuti', f: [['Inspira', 5], ['Espira', 5]] },
  { id: 'lungo', n: 'Espira lungo', d: 'Per lasciare andare la tensione', f: [['Inspira', 4], ['Espira piano', 6]] }
];
// reset del nervo vago: un percorso guidato di circa 5 minuti, dall'inizio alla fine
const rip = (n, f) => Array.from({ length: n }, () => f).flat();
const VAGO = { id: 'vago', n: 'Reset del nervo vago', d: 'Circa 5 minuti: sospiri, espiro lungo, vibrazione, occhi e massaggio. Per quando sei in tensione, dopo un turno o prima di dormire.', seq: [
  ['Siediti comoda, spalle giù, piedi a terra. Iniziamo.', 7],
  ['Il sospiro doppio: tre volte', 4],
  ...rip(3, [['Inspira dal naso', 3], ['Ancora un piccolo sorso d\'aria', 1.5], ['Espira lenta dalla bocca', 7]]),
  ['Ora espira più a lungo di quanto inspiri', 4],
  ...rip(4, [['Inspira', 4], ['Espira piano', 8]]),
  ['Adesso la vibrazione: a bocca chiusa fai mmm mentre espiri', 6],
  ...rip(4, [['Inspira', 4], ['Espira facendo mmm, senti vibrare la gola', 8]]),
  ['Intreccia le dita dietro la testa, gomiti aperti', 7],
  ['Senza girare la testa, porta solo gli occhi a destra. Resta finché ti viene da sbadigliare o deglutire', 45],
  ['Torna al centro e respira', 7],
  ['Ora gli occhi a sinistra, la testa ferma', 45],
  ['Torna al centro. Abbassa le mani', 7],
  ['Con due dita massaggia piano dietro le orecchie, a piccoli cerchi', 30],
  ['Scendi leggera lungo i lati del collo, fino alle spalle', 30],
  ['Rilassa la mascella e accenna un sorriso', 10],
  ['Resta così ancora un momento. Sei al sicuro.', 12]
] };
let MED = null;
function medita(id, min) {
  const r = id === 'vago' ? VAGO : RESPIRI.find(x => x.id === id); if (!r) return;
  if (r.seq) min = r.seq.reduce((a, x) => a + x[1], 0) / 60 + 0.05;
  ctx(); let voce = true; try { voce = localStorage.getItem('bujo.voce') !== '0'; } catch {}
  MED = { r, fine: Date.now() + min * 6e4, i: 0, t0: Date.now(), voce };
  A.render(); setTimeout(passo, 80); // dopo che la pagina è disegnata
}
function bell() { const c = ctx(); if (!c) return; const t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.frequency.value = 528; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.18, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + 2.5); o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 2.6); }
function parla(t) { if (!MED || !MED.voce || !window.speechSynthesis) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'it-IT'; u.rate = .85; speechSynthesis.speak(u); } catch {} }
function passo() {
  if (!MED) return;
  if (MED.r.seq && MED.i >= MED.r.seq.length) MED.fine = 0;
  if (Date.now() >= MED.fine) { MED = null; bell(); parla('Bene così.'); A.flash('Fatto ✦ Come ti senti?'); return A.render(); }
  const [t, s] = MED.r.seq ? MED.r.seq[MED.i] : MED.r.f[MED.i % MED.r.f.length]; MED.i++;
  MED.txt = t; MED.dur = s; if (/Inspira/.test(t)) MED.cls = 'in'; else if (/Espira/.test(t)) MED.cls = 'out';
  const el = $('#xbreath'); if (el) { el.querySelector('b').textContent = t; const ci = el.querySelector('i'); ci.style.transitionDuration = s + 's'; ci.className = MED.cls; }
  bell(); parla(t);
  MED.to = setTimeout(passo, s * 1000);
}
function vSuoni() {
  const body = `${A.ponteBtn ? A.ponteBtn('suoni') : ''}<div class="gcard"><h2>Suoni per rilassarti e dormire</h2><p class="muted small">Li crea il telefono, senza scaricare niente. Continuano mentre usi il journal.</p>
      <div class="xsnd">${Object.keys(SNOMI).map(k => `<button data-x="snd" data-k="${k}" class="${SND.cur === k ? 'on' : ''}">${SNOMI[k]}</button>`).join('')}</div>
      ${SND.cur ? `<label class="anote">Volume<input type="range" min="0" max="1" step=".05" value="${SND.vol}" data-xv="1"></label><div class="achips">${[15, 30, 60, 0].map(m => `<button data-x="stim" data-m="${m}">${m ? 'spegni tra ' + m + ' min' : 'senza timer'}</button>`).join('')}</div><button class="btn ghost" data-x="sstop">Ferma</button>` : ''}</div>
    ${MED ? `<div class="gcard xmed"><div id="xbreath"><i class="${MED.cls || ''}" style="transition-duration:${MED.dur || 4}s"></i><b>${esc(MED.txt || '…')}</b></div><p class="muted">${MED.r.n}</p><button class="btn ghost" data-x="mstop">Basta così</button></div>` :
    `<div class="gcard xvago"><h2>${ic('lotus', 18)} ${VAGO.n}</h2><p>${VAGO.d}</p><button class="btn" data-x="med" data-id="vago" data-m="5">Inizia il reset</button>
      <p class="muted small">Se hai problemi di cuore o di pressione, o se ti gira la testa, fermati e respira normalmente.</p></div>
    <div class="gcard"><h2>Respiri guidati</h2><label class="xchk"><input type="checkbox" data-xvoce="1" ${(() => { try { return localStorage.getItem('bujo.voce') !== '0'; } catch { return true; } })() ? 'checked' : ''}> con la voce che ti guida</label>
      ${RESPIRI.map(r => `<div class="xrow"><span><b>${r.n}</b><small>${r.d}</small></span><span class="xbtns">${[1, 3, 5].map(m => `<button class="nmpill" data-x="med" data-id="${r.id}" data-m="${m}">${m} min</button>`).join('')}</span></div>`).join('')}
      <p class="muted small">Se ti gira la testa, torna a respirare normalmente.</p></div>`}`;
  return shell('Meditazione e respiri', 'per staccare qualche minuto', body);
}

// =====================================================================
// COLORE DEL JOURNAL
// =====================================================================
const COLORI = [['rosa', 'Rosa', '#e28aa8'], ['ocra', 'Ocra', '#d2a44f'], ['salvia', 'Salvia', '#93ad8c'], ['blu', 'Blu', '#7e9fc9'], ['malva', 'Malva', '#b58db8'], ['nude', 'Nude', '#d4a58f'], ['grigio', 'Grigio', '#a3a1a4']];
function vColore() {
  let c = 'rosa'; try { c = localStorage.getItem('bujo.colore') || 'rosa'; } catch {}
  const t = window.BUJO_THEME ? window.BUJO_THEME.get() : 'rosa';
  const body = `<div class="gcard"><p>Con un tocco cambi il colore di tutto il journal. Le pagine da stampare restano su base bianca.</p>
    <div class="xcol">${COLORI.map(([k, l, h]) => `<button data-x="col" data-k="${k}" class="${c === k ? 'on' : ''}"><i style="background:${h}"></i><span>${l}</span></button>`).join('')}</div>
    ${t === 'notte' ? '<p class="muted small">Con il tema scuro il colore non cambia: scegli un tema chiaro qui sotto.</p>' : ''}</div>
    <div class="gcard"><h2>Tema</h2><div class="xcol">${[['rosa', 'Rosa', '#f6d2dd'], ['strega', 'Strega', '#e4dcef'], ['carta', 'Carta', '#f3e6c4'], ['notte', 'Notte (scuro)', '#2b2433']].map(([k, l, h]) => `<button data-x="tema" data-k="${k}" class="${t === k ? 'on' : ''}"><i style="background:${h}"></i><span>${l}</span></button>`).join('')}</div></div>`;
  return shell('Colore e tema', 'scegli il tuo', body);
}

// =====================================================================
// COPIE AUTOMATICHE (su questo dispositivo, le ultime 7)
// =====================================================================
const BK = (() => {
  let p = null;
  const db = () => p || (p = new Promise((ok, ko) => { if (!window.indexedDB) return ko(); const r = indexedDB.open('bujo-copie', 1); r.onupgradeneeded = () => r.result.createObjectStore('c'); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); }));
  const tx = (m, fn) => db().then(d => new Promise((ok, ko) => { const t = d.transaction('c', m), st = t.objectStore('c'), q = fn(st); t.oncomplete = () => ok(q && q.result); t.onerror = () => ko(t.error); }));
  const keys = () => db().then(d => new Promise(ok => { const out = [], r = d.transaction('c', 'readonly').objectStore('c').openCursor(); r.onsuccess = () => { const c = r.result; if (c) { out.push(c.key); c.continue(); } else ok(out); }; r.onerror = () => ok(out); }));
  return { list: () => keys().catch(() => []), get: k => tx('readonly', s => s.get(k)), put: (k, v) => tx('readwrite', s => s.put(v, k)), del: k => tx('readwrite', s => s.delete(k)) };
})();
async function copia(manuale) {
  try {
    const k = manuale ? 'm:' + new Date().toISOString() : 'g:' + dk(today());
    if (!manuale) { const ks = await BK.list(); if ((ks || []).includes(k)) return; }
    await BK.put(k, JSON.stringify(S()));
    const ks = ((await BK.list()) || []).sort(); const g = ks.filter(x => x.startsWith('g:')), m = ks.filter(x => x.startsWith('m:'));
    for (const x of g.slice(0, Math.max(0, g.length - 7))) await BK.del(x);
    for (const x of m.slice(0, Math.max(0, m.length - 5))) await BK.del(x);
    if (manuale) A.flash('Copia salvata ✓');
  } catch { if (manuale) A.flash('Non riesco a salvare la copia su questo dispositivo.'); }
}
let copie = null;
function vCopie() {
  if (!copie) { BK.list().then(ks => { copie = (ks || []).sort().reverse(); if (cur() === 'extra' && sub === 'copie') A.render(); }).catch(() => { copie = []; }); }
  const label = k => { if (k.startsWith('g:')) return `Copia di ${dIt(k.slice(2))}`; const d = new Date(k.slice(2)); return `Salvata a mano, ${d.getDate()} ${MESI[d.getMonth()]} alle ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const body = `<div class="gcard"><p>Ogni giorno, la prima volta che apri il journal, salvo da sola una copia di tutto su questo dispositivo, e tengo gli ultimi 7 giorni. Se cancelli qualcosa per sbaglio, torni alla versione del giorno prima.</p>
    <button class="btn" data-x="bnow">Salva una copia ora</button> <button class="btn ghost" data-act="export">Scarica una copia (file)</button></div>
    <div class="gcard"><h2>Copie salvate</h2>${copie == null ? '<p class="muted">…</p>' : copie.length ? copie.map(k => `<div class="xrow"><span><b>${label(k)}</b></span><button class="nmpill" data-x="brest" data-k="${esc(k)}">Ripristina</button></div>`).join('') : '<p class="muted">Ancora nessuna copia.</p>'}</div>`;
  return shell('Copie automatiche', 'per non perdere niente', body);
}
async function ripristina(k) {
  if (!(await A.askYes('Tornare a questa copia? Quello che hai scritto dopo verrà sostituito.'))) return;
  try {
    await copia(true); // prima metto al sicuro lo stato di adesso
    const v = JSON.parse(await BK.get(k)), s = S();
    Object.keys(s).forEach(x => delete s[x]); Object.assign(s, v);
    A.save(); A.flash('Copia ripristinata ✓'); setTimeout(() => location.reload(), 600);
  } catch { A.flash('Questa copia non si legge.'); }
}
setTimeout(() => copia(false), 4000);

// ---------- viste e cime di pagina ----------
A.views.extra = () => ({ parla: vParla, contatti: vContatti, anno: vAnno, annuale: vAnnuale, mese: vMese, casa: vCasa, suoni: vSuoni, colore: vColore, copie: vCopie }[sub] || vParla)();
A.dayTop.push(key => {
  if (key !== dk(today())) return '';
  const x = X(); let h = '';
  const md = key.slice(5), oggi = x.contatti.filter(c => c.comp && mmdd(c) === md), dom = x.contatti.filter(c => c.comp && mmdd(c) === dk(addDays(today(), 1)).slice(5));
  oggi.forEach(c => { h += `<button class="card lunacard" data-x="cmsg" data-id="${c.id}"><span><b>🎂 Oggi compie gli anni ${esc(c.nome)}</b><small>tocca per mandare gli auguri</small></span><span class="glink">›</span></button>`; });
  dom.forEach(c => { h += `<button class="card lunacard" data-x="nav" data-s="contatti"><span><b>Domani è il compleanno di ${esc(c.nome)}</b><small>${segno(+md.slice(0, 2), +md.slice(3))}</small></span><span class="glink">›</span></button>`; });
  x.contatti.filter(c => c.pros === key).forEach(c => { h += `<button class="card lunacard" data-x="cmsg" data-id="${c.id}"><span><b>Oggi senti ${esc(c.nome)}</b><small>${esc(c.note || 'prossimo contatto')}</small></span><span class="glink">›</span></button>`; });
  x.date.filter(d => (d.ogniAnno ? d.d.slice(5) === md : d.d === key)).forEach(d => { h += `<div class="card lunacard"><span><b>⭐ ${esc(d.t)}</b><small>data importante</small></span></div>`; });
  if (x.casa) { const n2 = daFare(key).length; if (n2) h += `<button class="card lunacard" data-x="nav" data-s="casa"><span><b>Casa in ordine · ${n2} ${n2 === 1 ? 'cosa' : 'cose'}</b><small>ne bastano anche poche</small></span><span class="glink">›</span></button>`; }
  h += `<button class="card lunacard xmicc" data-x="nav" data-s="parla">${ic('mic', 22)}<span><b>Parla e annoto</b><small>dimmi cosa devi fare e quando</small></span></button>`;
  return h;
});

// ---------- eventi ----------
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-x]'); if (!b) return;
  const ds = b.dataset, x = X();
  switch (ds.x) {
    case 'nav': return go(ds.s);
    case 'mic': return ascolta();
    case 'es': { const f = ds.t; arg = Object.assign(capisci(f), { frase: f }); return A.render(); }
    case 'cedit': arg = { ed: ds.id }; return A.render();
    case 'vcf': { const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.vcf,text/vcard,text/x-vcard'; inp.style.cssText = 'position:fixed;left:-999px'; document.body.appendChild(inp);
      inp.onchange = async () => { const f = inp.files && inp.files[0]; inp.remove(); if (!f) return; try { const r = unisci(leggiVcf(await new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = ko; r.readAsText(f); }))); A.save(); A.flash(`Contatti: ${r.nuovi} nuovi, ${r.agg} aggiornati ✓`, 5000); A.render(); } catch { A.flash('Non riesco a leggere questo file.'); } };
      inp.click(); return; }
    case 'gbday': { if (!A.gBirthdays) return; A.flash('Cerco i compleanni in Google…'); const l = await A.gBirthdays(); if (!l.length) return A.flash('Non ho trovato compleanni: controlla di aver fatto l\'accesso a Google e che nei Contatti Google ci siano le date.', 7000); const r = unisci(l); A.save(); A.flash(`Compleanni: ${r.nuovi} persone nuove, ${r.agg} aggiornate ✓`, 5000); return A.render(); }
    case 'cdel': if (!(await A.askYes('Eliminare questo contatto?'))) return; x.contatti = x.contatti.filter(c => c.id !== ds.id); A.save(); arg = null; return A.render();
    case 'cmsg': return go('contatti', { msg: ds.id });
    case 'cback': arg = null; return A.render();
    case 'mod': arg = { msg: arg.msg, m: +ds.i }; return A.render();
    case 'copia': { const t = ($('[data-xmsg]') || {}).value || ''; try { await navigator.clipboard.writeText(t); A.flash('Copiato ✓'); } catch { A.flash('Tieni premuto sul testo per copiarlo.'); } return; }
    case 'ay': return go('anno', ds.y);
    case 'yy': return go('annuale', ds.y);
    case 'ddel': x.date = x.date.filter(d => d.id !== ds.id); A.save(); return A.render();
    case 'mm': return go('mese', ds.m);
    case 'mt': { const it = x.mese[ds.m][ds.k][+ds.i]; it.f = !it.f; A.save(); return A.render(); }
    case 'mdel': x.mese[ds.m][ds.k].splice(+ds.i, 1); A.save(); return A.render();
    case 'mprint': return stampaMese(ds.m);
    case 'cm': arg = ds.m; return A.render();
    case 'ct': { const c = casa().t.find(t => t.id === ds.id), k = dk(today()); if (!c) return; if (c.u === k) c.u = c.prev || ''; else { c.prev = c.u; c.u = k; } A.save(); return A.render(); }
    case 'cdelt': casa().t = casa().t.filter(t => t.id !== ds.id); A.save(); return A.render();
    case 'snd': return SND.cur === ds.k ? stop() || A.render() : (suona(ds.k), A.render());
    case 'sstop': stop(); return A.render();
    case 'stim': timerSuono(+ds.m); return A.flash(+ds.m ? `Si spegne tra ${ds.m} minuti` : 'Senza timer');
    case 'snav': return go('suoni');
    case 'med': medita(ds.id, +ds.m); return;
    case 'mstop': clearTimeout(MED && MED.to); MED = null; try { speechSynthesis.cancel(); } catch {} return A.render();
    case 'col': try { localStorage.setItem('bujo.colore', ds.k); } catch {} return location.reload();
    case 'tema': if (window.BUJO_THEME) window.BUJO_THEME.set(ds.k); return;
    case 'bnow': await copia(true); copie = null; return A.render();
    case 'brest': return ripristina(ds.k);
  }
});
document.addEventListener('input', e => {
  const el = e.target, ds = el.dataset || {};
  if (ds.xq) { arg = { q: el.value }; const p = el.selectionStart; A.render(); const n2 = $('[data-xq]'); if (n2) { n2.focus(); try { n2.setSelectionRange(p, p); } catch {} } }
  if (ds.xmsg && arg) arg.t = el.value;
  if (ds.xv) { SND.vol = +el.value; if (SND.out) SND.out.gain.value = SND.vol; }
});
document.addEventListener('change', e => {
  const el = e.target, ds = el.dataset || {};
  if (ds.xf) { const c = casa().t.find(t => t.id === ds.xf); if (c) { c.f = +el.value; if (!c.u) c.u = ''; A.save(); } }
  if (ds.xvoce) { if (MED) MED.voce = el.checked; try { localStorage.setItem('bujo.voce', el.checked ? '1' : '0'); } catch {} }
});
document.addEventListener('submit', e => {
  const f = e.target, x = X(), v = k => (f.elements[k] ? String(f.elements[k].value || '').trim() : '');
  if (f.id === 'xParlaF') { e.preventDefault(); const fr = v('f'); if (!fr) return; arg = Object.assign(capisci(fr), { frase: fr }); return A.render(); }
  if (f.id === 'xConfF') {
    e.preventDefault(); const t = v('t'); if (!t) return;
    const day = v('d') || dk(today()), at = v('a'), en = { id: uid(), type: at ? 'event' : 'task', text: t, status: 'open', prio: false, created: Date.now() };
    if (at) { en.at = at; en.rem = +v('r'); if (v('p')) en.rep = v('p'); }
    (S().logs[day] = S().logs[day] || []).push(en); A.save();
    if (at && A.pushPending) A.pushPending();
    arg = null; A.flash(at ? `Segnato il ${dIt(day)} alle ${at} ✓` : `Segnato il ${dIt(day)} ✓`); return A.render();
  }
  if (f.id === 'xContF') {
    e.preventDefault(); const o = { nome: v('nome'), tel: v('tel'), email: v('email'), comp: v('comp'), pros: v('pros'), note: v('note') };
    if (o.comp && o.comp.startsWith('2000-')) o.comp = o.comp.slice(5);
    if (f.dataset.id) Object.assign(x.contatti.find(c => c.id === f.dataset.id), o); else x.contatti.push(Object.assign({ id: uid() }, o));
    A.save(); arg = null; return A.render();
  }
  if (f.id === 'xDataF') { e.preventDefault(); x.date.push({ id: uid(), t: v('t'), d: v('d'), ogniAnno: !!f.elements.o.checked }); A.save(); return A.render(); }
  if (f.classList.contains('xMeseF')) { e.preventDefault(); const t = v('t'); if (!t) return; const M = x.mese[f.dataset.m] = x.mese[f.dataset.m] || {}; (M[f.dataset.k] = M[f.dataset.k] || []).push({ t, f: false }); A.save(); A.render(); setTimeout(() => { const i = document.querySelector(`.xMeseF[data-k="${f.dataset.k}"] input`); if (i) i.focus(); }, 30); return; }
  if (f.classList.contains('xCasaF')) { e.preventDefault(); const st = f.dataset.st || v('st'), t = v('t'); if (!st || !t) return; casa().t.push({ id: uid(), st, t, f: 7, u: '' }); A.save(); return A.render(); }
});
})();

/* La mia vita: tutto quello che c'è da ricordare, in un posto solo.
   Scadenze e documenti · Salute (visite, esami e referti, farmaci) · Famiglia (Adriano, Fabio, Fly…) ·
   Lavoro e progetti (turni, cambi turno, le mie app e i libri).
   Nella pagina Oggi compare solo quello che serve oggi o che scade a breve. */
(() => {
'use strict';
const A = window.BUJO, I = window.ICONS;
const { esc, uid, dk, fromDk, addDays, addMonths, today } = A;
const ic = (n, s = 18) => I.ic(n, s);
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const GS = ['dom', 'lun', 'mar', 'mer', 'gio', 'ven', 'sab'];
const pad = n => String(n).padStart(2, '0');
const dIt = k => { const d = fromDk(k); return `${d.getDate()} ${MESI[d.getMonth()]}`; };
const oggi = () => dk(today());
const tra = k => Math.round((fromDk(k) - fromDk(oggi())) / 864e5);
const quando = n => n < 0 ? (n === -1 ? 'ieri' : `${-n} giorni fa`) : n === 0 ? 'oggi' : n === 1 ? 'domani' : n < 7 ? `tra ${n} giorni` : n < 60 ? `tra ${n} giorni` : `tra ${Math.round(n / 30)} mesi`;

// ---------------- dati ----------------
const V = () => {
  const S = A.state(), v = S.vita = S.vita || {};
  if (!v.persone) v.persone = [{ id: 'io', nome: 'Io', chi: 'io' }, { id: 'adriano', nome: 'Adriano', chi: 'figlio' }, { id: 'fabio', nome: 'Fabio', chi: 'marito' }, { id: 'fly', nome: 'Fly', chi: 'cane' }];
  v.cose = v.cose || [];       // scadenze e impegni: { id, area, t, cat, per, data, ora, ogni(mesi), sett[0-6], avviso, note, gcal }
  v.farmaci = v.farmaci || []; // { id, nome, per, dose, orari, fine, note }
  v.presi = v.presi || {};     // dk → { idFarmaco|orario: true }
  v.esami = v.esami || [];     // { id, t, per, data, esito, foto[] }
  v.cambi = v.cambi || [];     // { id, data, con, mio, suo, stato, note }
  v.progetti = v.progetti || []; // { id, t, passo, data, fatto }
  return v;
};
const chi = id => (V().persone.find(p => p.id === id) || {}).nome || '';
const perSel = (v, tutti = false) => `<select name="per">${tutti ? '<option value="">Tutti</option>' : ''}${V().persone.map(p => `<option value="${p.id}" ${v === p.id ? 'selected' : ''}>${esc(p.nome)}</option>`).join('')}</select>`;

const CAT = {
  casa: ['Casa e bollette', 'house'], auto: ['Auto', 'clock'], doc: ['Documenti', 'journal'], ass: ['Assicurazioni', 'warn'],
  tasse: ['Tasse', 'wallet'], abb: ['Abbonamenti', 'calendar'], scuola: ['Scuola', 'book'], sport: ['Sport', 'star'],
  vet: ['Veterinario', 'heart'], lavoro: ['Lavoro', 'clock'], altro: ['Altro', 'sparkle']
};
// suggerimenti pronti: [titolo, categoria, ogni quanti mesi, avviso in giorni]
const SUGG = {
  scad: [['Bollo auto', 'auto', 12, 20], ['Revisione auto', 'auto', 24, 30], ['Assicurazione auto', 'ass', 12, 20], ['Tagliando auto', 'auto', 12, 15],
    ['Carta d\'identità', 'doc', 120, 60], ['Passaporto', 'doc', 120, 60], ['Patente', 'doc', 120, 60], ['Tessera sanitaria', 'doc', 72, 30],
    ['Bolletta luce', 'casa', 2, 5], ['Bolletta gas', 'casa', 2, 5], ['Bolletta acqua', 'casa', 3, 5], ['Internet e telefono', 'casa', 1, 3], ['TARI', 'tasse', 6, 10], ['IMU', 'tasse', 6, 15],
    ['Dichiarazione 730', 'tasse', 12, 30], ['Controllo caldaia', 'casa', 12, 20], ['Assicurazione casa', 'ass', 12, 20], ['Abbonamento palestra', 'abb', 12, 10]],
  fam: [['Allenamento calcio', 'sport', 0, 0, 'adriano'], ['Partita', 'sport', 0, 1, 'adriano'], ['Verifica', 'scuola', 0, 3, 'adriano'], ['Interrogazione', 'scuola', 0, 2, 'adriano'],
    ['Colloquio con i prof', 'scuola', 0, 2, 'adriano'], ['Iscrizione / certificato medico sportivo', 'sport', 12, 30, 'adriano'],
    ['Antiparassitario', 'vet', 1, 2, 'fly'], ['Vaccino', 'vet', 12, 15, 'fly'], ['Visita dal veterinario', 'vet', 12, 7, 'fly'], ['Compleanno', 'altro', 12, 7, '']]
};

// prossima volta di una cosa, a partire da un giorno
function prossima(c, da = oggi()) {
  if (c.sett && c.sett.length) { for (let i = 0; i < 8; i++) { const d = addDays(fromDk(da), i); if (c.sett.includes(d.getDay())) return dk(d); } return null; }
  return c.data || null;
}
function fatta(c) { // segna fatta: se si ripete, passa alla prossima volta
  if (c.ogni && c.data) { let d = fromDk(c.data); do { d = addMonths(d, +c.ogni); } while (dk(d) <= oggi()); c.data = dk(d); c.gcal = ''; }
  else c.fatto = oggi();
}
const daVedere = (area, giorni = 0) => V().cose.filter(c => c.area === area && !c.fatto).map(c => ({ c, k: prossima(c) })).filter(x => x.k)
  .filter(x => { const n = tra(x.k); return n <= Math.max(giorni, +x.c.avviso || 0); }).sort((a, b) => a.k.localeCompare(b.k));

// ---------------- navigazione ----------------
let sub = 'oggi', arg = null, ed = null;
const cur = () => (document.querySelector('#tabs .active') || {}).dataset?.view;
A.sub = (old => () => (cur() === 'vita' ? 'vita:' + sub + ':' + (arg || '') : old()))(A.sub || (() => ''));
function go(s, a = null) { sub = s || 'oggi'; arg = a; ed = null; A.setView('vita'); window.scrollTo(0, 0); }
A.goto = A.goto || {}; A.goto.vita = go;
const TABS = [['oggi', 'In arrivo', 'today'], ['scad', 'Scadenze', 'calendar'], ['salute', 'Salute', 'heart'], ['fam', 'Famiglia', 'users'], ['lavoro', 'Lavoro', 'clock']];
const shell = (t, s2, body) => `<div class="glow vita"><div class="gnav">${TABS.map(([k, l, i]) => `<button data-v="nav" data-s="${k}" class="${sub === k ? 'on' : ''}">${ic(i, 19)}<span>${l}</span></button>`).join('')}</div>
  <div class="ghead"><div><h1>${t}</h1>${s2 ? `<div class="gsub">${s2}</div>` : ''}</div></div>${body}</div>`;

const riga = (c, k) => { const n = tra(k), urg = n <= 1 ? 'vurg' : n <= 7 ? 'vpre' : '';
  return `<div class="vriga ${urg}"><button class="vok" data-v="fatta" data-id="${c.id}" aria-label="fatto">✓</button>
    <button class="vtxt" data-v="ed" data-id="${c.id}"><b>${esc(c.t)}${c.per && c.per !== 'io' ? ` · ${esc(chi(c.per))}` : ''}</b>
    <small>${c.sett && c.sett.length ? 'ogni ' + c.sett.map(g => GS[g]).join(', ') : dIt(k)}${c.ora ? ' alle ' + esc(c.ora) : ''} · ${quando(n)}${c.ogni ? ` · ogni ${c.ogni >= 12 && c.ogni % 12 === 0 ? (c.ogni / 12 === 1 ? 'anno' : c.ogni / 12 + ' anni') : c.ogni === 1 ? 'mese' : c.ogni + ' mesi'}` : ''}</small></button></div>`; };

// ---------------- modulo per una cosa ----------------
function modulo(area, c) {
  const e = c || { area, t: '', cat: area === 'fam' ? 'scuola' : 'casa', per: area === 'fam' ? 'adriano' : 'io', data: dk(addDays(today(), 7)), ora: '', ogni: 0, sett: [], avviso: area === 'fam' ? 1 : 15, note: '' };
  return `<form id="vCosa" class="gcard gform" data-id="${c ? c.id : ''}" data-area="${area}"><h2>${c ? 'Modifica' : area === 'fam' ? 'Nuovo impegno' : 'Nuova scadenza'}</h2>
    <label>Cosa<input name="t" value="${esc(e.t)}" required placeholder="${area === 'fam' ? 'es. Verifica di matematica' : 'es. Bollo auto'}"></label>
    <div class="two"><label>Per chi${perSel(e.per)}</label><label>Tipo<select name="cat">${Object.entries(CAT).map(([k, [l]]) => `<option value="${k}" ${e.cat === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
    <div class="two"><label>Data${area === 'fam' ? ' (o la prima volta)' : ' di scadenza'}<input type="date" name="data" value="${esc(e.data || '')}"></label><label>Ora<input type="time" name="ora" value="${esc(e.ora || '')}"></label></div>
    <label>Si ripete<select name="ogni">${[[0, 'no, una volta'], [-1, 'ogni settimana, nei giorni qui sotto'], [1, 'ogni mese'], [2, 'ogni 2 mesi'], [3, 'ogni 3 mesi'], [6, 'ogni 6 mesi'], [12, 'ogni anno'], [24, 'ogni 2 anni'], [60, 'ogni 5 anni'], [120, 'ogni 10 anni']].map(([v, l]) => `<option value="${v}" ${(e.sett && e.sett.length ? -1 : +e.ogni || 0) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <div class="vsett">${[1, 2, 3, 4, 5, 6, 0].map(g => `<label class="xchk"><input type="checkbox" name="g${g}" ${(e.sett || []).includes(g) ? 'checked' : ''}>${GS[g]}</label>`).join('')}</div>
    <label>Avvisami<select name="avviso">${[[0, 'il giorno stesso'], [1, 'il giorno prima'], [3, '3 giorni prima'], [7, 'una settimana prima'], [15, '15 giorni prima'], [30, 'un mese prima'], [60, 'due mesi prima']].map(([v, l], i, arr) => `<option value="${v}" ${(arr.find(x => x[0] >= +e.avviso) || arr[arr.length - 1])[0] === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <label>Note<textarea name="note" rows="2" placeholder="dove, cosa portare, numero di pratica…">${esc(e.note || '')}</textarea></label>
    ${!e.gcal ? `<label class="xchk"><input type="checkbox" name="gcal"> Mettilo anche in Google Calendar</label>` : '<p class="muted small">È anche nel tuo Google Calendar.</p>'}
    <div class="row"><button class="btn" type="submit">Salva</button>${c ? `<button type="button" class="btn ghost" data-v="del" data-id="${c.id}" style="color:#a8402a">Elimina</button>` : ''}<button type="button" class="btn ghost" data-v="chiudi">Annulla</button></div></form>`;
}
const suggerimenti = area => `<div class="gcard"><h2>Aggiungi con un tocco</h2><div class="vsugg">${SUGG[area].map((s, i) => `<button class="nmpill" data-v="sugg" data-a="${area}" data-i="${i}">${esc(s[0])}${s[4] ? ' · ' + esc(chi(s[4])) : ''}</button>`).join('')}</div></div>`;

// ---------------- viste ----------------
function vOggi() {
  const v = V(), k = oggi();
  const giorni = []; for (let i = 0; i < 30; i++) giorni.push(dk(addDays(today(), i)));
  const voci = [];
  v.cose.filter(c => !c.fatto).forEach(c => {
    if (c.sett && c.sett.length) giorni.slice(0, 7).forEach(g => { if (c.sett.includes(fromDk(g).getDay())) voci.push({ k: g, c }); });
    else if (c.data && c.data <= giorni[29]) voci.push({ k: c.data < k ? k : c.data, c, tardi: c.data < k });
  });
  const visite = ((A.state().care || {}).visits || []).filter(x => !x.done && x.date >= k && x.date <= giorni[29]);
  visite.forEach(x => voci.push({ k: x.date, visita: x }));
  v.cambi.filter(x => x.data >= k && x.data <= giorni[29] && x.stato !== 'no').forEach(x => voci.push({ k: x.data, cambio: x }));
  v.progetti.filter(x => !x.fatto && x.data && x.data <= giorni[29]).forEach(x => voci.push({ k: x.data < k ? k : x.data, prog: x }));
  voci.sort((a, b) => a.k.localeCompare(b.k) || ((a.c || {}).ora || '').localeCompare((b.c || {}).ora || ''));
  const perGiorno = {}; voci.forEach(x => (perGiorno[x.k] = perGiorno[x.k] || []).push(x));
  const vocina = x => x.c ? `<button class="vmini" data-v="ed" data-id="${x.c.id}"><i>${ic((CAT[x.c.cat] || CAT.altro)[1], 15)}</i><span><b>${esc(x.c.t)}${x.c.per && x.c.per !== 'io' ? ' · ' + esc(chi(x.c.per)) : ''}</b>${x.tardi ? '<small class="vtardi">è già scaduta</small>' : x.c.ora ? `<small>${esc(x.c.ora)}</small>` : ''}</span></button>`
    : x.visita ? `<button class="vmini" data-v="care" data-id="${x.visita.id}"><i>${ic('heart', 15)}</i><span><b>${esc(x.visita.title)}${x.visita.per && x.visita.per !== 'io' ? ' · ' + esc(chi(x.visita.per)) : ''}</b><small>visita${x.visita.time ? ' alle ' + esc(x.visita.time) : ''}</small></span></button>`
    : x.cambio ? `<button class="vmini" data-v="nav" data-s="lavoro"><i>${ic('clock', 15)}</i><span><b>Cambio turno con ${esc(x.cambio.con)}</b><small>${esc(x.cambio.mio || '')} → ${esc(x.cambio.suo || '')}${x.cambio.stato === 'ok' ? ' · confermato' : ' · da confermare'}</small></span></button>`
    : `<button class="vmini" data-v="nav" data-s="lavoro"><i>${ic('star', 15)}</i><span><b>${esc(x.prog.t)}</b><small>${esc(x.prog.passo || 'progetto')}</small></span></button>`;
  const fm = farmaciDi(k);
  const body = `${fm.length ? `<div class="gcard"><h2>${ic('bottle', 17)} Farmaci e integratori di oggi</h2>${fm.map(chipFarmaco).join('')}</div>` : ''}
    ${Object.keys(perGiorno).length ? Object.entries(perGiorno).map(([g, l]) => `<div class="gcard vgiorno"><div class="vgt"><b>${tra(g) === 0 ? 'Oggi' : tra(g) === 1 ? 'Domani' : GS[fromDk(g).getDay()] + ' ' + dIt(g)}</b><small>${tra(g) > 1 ? quando(tra(g)) : ''}</small></div>${l.map(vocina).join('')}</div>`).join('')
      : `<div class="gcard"><p>Nei prossimi 30 giorni non hai niente da ricordare. Aggiungi scadenze, visite e impegni di famiglia dalle altre schede: qui li vedi tutti in ordine, e in cima alla pagina Oggi compaiono quando serve.</p></div>`}
    ${lontane()}`;
  return shell('La mia vita', 'tutto quello che arriva, in ordine', body);
}
function lontane() {
  const l = V().cose.filter(c => !c.fatto && !(c.sett && c.sett.length) && c.data && tra(c.data) > 29).sort((a, b) => a.data.localeCompare(b.data)).slice(0, 6);
  return l.length ? `<div class="gcard"><h2>Più avanti</h2>${l.map(c => riga(c, c.data)).join('')}</div>` : '';
}

function vScad() {
  const v = V(), e = ed && ed !== 'nuovo' ? v.cose.find(c => c.id === ed) : null;
  if (ed) return shell(e ? esc(e.t) : 'Nuova scadenza', '', modulo(e ? e.area : 'scad', e));
  const l = v.cose.filter(c => c.area === 'scad' && !c.fatto).sort((a, b) => (a.data || '9').localeCompare(b.data || '9'));
  const gruppi = {}; l.forEach(c => (gruppi[c.cat] = gruppi[c.cat] || []).push(c));
  const body = `<button class="btn" data-v="nuovo" data-a="scad">+ Nuova scadenza</button>
    ${l.length ? Object.entries(gruppi).map(([cat, cc]) => `<div class="gcard"><h2>${ic((CAT[cat] || CAT.altro)[1], 17)} ${(CAT[cat] || CAT.altro)[0]}</h2>${cc.map(c => riga(c, c.data || oggi())).join('')}</div>`).join('')
      : '<div class="gcard"><p>Bollette, bollo, revisione, documenti che scadono: mettili qui una volta sola. Quelli che si ripetono, quando li segni come fatti, passano da soli alla prossima scadenza.</p></div>'}
    ${suggerimenti('scad')}${fatte('scad')}`;
  return shell('Scadenze e documenti', 'ti avviso io quando è il momento', body);
}
function fatte(area) {
  const l = V().cose.filter(c => c.area === area && c.fatto).sort((a, b) => b.fatto.localeCompare(a.fatto)).slice(0, 8);
  return l.length ? `<details class="gcard"><summary>Fatte di recente</summary>${l.map(c => `<div class="vriga"><span class="vtxt"><b>${esc(c.t)}</b><small>fatto il ${dIt(c.fatto)}</small></span><button class="glink" data-v="rifai" data-id="${c.id}">rimetti</button></div>`).join('')}</details>` : '';
}

function vFam() {
  const v = V(), e = ed && ed !== 'nuovo' ? v.cose.find(c => c.id === ed) : null;
  if (ed) return shell(e ? esc(e.t) : 'Nuovo impegno', '', modulo(e ? e.area : 'fam', e));
  const filtro = arg || '';
  const l = v.cose.filter(c => c.area === 'fam' && !c.fatto && (!filtro || c.per === filtro)).map(c => ({ c, k: prossima(c) })).filter(x => x.k).sort((a, b) => a.k.localeCompare(b.k));
  const body = `<div class="gpills">${[['', 'Tutti']].concat(v.persone.map(p => [p.id, p.nome])).map(([id, n]) => `<button data-v="per" data-id="${id}" class="${filtro === id ? 'on' : ''}">${esc(n)}</button>`).join('')}</div>
    <button class="btn" data-v="nuovo" data-a="fam">+ Nuovo impegno</button>
    <div class="gcard"><h2>In arrivo</h2>${l.length ? l.map(x => riga(x.c, x.k)).join('') : '<p class="muted">Scuola, verifiche, allenamenti, partite, veterinario: quello che riguarda la famiglia lo metti qui.</p>'}</div>
    ${suggerimenti('fam')}
    <div class="gcard"><h2>La famiglia</h2>${v.persone.map(p => `<div class="vriga"><span class="vtxt"><b>${esc(p.nome)}</b><small>${esc(p.chi || '')}</small></span>${p.id !== 'io' ? `<button class="glink" data-v="pdel" data-id="${p.id}">togli</button>` : ''}</div>`).join('')}
      <form id="vPersona" class="add gadd"><input name="nome" placeholder="Aggiungi una persona (es. Mamma)" required><button type="submit">+</button></form>
      <p class="muted small">Numeri e compleanni restano in Contatti e compleanni.</p></div>${fatte('fam')}`;
  return shell('Famiglia', 'impegni di tutti, in un posto', body);
}

// ---- salute ----
function farmaciDi(k) {
  const out = [];
  V().farmaci.filter(f => !f.fine || f.fine >= k).forEach(f => {
    const or = String(f.orari || '').split(/[,\s]+/).filter(Boolean);
    (or.length ? or : ['']).forEach(o => out.push({ f, o, id: f.id + '|' + o }));
  });
  return out.sort((a, b) => a.o.localeCompare(b.o));
}
const chipFarmaco = x => { const ok = (V().presi[oggi()] || {})[x.id];
  return `<button class="grit ${ok ? 'on' : ''}" data-v="preso" data-id="${esc(x.id)}"><span class="gdot">${ok ? '✓' : ''}</span><span>${x.o ? `<b>${esc(x.o)}</b> · ` : ''}${esc(x.f.nome)}${x.f.dose ? ' · ' + esc(x.f.dose) : ''}${x.f.per && x.f.per !== 'io' ? ` <small class="muted">· ${esc(chi(x.f.per))}</small>` : ''}</span></button>`; };
function vSalute() {
  const v = V(), k = oggi(), m = arg || '';
  const vis = ((A.state().care || {}).visits || []).filter(x => !x.done).sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));
  if (m === 'farmaco') {
    const f = ed && v.farmaci.find(x => x.id === ed) || { nome: '', per: 'io', dose: '', orari: '08:00', fine: '', note: '' };
    return shell(f.id ? esc(f.nome) : 'Nuovo farmaco', 'o integratore', `<form id="vFarm" class="gcard gform" data-id="${f.id || ''}">
      <label>Nome<input name="nome" value="${esc(f.nome)}" required placeholder="es. vitamina D"></label>
      <div class="two"><label>Per chi${perSel(f.per)}</label><label>Dose<input name="dose" value="${esc(f.dose)}" placeholder="es. 1 compressa"></label></div>
      <label>A che ora (separa con la virgola)<input name="orari" value="${esc(f.orari)}" placeholder="08:00, 20:00"></label>
      <label>Fino a quando (vuoto = sempre)<input type="date" name="fine" value="${esc(f.fine || '')}"></label>
      <label>Note<textarea name="note" rows="2" placeholder="prima o dopo i pasti, chi l'ha prescritto…">${esc(f.note || '')}</textarea></label>
      <div class="row"><button class="btn" type="submit">Salva</button>${f.id ? `<button type="button" class="btn ghost" data-v="fdel" data-id="${f.id}" style="color:#a8402a">Elimina</button>` : ''}<button type="button" class="btn ghost" data-v="nav" data-s="salute">Annulla</button></div></form>`);
  }
  if (m === 'esame') {
    const x = ed && v.esami.find(y => y.id === ed) || { t: '', per: 'io', data: k, esito: '', foto: [] };
    return shell(x.id ? esc(x.t) : 'Nuovo esame o referto', '', `<form id="vEsame" class="gcard gform" data-id="${x.id || ''}">
      <label>Cosa<input name="t" value="${esc(x.t)}" required placeholder="es. Analisi del sangue"></label>
      <div class="two"><label>Per chi${perSel(x.per)}</label><label>Data<input type="date" name="data" value="${esc(x.data)}"></label></div>
      <label>Esito e cosa ha detto il medico<textarea name="esito" rows="3">${esc(x.esito || '')}</textarea></label>
      <div class="vfoto">${(x.foto || []).map((f, i) => `<span><img src="${f}" alt=""><button type="button" data-v="xfdel" data-id="${x.id}" data-i="${i}">×</button></span>`).join('')}
        ${x.id && (x.foto || []).length < 4 ? `<label class="gaddph">${ic('camera', 22)}<small>foto del referto</small><input type="file" accept="image/*" data-v="xfoto" data-id="${x.id}" hidden></label>` : ''}</div>
      ${!x.id ? '<p class="muted small">Salva, poi aggiungi le foto del referto.</p>' : ''}
      <div class="row"><button class="btn" type="submit">Salva</button>${x.id ? `<button type="button" class="btn ghost" data-v="xdel" data-id="${x.id}" style="color:#a8402a">Elimina</button>` : ''}<button type="button" class="btn ghost" data-v="nav" data-s="salute">Annulla</button></div></form>`);
  }
  const fm = farmaciDi(k);
  const body = `<div class="gcard"><div class="grow"><h2>${ic('calendar', 17)} Visite</h2><button class="glink" data-v="care" data-id="">+ visita</button></div>
      ${vis.length ? vis.slice(0, 6).map(x => `<button class="vmini" data-v="care" data-id="${x.id}"><i>${ic('heart', 15)}</i><span><b>${esc(x.title)}${x.per && x.per !== 'io' ? ' · ' + esc(chi(x.per)) : ''}</b><small>${dIt(x.date)}${x.time ? ' alle ' + esc(x.time) : ''} · ${quando(tra(x.date))}</small></span></button>`).join('') : '<p class="muted">Nessuna visita in programma.</p>'}
      <button class="glink" data-v="care" data-id="tutte">Tutte le visite e lo storico ›</button></div>
    <div class="gcard"><div class="grow"><h2>${ic('bottle', 17)} Farmaci e integratori</h2><button class="glink" data-v="nfarm">+ aggiungi</button></div>
      ${fm.length ? fm.map(chipFarmaco).join('') + `<div class="vsugg">${v.farmaci.map(f => `<button class="nmpill" data-v="efarm" data-id="${f.id}">${esc(f.nome)} ✎</button>`).join('')}</div>` : '<p class="muted">Quello che prendi ogni giorno: lo spunti qui e nella pagina Oggi.</p>'}</div>
    <div class="gcard"><div class="grow"><h2>${ic('journal', 17)} Esami e referti</h2><button class="glink" data-v="nesame">+ aggiungi</button></div>
      ${v.esami.length ? v.esami.slice().sort((a, b) => b.data.localeCompare(a.data)).map(x => `<button class="vmini" data-v="eesame" data-id="${x.id}"><i>${ic('journal', 15)}</i><span><b>${esc(x.t)}${x.per && x.per !== 'io' ? ' · ' + esc(chi(x.per)) : ''}</b><small>${dIt(x.data)} ${x.data.slice(0, 4)}${(x.foto || []).length ? ' · ' + x.foto.length + ' foto' : ''}${x.esito ? ' · ' + esc(x.esito.slice(0, 40)) : ''}</small></span></button>`).join('') : '<p class="muted">Analisi, ecografie, referti: con la foto li ritrovi quando il medico te li chiede.</p>'}</div>
    <button class="glink" data-v="go" data-m="anno" data-s="ciclo">Il mio ciclo ›</button> <button class="glink" data-v="go" data-m="salute" data-s="">Sonno e acqua ›</button>`;
  return shell('Salute', 'visite, farmaci, esami: tuoi e della famiglia', body);
}

// ---- lavoro ----
function vLavoro() {
  const v = V(), k = oggi();
  const turni = []; for (let i = 0; i < 7; i++) { const g = dk(addDays(today(), i)), it = A.inturnoDay ? A.inturnoDay(g) : null; turni.push([g, it]); }
  const hh = h => { const x = ((h % 24) + 24) % 24; return `${pad(Math.floor(x))}:${pad(Math.round((x % 1) * 60))}`; };
  const cambi = v.cambi.filter(x => x.data >= k).sort((a, b) => a.data.localeCompare(b.data));
  const body = `<div class="gcard"><h2>${ic('clock', 17)} I miei turni</h2>${turni.some(t => t[1]) ? `<div class="vturni">${turni.map(([g, it]) => `<div class="${it && it.k === 'lavoro' ? 'on' : ''}"><small>${GS[fromDk(g).getDay()]} ${fromDk(g).getDate()}</small><b>${it ? (it.k === 'lavoro' ? hh(it.s) + '–' + hh(it.e) : esc(it.code || it.k || 'riposo')) : '·'}</b></div>`).join('')}</div>`
      : '<p class="muted">I turni arrivano da InTurno o da Impostazioni → Turni. Quando li carichi li vedi qui.</p>'}</div>
    <div class="gcard"><h2>Cambi turno</h2>${cambi.length ? cambi.map(x => `<div class="vriga"><span class="vtxt"><b>${dIt(x.data)} · con ${esc(x.con)}</b><small>io ${esc(x.mio || '?')} → ${esc(x.suo || '?')} · ${x.stato === 'ok' ? 'confermato ✓' : 'da confermare'}${x.note ? ' · ' + esc(x.note) : ''}</small></span>${x.stato !== 'ok' ? `<button class="glink" data-v="cok" data-id="${x.id}">confermato</button>` : ''}<button class="glink" data-v="cdel" data-id="${x.id}">×</button></div>`).join('') : '<p class="muted">Quando chiedi o accetti un cambio, segnalo qui: lo ritrovi nella pagina Oggi il giorno giusto.</p>'}
      <form id="vCambio" class="gform"><div class="two"><label>Giorno<input type="date" name="data" value="${k}" required></label><label>Con chi<input name="con" required placeholder="collega"></label></div>
        <div class="two"><label>Il mio turno<input name="mio" placeholder="es. F12"></label><label>Prendo il suo<input name="suo" placeholder="es. F30"></label></div>
        <button class="btn ghost" type="submit">+ Segna il cambio</button></form></div>
    <div class="gcard"><h2>${ic('star', 17)} I miei progetti</h2>${v.progetti.filter(p => !p.fatto).map(p => `<div class="vriga"><button class="vok" data-v="pfatto" data-id="${p.id}">✓</button><span class="vtxt"><b>${esc(p.t)}</b><small>${p.passo ? 'prossimo passo: ' + esc(p.passo) : 'scrivi il prossimo passo'}${p.data ? ' · entro il ' + dIt(p.data) : ''}</small></span><button class="glink" data-v="ppasso" data-id="${p.id}">passo</button></div>`).join('') || '<p class="muted">Le tue app, i libri per KDP, i quaderni: per ognuno il prossimo passo da fare.</p>'}
      <form id="vProg" class="add gadd"><input name="t" placeholder="Nuovo progetto (es. Libro di Fly)" required><button type="submit">+</button></form></div>`;
  return shell('Lavoro e progetti', 'turni, cambi e le tue cose', body);
}

A.views.vita = () => ({ oggi: vOggi, scad: vScad, fam: vFam, salute: vSalute, lavoro: vLavoro }[sub] || vOggi)();

// ---------------- in cima alla pagina Oggi: solo quello che serve ----------------
A.dayTop.push(key => {
  if (key !== oggi()) return '';
  const v = V(), l = [];
  daVedere('scad').forEach(x => l.push(`<b>${esc(x.c.t)}</b> ${tra(x.k) < 0 ? 'è scaduta' : 'scade ' + quando(tra(x.k))}`));
  daVedere('fam', 1).forEach(x => l.push(`<b>${esc(x.c.t)}</b>${x.c.per && x.c.per !== 'io' ? ' · ' + esc(chi(x.c.per)) : ''} ${quando(tra(x.k))}${x.c.ora && tra(x.k) <= 1 ? ' alle ' + esc(x.c.ora) : ''}`));
  v.cambi.filter(x => x.data === key && x.stato !== 'no').forEach(x => l.push(`<b>Cambio turno</b> con ${esc(x.con)}${x.stato !== 'ok' ? ' · da confermare' : ''}`));
  v.progetti.filter(p => !p.fatto && p.data && tra(p.data) <= 2).forEach(p => l.push(`<b>${esc(p.t)}</b>: ${esc(p.passo || 'prossimo passo')} ${tra(p.data) < 0 ? '(in ritardo)' : quando(tra(p.data))}`));
  const fm = farmaciDi(key), presi = v.presi[key] || {}, mancano = fm.filter(x => !presi[x.id]);
  if (!l.length && !fm.length) return '';
  return `<div class="card vtop"><div class="grow"><b>${ic('calendar', 16)} Da ricordare</b><button class="glink" data-v="nav" data-s="oggi">tutto ›</button></div>
    ${l.slice(0, 6).map(x => `<p>${x}</p>`).join('')}${l.length > 6 ? `<p class="muted small">e altre ${l.length - 6}</p>` : ''}
    ${fm.length ? `<div class="vfm">${mancano.length ? mancano.map(chipFarmaco).join('') : '<p class="muted small">Farmaci di oggi: tutti presi ✓</p>'}</div>` : ''}</div>`;
});

// ---------------- Google Calendar ----------------
async function inCalendario(c) {
  const k = prossima(c); if (!k) return;
  const body = { summary: c.t + (c.per && c.per !== 'io' ? ' · ' + chi(c.per) : ''), description: c.note || '', reminders: { useDefault: false, overrides: [{ method: 'popup', minutes: Math.max(1, +c.avviso || 0) * 24 * 60 }] } };
  if (c.ora) {
    const [y, m, d] = k.split('-').map(Number), [h, mi] = c.ora.split(':').map(Number), s = new Date(y, m - 1, d, h, mi), e = new Date(+s + 3600e3);
    const iso = x => `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}T${pad(x.getHours())}:${pad(x.getMinutes())}:00`;
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Rome';
    body.start = { dateTime: iso(s), timeZone: tz }; body.end = { dateTime: iso(e), timeZone: tz };
  } else { body.start = { date: k }; body.end = { date: dk(addDays(fromDk(k), 1)) }; }
  if (c.sett && c.sett.length) body.recurrence = ['RRULE:FREQ=WEEKLY;BYDAY=' + c.sett.map(g => ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'][g]).join(',')];
  else if (c.ogni) body.recurrence = ['RRULE:FREQ=MONTHLY;INTERVAL=' + c.ogni];
  try { const r = await A.gcalInsert(body); c.gcal = r.id; A.save(); A.flash('Aggiunto anche a Google Calendar ✓'); }
  catch (e) { A.flash(e.message === 'auth' ? 'Serve accedere a Google (⟳) per scrivere nel calendario.' : 'Salvato qui, ma non sono riuscita a metterlo nel calendario.'); }
}

// ---------------- foto ridotte ----------------
const riduci = file => new Promise((res, rej) => {
  const r = new FileReader();
  r.onload = () => { const img = new Image(); img.onload = () => { const s = Math.min(1, 900 / Math.max(img.width, img.height)), cv = document.createElement('canvas'); cv.width = img.width * s; cv.height = img.height * s; cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); res(cv.toDataURL('image/jpeg', 0.72)); }; img.onerror = rej; img.src = r.result; };
  r.onerror = rej; r.readAsDataURL(file);
});

// ---------------- eventi ----------------
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-v]'); if (!b || b.tagName === 'INPUT') return;
  const ds = b.dataset, v = V();
  const cosa = () => v.cose.find(c => c.id === ds.id);
  switch (ds.v) {
    case 'nav': return go(ds.s);
    case 'go': if (A.goto && A.goto[ds.m]) A.goto[ds.m](ds.s || undefined); else A.setView(ds.m); return window.scrollTo(0, 0);
    case 'care': if (A.goto && A.goto.care) { if (ds.id === 'tutte') A.goto.care('visite'); else if (ds.id) A.goto.care('visita', ds.id); else A.goto.care('visita', 'new'); } else A.setView('care'); return window.scrollTo(0, 0);
    case 'per': arg = ds.id || null; return A.render();
    case 'nuovo': sub = ds.a; ed = 'nuovo'; A.setView('vita'); return window.scrollTo(0, 0);
    case 'ed': { const c = cosa(); if (!c) return; sub = c.area; ed = c.id; A.setView('vita'); return window.scrollTo(0, 0); }
    case 'chiudi': ed = null; return A.render();
    case 'fatta': { const c = cosa(); if (!c) return; if (c.sett && c.sett.length) return A.flash('Si ripete ogni settimana: per toglierla aprila ed eliminala.'); fatta(c); A.save(); A.flash(c.fatto ? 'Fatto ✓' : `Fatto ✓ La prossima volta è il ${dIt(c.data)}`); return A.render(); }
    case 'rifai': { const c = cosa(); if (c) { delete c.fatto; A.save(); A.render(); } return; }
    case 'del': if (!(await A.askYes('Eliminare questa voce?'))) return; v.cose = v.cose.filter(c => c.id !== ds.id); ed = null; A.save(); return A.render();
    case 'sugg': {
      const s = SUGG[ds.a][+ds.i], c = { id: uid(), area: ds.a, t: s[0], cat: s[1], ogni: s[2], avviso: s[3], per: s[4] || (ds.a === 'fam' ? (arg || 'adriano') : 'io'), data: dk(addDays(today(), ds.a === 'fam' ? 1 : 30)), ora: '', sett: [], note: '' };
      if (ds.a === 'fam' && /allenamento/i.test(s[0])) c.sett = [2, 4];
      v.cose.push(c); A.save(); sub = ds.a; ed = c.id; A.flash('Controlla data e dettagli, poi salva'); return A.render();
    }
    case 'pdel': if (!(await A.askYes('Togliere questa persona? I suoi impegni restano.'))) return; v.persone = v.persone.filter(p => p.id !== ds.id); A.save(); return A.render();
    case 'preso': { const k = oggi(), p = v.presi[k] = v.presi[k] || {}; p[ds.id] = !p[ds.id]; Object.keys(v.presi).forEach(x => { if (tra(x) < -60) delete v.presi[x]; }); A.save(); return A.render(); }
    case 'nfarm': sub = 'salute'; arg = 'farmaco'; ed = null; return A.render();
    case 'efarm': sub = 'salute'; arg = 'farmaco'; ed = ds.id; return A.render();
    case 'fdel': v.farmaci = v.farmaci.filter(f => f.id !== ds.id); A.save(); return go('salute');
    case 'nesame': sub = 'salute'; arg = 'esame'; ed = null; return A.render();
    case 'eesame': sub = 'salute'; arg = 'esame'; ed = ds.id; return A.render();
    case 'xdel': if (!(await A.askYes('Eliminare questo esame e le sue foto?'))) return; v.esami = v.esami.filter(x => x.id !== ds.id); A.save(); return go('salute');
    case 'xfdel': { const x = v.esami.find(y => y.id === ds.id); if (x) { x.foto.splice(+ds.i, 1); A.save(); A.render(); } return; }
    case 'cok': { const x = v.cambi.find(y => y.id === ds.id); if (x) { x.stato = 'ok'; A.save(); A.render(); } return; }
    case 'cdel': v.cambi = v.cambi.filter(y => y.id !== ds.id); A.save(); return A.render();
    case 'pfatto': { const p = v.progetti.find(y => y.id === ds.id); if (!p) return; const n = await A.askText('Fatto! Qual è il prossimo passo? (vuoto = progetto finito)', ''); if (n === null) return; if (n.trim()) { p.passo = n.trim(); p.data = ''; } else p.fatto = oggi(); A.save(); return A.render(); }
    case 'ppasso': { const p = v.progetti.find(y => y.id === ds.id); if (!p) return; const n = await A.askText('Il prossimo passo (puoi aggiungere "entro il 15/2")', p.passo || ''); if (n === null) return;
      const m = n.match(/entro (?:il )?(\d{1,2})[\/.-](\d{1,2})(?:[\/.-](\d{2,4}))?/i); p.passo = n.replace(/\s*entro (?:il )?\d{1,2}[\/.-]\d{1,2}([\/.-]\d{2,4})?/i, '').trim();
      if (m) { let y = m[3] ? +m[3] : today().getFullYear(); if (y < 100) y += 2000; let d = new Date(y, +m[2] - 1, +m[1]); if (!m[3] && dk(d) < oggi()) d = new Date(y + 1, +m[2] - 1, +m[1]); p.data = dk(d); }
      A.save(); return A.render(); }
  }
});
document.addEventListener('change', async e => {
  const el = e.target; if (el.dataset.v !== 'xfoto' || !el.files || !el.files[0]) return;
  const x = V().esami.find(y => y.id === el.dataset.id); if (!x) return;
  try { x.foto = (x.foto || []).concat(await riduci(el.files[0])).slice(0, 4); A.save(); A.render(); } catch { A.flash('Non sono riuscita a leggere la foto.'); }
});
document.addEventListener('submit', async e => {
  const f = e.target; if (!['vCosa', 'vPersona', 'vFarm', 'vEsame', 'vCambio', 'vProg'].includes(f.id)) return;
  e.preventDefault();
  const v = V(), val = n => (f.elements[n] && f.elements[n].value || '').trim();
  if (f.id === 'vCosa') {
    let c = f.dataset.id && v.cose.find(x => x.id === f.dataset.id); const nuovo = !c;
    if (!c) { c = { id: uid(), area: f.dataset.area }; v.cose.push(c); }
    const ogni = +val('ogni');
    Object.assign(c, { t: val('t'), per: val('per'), cat: val('cat'), data: val('data'), ora: val('ora'), avviso: +val('avviso'), note: val('note'),
      ogni: ogni > 0 ? ogni : 0, sett: ogni === -1 ? [0, 1, 2, 3, 4, 5, 6].filter(g => f.elements['g' + g] && f.elements['g' + g].checked) : [] });
    if (ogni === -1 && !c.sett.length && c.data) c.sett = [fromDk(c.data).getDay()];
    if (!c.data && !c.sett.length) c.data = oggi();
    delete c.fatto; A.save();
    if (f.elements.gcal && f.elements.gcal.checked) await inCalendario(c); else A.flash(nuovo ? 'Salvato ✓' : 'Aggiornato ✓');
    ed = null; return A.render();
  }
  if (f.id === 'vPersona') { v.persone.push({ id: uid(), nome: val('nome'), chi: '' }); A.save(); return A.render(); }
  if (f.id === 'vFarm') {
    let x = f.dataset.id && v.farmaci.find(y => y.id === f.dataset.id); if (!x) { x = { id: uid() }; v.farmaci.push(x); }
    Object.assign(x, { nome: val('nome'), per: val('per'), dose: val('dose'), orari: val('orari'), fine: val('fine'), note: val('note') }); A.save(); A.flash('Salvato ✓'); return go('salute');
  }
  if (f.id === 'vEsame') {
    let x = f.dataset.id && v.esami.find(y => y.id === f.dataset.id); const nuovo = !x; if (!x) { x = { id: uid(), foto: [] }; v.esami.push(x); }
    Object.assign(x, { t: val('t'), per: val('per'), data: val('data') || oggi(), esito: val('esito') }); A.save();
    if (nuovo) { ed = x.id; A.flash('Salvato ✓ Ora puoi aggiungere le foto'); return A.render(); }
    A.flash('Salvato ✓'); return go('salute');
  }
  if (f.id === 'vCambio') { v.cambi.push({ id: uid(), data: val('data'), con: val('con'), mio: val('mio'), suo: val('suo'), stato: '' }); A.save(); A.flash('Cambio segnato ✓'); return A.render(); }
  if (f.id === 'vProg') { v.progetti.push({ id: uid(), t: val('t'), passo: '', data: '' }); A.save(); return A.render(); }
});
})();

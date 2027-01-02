/* "Per te" — la parte del journal che si prende cura di te.
   Messaggi affettuosi in base alla giornata, visite mediche, cose importanti,
   piccoli gesti di cura e il barattolo delle cose belle. Tutto resta sul telefono;
   su richiesta le visite vengono aggiunte a Google Calendar con i promemoria. */
(() => {
'use strict';
const A = window.BUJO, I = window.ICONS;
const { esc, uid, dk, fromDk, addDays, addMonths, today, fmt, sameDay } = A;
const $ = s => document.querySelector(s);
const hi = (n, s = 18) => I.ic(n, s, 'ci');
const todayScene = (off = 0) => I.SCENES[(Math.floor(Date.now() / 864e5) + off) % I.SCENES.length];

function C() {
  const S = A.state();
  const c = S.care = S.care || {};
  c.name = c.name || 'Elisa';
  c.visits = c.visits || [];
  c.important = c.important || [];
  c.checks = c.checks || {};
  c.jar = c.jar || [];
  c.gestures = c.gestures || ['Un bicchiere d\'acqua appena sveglia', 'Una pausa vera, anche solo 10 minuti', 'Due passi all\'aria aperta', 'Un pasto seduta, con calma', 'Un messaggio a qualcuno a cui vuoi bene', 'A letto a un\'ora gentile'];
  return c;
}
const save = () => A.save();
let sub = 'home', subArg = null;
A.sub = (old => () => (A.state && view() === 'care' ? 'care:' + sub + ':' + (subArg || '') : old()))(A.sub || (() => ''));
const view = () => (document.querySelector('#tabs .active') || {}).dataset?.view;
function go(s, arg = null) { sub = s; subArg = arg; A.setView('care'); }
A.goto = A.goto || {}; A.goto.care = go;

const VTYPES = ['Medico di base', 'Dentista', 'Ginecologa', 'Dermatologo', 'Oculista', 'Analisi del sangue', 'Visita specialistica', 'Esame / controllo', 'Fisioterapia', 'Altro'];
const lc = t => /^[A-ZÀ-Ý][a-zà-ÿ]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t;
const daysTo = d => Math.round((fromDk(d) - today()) / 864e5);
const whenTxt = n => n === 0 ? 'oggi' : n === 1 ? 'domani' : n === 2 ? 'dopodomani' : n < 0 ? `${-n} giorni fa` : `tra ${n} giorni`;
const pick = (arr, seed) => arr[Math.abs(seed) % arr.length];
const seedOf = d => d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate();

// ---------- i messaggi "di mamma" ----------
function careMessages(evs = []) {
  const c = C(), n = c.name, now = new Date(), h = now.getHours(), k = dk(today()), seed = seedOf(today());
  const S = A.state(), msgs = [];
  // ora del giorno
  if (h < 5) msgs.push(pick([`${n}, è tardi. Qualunque cosa ti tenga sveglia, domani sarà ancora lì: adesso riposa.`, `Sono le ${h} passate, tesoro. Il journal ti aspetta domani, tu meriti di dormire.`, `A quest'ora le cose sembrano più grandi di quello che sono. Spegni lo schermo e chiudi gli occhi, ${n}.`], seed));
  else if (h < 11) msgs.push(pick([`Buongiorno ${n}. Prima del caffè, un bicchiere d'acqua.`, `Buongiorno tesoro. Oggi fai una cosa alla volta, senza correre.`, `Ben svegliata, ${n}. Fai colazione seduta, anche se vai di fretta.`], seed));
  else if (h < 15) msgs.push(pick([`${n}, hai mangiato? Una pausa vera, non davanti al telefono.`, `Metà giornata: come stai davvero, ${n}?`, `Ricordati di bere, ${n}. E di respirare.`], seed));
  else if (h < 20) msgs.push(pick([`Pomeriggio, ${n}. Se sei stanca, è perché hai dato tanto.`, `Fai due passi o guarda fuori dalla finestra un minuto, ${n}.`, `Ancora un po' e poi la giornata è tua.`], seed));
  else msgs.push(pick([`Hai fatto abbastanza per oggi, ${n}. Il resto può aspettare.`, `Stasera vai a letto a un'ora gentile, tesoro.`, `Prima di dormire pensa a una cosa bella di oggi. Anche piccola.`], seed));
  // turni dal calendario (codici F.. o "turno")
  const shift = evs.find(e => /\bF\d{2}\b|turno/i.test(e.title));
  if (shift && h < 20) {
    const st = shift.allDay ? null : shift.start;
    msgs.push(st && st.getHours() >= 13 ? `Oggi lavori dalle ${String(st.getHours()).padStart(2, '0')}: pranza con calma prima di uscire e porta qualcosa da mangiare.` : st && st.getHours() < 8 ? `Turno presto oggi: stasera a letto prima, mi raccomando.` : `Oggi c'è il turno: porta la bottiglietta d'acqua.`);
  }
  // visite
  c.visits.filter(v => !v.done && daysTo(v.date) >= 0 && daysTo(v.date) <= 7).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 2).forEach(v => {
    const d = daysTo(v.date), t = v.time ? ` alle ${v.time}` : '';
    const bring = v.bring ? ` Prepara: ${v.bring}.` : ' Prepara tessera sanitaria e impegnativa.';
    if (d === 0) msgs.push(`Oggi${t} hai ${lc(v.title)}${v.place ? ' (' + v.place + ')' : ''}. Esci con un po' di anticipo, così arrivi tranquilla.`);
    else if (d === 1) msgs.push(`Domani${t} hai ${lc(v.title)}.${bring} Stasera, così domattina non corri.`);
    else msgs.push(`${whenTxt(d)[0].toUpperCase() + whenTxt(d).slice(1)} hai ${lc(v.title)}${t}. Lo segno io, tu non pensarci.`);
  });
  // visite periodiche da prenotare
  c.visits.filter(v => v.done && v.repeat && !c.visits.some(x => x.from === v.id)).forEach(v => {
    const next = addMonths(fromDk(v.date), +v.repeat);
    if (next - today() < 30 * 864e5) msgs.push(`È quasi ora di ri-prenotare ${lc(v.title)} (l'ultima volta: ${fmt(fromDk(v.date), { month: 'long', year: 'numeric' })}). Lo fai per te.`);
  });
  // cose importanti
  const imp = c.important.filter(x => !x.done && x.date && daysTo(x.date) <= 3).sort((a, b) => a.date.localeCompare(b.date));
  imp.slice(0, 2).forEach(x => msgs.push(daysTo(x.date) < 0 ? `C'è una cosa rimasta indietro: ${x.text}. Nessun problema, facciamola oggi con calma.` : `Da non dimenticare ${whenTxt(daysTo(x.date))}: ${x.text}.`));
  // umore
  const moods = [1, 2, 3, 4, 5, 6, 7].map(i => S.mood[dk(addDays(today(), -i))]).filter(Boolean);
  const y = S.mood[dk(addDays(today(), -1))];
  if (moods.filter(m => m <= 2).length >= 3) msgs.push(`Ultimamente le giornate sono state pesanti. Non devi portare tutto da sola: parlane con qualcuno di cui ti fidi, oggi.`);
  else if (y && y <= 2) msgs.push(`Ieri era una giornata difficile. Oggi vai piano con te stessa.`);
  else if (y >= 4) msgs.push(`Ieri stavi bene: ricordati cosa ti ha fatto stare così.`);
  // gesti
  const g = c.checks[k] || {}, doneG = c.gestures.filter((_, i) => g[i]).length;
  if (h >= 18 && doneG === 0) msgs.push(`Oggi non hai ancora fatto niente solo per te. Anche una cosa piccola vale.`);
  if (doneG >= 4) msgs.push(`Oggi ti sei trattata bene. Brava.`);
  return msgs;
}

// ---------- carta in cima a Oggi ----------
A.dayTop.push((key, evs) => {
  if (key !== dk(today())) return '';
  const m = careMessages(evs);
  const h = new Date().getHours();
  return `<div class="card carecard withscene">${I.scene(h < 5 || h >= 21 ? 'cagnolino' : todayScene(), 78, 'sc-right')}<div class="cfrom">${hi('heart', 16)} Per te, ${esc(C().name)}</div>
    ${m.slice(0, 3).map(x => `<p>${esc(x)}</p>`).join('')}
    <button class="clink" data-c="open">Apri "Per te" ›</button></div>`;
});

// ---------- viste ----------
function shell(title, body, back) {
  const tabs = [['home', 'Per te', 'heart'], ['visite', 'Visite', 'calendar'], ['importanti', 'Importanti', 'star'], ['cose', 'Cose belle', 'sparkle']];
  return `<div class="care"><div class="cnav">${tabs.map(([k, l, i]) => `<button data-c="nav" data-s="${k}" class="${sub === k || (k === 'visite' && sub === 'visita') ? 'on' : ''}">${I.ic(i, 19)}<span>${l}</span></button>`).join('')}</div>
    <div class="chead">${back ? `<button class="cback" data-c="nav" data-s="${back}">‹</button>` : ''}<h1>${title}</h1></div>${body}</div>`;
}
function vHome() {
  const c = C(), k = dk(today()), g = c.checks[k] || {};
  const msgs = careMessages([]);
  const up = c.visits.filter(v => !v.done && daysTo(v.date) >= 0).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).slice(0, 3);
  const imp = c.important.filter(x => !x.done).sort((a, b) => (a.date || '9').localeCompare(b.date || '9')).slice(0, 4);
  const doneN = c.gestures.filter((_, i) => g[i]).length;
  const body = `<div class="card carecard big withscene">${I.scene(new Date().getHours() < 5 || new Date().getHours() >= 21 ? 'cagnolino' : todayScene(), 104, 'sc-right')}${I.sprigDeco(60)}<div class="hand">Ciao ${esc(c.name)},</div>${msgs.map(x => `<p>${esc(x)}</p>`).join('')}<div class="sign">— con affetto, il tuo journal</div></div>
    <div class="card"><h2>${hi('leaf')} Prenditi cura di te oggi</h2><div class="muted">${doneN} su ${c.gestures.length}</div>
      <ul class="gest">${c.gestures.map((t, i) => `<li class="${g[i] ? 'on' : ''}"><button data-c="gest" data-i="${i}" aria-label="${esc(t)}">${g[i] ? I.ic('heart', 16) : ''}</button><span>${esc(t)}</span></li>`).join('')}</ul>
      <details class="cedit"><summary>Modifica i gesti</summary><textarea id="gestT" rows="6">${esc(c.gestures.join('\n'))}</textarea><button class="btn" data-c="savegest">Salva</button></details></div>
    <div class="card"><div class="crow"><h2>${hi('calendar')} Prossime visite</h2><button class="btn ghost sm" data-c="newvisit">+ Visita</button></div>
      ${up.length ? up.map(visitRow).join('') : `<div class="emptysc">${I.scene('finestra', 90)}<p class="muted">Nessuna visita in programma. Quando prenoti, segnala qui: te la ricordo io.</p></div>`}</div>
    <div class="card"><div class="crow"><h2>${hi('star')} Cose importanti</h2><button class="btn ghost sm" data-c="nav" data-s="importanti">Tutte</button></div>
      ${imp.length ? `<ul class="entries">${imp.map(impRow).join('')}</ul>` : '<p class="muted">Niente in sospeso.</p>'}</div>
    <button class="btn ghost" data-act="goprint" style="margin-bottom:12px">${I.ic('printer', 16)} Stampa le pagine per il raccoglitore</button>
    <div class="card"><h2>${hi('pen')} Come ti chiami qui?</h2><div class="add"><input id="cname" value="${esc(c.name)}"><button data-c="savename">✓</button></div><p class="muted">Il nome con cui l'app ti saluta.</p></div>`;
  return shell('Per te', body);
}
function visitRow(v) {
  const d = daysTo(v.date);
  return `<button class="vrow ${d <= 1 && d >= 0 ? 'soon' : ''}" data-c="openvisit" data-id="${v.id}"><span class="vdate"><b>${fromDk(v.date).getDate()}</b>${fmt(fromDk(v.date), { month: 'short' })}</span>
    <span class="vtxt"><b>${esc(v.title)}</b><span class="muted">${v.time ? esc(v.time) + ' · ' : ''}${v.place ? esc(v.place) + ' · ' : ''}${v.done ? 'fatta' : whenTxt(d)}${v.gcal ? ' · in calendario' : ''}</span></span></button>`;
}
function impRow(x) {
  const d = x.date ? daysTo(x.date) : null;
  return `<li class="entry ${x.done ? 'done' : ''}"><button class="bullet" data-c="impdone" data-id="${x.id}">${x.done ? '×' : '•'}</button>
    <div class="txt">${x.prio ? '<span class="prio">★</span>' : ''}${esc(x.text)}${d != null ? ` <span class="muted">· ${d < 0 && !x.done ? '<b style="color:#a8402a">scaduta</b>' : whenTxt(d)}</span>` : ''}</div>
    <button class="more" data-c="impdel" data-id="${x.id}">×</button></li>`;
}
function vVisite() {
  const c = C();
  const up = c.visits.filter(v => !v.done).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const past = c.visits.filter(v => v.done).sort((a, b) => b.date.localeCompare(a.date));
  const body = `<button class="btn" data-c="newvisit" style="margin-bottom:12px">+ Nuova visita o esame</button>
    <div class="card"><h2>${hi('calendar')} In programma</h2>${up.length ? up.map(visitRow).join('') : `<div class="emptysc">${I.scene('ombrello', 90)}<p class="muted">Nessuna visita in programma.</p></div>`}</div>
    <div class="card"><h2>${hi('book')} Storico</h2>${past.length ? past.map(visitRow).join('') : '<p class="muted">Qui restano le visite fatte, con le tue note.</p>'}</div>
    <p class="muted">Le informazioni sulla salute restano solo su questo telefono. In Google Calendar va solo il titolo che scegli tu.</p>`;
  return shell('Visite mediche', body);
}
function vVisita() {
  const isNew = !subArg;
  const v = isNew ? { title: '', type: 'Medico di base', date: dk(addDays(today(), 7)), time: '', place: '', bring: '', notes: '', repeat: '', after: '' } : C().visits.find(x => x.id === subArg);
  if (!v) { sub = 'visite'; return vVisite(); }
  const body = `<form id="visitF" class="card cform" data-id="${isNew ? '' : v.id}">
    <label>Tipo<select name="type">${VTYPES.map(t => `<option ${t === v.type ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
    <label>Titolo<input name="title" value="${esc(v.title)}" placeholder="es. Visita dal dentista"></label>
    ${(A.state().vita || {}).persone ? `<label>Per chi<select name="per">${A.state().vita.persone.map(p => `<option value="${p.id}" ${(v.per || 'io') === p.id ? 'selected' : ''}>${esc(p.nome)}</option>`).join('')}</select></label>` : ''}
    <div class="two"><label>Data<input type="date" name="date" value="${v.date}" required></label><label>Ora<input type="time" name="time" value="${esc(v.time)}"></label></div>
    <label>Dove<input name="place" value="${esc(v.place)}" placeholder="studio, indirizzo, ospedale…"></label>
    <label>Cosa portare<input name="bring" value="${esc(v.bring)}" placeholder="tessera sanitaria, impegnativa, esami precedenti…"></label>
    <label>Note / domande da fare<textarea name="notes" rows="2">${esc(v.notes)}</textarea></label>
    <label>Controllo periodico<select name="repeat"><option value="">Una volta</option>${[[3, 'ogni 3 mesi'], [6, 'ogni 6 mesi'], [12, 'ogni anno'], [24, 'ogni 2 anni']].map(([m, l]) => `<option value="${m}" ${+v.repeat === m ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    ${!isNew ? `<label>Com'è andata<textarea name="after" rows="2" placeholder="esito, cosa ti hanno detto, prossimi passi">${esc(v.after || '')}</textarea></label>` : ''}
    <label class="chk"><input type="checkbox" name="gcal" ${isNew && !A.isDemo() ? 'checked' : ''}> Aggiungi a Google Calendar con promemoria (il giorno prima e 2 ore prima)</label>
    <div class="row"><button class="btn" type="submit">Salva</button>
    ${!isNew ? `<button type="button" class="btn ghost" data-c="vdone" data-id="${v.id}">${v.done ? 'Segna da fare' : 'Fatta ✓'}</button><button type="button" class="btn ghost" data-c="vdel" data-id="${v.id}" style="color:#a8402a">Elimina</button>` : ''}</div>
    ${v.gcal ? '<p class="muted">Già presente nel tuo Google Calendar.</p>' : ''}</form>`;
  return shell(isNew ? 'Nuova visita' : esc(v.title), body, 'visite');
}
function vImportanti() {
  const c = C(), open = c.important.filter(x => !x.done).sort((a, b) => (a.date || '9').localeCompare(b.date || '9')), done = c.important.filter(x => x.done).slice(-15).reverse();
  const body = `<form id="impF" class="card cform"><label>Cosa non devo dimenticare?<input name="text" required placeholder="es. Rinnovare la carta d'identità"></label>
    <div class="two"><label>Entro il<input type="date" name="date"></label><label class="chk" style="align-self:end"><input type="checkbox" name="prio"> ★ Molto importante</label></div>
    <label class="chk"><input type="checkbox" name="gcal"> Mettilo anche in Google Calendar</label>
    <button class="btn" type="submit">Aggiungi</button></form>
    <div class="card"><h2>${hi('star')} Da fare</h2>${open.length ? `<ul class="entries">${open.map(impRow).join('')}</ul>` : `<div class="emptysc">${I.scene('tazza', 90)}<p class="muted">Tutto fatto. Respira, e prenditi un tè.</p></div>`}</div>
    ${done.length ? `<div class="card"><h2>${hi('heart')} Fatte</h2><ul class="entries">${done.map(impRow).join('')}</ul></div>` : ''}`;
  return shell('Cose importanti', body);
}
function vCose() {
  const c = C();
  const items = c.jar.slice().reverse();
  const body = `<div class="card carecard withscene">${I.scene('cestino', 84, 'sc-right')}<p>Ogni giorno, una cosa bella. Anche piccola: un caffè buono, una risata, un abbraccio. Quando la giornata è storta, apri il barattolo.</p></div>
    <form id="jarF" class="add" style="margin-bottom:12px"><input name="text" placeholder="Oggi è stato bello quando…" required><button type="submit">+</button></form>
    <button class="btn ghost" data-c="randjar" style="margin-bottom:12px">${I.ic('sparkle', 16)} Pesca un ricordo bello</button>
    <div id="jarPick"></div>
    <div class="jar">${items.map((j, i) => `<div class="note n${i % 4}"><small>${fmt(fromDk(j.date), { day: 'numeric', month: 'short', year: '2-digit' })}</small>${esc(j.text)}<button data-c="jardel" data-id="${j.id}">×</button></div>`).join('') || `<div class="emptysc" style="grid-column:1/-1">${I.scene('lettera', 90)}<p class="muted">Il barattolo è vuoto, per ora.</p></div>`}</div>`;
  return shell('Il barattolo delle cose belle', body);
}
A.views.care = () => ({ home: vHome, visite: vVisite, visita: vVisita, importanti: vImportanti, cose: vCose }[sub] || vHome)();

// ---------- Google Calendar ----------
async function toGcal(o) {
  const body = { summary: o.title, description: o.desc || '', reminders: { useDefault: false, overrides: [{ method: 'popup', minutes: 24 * 60 }, { method: 'popup', minutes: o.time ? 120 : 9 * 60 }] } };
  if (o.place) body.location = o.place;
  if (o.time) {
    const [y, m, d] = o.date.split('-').map(Number), [hh, mm] = o.time.split(':').map(Number);
    const s = new Date(y, m - 1, d, hh, mm), e = new Date(+s + 3600e3);
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Rome';
    const iso = x => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}T${String(x.getHours()).padStart(2, '0')}:${String(x.getMinutes()).padStart(2, '0')}:00`;
    body.start = { dateTime: iso(s), timeZone: tz }; body.end = { dateTime: iso(e), timeZone: tz };
  } else { body.start = { date: o.date }; body.end = { date: dk(addDays(fromDk(o.date), 1)) }; }
  try { const r = await A.gcalInsert(body); return r.id; }
  catch (e) { A.flash(e.message === 'demo' ? 'Collega Google Calendar per aggiungerlo al calendario.' : e.message === 'auth' ? 'Serve accedere a Google (⟳) per scrivere nel calendario.' : 'Non sono riuscita ad aggiungerlo al calendario.'); return ''; }
}

// ---------- eventi ----------
document.addEventListener('click', async e => {
  const el = e.target.closest('[data-c]'); if (!el) return;
  const c = C(), ds = el.dataset;
  switch (ds.c) {
    case 'open': return go('home');
    case 'nav': return go(ds.s);
    case 'newvisit': return go('visita', null);
    case 'openvisit': return go('visita', ds.id);
    case 'gest': { const k = dk(today()); const g = c.checks[k] = c.checks[k] || {}; g[ds.i] = !g[ds.i]; save(); return A.render(); }
    case 'savegest': { const t = $('#gestT').value.split('\n').map(x => x.trim()).filter(Boolean); if (t.length) c.gestures = t; save(); A.flash('Gesti salvati.'); return A.render(); }
    case 'savename': { const v = $('#cname').value.trim(); if (v) c.name = v; save(); return A.render(); }
    case 'impdone': { const x = c.important.find(i => i.id === ds.id); x.done = !x.done; save(); if (x.done) A.flash('Fatto. Un pensiero in meno ♡'); return A.render(); }
    case 'impdel': c.important = c.important.filter(i => i.id !== ds.id); save(); return A.render();
    case 'vdone': {
      const v = c.visits.find(i => i.id === ds.id); v.done = !v.done;
      if (v.done && v.repeat && !c.visits.some(x => x.from === v.id)) {
        const nx = addMonths(fromDk(v.date), +v.repeat); nx.setDate(Math.min(fromDk(v.date).getDate(), new Date(nx.getFullYear(), nx.getMonth() + 1, 0).getDate()));
        c.important.push({ id: uid(), text: `Prenotare ${lc(v.title)}`, date: dk(addDays(nx, -30)), prio: true, from: v.id });
        A.flash('Fatta! Ti ricorderò di prenotare la prossima.');
      }
      save(); return A.render();
    }
    case 'vdel': { if (!(await A.askYes('Eliminare questa visita?'))) return; c.visits = c.visits.filter(i => i.id !== ds.id); save(); return go('visite'); }
    case 'randjar': {
      if (!c.jar.length) return A.flash('Il barattolo è ancora vuoto.');
      const j = c.jar[Math.floor(Math.random() * c.jar.length)];
      $('#jarPick').innerHTML = `<div class="card carecard"><div class="cfrom">${fmt(fromDk(j.date), { day: 'numeric', month: 'long', year: 'numeric' })}</div><p class="hand" style="font-size:24px">${esc(j.text)}</p></div>`;
      return;
    }
    case 'jardel': c.jar = c.jar.filter(i => i.id !== ds.id); save(); return A.render();
  }
});
document.addEventListener('submit', async e => {
  const f = e.target; if (!['visitF', 'impF', 'jarF'].includes(f.id)) return;
  e.preventDefault();
  const c = C(), fd = new FormData(f);
  if (f.id === 'visitF') {
    let v = f.dataset.id ? c.visits.find(x => x.id === f.dataset.id) : null;
    if (!v) { v = { id: uid(), done: false }; c.visits.push(v); }
    ['type', 'per', 'date', 'time', 'place', 'bring', 'notes', 'repeat', 'after'].forEach(k => { if (fd.has(k)) v[k] = (fd.get(k) || '').toString().trim(); });
    v.title = (fd.get('title') || '').toString().trim() || v.type;
    save();
    if (fd.get('gcal') && !v.gcal) {
      const id = await toGcal({ title: v.title, date: v.date, time: v.time, place: v.place, desc: v.bring ? 'Da portare: ' + v.bring : '' });
      if (id) { v.gcal = id; save(); A.flash('Salvata e aggiunta al calendario, con i promemoria ♡'); }
    } else A.flash('Visita salvata ♡');
    return go('visite');
  }
  if (f.id === 'impF') {
    const x = { id: uid(), text: fd.get('text').trim(), date: fd.get('date') || '', prio: !!fd.get('prio'), done: false };
    c.important.push(x); save();
    if (fd.get('gcal')) {
      if (!x.date) A.flash('Per il calendario serve una data.');
      else { const id = await toGcal({ title: '★ ' + x.text, date: x.date }); if (id) { x.gcal = id; save(); A.flash('Aggiunto anche al calendario.'); } }
    }
    return A.render();
  }
  if (f.id === 'jarF') { c.jar.push({ id: uid(), date: dk(today()), text: fd.get('text').trim() }); save(); A.flash('Messo nel barattolo ♡'); return A.render(); }
});
})();

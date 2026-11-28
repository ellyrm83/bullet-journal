/* Beauty Planner — modulo VISO (v1.0) dentro il Bullet Journal.
   Architettura modulare: ogni sezione beauty (Viso, Corpo, Capelli…) è un "modulo"
   con routine, categorie e passaggi propri. In questa versione è attivo solo Viso. */
(() => {
'use strict';
const A = window.BUJO;
const { esc, uid, dk, fromDk, addDays, addMonths, today, fmt, sameDay, startOfWeek } = A;
const $ = s => document.querySelector(s);
const I = window.ICONS;
const mi = (name, size = 18) => I.ic(name, size, 'mi');
const CAM = () => `<div class="ph" id="phPrev">${I.ic('camera', 28)}</div>`;
const pad = n => String(n).padStart(2, '0');
const wdOf = d => (d.getDay() + 6) % 7;                 // 0 = lunedì
const WDS = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'];
const ALLW = [0, 1, 2, 3, 4, 5, 6];

// ---------- moduli ----------
const MODULES = {
  viso: {
    name: 'Viso',
    moments: [['mattina', 'Mattina', 'sun'], ['pomeriggio', 'Pomeriggio', 'sunset'], ['sera', 'Sera', 'moon']],
    categories: ['Detergenti', 'Tonici', 'Sieri', 'Vitamina C', 'Acidi ed esfolianti', 'Retinoidi e altri attivi', 'Creme viso', 'Contorno occhi', 'Protezione solare', 'Maschere', 'Trattamenti specifici', 'Dispositivi beauty'],
    deviceTypes: ['LED Mask', 'Microcorrente', 'EMS', 'Radiofrequenza', 'Ultrasuoni', 'Massaggiatore viso', 'Gua sha', 'Roller', 'Altro'],
    defaults: {
      mattina: [['Detersione'], ['Tonico'], ['Sieri'], ['Trattamenti'], ['Dispositivi beauty', []], ['Contorno occhi'], ['Crema'], ['Protezione solare']],
      pomeriggio: [['Idratazione', []], ['Ritocchi', []], ['Protezione solare'], ['Massaggi', []], ['Trattamenti programmati', []]],
      sera: [['Struccaggio'], ['Detersione'], ['Trattamenti specifici', []], ['Sieri'], ['Contorno occhi'], ['Crema notte'], ['Maschere', []]]
    },
    skin: [['idratazione', 'Idratazione'], ['luminosita', 'Luminosità'], ['elasticita', 'Elasticità percepita'], ['uniformita', 'Uniformità'], ['secchezza', 'Secchezza'], ['rossore', 'Rossore'], ['sensibilita', 'Sensibilità'], ['imperfezioni', 'Imperfezioni'], ['comfort', 'Comfort generale']]
  }
  // corpo: {...}, capelli: {...} — moduli futuri
};
const M = MODULES.viso;
const MOM = Object.fromEntries(M.moments.map(m => [m[0], m]));

// ---------- dati ----------
function newModuleData(mod) {
  const routines = {};
  for (const [k, steps] of Object.entries(mod.defaults))
    routines[k] = steps.map(([label, days]) => ({ id: uid(), label, productId: '', qty: '', minutes: '', desc: '', days: days || ALLW.slice() }));
  return { routines, log: {}, skin: {} };
}
function B() {
  const S = A.state();
  if (!S.beauty) S.beauty = {};
  const b = S.beauty;
  b.products = b.products || [];
  b.devices = b.devices || [];
  b.treatments = b.treatments || [];
  b.reviews = b.reviews || {};          // productId → [{date, eff, comfort, ease, value, notes}]
  b.rules = b.rules || [];              // [{id, a, b, msg}]
  b.modules = b.modules || {};
  if (!b.modules.viso) b.modules.viso = newModuleData(M);
  b.guided = b.guided || null;
  b.since = b.since || dk(today());   // i giorni prima dell'inizio non contano come "non eseguiti"
  b.notify = b.notify || {};
  return b;
}
const V = () => B().modules.viso;
const save = () => A.save();

// ---------- navigazione interna ----------
let sub = 'oggi', subArg = null, bday = today(), calMonth = new Date(today().getFullYear(), today().getMonth(), 1), statRange = 30, prodFilter = { q: '', cat: '' };
A.sub = () => (sub + ':' + (subArg || '') + ':' + dk(bday));
function go(s, arg = null) { sub = s; subArg = arg; A.setView('beauty'); }
const SUBNAV = [['oggi', 'Oggi', 'today'], ['calendario', 'Calendario', 'calendar'], ['prodotti', 'Prodotti', 'bottle'], ['progressi', 'Progressi', 'chart'], ['altro', 'Altro', 'sparkle']];

// ---------- utilità ----------
const prodById = id => B().products.find(p => p.id === id) || B().devices.find(d => d.id === id);
const stepItem = s => s.productId ? prodById(s.productId) : null;
const stepsFor = (date, moment) => V().routines[moment].filter(s => s.days.includes(wdOf(date)));
const dayLog = key => { const l = V().log; return l[key] || (l[key] = { done: {}, skip: {} }); };
function dayProgress(date) {
  const key = dk(date), log = V().log[key] || { done: {} };
  let tot = 0, done = 0; const per = {};
  for (const [m] of M.moments) {
    const st = stepsFor(date, m), d = st.filter(s => log.done[s.id]).length;
    per[m] = { tot: st.length, done: d }; tot += st.length; done += d;
  }
  return { tot, done, pct: tot ? Math.round(done / tot * 100) : 0, per };
}
const treatmentsOn = key => B().treatments.filter(t => t.date === key).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
function expiryInfo(p) {
  let exp = p.expiry ? fromDk(p.expiry) : null;
  if (p.opened && p.pao) { const e2 = addMonths(fromDk(p.opened), +p.pao); e2.setDate(fromDk(p.opened).getDate()); if (!exp || e2 < exp) exp = e2; }
  if (!exp) return null;
  const days = Math.round((exp - today()) / 864e5);
  return { exp, days };
}
function latestReview(id) { const r = B().reviews[id]; return r && r.length ? r[r.length - 1] : null; }
function reviewScore(r) { const v = [r.eff, r.comfort, r.ease, r.value].filter(x => x > 0); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0; }
const stars = (n, max = 5) => '★'.repeat(Math.round(n)) + '<span class="soft">' + '★'.repeat(max - Math.round(n)) + '</span>';
function ring(pct, size = 54) {
  const r = size / 2 - 5, c = 2 * Math.PI * r;
  return `<svg class="ring" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="#E8CFCB" stroke-width="5"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="#A8B8A5" stroke-width="5" stroke-linecap="round" stroke-dasharray="${c * pct / 100} ${c}" transform="rotate(-90 ${size / 2} ${size / 2})"/>
    <text x="50%" y="54%" text-anchor="middle" dominant-baseline="middle" font-size="${size / 4.2}" fill="#6E6E6E" font-family="Montserrat,sans-serif">${pct}%</text></svg>`;
}
const leaf = `<div class="deco-empty">${I.sprigDeco(64)}${I.flowerDeco(30)}</div>`;
function thumb(p, cls = 'th', label = '') {
  if (p && p.photo) return `<img class="${cls}" src="${p.photo}" alt="">`;
  return `<span class="${cls} artw">${I.artFor(p, label, 44)}</span>`;
}
function resizeImg(file, max = 420) {
  return new Promise((res, rej) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      res(c.toDataURL('image/jpeg', 0.72));
    };
    img.onerror = rej; img.src = url;
  });
}
function shell(title, sub2, body, back) {
  return `<div class="beauty">
    <div class="bnav">${SUBNAV.map(([k, l, icn]) => `<button data-b="nav" data-s="${k}" class="${(k === sub || (k === 'altro' && ['ordine', 'dispositivi', 'pelle', 'pdf', 'regole', 'dispositivo', 'notifiche', 'trattamenti'].includes(sub)) || (k === 'prodotti' && sub === 'prodotto') || (k === 'calendario' && sub === 'giorno')) ? 'on' : ''}">${I.ic(icn, 20)}<span>${l}</span></button>`).join('')}</div>
    <div class="bhead">${back ? `<button class="bback" data-b="nav" data-s="${back}">‹</button>` : ''}<div><h1>${title}</h1>${sub2 ? `<div class="bsub">${sub2}</div>` : ''}</div></div>
    ${body}</div>`;
}

// ---------- OGGI ----------
function vOggi() {
  const d = bday, key = dk(d), p = dayProgress(d), log = dayLog(key);
  const isT = sameDay(d, today());
  const tr = treatmentsOn(key);
  const g = B().guided;
  const resume = g && g.date === key ? `<div class="bnote">Routine ${MOM[g.moment][1].toLowerCase()} interrotta al passo ${g.idx + 1}. <button class="bbtn" data-b="guide" data-m="${g.moment}">Riprendi</button></div>` : '';
  let html = `<div class="bcard sum deco">${I.flowerDeco(38)}<div class="sumtxt"><div class="hand">${isT ? greet() : fmt(d, { weekday: 'long', day: 'numeric', month: 'long' })}</div>
    <div class="bars">${M.moments.map(([m, l, ic]) => `<div class="barrow"><span>${mi(ic)} ${l}</span><div class="bar"><i style="width:${p.per[m].tot ? p.per[m].done / p.per[m].tot * 100 : 0}%"></i></div><b>${p.per[m].done}/${p.per[m].tot}</b></div>`).join('')}</div></div>${ring(p.pct, 74)}</div>
    <div class="bday-nav"><button data-b="dprev">‹</button><button data-b="dtoday">${isT ? 'Oggi' : 'Torna a oggi'}</button><button data-b="dnext">›</button></div>
    ${resume}
    ${tr.length ? `<div class="bcard gold"><h2>${mi('flower')} Trattamenti e appuntamenti</h2>${tr.map(trHTML).join('')}</div>` : ''}
    <div class="quick">
      <button data-b="guide" data-m="${defaultMoment()}">${I.ic('play', 22)}<span>Inizia routine</span></button>
      <button data-b="nav" data-s="prodotti">${I.ic('bottle', 22)}<span>I miei prodotti</span></button>
      <button data-b="nav" data-s="calendario">${I.ic('calendar', 22)}<span>Calendario</span></button>
      <button data-b="nav" data-s="progressi">${I.ic('chart', 22)}<span>Progressi</span></button>
      <button data-b="nav" data-s="trattamenti">${I.ic('flower', 22)}<span>Trattamenti</span></button>
      <button data-b="nav" data-s="pelle">${I.ic('face', 22)}<span>Scheda pelle</span></button>
    </div>`;
  for (const [m, l, ic] of M.moments) {
    const st = stepsFor(d, m), off = V().routines[m].filter(s => !s.days.includes(wdOf(d)));
    html += `<div class="bcard"><div class="mhead"><h2>${mi(ic)} ${l}</h2><span class="muted">${p.per[m].done}/${p.per[m].tot}</span>
      ${st.length ? `<button class="bbtn sm" data-b="guide" data-m="${m}">${I.ic('play', 13)} Guidata</button>` : ''}</div>
      <ul class="steps">${st.map((s, i) => stepHTML(s, i, log)).join('') || '<li class="muted">Nessun passaggio previsto oggi.</li>'}</ul>
      ${off.length ? `<details class="off"><summary>${off.length} passaggi non previsti oggi</summary>${off.map(s => `<div class="offrow"><span>${esc(s.label)}${stepItem(s) ? ' · ' + esc(stepItem(s).name) : ''}</span><button data-b="addonce" data-id="${s.id}" data-m="${m}">+ oggi</button><button data-b="editstep" data-id="${s.id}" data-m="${m}">⋯</button></div>`).join('')}</details>` : ''}
      <button class="addstep" data-b="newstep" data-m="${m}">+ Aggiungi passaggio</button></div>`;
  }
  return shell('Viso', fmt(d, { weekday: 'long', day: 'numeric', month: 'long' }), html);
}
function greet() { const h = new Date().getHours(); return (h < 13 ? 'Buongiorno' : h < 18 ? 'Buon pomeriggio' : 'Buonasera') + ', prenditi cura di te'; }
function defaultMoment() { const h = new Date().getHours(); return h < 12 ? 'mattina' : h < 18 ? 'pomeriggio' : 'sera'; }
function stepHTML(s, i, log) {
  const it = stepItem(s), done = log.done[s.id], skip = log.skip[s.id];
  const det = [s.qty && `${esc(s.qty)}`, s.minutes && `${I.ic('clock', 13)} ${esc(s.minutes)} min`].filter(Boolean).join(' · ');
  return `<li class="step ${done ? 'done' : ''} ${skip ? 'skip' : ''}">
    <button class="chk" data-b="check" data-id="${s.id}" aria-label="Completa ${esc(s.label)}">${done ? '✓' : ''}</button>
    <span class="ord">${i + 1}</span>${thumb(it, 'th', s.label)}
    <div class="sinfo" data-b="editstep" data-id="${s.id}" data-m="${momentOf(s.id)}"><b>${esc(s.label)}</b>
      <div class="pname">${it ? esc(it.name) + (it.brand ? ` <span class="muted">${esc(it.brand)}</span>` : '') : '<span class="muted">tocca per scegliere il prodotto</span>'}</div>
      ${det ? `<div class="muted">${det}</div>` : ''}${s.desc ? `<div class="muted">${esc(s.desc)}</div>` : ''}${skip ? '<div class="muted">saltato</div>' : ''}</div></li>`;
}
const momentOf = id => Object.keys(V().routines).find(m => V().routines[m].some(s => s.id === id));
function trHTML(t) {
  return `<div class="tr ${t.done ? 'done' : ''}"><button class="chk" data-b="trdone" data-id="${t.id}">${t.done ? '✓' : ''}</button>
    <div data-b="tredit" data-id="${t.id}" style="flex:1"><b>${t.time ? esc(t.time) + ' · ' : ''}${esc(t.title)}</b><div class="muted">${t.type === 'appuntamento' ? 'Appuntamento estetico' : 'Trattamento'}${t.notes ? ' · ' + esc(t.notes) : ''}</div></div></div>`;
}
function toggleStep(id) {
  const key = dk(bday), log = dayLog(key);
  if (log.done[id]) delete log.done[id];
  else {
    const s = V().routines[momentOf(id)].find(x => x.id === id), it = stepItem(s);
    // lo storico conserva il prodotto realmente usato, anche se poi la routine cambia
    log.done[id] = { label: s.label, product: it ? it.name : '', productId: it ? it.id : '', moment: momentOf(id), t: Date.now() };
    delete log.skip[id];
    if (it && it.kind === 'device') { it.history = it.history || []; it.history.push(key); }
  }
  save();
}

// ---------- editor passaggio ----------
function stepEditor(m, id) {
  const s = id ? V().routines[m].find(x => x.id === id) : { label: '', productId: '', qty: '', minutes: '', desc: '', days: ALLW.slice() };
  const opts = `<option value="">— nessuno —</option><optgroup label="Prodotti">${B().products.map(p => `<option value="${p.id}" ${p.id === s.productId ? 'selected' : ''}>${esc(p.name)}${p.brand ? ' · ' + esc(p.brand) : ''}</option>`).join('')}</optgroup>
    <optgroup label="Dispositivi">${B().devices.map(p => `<option value="${p.id}" ${p.id === s.productId ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</optgroup>`;
  A.sheet(`<form id="stepF" class="bform" data-m="${m}" data-id="${id || ''}"><h3>${id ? 'Modifica passaggio' : 'Nuovo passaggio'} · ${MOM[m][1]}</h3>
    <label>Passaggio<input name="label" value="${esc(s.label)}" required placeholder="es. Siero"></label>
    <label>Prodotto o dispositivo<select name="productId">${opts}</select></label>
    <div class="two"><label>Quantità<input name="qty" value="${esc(s.qty)}" placeholder="es. 2 gocce"></label><label>Tempo (min)<input name="minutes" type="number" min="0" step="0.5" value="${esc(s.minutes)}"></label></div>
    <label>Descrizione<input name="desc" value="${esc(s.desc)}" placeholder="es. picchiettare fino ad assorbimento"></label>
    <div class="lbl">Giorni</div><div class="days">${WDS.map((w, i) => `<label class="dchip"><input type="checkbox" name="d${i}" ${s.days.includes(i) ? 'checked' : ''}><span>${w}</span></label>`).join('')}</div>
    <div class="row"><button class="bbtn" type="submit">Salva</button><button type="button" class="bbtn ghost" data-b="close">Annulla</button>
    ${id ? `<button type="button" class="bbtn danger" data-b="delstep" data-id="${id}" data-m="${m}">Elimina</button>` : ''}</div>
    ${!B().products.length ? '<p class="muted">Aggiungi i tuoi prodotti in "Prodotti" per poterli scegliere qui.</p>' : ''}</form>`);
}

// ---------- ROUTINE GUIDATA ----------
function vGuida() {
  const g = B().guided; if (!g) { sub = 'oggi'; return vOggi(); }
  const date = fromDk(g.date), steps = stepsFor(date, g.moment), log = dayLog(g.date);
  if (!steps.length) { B().guided = null; save(); sub = 'oggi'; return vOggi(); }
  const s = steps[Math.min(g.idx, steps.length - 1)], it = stepItem(s);
  const doneN = steps.filter(x => log.done[x.id]).length;
  const body = `<div class="gprog">${steps.map((x, i) => `<i class="${log.done[x.id] ? 'ok' : log.skip[x.id] ? 'sk' : ''} ${i === g.idx ? 'cur' : ''}"></i>`).join('')}</div>
    <div class="bcard guide">
      <div class="gnum">Passo ${g.idx + 1} di ${steps.length}</div>
      ${it && it.photo ? `<img class="gimg" src="${it.photo}" alt="">` : `<div class="gimg ph">${I.artFor(it, s.label, 120)}</div>`}
      <h2>${esc(s.label)}</h2>
      <div class="gprod">${it ? esc(it.name) + (it.brand ? ' · ' + esc(it.brand) : '') : 'Nessun prodotto associato'}</div>
      ${s.qty ? `<p><b>Quantità:</b> ${esc(s.qty)}</p>` : ''}
      ${s.desc ? `<p>${esc(s.desc)}</p>` : ''}
      ${it && it.usage ? `<p class="muted">${esc(it.usage)}</p>` : ''}
      ${it && it.kind === 'device' && it.warnings ? `<p class="warn">${I.ic('warn', 15)} ${esc(it.warnings)}</p>` : ''}
      ${s.minutes ? `<button class="bbtn ghost" data-b="timer" data-min="${esc(s.minutes)}" id="timerBtn">${I.ic('clock', 16)} Avvia timer ${esc(s.minutes)} min</button>` : ''}
      ${log.done[s.id] ? '<p class="okmsg">✓ Fatto</p>' : ''}
    </div>
    <div class="gbtns"><button class="bbtn ghost" data-b="gback" ${g.idx === 0 ? 'disabled' : ''}>‹ Indietro</button>
      <button class="bbtn ghost" data-b="gskip">Salta</button>
      <button class="bbtn" data-b="gnext">${g.idx === steps.length - 1 ? 'Fatto ✓' : 'Usato · Avanti ›'}</button></div>
    <div class="gbtns"><button class="bbtn ghost" data-b="gpause">Interrompi (riprendi dopo)</button><button class="bbtn sage" data-b="gfinish">Completa routine (${doneN}/${steps.length})</button></div>`;
  return shell(`Routine ${MOM[g.moment][1].toLowerCase()}`, fmt(date, { weekday: 'long', day: 'numeric', month: 'long' }), body);
}
function startGuide(m) {
  const key = dk(bday), g = B().guided;
  if (g && g.date === key && g.moment === m) { /* riprende */ }
  else {
    const steps = stepsFor(bday, m), log = dayLog(key);
    let idx = steps.findIndex(s => !log.done[s.id]); if (idx < 0) idx = 0;
    B().guided = { date: key, moment: m, idx };
  }
  save(); go('guida');
}
let timerInt = null;
function runTimer(btn, min) {
  clearInterval(timerInt);
  let left = Math.round(min * 60);
  const tick = () => {
    const b = document.getElementById('timerBtn'); if (!b) return clearInterval(timerInt);
    b.innerHTML = left > 0 ? `${I.ic('clock', 16)} ${Math.floor(left / 60)}:${pad(left % 60)}` : '✓ Tempo finito';
    if (left <= 0) { clearInterval(timerInt); try { navigator.vibrate && navigator.vibrate(300); } catch {} }
    left--;
  };
  tick(); timerInt = setInterval(tick, 1000);
}

// ---------- CALENDARIO ----------
function dayColor(d) {
  const key = dk(d), p = dayProgress(d);
  if (d > today() || key < B().since) return '';
  if (!p.tot) return '';
  if (p.done === p.tot) return 'c-ok';
  if (p.done > 0) return 'c-part';
  return 'c-none';
}
function vCalendario() {
  const s = calMonth, first = (s.getDay() + 6) % 7, n = new Date(s.getFullYear(), s.getMonth() + 1, 0).getDate();
  let cells = WDS.map(w => `<div class="cwd">${w[0]}</div>`).join('');
  for (let i = 0; i < first; i++) cells += '<div></div>';
  for (let i = 1; i <= n; i++) {
    const d = new Date(s.getFullYear(), s.getMonth(), i), key = dk(d), tr = treatmentsOn(key);
    cells += `<button class="cday ${dayColor(d)} ${sameDay(d, today()) ? 'ctoday' : ''}" data-b="openday" data-day="${key}"><span>${i}</span>${tr.length ? '<i class="tdot"></i>' : ''}</button>`;
  }
  const upcoming = B().treatments.filter(t => t.date >= dk(today())).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).slice(0, 6);
  const body = `<div class="bday-nav"><button data-b="mprev">‹</button><button data-b="mtoday">${fmt(s, { month: 'long', year: 'numeric' })}</button><button data-b="mnext">›</button></div>
    <div class="bcard"><div class="cal">${cells}</div>
    <div class="legend"><span><i class="c-ok"></i>Completata</span><span><i class="c-part"></i>Parziale</span><span><i class="c-none"></i>Non eseguita</span><span><i class="tdot"></i>Trattamento</span></div></div>
    <div class="bcard"><div class="mhead"><h2>${mi('flower')} In programma</h2><button class="bbtn sm" data-b="newtr">+ Programma</button></div>
    ${upcoming.length ? upcoming.map(t => `<div class="tr"><div data-b="tredit" data-id="${t.id}" style="flex:1"><b>${fmt(fromDk(t.date), { day: 'numeric', month: 'short' })}${t.time ? ' · ' + esc(t.time) : ''} — ${esc(t.title)}</b><div class="muted">${t.type === 'appuntamento' ? 'Appuntamento estetico' : 'Trattamento'}</div></div></div>`).join('') : '<p class="muted">Nessun trattamento programmato.</p>'}</div>`;
  return shell('Calendario beauty', '', body);
}
function vGiorno() {
  const d = fromDk(subArg), key = subArg, log = V().log[key] || { done: {}, skip: {} }, p = dayProgress(d), sk = V().skin[key];
  const done = Object.values(log.done);
  const body = `<div class="bcard sum"><div class="sumtxt"><div class="bars">${M.moments.map(([m, l, ic]) => `<div class="barrow"><span>${mi(ic)} ${l}</span><div class="bar"><i style="width:${p.per[m].tot ? p.per[m].done / p.per[m].tot * 100 : 0}%"></i></div><b>${p.per[m].done}/${p.per[m].tot}</b></div>`).join('')}</div></div>${ring(p.pct, 64)}</div>
    <div class="row"><button class="bbtn" data-b="gotoday" data-day="${key}">Apri la checklist del giorno</button><button class="bbtn ghost" data-b="newtr" data-day="${key}">+ Trattamento</button></div>
    <div class="bcard gold"><h2>Trattamenti e appuntamenti</h2>${treatmentsOn(key).map(trHTML).join('') || '<p class="muted">Nessuno.</p>'}</div>
    <div class="bcard"><h2>Storico: prodotti usati</h2>${done.length ? `<ul class="hist">${done.map(x => `<li>${MOM[x.moment] ? mi(MOM[x.moment][2], 15) : ''} <b>${esc(x.label)}</b>${x.product ? ' — ' + esc(x.product) : ''}</li>`).join('')}</ul>` : '<p class="muted">Nessun passaggio registrato.</p>'}</div>
    <div class="bcard"><h2>Pelle</h2>${sk ? `<p>${M.skin.filter(([k]) => sk.p && sk.p[k]).map(([k, l]) => `${l}: <b>${sk.p[k]}</b>`).join(' · ')}</p>${sk.notes ? `<p>${esc(sk.notes)}</p>` : ''}` : '<p class="muted">Nessuna osservazione.</p>'}
    <button class="bbtn ghost" data-b="skinday" data-day="${key}">Compila scheda pelle</button></div>`;
  return shell(fmt(d, { weekday: 'long', day: 'numeric' }), fmt(d, { month: 'long', year: 'numeric' }), body, 'calendario');
}
function trEditor(id, day) {
  const t = id ? B().treatments.find(x => x.id === id) : { date: day || dk(bday), time: '', title: '', type: 'trattamento', notes: '' };
  A.sheet(`<form id="trF" class="bform" data-id="${id || ''}"><h3>${id ? 'Modifica' : 'Programma'} trattamento</h3>
    <label>Titolo<input name="title" value="${esc(t.title)}" required placeholder="es. Maschera all'argilla, Pulizia del viso"></label>
    <label>Tipo<select name="type"><option value="trattamento" ${t.type === 'trattamento' ? 'selected' : ''}>Trattamento a casa</option><option value="appuntamento" ${t.type === 'appuntamento' ? 'selected' : ''}>Appuntamento estetico</option></select></label>
    <div class="two"><label>Data<input type="date" name="date" value="${t.date}" required></label><label>Ora<input type="time" name="time" value="${esc(t.time)}"></label></div>
    <label>Note<input name="notes" value="${esc(t.notes)}"></label>
    ${!id ? `<label>Ripeti<select name="rep"><option value="0">Una volta</option><option value="7">Ogni settimana (8 volte)</option><option value="14">Ogni 2 settimane (6 volte)</option><option value="30">Ogni mese (6 volte)</option></select></label>` : ''}
    <div class="row"><button class="bbtn" type="submit">Salva</button><button type="button" class="bbtn ghost" data-b="close">Annulla</button>
    ${id ? `<button type="button" class="bbtn danger" data-b="trdel" data-id="${id}">Elimina</button>` : ''}</div></form>`);
}

// ---------- PRODOTTI ----------
function vProdotti() {
  const q = prodFilter.q.toLowerCase(), cat = prodFilter.cat;
  let list = B().products.filter(p => (!cat || (cat === '★' ? p.fav : p.cat === cat)) && (!q || [p.name, p.brand, p.actives, p.ingredients].join(' ').toLowerCase().includes(q)));
  list.sort((a, b) => (b.fav - a.fav) || a.name.localeCompare(b.name));
  const body = `<div class="search"><input id="pq" placeholder="Cerca prodotto, marca, attivo…" value="${esc(prodFilter.q)}"><button class="bbtn" data-b="newprod">+ Nuovo</button></div>
    <div class="chips"><button data-b="pcat" data-c="" class="${!cat ? 'on' : ''}">Tutti</button><button data-b="pcat" data-c="★" class="${cat === '★' ? 'on' : ''}">★ Preferiti</button>${M.categories.map(c => `<button data-b="pcat" data-c="${esc(c)}" class="${cat === c ? 'on' : ''}">${esc(c)}</button>`).join('')}</div>
    ${list.length ? `<div class="plist">${list.map(prodRow).join('')}</div>` : `<div class="bcard empty">${leaf}<p>${B().products.length ? 'Nessun prodotto con questo filtro.' : 'Il tuo archivio è vuoto. Aggiungi il primo prodotto: comparirà nelle routine.'}</p></div>`}`;
  return shell('I miei prodotti', `${B().products.length} prodotti`, body);
}
function prodRow(p) {
  const ex = expiryInfo(p), r = latestReview(p.id);
  const used = Object.entries(V().routines).filter(([, st]) => st.some(s => s.productId === p.id)).map(([m]) => MOM[m][1]);
  const badges = [ex && ex.days < 0 ? '<span class="badge red">scaduto</span>' : ex && ex.days <= 30 ? `<span class="badge">scade tra ${ex.days} g</span>` : '',
    p.qty !== '' && p.qty != null && +p.qty <= 20 ? `<span class="badge">sta finendo</span>` : ''].join('');
  return `<button class="prow" data-b="openprod" data-id="${p.id}">${thumb(p)}<div><b>${p.fav ? '♥ ' : ''}${esc(p.name)}</b><div class="muted">${esc(p.brand || '')}${p.brand ? ' · ' : ''}${esc(p.cat || '')}</div>
    <div class="muted">${used.length ? 'In: ' + used.join(', ') : 'Non in routine'}${r ? ' · ' + stars(reviewScore(r)) : ''}</div>${badges}</div></button>`;
}
const PFIELDS = [
  ['name', 'Nome commerciale', 'text', true], ['brand', 'Marca'], ['cat', 'Categoria', 'cat'], ['desc', 'Descrizione', 'area'],
  ['ingredients', 'Ingredienti (INCI)', 'area'], ['actives', 'Principi attivi', 'text'], ['usage', "Modalità d'uso", 'area'], ['freq', 'Frequenza', 'text'],
  ['bought', 'Data di acquisto', 'date'], ['opened', 'Data di apertura', 'date'], ['expiry', 'Scadenza', 'date'], ['pao', 'PAO (mesi dall\'apertura)', 'number'],
  ['qty', 'Quantità residua (%)', 'range'], ['notes', 'Note personali', 'area']
];
function vProdotto() {
  const isNew = subArg === 'new' || (subArg || '').startsWith('dup:');
  const src = isNew ? (subArg.startsWith('dup:') ? Object.assign({}, prodById(subArg.slice(4)), { name: prodById(subArg.slice(4)).name + ' (copia)' }) : { cat: prodFilter.cat && prodFilter.cat !== '★' ? prodFilter.cat : '', qty: 100 }) : prodById(subArg);
  if (!src) { sub = 'prodotti'; return vProdotti(); }
  const p = src;
  const inR = m => V().routines[m].some(s => s.productId === p.id) && !isNew;
  const f = PFIELDS.map(([k, l, t = 'text', req]) => {
    const v = p[k] ?? '';
    if (t === 'cat') return `<label>${l}<select name="cat">${M.categories.map(c => `<option ${c === v ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label>`;
    if (t === 'area') return `<label>${l}<textarea name="${k}" rows="2">${esc(v)}</textarea></label>`;
    if (t === 'range') return `<label>${l}: <output id="qo">${v === '' ? 100 : v}</output>%<input type="range" name="qty" min="0" max="100" step="5" value="${v === '' ? 100 : v}" oninput="qo.value=this.value"></label>`;
    return `<label>${l}<input name="${k}" type="${t}" value="${esc(v)}" ${req ? 'required' : ''} ${t === 'number' ? 'min="0"' : ''}></label>`;
  });
  const r = !isNew ? (B().reviews[p.id] || []) : [];
  const last = r[r.length - 1];
  const body = `<form id="prodF" class="bform bcard" data-id="${isNew ? '' : p.id}">
    <div class="photo">${p.photo ? `<img src="${p.photo}" alt="" id="phPrev">` : CAM()}
      <label class="bbtn ghost">Foto<input type="file" accept="image/*" data-b="photo" hidden></label><input type="hidden" name="photo" value="${p.photo || ''}"></div>
    ${f.slice(0, 4).join('')}
    <div class="lbl">Momento di applicazione (associa alle routine)</div>
    <div class="days">${M.moments.map(([m, l]) => `<label class="dchip"><input type="checkbox" name="r_${m}" ${inR(m) ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>
    <details ${isNew ? '' : 'open'}><summary>Dettagli, date e note</summary>${f.slice(4).join('')}</details>
    <label class="inline"><input type="checkbox" name="fav" ${p.fav ? 'checked' : ''}> ♥ Preferito</label>
    <div class="row"><button class="bbtn" type="submit">Salva</button>
    ${!isNew ? `<button type="button" class="bbtn ghost" data-b="dupprod" data-id="${p.id}">Duplica</button><button type="button" class="bbtn danger" data-b="delprod" data-id="${p.id}">Elimina</button>` : ''}</div></form>
    ${!isNew ? `<div class="bcard"><h2>Valutazione</h2>${last ? `<p>Media ${stars(reviewScore(last))} · ${r.length} valutazioni nello storico</p>` : '<p class="muted">Non ancora valutato.</p>'}
      <button class="bbtn ghost" data-b="review" data-id="${p.id}">Valuta ora</button>
      ${r.length ? `<ul class="hist">${r.slice().reverse().map(x => `<li>${fmt(fromDk(x.date), { day: 'numeric', month: 'short', year: '2-digit' })} — efficacia ${x.eff}, comfort ${x.comfort}, applicazione ${x.ease}, qualità/prezzo ${x.value}${x.notes ? ' · ' + esc(x.notes) : ''}</li>`).join('')}</ul>` : ''}</div>` : ''}`;
  return shell(isNew ? 'Nuovo prodotto' : esc(p.name), isNew ? '' : esc(p.brand || ''), body, 'prodotti');
}
function saveProduct(form) {
  const fd = new FormData(form), id = form.dataset.id;
  const b = B();
  let p = id ? b.products.find(x => x.id === id) : null;
  if (!p) { p = { id: uid(), kind: 'product', created: Date.now() }; b.products.push(p); }
  PFIELDS.forEach(([k]) => { p[k] = (fd.get(k) ?? '').toString().trim(); });
  p.photo = fd.get('photo') || '';
  p.fav = !!fd.get('fav');
  // associazione alle routine
  for (const [m] of M.moments) {
    const want = !!fd.get('r_' + m), steps = V().routines[m], has = steps.filter(s => s.productId === p.id);
    if (want && !has.length) {
      const label = suggestedStep(p.cat, m);
      const empty = steps.find(s => !s.productId && s.label.toLowerCase() === label.toLowerCase());
      if (empty) { empty.productId = p.id; if (!empty.days.length) empty.days = ALLW.slice(); }
      else steps.splice(insertPos(steps, p.cat), 0, { id: uid(), label, productId: p.id, qty: '', minutes: '', desc: '', days: ALLW.slice() });
    }
    if (!want && has.length) has.forEach(s => { s.productId = ''; });
  }
  save(); A.flash('Prodotto salvato.');
  go('prodotto', p.id);
}
const CAT2STEP = { 'Detergenti': 'Detersione', 'Tonici': 'Tonico', 'Sieri': 'Sieri', 'Vitamina C': 'Sieri', 'Acidi ed esfolianti': 'Trattamenti', 'Retinoidi e altri attivi': 'Trattamenti specifici', 'Creme viso': 'Crema', 'Contorno occhi': 'Contorno occhi', 'Protezione solare': 'Protezione solare', 'Maschere': 'Maschere', 'Trattamenti specifici': 'Trattamenti', 'Dispositivi beauty': 'Dispositivi beauty' };
function suggestedStep(cat, m) {
  let l = CAT2STEP[cat] || cat || 'Passaggio';
  if (m === 'sera' && l === 'Crema') l = 'Crema notte';
  if (m === 'sera' && l === 'Trattamenti') l = 'Trattamenti specifici';
  if (m === 'pomeriggio' && l === 'Crema') l = 'Idratazione';
  return l;
}
function insertPos(steps, cat) { const i = steps.findIndex(s => /crema|protezione|contorno/i.test(s.label)); return /Creme|Protezione|Contorno/.test(cat || '') || i < 0 ? steps.length : i; }

function reviewEditor(id) {
  const p = prodById(id), last = latestReview(id) || { eff: 0, comfort: 0, ease: 0, value: 0 };
  const row = (k, l) => `<div class="rrow"><span>${l}</span><div class="rstars" data-k="${k}">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-b="rstar" data-k="${k}" data-v="${n}" class="${n <= last[k] ? 'on' : ''}">★</button>`).join('')}</div><input type="hidden" name="${k}" value="${last[k]}"></div>`;
  A.sheet(`<form id="revF" class="bform" data-id="${id}"><h3>Valuta ${esc(p.name)}</h3>
    ${row('eff', 'Efficacia percepita')}${row('comfort', 'Comfort')}${row('ease', 'Facilità di applicazione')}${row('value', 'Qualità/prezzo')}
    <label>Note<input name="notes"></label><p class="muted">Ogni valutazione resta nello storico. È separata dalla scheda della pelle.</p>
    <div class="row"><button class="bbtn" type="submit">Salva valutazione</button><button type="button" class="bbtn ghost" data-b="close">Annulla</button></div></form>`);
}

// ---------- DISPOSITIVI ----------
function vDispositivi() {
  const list = B().devices;
  const body = `<div class="row"><button class="bbtn" data-b="newdev">+ Nuovo dispositivo</button></div>
    ${list.length ? `<div class="plist">${list.map(d => {
      const used = (d.history || []).length;
      return `<button class="prow" data-b="opendev" data-id="${d.id}">${thumb(d)}<div><b>${esc(d.name)}</b><div class="muted">${esc(d.brand || '')} · ${esc(d.type || '')}</div>
      <div class="muted">${d.duration ? `${esc(d.duration)} min · ` : ''}${(d.days || []).length ? (d.days.length === 7 ? 'ogni giorno' : d.days.map(i => WDS[i]).join(' ')) : 'nessun giorno'} · usato ${used} volte</div></div></button>`;
    }).join('')}</div>` : `<div class="bcard empty">${leaf}<p>Aggiungi LED mask, microcorrente, gua sha… con le avvertenze del produttore.</p></div>`}`;
  return shell('Dispositivi beauty', '', body, 'altro');
}
function vDispositivo() {
  const isNew = subArg === 'new';
  const d = isNew ? { type: 'LED Mask', days: [] } : prodById(subArg);
  if (!d) { sub = 'dispositivi'; return vDispositivi(); }
  const hist = (d.history || []).slice(-12).reverse();
  const body = `<form id="devF" class="bform bcard" data-id="${isNew ? '' : d.id}">
    <div class="photo">${d.photo ? `<img src="${d.photo}" alt="" id="phPrev">` : CAM()}
      <label class="bbtn ghost">Foto<input type="file" accept="image/*" data-b="photo" hidden></label><input type="hidden" name="photo" value="${d.photo || ''}"></div>
    <label>Nome<input name="name" value="${esc(d.name || '')}" required></label>
    <div class="two"><label>Marca<input name="brand" value="${esc(d.brand || '')}"></label><label>Tipo<select name="type">${M.deviceTypes.map(t => `<option ${t === d.type ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div>
    <label>Modalità d'uso<textarea name="usage" rows="2">${esc(d.usage || '')}</textarea></label>
    <div class="two"><label>Durata sessione (min)<input name="duration" type="number" min="0" value="${esc(d.duration || '')}"></label><label>Frequenza (dal manuale)<input name="freq" value="${esc(d.freq || '')}" placeholder="es. 3 volte a settimana"></label></div>
    <div class="lbl">Giorni programmati</div><div class="days">${WDS.map((w, i) => `<label class="dchip"><input type="checkbox" name="d${i}" ${(d.days || []).includes(i) ? 'checked' : ''}><span>${w}</span></label>`).join('')}</div>
    <label>Routine<select name="moment"><option value="">Non associato</option>${M.moments.map(([m, l]) => `<option value="${m}" ${d.moment === m ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <label>Avvertenze del produttore<textarea name="warnings" rows="3" placeholder="Copia le avvertenze dal manuale">${esc(d.warnings || '')}</textarea></label>
    <p class="muted">Frequenze e combinazioni: segui sempre il manuale del produttore. L'app non ne suggerisce.</p>
    <div class="row"><button class="bbtn" type="submit">Salva</button>${!isNew ? `<button type="button" class="bbtn danger" data-b="deldev" data-id="${d.id}">Elimina</button>` : ''}</div></form>
    ${!isNew ? `<div class="bcard"><h2>Storico utilizzo</h2>${hist.length ? `<ul class="hist">${hist.map(h => `<li>${fmt(fromDk(h), { weekday: 'short', day: 'numeric', month: 'short' })}</li>`).join('')}</ul>` : '<p class="muted">Si aggiorna quando spunti il passaggio nella routine.</p>'}</div>` : ''}`;
  return shell(isNew ? 'Nuovo dispositivo' : esc(d.name), '', body, 'dispositivi');
}
function saveDevice(form) {
  const fd = new FormData(form), id = form.dataset.id, b = B();
  let d = id ? b.devices.find(x => x.id === id) : null;
  if (!d) { d = { id: uid(), kind: 'device', history: [] }; b.devices.push(d); }
  ['name', 'brand', 'type', 'usage', 'duration', 'freq', 'warnings', 'moment'].forEach(k => d[k] = (fd.get(k) || '').toString().trim());
  d.photo = fd.get('photo') || '';
  d.days = ALLW.filter(i => fd.get('d' + i));
  // un passaggio dedicato nella routine scelta, con i giorni del dispositivo
  for (const [m] of M.moments) {
    const steps = V().routines[m], st = steps.find(s => s.productId === d.id);
    if (d.moment === m) {
      if (st) { st.days = d.days.slice(); st.minutes = d.duration; }
      else {
        const empty = steps.find(s => !s.productId && /dispositiv/i.test(s.label));
        if (empty) Object.assign(empty, { productId: d.id, days: d.days.slice(), minutes: d.duration });
        else steps.push({ id: uid(), label: 'Dispositivo', productId: d.id, qty: '', minutes: d.duration, desc: '', days: d.days.slice() });
      }
    } else if (st) { st.productId = ''; }
  }
  save(); A.flash('Dispositivo salvato.'); go('dispositivo', d.id);
}

// ---------- ORDINE DI APPLICAZIONE + AVVISI ----------
function ruleHits(m) {
  const items = V().routines[m].map(stepItem).filter(Boolean);
  const hay = it => [it.cat, it.actives, it.name, it.type].join(' ').toLowerCase();
  const out = [];
  B().rules.forEach(r => {
    const a = items.filter(i => hay(i).includes(r.a.toLowerCase())), b = items.filter(i => hay(i).includes(r.b.toLowerCase()));
    if (a.length && b.length && (a.some(x => !b.includes(x)) || b.some(x => !a.includes(x)))) out.push({ r, a, b });
  });
  return out;
}
function vOrdine() {
  const body = M.moments.map(([m, l, ic]) => {
    const st = V().routines[m], act = st.filter(s => s.days.length);
    const hits = ruleHits(m);
    return `<div class="bcard"><h2>${mi(ic)} ${l}</h2>
      <p class="chain">${act.map(s => esc(stepItem(s) ? stepItem(s).name : s.label)).join(' <span>→</span> ') || '—'}</p>
      ${hits.map(h => `<div class="warn">${I.ic('warn', 15)} ${esc(h.r.msg || 'Attenzione')}: ${esc(h.a.map(x => x.name).join(', '))} + ${esc(h.b.map(x => x.name).join(', '))}</div>`).join('')}
      <ul class="ordlist">${st.map((s, i) => `<li class="${s.days.length ? '' : 'offl'}"><span class="ord">${i + 1}</span><span class="otxt">${esc(s.label)}${stepItem(s) ? ' · ' + esc(stepItem(s).name) : ''}${s.days.length ? (s.days.length < 7 ? ` <span class="muted">(${s.days.map(x => WDS[x]).join(' ')})</span>` : '') : ' <span class="muted">(disattivato)</span>'}</span>
        <button data-b="up" data-m="${m}" data-i="${i}" ${i === 0 ? 'disabled' : ''}>↑</button><button data-b="down" data-m="${m}" data-i="${i}" ${i === st.length - 1 ? 'disabled' : ''}>↓</button><button data-b="editstep" data-id="${s.id}" data-m="${m}">⋯</button></li>`).join('')}</ul>
      <button class="addstep" data-b="newstep" data-m="${m}">+ Aggiungi passaggio</button></div>`;
  }).join('') + `<div class="row"><button class="bbtn ghost" data-b="nav" data-s="regole">Regole di compatibilità (${B().rules.length})</button></div>`;
  return shell('Ordine di applicazione', 'Usa ↑ ↓ per riordinare', body, 'altro');
}
function vRegole() {
  const body = `<div class="bcard"><p class="muted">Gli avvisi compaiono quando nella stessa routine ci sono due prodotti che corrispondono alle parole indicate (categoria, principi attivi, nome o tipo di dispositivo). Inserisci solo regole verificate: dal produttore, dal foglietto illustrativo o dal tuo dermatologo. L'app non fa diagnosi e non modifica le routine da sola.</p></div>
    ${B().rules.map(r => `<div class="bcard rule"><div><b>${esc(r.a)}</b> + <b>${esc(r.b)}</b><div class="muted">${esc(r.msg)}${r.src ? ' · Fonte: ' + esc(r.src) : ''}</div></div><button data-b="delrule" data-id="${r.id}">×</button></div>`).join('')}
    <form id="ruleF" class="bform bcard"><h2>Nuova regola</h2><div class="two"><label>Se c'è…<input name="a" required placeholder="es. retinol"></label><label>…insieme a<input name="b" required placeholder="es. acidi"></label></div>
    <label>Messaggio<input name="msg" required placeholder="es. Non usare nella stessa sera"></label><label>Fonte<input name="src" placeholder="es. foglietto del prodotto, dermatologa"></label>
    <button class="bbtn" type="submit">Aggiungi regola</button></form>`;
  return shell('Regole di compatibilità', '', body, 'ordine');
}

// ---------- PELLE ----------
function vPelle() {
  const key = subArg || dk(today()), rec = V().skin[key] || { p: {} }, d = fromDk(key);
  const used = Object.values((V().log[key] || { done: {} }).done).filter(x => x.product).map(x => x.product);
  const photos = Object.entries(V().skin).filter(([, r]) => r.photo).sort((a, b) => b[0].localeCompare(a[0]));
  const body = `<div class="bday-nav"><button data-b="sprev">‹</button><button data-b="stoday">${fmt(d, { weekday: 'short', day: 'numeric', month: 'long' })}</button><button data-b="snext">›</button></div>
    <form id="skinF" class="bform bcard" data-day="${key}"><p class="muted">1 = poco · 5 = molto</p>
    ${M.skin.map(([k, l]) => `<div class="rrow"><span>${l}</span><div class="scale">${[1, 2, 3, 4, 5].map(n => `<label><input type="radio" name="${k}" value="${n}" ${rec.p[k] == n ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div></div>`).join('')}
    <label>Note libere<textarea name="notes" rows="2">${esc(rec.notes || '')}</textarea></label>
    <label>Eventuali reazioni<input name="reactions" value="${esc(rec.reactions || '')}"></label>
    <div class="lbl">Prodotti usati oggi</div><p class="muted">${used.length ? esc([...new Set(used)].join(', ')) : 'Si compilano spuntando la routine.'}</p>
    <div class="photo">${rec.photo ? `<img src="${rec.photo}" alt="" id="phPrev">` : CAM()}
      <label class="bbtn ghost">Foto facoltativa<input type="file" accept="image/*" data-b="photo" data-consent="1" hidden></label><input type="hidden" name="photo" value="${rec.photo || ''}">
      ${rec.photo ? '<button type="button" class="bbtn ghost" data-b="rmphoto">Rimuovi</button>' : ''}</div>
    <button class="bbtn" type="submit">Salva scheda</button></form>
    ${photos.length ? `<div class="bcard"><h2>Foto in ordine cronologico</h2><div class="gallery">${photos.map(([k, r]) => `<figure data-b="skinday" data-day="${k}"><img src="${r.photo}" alt=""><figcaption>${fmt(fromDk(k), { day: 'numeric', month: 'short', year: '2-digit' })}</figcaption></figure>`).join('')}</div></div>` : ''}`;
  return shell('Scheda pelle', '', body, 'altro');
}

// ---------- PROGRESSI ----------
function vProgressi() {
  const n = statRange, end = today(), start = addDays(end, -(n - 1));
  let full = 0, any = 0, daysWith = 0, totSteps = 0, doneSteps = 0;
  const useCount = {}; const series = {};
  M.skin.forEach(([k]) => series[k] = []);
  for (let d = new Date(start); d <= end; d = addDays(d, 1)) {
    const p = dayProgress(d), key = dk(d), log = V().log[key];
    if (p.tot && key >= B().since) { daysWith++; totSteps += p.tot; doneSteps += p.done; if (p.done === p.tot) full++; if (p.done) any++; }
    if (log) Object.values(log.done).forEach(x => { if (x.productId) useCount[x.productId] = (useCount[x.productId] || 0) + 1; });
    const sk = V().skin[key];
    M.skin.forEach(([k]) => { if (sk && sk.p && sk.p[k]) series[k].push([key, +sk.p[k]]); });
  }
  const costanza = totSteps ? Math.round(doneSteps / totSteps * 100) : 0;
  const top = Object.entries(useCount).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id, c]) => [prodById(id), c]).filter(x => x[0]);
  const maxUse = top.length ? top[0][1] : 1;
  const ranked = B().products.map(p => [p, latestReview(p.id)]).filter(x => x[1]).sort((a, b) => reviewScore(b[1]) - reviewScore(a[1])).slice(0, 5);
  const favs = B().products.filter(p => p.fav);
  const trs = B().treatments.filter(t => t.date >= dk(start) && t.date <= dk(end)).sort((a, b) => b.date.localeCompare(a.date));
  const spark = pts => {
    if (pts.length < 2) return '<span class="muted">pochi dati</span>';
    const W = 120, H = 28, xs = i => 4 + i * (W - 8) / (pts.length - 1), ys = v => H - 4 - (v - 1) * (H - 8) / 4;
    return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><polyline fill="none" stroke="#A8B8A5" stroke-width="2" points="${pts.map((p, i) => xs(i) + ',' + ys(p[1])).join(' ')}"/><circle cx="${xs(pts.length - 1)}" cy="${ys(pts[pts.length - 1][1])}" r="3" fill="#E8CFCB" stroke="#A8B8A5"/></svg>`;
  };
  const avg = a => a.length ? (a.reduce((s, p) => s + p[1], 0) / a.length).toFixed(1) : '–';
  const body = `<div class="chips">${[[7, '7 giorni'], [30, '30 giorni'], [90, '3 mesi'], [180, '6 mesi'], [365, '12 mesi']].map(([v, l]) => `<button data-b="range" data-v="${v}" class="${v === n ? 'on' : ''}">${l}</button>`).join('')}</div>
    <div class="kpis"><div class="bcard kpi">${ring(costanza, 70)}<span>Costanza</span></div>
      <div class="bcard kpi"><b>${full}</b><span>giorni con routine completa</span></div>
      <div class="bcard kpi"><b>${any}</b><span>giorni con almeno un passaggio</span></div></div>
    <div class="bcard"><h2>${mi('bottle')} Prodotti più usati</h2>${top.length ? top.map(([p, c]) => `<div class="hbar"><span>${esc(p.name)}</span><div class="bar"><i style="width:${c / maxUse * 100}%"></i></div><b>${c}</b></div>`).join('') : '<p class="muted">Spunta le routine per vedere i dati.</p>'}</div>
    <div class="bcard"><h2>${mi('star')} Meglio valutati</h2>${ranked.length ? `<ol class="rank">${ranked.map(([p, r]) => `<li data-b="openprod" data-id="${p.id}">${esc(p.name)} <span class="stars">${stars(reviewScore(r))}</span> <span class="muted">${reviewScore(r).toFixed(1)}</span></li>`).join('')}</ol>` : '<p class="muted">Valuta i prodotti dalla loro scheda.</p>'}</div>
    <div class="bcard"><h2>${mi('heart')} Preferiti</h2>${favs.length ? favs.map(p => `<span class="tag" data-b="openprod" data-id="${p.id}">♥ ${esc(p.name)}</span>`).join(' ') : '<p class="muted">Nessun preferito.</p>'}</div>
    <div class="bcard"><h2>${mi('face')} Evoluzione della pelle</h2><table class="skint">${M.skin.map(([k, l]) => `<tr><td>${l}</td><td>${spark(series[k])}</td><td class="num">${avg(series[k])}</td></tr>`).join('')}</table></div>
    <div class="bcard"><h2>${mi('book')} Storico trattamenti</h2>${trs.length ? `<ul class="hist">${trs.map(t => `<li>${fmt(fromDk(t.date), { day: 'numeric', month: 'short' })} — ${esc(t.title)} ${t.done ? '✓' : ''}</li>`).join('')}</ul>` : '<p class="muted">Nessun trattamento nel periodo.</p>'}</div>`;
  return shell('Progressi', '', body);
}

// ---------- ALTRO ----------
function vAltro() {
  const items = [['ordine', 'Ordine di applicazione', 'Sequenza dei prodotti e avvisi'], ['dispositivi', 'Dispositivi beauty', 'LED, microcorrente, gua sha…'], ['pelle', 'Scheda pelle', 'Osservazioni giornaliere e foto'],
    ['trattamenti', 'Archivio trattamenti', 'Trattamenti e appuntamenti'], ['pdf', 'Esporta PDF / Planner', 'A5 per agenda a 6 fori, o A4'], ['regole', 'Regole di compatibilità', 'Avvisi personalizzati'], ['notifiche', 'Promemoria', 'Cosa ricordare']];
  const body = `<div class="plist">${items.map(([k, t, d]) => `<button class="prow" data-b="nav" data-s="${k}"><span class="th icw">${I.ic(leafIcon(k), 24)}</span><div><b>${t}</b><div class="muted">${d}</div></div></button>`).join('')}</div>
    <div class="bcard deco">${I.sprigDeco(60)}<h2>Dati e privacy</h2><p class="muted">Prodotti, routine, schede e foto restano solo su questo dispositivo: nessuna condivisione automatica. Il backup completo si scarica da ⚙︎ Impostazioni del journal.</p>
    <button class="bbtn danger" data-b="wipe">Elimina tutti i dati beauty</button></div>`;
  return shell('Altro', '', body);
}
const leafIcon = k => ({ ordine: 'order', dispositivi: 'wand', pelle: 'face', trattamenti: 'flower', pdf: 'printer', regole: 'warn', notifiche: 'bell' }[k] || 'sparkle');
function vTrattamenti() {
  const all = B().treatments.slice().sort((a, b) => b.date.localeCompare(a.date));
  const body = `<div class="row"><button class="bbtn" data-b="newtr">+ Nuovo</button></div>
    <div class="bcard">${all.length ? all.map(t => `<div class="tr ${t.done ? 'done' : ''}"><button class="chk" data-b="trdone" data-id="${t.id}">${t.done ? '✓' : ''}</button><div data-b="tredit" data-id="${t.id}" style="flex:1"><b>${fmt(fromDk(t.date), { day: 'numeric', month: 'short', year: '2-digit' })}${t.time ? ' · ' + esc(t.time) : ''} — ${esc(t.title)}</b><div class="muted">${t.type === 'appuntamento' ? 'Appuntamento estetico' : 'Trattamento'}${t.notes ? ' · ' + esc(t.notes) : ''}</div></div></div>`).join('') : '<p class="muted">Archivio vuoto.</p>'}</div>`;
  return shell('Archivio trattamenti', '', body, 'altro');
}
function vNotifiche() {
  const N = [['mattina', 'È ora della routine mattutina'], ['spf', 'Ricordati la protezione solare'], ['maschera', 'Stasera è programmata una maschera'], ['trattamento', 'È il momento del trattamento previsto'], ['finisce', 'Un prodotto sta per terminare'], ['scade', 'Un prodotto è vicino alla scadenza']];
  const body = `<div class="bcard"><p class="muted">Scegli quali promemoria vuoi. Per ora compaiono come avvisi all'apertura dell'app; le notifiche push sul telefono arriveranno quando collegheremo il servizio di notifiche.</p>
    ${N.map(([k, l]) => `<label class="calrow"><input type="checkbox" data-b="notif" data-k="${k}" ${B().notify[k] !== false ? 'checked' : ''}>${l}</label>`).join('')}</div>`;
  return shell('Promemoria', '', body, 'altro');
}
function reminders() {
  const n = B().notify, out = [], key = dk(today()), h = new Date().getHours();
  if (n.mattina !== false && h >= 5 && h < 12 && !dayProgress(today()).per.mattina.done && stepsFor(today(), 'mattina').length) out.push('☀︎ È ora della routine mattutina');
  if (n.spf !== false && h >= 11 && h < 17 && stepsFor(today(), 'pomeriggio').some(s => /protezione/i.test(s.label) && !dayLog(key).done[s.id])) out.push('Ricordati la protezione solare');
  if (n.maschera !== false && stepsFor(today(), 'sera').some(s => /maschera/i.test(s.label))) out.push('Stasera è programmata una maschera');
  if (n.trattamento !== false) treatmentsOn(key).filter(t => !t.done).forEach(t => out.push(`Oggi: ${t.title}${t.time ? ' alle ' + t.time : ''}`));
  if (n.finisce !== false) B().products.filter(p => p.qty !== '' && +p.qty <= 20).forEach(p => out.push(`${p.name} sta per terminare`));
  if (n.scade !== false) B().products.forEach(p => { const e = expiryInfo(p); if (e && e.days <= 15) out.push(`${p.name} ${e.days < 0 ? 'è scaduto' : 'scade tra ' + e.days + ' giorni'}`); });
  return out;
}

// ---------- PDF / PLANNER ----------
function vPdf() {
  const body = `<form id="pdfF" class="bform bcard">
    <label>Tipo di pagina<select name="kind">
      <option value="operativo">Planner operativo con checkbox (settimana)</option><option value="estetico">Planner estetico stile bullet journal (settimana)</option>
      <option value="prodotti">Scheda prodotti</option><option value="calendario">Calendario mensile</option>
      <option value="routine">Routine settimanale (ordine di applicazione)</option><option value="diario">Diario dei progressi (mese)</option></select></label>
    <div class="two"><label>Formato<select name="size"><option value="A5">A5 (148×210 mm)</option><option value="A4">A4</option></select></label>
    <label>Periodo da<input type="date" name="from" value="${dk(startOfWeek(today()))}"></label></div>
    <label class="inline"><input type="checkbox" name="holes" checked> Agenda a 6 fori: margine libero di 30 mm</label>
    <label class="inline"><input type="checkbox" name="duplex" checked> Fronte/retro (il margine fori si alterna sulle pagine pari)</label>
    <button class="bbtn" type="submit">Crea e stampa / salva PDF</button>
    <p class="muted">Si apre la stampa del telefono: scegli "Salva come PDF" oppure la stampante. Imposta scala 100% e nessun margine aggiuntivo.</p></form>`;
  return shell('Esporta PDF', 'Pagine stampabili per il planner', body, 'altro');
}
function buildPrint(o) {
  const from = o.from ? fromDk(o.from) : startOfWeek(today());
  const L = `<div class="pleaf">${leaf}</div>`;
  const pageW = (title, sub2, inner) => `<section class="ppage"><header><h1>${title}</h1><div class="psub">${sub2 || ''}</div></header>${inner}<footer>Beauty Planner · Viso</footer></section>`;
  let pages = [];
  if (o.kind === 'operativo' || o.kind === 'estetico') {
    const est = o.kind === 'estetico';
    const per = o.size === 'A4' && !est ? 2 : 1;
    for (let i = 0; i < 7; i += per) {
      const days = [];
      for (let j = 0; j < per && i + j < 7; j++) days.push(addDays(from, i + j));
      pages.push(pageW(est ? 'La mia routine' : 'Routine viso', days.length === 1 ? fmt(days[0], { weekday: 'long', day: 'numeric', month: 'long' }) : `${fmt(days[0], { day: 'numeric', month: 'short' })} – ${fmt(days[days.length - 1], { day: 'numeric', month: 'short', year: 'numeric' })}`,
        days.map(d => `<div class="pday ${est ? 'est' : ''}">${days.length > 1 ? `<h2>${fmt(d, { weekday: 'long', day: 'numeric' })}</h2>` : ''}${M.moments.map(([m, l, ic]) => {
          const st = stepsFor(d, m); if (!st.length) return '';
          return `<div class="pmom"><h3>${mi(ic)} ${l}</h3><ul>${st.map(s => `<li><span class="box"></span>${esc(s.label)}${stepItem(s) ? ` — <i>${esc(stepItem(s).name)}</i>` : ''}${s.qty ? ` <small>(${esc(s.qty)})</small>` : ''}</li>`).join('')}</ul></div>`;
        }).join('')}${treatmentsOn(dk(d)).map(t => `<div class="ptr">${mi('flower', 12)} ${esc(t.title)}${t.time ? ' · ' + esc(t.time) : ''}</div>`).join('')}
        ${est ? `${L}<div class="pnotes"><h3>Come sta la mia pelle</h3><div class="dots"></div></div><div class="pmood">Idratazione ○○○○○ &nbsp; Luminosità ○○○○○ &nbsp; Comfort ○○○○○</div>` : '<div class="pline">Note: ____________________________</div>'}</div>`).join('')));
    }
  } else if (o.kind === 'prodotti') {
    const ps = B().products.slice().sort((a, b) => M.categories.indexOf(a.cat) - M.categories.indexOf(b.cat));
    const per = o.size === 'A4' ? 6 : 3;
    for (let i = 0; i < Math.max(ps.length, 1); i += per) pages.push(pageW('Scheda prodotti', `${ps.length} prodotti`, ps.slice(i, i + per).map(p => `<div class="pprod">${p.photo ? `<img src="${p.photo}" alt="">` : '<div class="pimg"></div>'}<div><h3>${esc(p.name)}</h3><div class="psub">${esc(p.brand || '')} · ${esc(p.cat || '')}</div>
      ${p.actives ? `<p><b>Attivi:</b> ${esc(p.actives)}</p>` : ''}${p.usage ? `<p><b>Uso:</b> ${esc(p.usage)}</p>` : ''}
      <p><small>${p.opened ? 'Aperto ' + fmt(fromDk(p.opened), { day: 'numeric', month: 'short', year: '2-digit' }) : ''}${p.pao ? ' · PAO ' + esc(p.pao) + 'M' : ''}${p.expiry ? ' · Scad. ' + fmt(fromDk(p.expiry), { month: 'short', year: '2-digit' }) : ''}</small></p></div></div>`).join('') || '<p>Nessun prodotto in archivio.</p>'));
  } else if (o.kind === 'calendario') {
    const s = new Date(from.getFullYear(), from.getMonth(), 1), first = (s.getDay() + 6) % 7, n = new Date(s.getFullYear(), s.getMonth() + 1, 0).getDate();
    let c = WDS.map(w => `<div class="pwd">${w}</div>`).join(''); for (let i = 0; i < first; i++) c += '<div></div>';
    for (let i = 1; i <= n; i++) { const key = dk(new Date(s.getFullYear(), s.getMonth(), i)); c += `<div class="pcell"><b>${i}</b>${treatmentsOn(key).map(t => `<small>✿ ${esc(t.title)}</small>`).join('')}<span class="mini">☀︎○ ☾○</span></div>`; }
    pages.push(pageW(fmt(s, { month: 'long' }), String(s.getFullYear()), `<div class="pcal">${c}</div><div class="pline">Obiettivi del mese: ____________________________</div>`));
  } else if (o.kind === 'routine') {
    pages.push(pageW('Routine settimanale', 'Ordine di applicazione', M.moments.map(([m, l, ic]) => `<div class="pmom"><h3>${mi(ic)} ${l}</h3><table class="ptab"><tr><th>#</th><th>Passaggio</th>${WDS.map(w => `<th>${w[0]}</th>`).join('')}</tr>
      ${V().routines[m].filter(s => s.days.length).map((s, i) => `<tr><td>${i + 1}</td><td>${esc(s.label)}${stepItem(s) ? `<br><small>${esc(stepItem(s).name)}</small>` : ''}</td>${ALLW.map(d => `<td>${s.days.includes(d) ? '<span class="box"></span>' : ''}</td>`).join('')}</tr>`).join('')}</table></div>`).join('')));
  } else if (o.kind === 'diario') {
    const s = new Date(from.getFullYear(), from.getMonth(), 1), n = new Date(s.getFullYear(), s.getMonth() + 1, 0).getDate();
    const half = Math.ceil(n / 2);
    [[1, half], [half + 1, n]].forEach(([a, z]) => {
      let rows = '';
      for (let i = a; i <= z; i++) {
        const key = dk(new Date(s.getFullYear(), s.getMonth(), i)), r = V().skin[key];
        rows += `<tr><td>${i}</td>${M.skin.slice(0, 7).map(([k]) => `<td>${r && r.p[k] ? r.p[k] : ''}</td>`).join('')}<td class="pn">${r ? esc((r.notes || '') + (r.reactions ? ' · ' + r.reactions : '')) : ''}</td></tr>`;
      }
      pages.push(pageW('Diario dei progressi', fmt(s, { month: 'long', year: 'numeric' }), `<table class="ptab small"><tr><th>G</th>${M.skin.slice(0, 7).map(([, l]) => `<th>${l.slice(0, 4)}.</th>`).join('')}<th>Note</th></tr>${rows}</table><p><small>Scala 1–5. Idrat., Lumin., Elast., Unif., Secch., Ross., Sens.</small></p>`));
    });
  }
  const holes = o.holes ? 30 : 12, other = 12;
  const pageCss = o.duplex && o.holes
    ? `@page{size:${o.size};margin:12mm ${other}mm 12mm ${holes}mm}@page :left{margin-left:${other}mm;margin-right:${holes}mm}@page :right{margin-left:${holes}mm;margin-right:${other}mm}`
    : `@page{size:${o.size};margin:12mm ${other}mm 12mm ${holes}mm}`;
  $('#print').innerHTML = `<style>${pageCss}</style>` + pages.join('');
}

// ---------- registrazione nel journal ----------
A.views.beauty = () => {
  B();
  return ({ oggi: vOggi, guida: vGuida, calendario: vCalendario, giorno: vGiorno, prodotti: vProdotti, prodotto: vProdotto, dispositivi: vDispositivi, dispositivo: vDispositivo,
    ordine: vOrdine, regole: vRegole, pelle: vPelle, progressi: vProgressi, altro: vAltro, trattamenti: vTrattamenti, notifiche: vNotifiche, pdf: vPdf }[sub] || vOggi)();
};
A.dayExtras.push(key => {
  B(); const d = fromDk(key), p = dayProgress(d), tr = treatmentsOn(key), rem = sameDay(d, today()) ? reminders().filter(r => !r.startsWith('Oggi: ')) : [];
  if (!p.tot && !tr.length) return '';
  return `<div class="card bmini"><h2>${I.ic('drop', 20, 'hi')} Beauty · viso</h2>
    ${M.moments.map(([m, l, ic]) => p.per[m].tot ? `<div class="barrow"><span>${mi(ic)} ${l}</span><div class="bar"><i style="width:${p.per[m].done / p.per[m].tot * 100}%"></i></div><b>${p.per[m].done}/${p.per[m].tot}</b></div>` : '').join('')}
    ${tr.map(t => `<div class="muted tri">${mi('flower', 14)} ${esc(t.title)}${t.time ? ' · ' + esc(t.time) : ''}</div>`).join('')}
    ${rem.slice(0, 3).map(r => `<div class="bnote small">${esc(r)}</div>`).join('')}
    <button class="btn" data-b="fromjournal" data-day="${key}" style="margin-top:8px">Apri routine</button></div>`;
});

// ---------- eventi ----------
document.addEventListener('click', async e => {
  const el = e.target.closest('[data-b]'); if (!el) return;
  if (el.tagName === 'INPUT') return;
  const b = el.dataset.b, ds = el.dataset;
  const R = () => A.render();
  switch (b) {
    case 'nav': if (ds.s === 'oggi') bday = bday || today(); if (ds.s === 'pelle') subArg = null; return go(ds.s);
    case 'fromjournal': bday = fromDk(ds.day); return go('oggi');
    case 'close': return A.closeSheet();
    case 'dprev': bday = addDays(bday, -1); return R();
    case 'dnext': bday = addDays(bday, 1); return R();
    case 'dtoday': bday = today(); return R();
    case 'check': toggleStep(ds.id); return R();
    case 'editstep': return stepEditor(ds.m, ds.id);
    case 'newstep': return stepEditor(ds.m, null);
    case 'addonce': { const s = V().routines[ds.m].find(x => x.id === ds.id); s.days = [...new Set([...s.days, wdOf(bday)])].sort(); save(); A.flash(`"${s.label}" aggiunto ogni ${WDS[wdOf(bday)]}.`); return R(); }
    case 'delstep': { if (!(await A.askYes('Eliminare questo passaggio?'))) return; const r = V().routines[ds.m]; r.splice(r.findIndex(x => x.id === ds.id), 1); save(); return R(); }
    case 'guide': return startGuide(ds.m);
    case 'gnext': case 'gskip': case 'gback': {
      const g = B().guided, steps = stepsFor(fromDk(g.date), g.moment), s = steps[g.idx], log = dayLog(g.date);
      if (b === 'gnext' && !log.done[s.id]) { const keep = bday; bday = fromDk(g.date); toggleStep(s.id); bday = keep; }
      if (b === 'gskip') { log.skip[s.id] = true; delete log.done[s.id]; }
      if (b === 'gback') g.idx = Math.max(0, g.idx - 1);
      else if (g.idx < steps.length - 1) g.idx++;
      else if (b === 'gnext') { B().guided = null; save(); A.flash('Routine completata ✨'); return go('oggi'); }
      save(); return R();
    }
    case 'gpause': A.flash('Routine in pausa: la riprendi da Oggi.'); return go('oggi');
    case 'gfinish': B().guided = null; save(); A.flash('Routine completata ✨'); return go('oggi');
    case 'timer': return runTimer(el, +ds.min);
    case 'mprev': calMonth = addMonths(calMonth, -1); return R();
    case 'mnext': calMonth = addMonths(calMonth, 1); return R();
    case 'mtoday': calMonth = new Date(today().getFullYear(), today().getMonth(), 1); return R();
    case 'openday': return go('giorno', ds.day);
    case 'gotoday': bday = fromDk(ds.day); return go('oggi');
    case 'newtr': return trEditor(null, ds.day);
    case 'tredit': return trEditor(ds.id);
    case 'trdone': { const t = B().treatments.find(x => x.id === ds.id); t.done = !t.done; save(); return R(); }
    case 'trdel': { A.closeSheet(); if (!(await A.askYes('Eliminare questo trattamento?'))) return; B().treatments = B().treatments.filter(x => x.id !== ds.id); save(); return R(); }
    case 'newprod': return go('prodotto', 'new');
    case 'openprod': return go('prodotto', ds.id);
    case 'dupprod': return go('prodotto', 'dup:' + ds.id);
    case 'delprod': {
      if (!(await A.askYes('Eliminare questo prodotto? Lo storico delle routine resta.'))) return;
      B().products = B().products.filter(x => x.id !== ds.id);
      Object.values(V().routines).flat().forEach(s => { if (s.productId === ds.id) s.productId = ''; });
      save(); return go('prodotti');
    }
    case 'pcat': prodFilter.cat = ds.c; return R();
    case 'review': return reviewEditor(ds.id);
    case 'rstar': { const f = el.closest('form'); f[ds.k].value = ds.v; el.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('on', +x.dataset.v <= +ds.v)); return; }
    case 'newdev': return go('dispositivo', 'new');
    case 'opendev': return go('dispositivo', ds.id);
    case 'deldev': {
      if (!(await A.askYes('Eliminare questo dispositivo?'))) return;
      B().devices = B().devices.filter(x => x.id !== ds.id);
      Object.values(V().routines).flat().forEach(s => { if (s.productId === ds.id) s.productId = ''; });
      save(); return go('dispositivi');
    }
    case 'up': case 'down': { const r = V().routines[ds.m], i = +ds.i, j = b === 'up' ? i - 1 : i + 1; [r[i], r[j]] = [r[j], r[i]]; save(); return R(); }
    case 'delrule': B().rules = B().rules.filter(x => x.id !== ds.id); save(); return R();
    case 'sprev': case 'snext': case 'stoday': {
      const cur = subArg ? fromDk(subArg) : today();
      subArg = b === 'stoday' ? dk(today()) : dk(addDays(cur, b === 'sprev' ? -1 : 1)); return R();
    }
    case 'skinday': return go('pelle', ds.day);
    case 'rmphoto': { const f = el.closest('form'); f.photo.value = ''; $('#phPrev').outerHTML = CAM(); el.remove(); return; }
    case 'range': statRange = +ds.v; return R();
    case 'wipe': {
      if (!(await A.askYes('Eliminare TUTTI i dati beauty (prodotti, routine, foto, schede)?'))) return;
      delete A.state().beauty; save(); sub = 'oggi'; return R();
    }
  }
});
document.addEventListener('change', async e => {
  const el = e.target;
  if (el.dataset.b === 'photo' && el.files[0]) {
    if (el.dataset.consent && !B().photoConsent) {
      B().photoConsent = await new Promise(res => {
        A.sheet(`<h3>Foto della pelle</h3><p>Le foto restano solo su questo telefono, ridotte di dimensione, e non vengono mai condivise. Puoi eliminarle quando vuoi.</p><div class="row"><button class="bbtn" id="cY">Accetto</button><button class="bbtn ghost" id="cN">No</button></div>`);
        $('#cY').onclick = () => { A.closeSheet(); res(true); }; $('#cN').onclick = () => { A.closeSheet(); res(false); };
      });
      save(); if (!B().photoConsent) { el.value = ''; return; }
    }
    try {
      const url = await resizeImg(el.files[0]);
      const f = el.closest('form'); f.photo.value = url;
      $('#phPrev').outerHTML = `<img src="${url}" alt="" id="phPrev">`;
    } catch { A.flash('Immagine non leggibile.'); }
  }
  if (el.dataset.b === 'notif') { B().notify[el.dataset.k] = el.checked; save(); }
});
document.addEventListener('input', e => {
  if (e.target.id === 'pq') {
    prodFilter.q = e.target.value; const pos = e.target.selectionStart;
    A.render().then(() => { const q = $('#pq'); if (q) { q.focus(); q.setSelectionRange(pos, pos); } });
  }
});
document.addEventListener('submit', e => {
  const f = e.target, id = f.id;
  if (!['stepF', 'trF', 'prodF', 'revF', 'devF', 'ruleF', 'skinF', 'pdfF'].includes(id)) return;
  e.preventDefault();
  const fd = new FormData(f);
  if (id === 'stepF') {
    const m = f.dataset.m, r = V().routines[m];
    const data = { label: fd.get('label').trim(), productId: fd.get('productId'), qty: fd.get('qty').trim(), minutes: fd.get('minutes'), desc: fd.get('desc').trim(), days: ALLW.filter(i => fd.get('d' + i)) };
    if (f.dataset.id) Object.assign(r.find(x => x.id === f.dataset.id), data); else r.push(Object.assign({ id: uid() }, data));
    save(); A.closeSheet(); return A.render();
  }
  if (id === 'trF') {
    const data = { title: fd.get('title').trim(), type: fd.get('type'), date: fd.get('date'), time: fd.get('time'), notes: fd.get('notes').trim() };
    if (f.dataset.id) Object.assign(B().treatments.find(x => x.id === f.dataset.id), data);
    else {
      const rep = +(fd.get('rep') || 0), times = rep === 7 ? 8 : rep ? 6 : 1;
      for (let i = 0; i < times; i++) {
        const d = rep === 30 ? addMonths(fromDk(data.date), i) : addDays(fromDk(data.date), i * rep);
        if (rep === 30) d.setDate(Math.min(fromDk(data.date).getDate(), new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
        B().treatments.push(Object.assign({ id: uid(), done: false }, data, { date: dk(d) }));
      }
    }
    save(); A.closeSheet(); return A.render();
  }
  if (id === 'prodF') return saveProduct(f);
  if (id === 'devF') return saveDevice(f);
  if (id === 'revF') {
    const r = { date: dk(today()), eff: +fd.get('eff'), comfort: +fd.get('comfort'), ease: +fd.get('ease'), value: +fd.get('value'), notes: fd.get('notes').trim() };
    if (!r.eff && !r.comfort && !r.ease && !r.value) return A.flash('Tocca almeno una stella.');
    (B().reviews[f.dataset.id] = B().reviews[f.dataset.id] || []).push(r);
    const p = prodById(f.dataset.id); if (p) p.rating = Math.round(reviewScore(r));
    save(); A.closeSheet(); return A.render();
  }
  if (id === 'ruleF') { B().rules.push({ id: uid(), a: fd.get('a').trim(), b: fd.get('b').trim(), msg: fd.get('msg').trim(), src: fd.get('src').trim() }); save(); return A.render(); }
  if (id === 'skinF') {
    const p = {}; M.skin.forEach(([k]) => { if (fd.get(k)) p[k] = +fd.get(k); });
    V().skin[f.dataset.day] = { p, notes: fd.get('notes').trim(), reactions: fd.get('reactions').trim(), photo: fd.get('photo') || '' };
    save(); A.flash('Scheda pelle salvata.'); return A.render();
  }
  if (id === 'pdfF') {
    buildPrint({ kind: fd.get('kind'), size: fd.get('size'), from: fd.get('from'), holes: !!fd.get('holes'), duplex: !!fd.get('duplex') });
    try { window.print(); } catch { A.flash('Stampa non disponibile qui: apri l\'app pubblicata.'); }
  }
});
// i trattamenti compaiono anche nella vista Beauty all'apertura
window.BEAUTY = { buildPrint, go, B };
})();

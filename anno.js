/* "Il mio 2027": tutto l'anno in un posto.
   La mia figura (sonno, acqua, umore, cose fatte), foto del giorno e foglio del mese da stampare,
   vision board, soldi (apre Quanto resta), ruota della vita, ciclo, obiettivi in passi, quaderni da scrivere e stampare.
   Le foto restano sul dispositivo (IndexedDB), il resto si sincronizza come sempre. */
(() => {
'use strict';
const A = window.BUJO, I = window.ICONS;
const { esc, uid, dk, mk, fromDk, addDays, addMonths, today, fmt } = A;
const ic = (n, s = 18) => I.ic(n, s);
const $ = s => document.querySelector(s);
const Y = today().getMonth() === 11 && today().getDate() > 20 ? today().getFullYear() + 1 : today().getFullYear();
const N = () => {
  const S = A.state(), a = S.anno = S.anno || {};
  ['sonno', 'acqua', 'foto', 'ruota', 'ciclo', 'q'].forEach(k => { a[k] = a[k] || {}; });
  a.vision = a.vision || []; a.obiettivi = a.obiettivi || [];
  a.ciclo.inizi = a.ciclo.inizi || []; a.ciclo.note = a.ciclo.note || {};
  return a;
};
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const dIt = k => { const d = fromDk(k); return `${d.getDate()} ${MESI[d.getMonth()]}`; };

// ---------- foto sul dispositivo ----------
const DB = (() => {
  let p = null;
  const open = () => p || (p = new Promise((ok, ko) => {
    if (!window.indexedDB) return ko(new Error('no idb'));
    const r = indexedDB.open('bujo-foto', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('f');
    r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error);
  }));
  const tx = (mode, fn) => open().then(db => new Promise((ok, ko) => { const t = db.transaction('f', mode), st = t.objectStore('f'), q = fn(st); t.oncomplete = () => ok(q && q.result); t.onerror = () => ko(t.error); }));
  return {
    get: k => tx('readonly', s => s.get(k)).catch(() => { try { return localStorage.getItem('bujo.f.' + k); } catch { return null; } }),
    put: (k, v) => tx('readwrite', s => s.put(v, k)).catch(() => { try { localStorage.setItem('bujo.f.' + k, v); } catch { A.flash('Spazio finito per le foto su questo dispositivo.'); } }),
    del: k => tx('readwrite', s => s.delete(k)).catch(() => { try { localStorage.removeItem('bujo.f.' + k); } catch {} })
  };
})();
const cache = {};
function foto(k) { // restituisce subito quello che c'è, poi riempie le immagini quando arrivano
  if (k in cache) return cache[k];
  cache[k] = null;
  DB.get(k).then(v => { cache[k] = v || ''; if (v) { document.querySelectorAll(`[data-img="${k}"]`).forEach(el => { el.style.backgroundImage = `url(${v})`; el.classList.add('has'); }); document.querySelectorAll(`img[data-src="${k}"]`).forEach(el => { el.src = v; }); } });
  return null;
}
const imgBox = (k, cls = '') => { const v = foto(k); return `<div class="aimg ${cls} ${v ? 'has' : ''}" data-img="${k}" style="${v ? `background-image:url(${v})` : ''}"></div>`; };
function leggiFoto(file, max = 900) {
  return new Promise((ok, ko) => {
    const fr = new FileReader();
    fr.onload = () => { const im = new Image(); im.onload = () => {
      const s = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas');
      c.width = Math.round(im.width * s); c.height = Math.round(im.height * s);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); ok(c.toDataURL('image/jpeg', 0.78));
    }; im.onerror = ko; im.src = fr.result; };
    fr.onerror = ko; fr.readAsDataURL(file);
  });
}
function scegliFoto(cb) {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
  inp.style.cssText = 'position:fixed;left:-999px;top:0'; document.body.appendChild(inp);
  inp.onchange = async () => { const f = inp.files && inp.files[0]; inp.remove(); if (!f) return; try { cb(await leggiFoto(f)); } catch { A.flash('Non riesco a leggere questa foto.'); } };
  inp.click();
}

// ---------- navigazione ----------
let sub = 'oggi', arg = null;
const cur = () => (document.querySelector('#tabs .active') || {}).dataset?.view;
A.sub = (old => () => (cur() === 'anno' ? 'anno:' + sub + ':' + (arg || '') : old()))(A.sub || (() => ''));
function go(s, a = null) { sub = s || 'oggi'; arg = a; A.setView('anno'); window.scrollTo(0, 0); }
A.goto = A.goto || {}; A.goto.anno = go;
function shell(title, sub2, body) {
  const back = sub === 'oggi' ? '' : `<button class="aback" data-an="nav" data-s="oggi">‹ Il mio ${Y}</button>`;
  return `<div class="glow anno">${back}<div class="ghead"><div><h1>${title}</h1>${sub2 ? `<div class="gsub">${sub2}</div>` : ''}</div></div>${body}</div>`;
}

// ---------- la mia figura ----------
const ore = (da, a) => { if (!da || !a) return 0; const [h1, m1] = da.split(':').map(Number), [h2, m2] = a.split(':').map(Number); let t = (h2 * 60 + m2) - (h1 * 60 + m1); if (t <= 0) t += 1440; return t / 60; };
function livelli(k) {
  const n = N(), S = A.state(), s = n.sonno[k] || {}, h = ore(s.da, s.a);
  const tasks = (S.logs[k] || []).filter(e => e.type === 'task' && e.status !== 'cancelled' && e.status !== 'migrated');
  const fatti = tasks.filter(e => e.status === 'done').length;
  const passo = passoDi(k);
  const tot = tasks.length + (passo ? 1 : 0), ok = fatti + (passo && passo.done ? 1 : 0);
  return {
    sonno: h ? Math.min(1, h / 7.5) : 0, ore: h,
    acqua: Math.min(1, (n.acqua[k] || 0) / 8), bicchieri: n.acqua[k] || 0,
    umore: S.mood[k] ? 1 : 0, mood: S.mood[k] || 0,
    missioni: tot ? ok / tot : 0, fatti: ok, tot
  };
}
// la figura: disegnata a colori; sotto c'è la stessa in grigio, e ogni fascia (testa, busto, fianchi, gambe) si colora con la sua parte della giornata
const BANDE = [['sonno', 0, .2], ['umore', .2, .45], ['acqua', .45, .6], ['missioni', .6, 1]];
let fid = 0;
function disegno() {
  const sk = '#e8b896', sk2 = '#d99d7b', hr = '#4a2d21', hr2 = '#6b4331', sw = '#f2a7bb', sw2 = '#e08aa3', tr = '#eadfcb', tr2 = '#d5c5aa';
  return `<ellipse cx="100" cy="468" rx="58" ry="6" fill="#000" opacity=".07"/>
    <path fill="${hr}" d="M70 44C66 80 64 120 60 168c12 8 26 4 32-8h16c6 12 20 16 32 8-4-48-6-88-10-124-6-26-54-26-60 0z"/>
    <path fill="${sk2}" d="M91 78h18l1 26H90z"/>
    <path fill="${tr}" d="M66 212h68l4 88c4 50 8 100 10 146h-40c-2-46-4-106-7-154h-2c-3 48-5 108-7 154H52c2-46 6-96 10-146z"/>
    <path fill="${tr2}" d="M99 292c-3 48-5 108-7 154h-6c2-46 5-100 9-152zM134 230l4 70c4 50 8 100 10 146h-8c-2-46-5-96-9-146z" opacity=".8"/>
    <path fill="${tr2}" d="M66 212h68v7H66z"/>
    <path fill="#fbfaf8" stroke="#d9d4cf" stroke-width="1" d="M52 444c-2 12 4 18 22 18 16 0 20-6 18-18zM148 444c2 12-4 18-22 18-16 0-20-6-18-18z"/>
    <path fill="${sw}" d="M62 104c12-8 26-8 38-6 12-2 26-2 38 6 6 36 2 76-4 114H66c-6-38-10-78-4-114z"/>
    <path fill="${sw2}" d="M66 206h68v12H66zM122 110c8 30 8 70 4 100h8c4-36 6-72 0-104z" opacity=".55"/>
    <path fill="${sw}" d="M62 104c-10 6-14 36-16 76-2 30-2 56 0 72h14c0-26 2-56 6-86 2-20 4-40 4-52zM138 104c10 6 14 36 16 76 2 30 2 56 0 72h-14c0-26-2-56-6-86-2-20-4-40-4-52z"/>
    <path fill="${sw2}" d="M46 240h14v12H46zM140 240h14v12h-14z"/>
    <ellipse fill="${sk}" cx="53" cy="262" rx="7" ry="11"/><ellipse fill="${sk}" cx="147" cy="262" rx="7" ry="11"/>
    <path fill="${sk}" d="M91 100l9 16 9-16z"/>
    <ellipse fill="${sk}" cx="100" cy="56" rx="21" ry="26"/>
    <path fill="${hr2}" d="M78 52c0-28 44-28 44 0-6-12-18-18-22-18-4 6-14 12-22 18zM79 48c-5 22-5 52-9 82 6-20 10-50 14-78zM121 48c5 22 5 52 9 82-6-20-10-50-14-78z"/>
    <path fill="none" stroke="${hr}" stroke-width="1.4" stroke-linecap="round" d="M88 49q4-2 8 0M104 49q4-2 8 0"/>
    <ellipse fill="#3a2a24" cx="92" cy="56" rx="1.8" ry="2.2"/><ellipse fill="#3a2a24" cx="108" cy="56" rx="1.8" ry="2.2"/>
    <path fill="none" stroke="${sk2}" stroke-width="1.2" stroke-linecap="round" d="M100 58v7l-2 1"/>
    <path fill="#c66f72" d="M94 71q6 4 12 0-6 2-12 0z"/>
    <circle cx="88" cy="65" r="4" fill="#f08c8c" opacity=".18"/><circle cx="112" cy="65" r="4" fill="#f08c8c" opacity=".18"/>`;
}
function figura(L, size = 340) {
  const id = 'af' + (++fid), H = 480, f = disegno();
  return `<svg class="afig keep" width="${Math.round(size * 200 / H)}" height="${size}" viewBox="0 0 200 ${H}" aria-hidden="true">
    <defs><filter id="${id}g"><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncR type="linear" slope=".55" intercept=".4"/><feFuncG type="linear" slope=".55" intercept=".4"/><feFuncB type="linear" slope=".55" intercept=".4"/></feComponentTransfer></filter>
    ${BANDE.map(([k, a, b]) => `<clipPath id="${id}${k}"><rect x="0" y="${a * H}" width="200" height="${(b - a) * H}"/></clipPath>`).join('')}</defs>
    <g filter="url(#${id}g)">${f}</g>
    ${BANDE.map(([k]) => L[k] ? `<g clip-path="url(#${id}${k})" opacity="${(0.3 + 0.7 * L[k]).toFixed(2)}">${f}</g>` : '').join('')}</svg>`;
}
function figuraFoto(L, size = 340) { // la tua foto, in grigio, che si colora a fasce
  foto('me');
  const v = cache.me || '';
  return `<div class="afphoto" style="height:${size}px"><img data-src="me" src="${v}" class="g">
    ${BANDE.map(([k, a, b]) => L[k] ? `<div class="afband" style="top:${a * 100}%;height:${(b - a) * 100}%;opacity:${(0.3 + 0.7 * L[k]).toFixed(2)}"><div style="top:${-a / (b - a) * 100}%;height:${100 / (b - a)}%"><img data-src="me" src="${v}"></div></div>` : '').join('')}</div>`;
}
const fig = (L, size) => (N().q.figFoto ? figuraFoto(L, size) : figura(L, size));
const pct = L => Math.round((L.sonno + L.umore + L.acqua + L.missioni) / 4 * 100);
const MOODN = ['giù', 'così così', 'ok', 'bene', 'benissimo'];
const durata = h => `${Math.floor(h)} h${Math.round((h % 1) * 60) ? ' ' + Math.round((h % 1) * 60) : ''}`;
function bolle(L) {
  const b = (k, cls, nome, val) => `<button class="abolla ${cls} ${L[k] ? 'on' : ''}" data-an="zona" data-z="${k}"><b>${nome}</b><small>${val || 'Tocca'}</small></button>`;
  return b('sonno', 'b1', 'Sonno', L.ore ? durata(L.ore) : '') + b('umore', 'b2', 'Mi sento', L.mood ? MOODN[L.mood - 1] : '') +
    b('acqua', 'b3', 'Acqua', L.bicchieri ? L.bicchieri + '/8' : '') + b('missioni', 'b4', 'Cose fatte', L.tot ? L.fatti + '/' + L.tot : '');
}
function zona(z, k) {
  const L = livelli(k), n = N(), s = n.sonno[k] || {}, S = A.state();
  const chiudi = `<button class="btn" data-an="zchiudi" style="width:100%;margin-top:14px">Fatto</button>`;
  if (z === 'sonno') return `<h3>Quanto hai dormito?</h3>${A.saluteBtn ? A.saluteBtn() : ''}<div class="asleep"><label>A letto<input type="time" data-as="da" data-k="${k}" value="${esc(s.da || '')}"></label><label>Sveglia<input type="time" data-as="a" data-k="${k}" value="${esc(s.a || '')}"></label></div><p class="muted">${L.ore ? 'Hai dormito <b>' + durata(L.ore) + '</b>' : ''}</p>${chiudi}`;
  if (z === 'umore') return `<h3>Come ti senti?</h3><div class="amood">${MOODN.map((m, i) => `<button data-act="mood" data-v="${i + 1}" data-day="${k}" class="${L.mood === i + 1 ? 'on' : ''}">${I.mood(i + 1, 34)}<small>${m}</small></button>`).join('')}</div>${chiudi}`;
  if (z === 'acqua') return `<h3>Quanta acqua?</h3>${A.saluteBtn ? A.saluteBtn() : ''}<div class="awater">${[1, 2, 3, 4, 5, 6, 7, 8].map(i => `<button data-an="acqua" data-k="${k}" data-v="${i}" class="${i <= L.bicchieri ? 'on' : ''}">${ic('drop', 22)}</button>`).join('')}</div><p class="muted">${L.bicchieri} bicchieri su 8</p>${chiudi}`;
  const tasks = (S.logs[k] || []).filter(e => e.type === 'task' && e.status !== 'cancelled' && e.status !== 'migrated'), p = passoDi(k);
  return `<h3>Cose fatte</h3>${p ? `<button class="apasso ${p.done ? 'on' : ''}" data-an="passo" data-o="${p.o.id}" data-p="${p.id}"><span>${p.done ? '✓' : '○'}</span><span><small>passo di oggi · ${esc(p.o.t)}</small><b>${esc(p.t)}</b></span></button>` : ''}
    ${tasks.map(e => `<div class="apassorow ${e.status === 'done' ? 'on' : ''}"><button data-an="tk" data-k="${k}" data-id="${e.id}">${e.status === 'done' ? '✓' : '○'}</button><span>${esc(e.text || '')}</span></div>`).join('')}
    ${!p && !tasks.length ? '<p class="muted">Oggi non hai cose da fare segnate. Le aggiungi nella pagina Oggi, oppure dividi un obiettivo in passi.</p>' : ''}${chiudi}`;
}
let zAperta = null;
function apriZona(z, k) { zAperta = { z, k }; A.sheet(`<div class="azona">${zona(z, k)}</div>`); }
A.afterRender = A.afterRender || [];
A.afterRender.push(() => { const sh = document.getElementById('sheet'); if (zAperta && sh && !sh.classList.contains('hidden') && document.querySelector('#sheetCard .azona')) document.querySelector('#sheetCard .azona').innerHTML = zona(zAperta.z, zAperta.k); else zAperta = null; });

function vOggi() {
  const k = arg || dk(today()), L = livelli(k), n = N(), p = passoDi(k);
  const prev = dk(addDays(fromDk(k), -1)), next = dk(addDays(fromDk(k), 1));
  const F = n.ciclo.inizi.length ? faseDi(dk(today())) : null, rm = n.ruota[mk(today())] || [], rv = rm.filter(Boolean);
  const obT = n.obiettivi.filter(o => !o.chiuso).length;
  const tile = (s2, icn, t, info, extra = '') => `<button class="atile" data-an="nav" data-s="${s2}">${extra || `<span class="mic">${ic(icn)}</span>`}<b>${t}</b><small>${info}</small></button>`;
  const body = `<div class="grow gweek"><button class="gback" data-an="day" data-k="${prev}">‹</button><span>${k === dk(today()) ? 'Oggi' : fmt(fromDk(k), { weekday: 'long' }) + ' ' + dIt(k)}</span><button class="gback" data-an="day" data-k="${next}">›</button></div>
    <div class="gcard afcard"><div class="afstage">${fig(L)}${bolle(L)}</div>
      <div class="afpct"><b>${pct(L)}%</b> <small>parti in grigio, ti riempi di colore</small></div>
      <div class="grow" style="justify-content:center"><button class="glink" data-an="fme">${n.q.figFoto ? 'Cambia la mia foto' : 'Usa una mia foto'}</button>${n.q.figFoto ? '<button class="glink" data-an="fmeno">Torna al disegno</button>' : ''}</div></div>
    ${p ? `<button class="apasso ${p.done ? 'on' : ''}" data-an="passo" data-o="${p.o.id}" data-p="${p.id}"><span>${p.done ? '✓' : '○'}</span><span><small>il passo di oggi · ${esc(p.o.t)}</small><b>${esc(p.t)}</b></span></button>` : ''}
    <div class="atiles">
      ${tile('foto', 'camera', 'Foto del giorno', n.foto[dk(today())] ? 'fatta oggi ✓' : 'aggiungi quella di oggi', n.foto[dk(today())] ? imgBox('f:' + dk(today()), 'tile') : '')}
      ${tile('vision', 'star', 'Vision board', n.vision.length ? n.vision.length + ' tra foto e frasi' : 'foto e frasi del tuo anno')}
      ${tile('obiettivi', 'chart', 'Obiettivi', obT ? obT + ' in corso' : 'dividili in passi')}
      ${tile('ruota', 'sun', 'Ruota della vita', rv.length ? 'media ' + (rv.reduce((a, b) => a + b, 0) / rv.length).toFixed(1) + ' questo mese' : 'com\'è questo mese?')}
      ${tile('ciclo', 'moon', 'Ciclo', F ? 'giorno ' + F.g + ' · ' + FASI[F.f].n.toLowerCase() : 'segna il primo giorno')}
      ${tile('soldi', 'heart', 'Soldi', 'apri Quanto resta')}
      ${tile('quaderni', 'book', 'Quaderni', 'da scrivere o stampare')}
    </div>`;
  return shell(`Il mio ${Y}`, 'tutto il tuo anno, in un posto', body);
}

// ---------- foto del giorno ----------
function vFoto() {
  const m = arg || mk(today()), d1 = fromDk(m + '-01'), gg = new Date(d1.getFullYear(), d1.getMonth() + 1, 0).getDate();
  const off = (d1.getDay() + 6) % 7, k = dk(today()), n = N();
  const celle = [];
  for (let i = 0; i < off; i++) celle.push('<div class="acell vuota"></div>');
  for (let g = 1; g <= gg; g++) { const kk = `${m}-${String(g).padStart(2, '0')}`; celle.push(`<button class="acell ${kk === k ? 'oggi' : ''}" data-an="fday" data-k="${kk}">${n.foto[kk] ? imgBox('f:' + kk) : ''}<span>${g}</span></button>`); }
  const body = `<div class="grow gweek"><button class="gback" data-an="fm" data-m="${mk(addMonths(d1, -1))}">‹</button><span>${MESI[d1.getMonth()]} ${d1.getFullYear()}</span><button class="gback" data-an="fm" data-m="${mk(addMonths(d1, 1))}">›</button></div>
    <div class="gcard"><div class="grow"><h2>Oggi</h2>${n.foto[k] ? `<button class="glink" data-an="fdel" data-k="${k}">Togli</button>` : ''}</div>
      ${n.foto[k] ? imgBox('f:' + k, 'big') : ''}<button class="btn" data-an="fadd" data-k="${k}">${n.foto[k] ? 'Cambia la foto di oggi' : 'Aggiungi la foto di oggi'}</button>
      <p class="muted small">Il tuo caffè, il tuo cielo, il tuo sorriso. Le foto restano su questo dispositivo.</p></div>
    <div class="gcard"><h2>Il mese</h2><div class="awd">${['L', 'M', 'M', 'G', 'V', 'S', 'D'].map(x => `<span>${x}</span>`).join('')}</div><div class="agrid">${celle.join('')}</div>
      <p class="muted small">Tocca un giorno per mettere o cambiare la sua foto.</p>
      <div class="grow"><button class="btn" data-an="fprint" data-m="${m}" data-o="v">Stampa verticale</button><button class="btn ghost" data-an="fprint" data-m="${m}" data-o="o">Stampa orizzontale</button></div></div>`;
  return shell('Foto del giorno', 'il foglio del mese si compone da solo', body);
}
async function stampaFoto(m, o) {
  const d1 = fromDk(m + '-01'), gg = new Date(d1.getFullYear(), d1.getMonth() + 1, 0).getDate(), off = (d1.getDay() + 6) % 7, n = N();
  const cells = [];
  for (let i = 0; i < off; i++) cells.push('<div class="pfc"></div>');
  for (let g = 1; g <= gg; g++) { const kk = `${m}-${String(g).padStart(2, '0')}`; const v = n.foto[kk] ? await DB.get('f:' + kk) : ''; cells.push(`<div class="pfc">${v ? `<img src="${v}">` : ''}<span>${g}</span></div>`); }
  const page = `<div class="ppage pfoto ${o === 'o' ? 'oriz' : ''}"><h1 class="pft">${MESI[d1.getMonth()]} <i>${d1.getFullYear()}</i></h1>
    <div class="pfwd">${['lun', 'mar', 'mer', 'gio', 'ven', 'sab', 'dom'].map(x => `<span>${x}</span>`).join('')}</div><div class="pfg">${cells.join('')}</div><p class="pfs">il mio mese, un giorno alla volta</p></div>`;
  stampa([page], o === 'o' ? 'A4' : 'A5');
}
function stampa(pages, size = 'A5') {
  if (!window.PRINT) return A.flash('Stampa non disponibile qui.');
  window.PRINT.render(pages, { size, holes: size !== 'A4', rings: 6, duplex: false });
  setTimeout(() => { try { window.BUJO_THEME && window.BUJO_THEME.light && window.BUJO_THEME.light(); window.print(); } catch { A.flash('Stampa non disponibile qui.'); } }, 400);
}

// ---------- vision board ----------
function vVision() {
  const n = N(), v = n.vision;
  const body = `<div class="gcard avtitle"><small>${Y}</small><input data-aq="vtitolo" value="${esc(n.q.vtitolo || '')}" placeholder="il mio anno magnetico"></div>
    <div class="avgrid">${v.map(x => `<div class="avitem ${x.img ? '' : 'txt'}">${x.img ? imgBox('v:' + x.id) : `<p>${esc(x.t)}</p>`}${x.img && x.t ? `<small>${esc(x.t)}</small>` : ''}<button class="avdel" data-an="vdel" data-id="${x.id}" aria-label="togli">×</button></div>`).join('')}</div>
    <div class="gcard"><div class="grow"><button class="btn" data-an="vfoto">+ Foto</button><button class="btn ghost" data-an="vfrase">+ Frase</button></div>
      <p class="muted small">Metti le foto dei posti, delle cose e della persona che vuoi essere nel ${Y}. Le foto restano su questo dispositivo, le frasi si vedono ovunque.</p></div>
    <div class="gcard"><h2>E adesso, cosa faccio?</h2><p class="muted">Una vision board da sola resta bella da guardare. Trasforma ogni immagine in un obiettivo con i suoi passi: il passo di oggi compare nella tua figura e in cima alla pagina Oggi.</p><button class="glink" data-an="nav" data-s="obiettivi">Vai agli obiettivi ›</button></div>`;
  return shell('Vision board', 'da guardare ogni giorno', body);
}

// ---------- obiettivi in passi ----------
function passoDi(k) { // il primo passo non fatto del primo obiettivo attivo; se è stato fatto oggi resta visibile come fatto
  const n = N();
  for (const o of n.obiettivi) {
    if (o.chiuso) continue;
    const oggi = o.passi.find(p => p.done === k); if (oggi) return { o, id: oggi.id, t: oggi.t, done: true };
    const p = o.passi.find(p => !p.done); if (p) return { o, id: p.id, t: p.t, done: false };
  }
  return null;
}
function vObiettivi() {
  const n = N();
  const body = `<form id="aObj" class="gcard"><h2>Nuovo obiettivo</h2><input name="t" placeholder="es. Arrivare al C2 di inglese" autocomplete="off"><input name="area" placeholder="area della vita (facoltativo)" autocomplete="off"><button class="btn">Aggiungi</button></form>
    ${n.obiettivi.map(o => { const f = o.passi.filter(p => p.done).length, t = o.passi.length; return `<div class="gcard aobj ${o.chiuso ? 'chiuso' : ''}">
      <div class="grow"><div><b>${esc(o.t)}</b>${o.area ? `<small>${esc(o.area)}</small>` : ''}</div><span class="gcount">${f}/${t}</span></div>
      <div class="abar"><i style="width:${t ? Math.round(f / t * 100) : 0}%"></i></div>
      ${o.passi.map(p => `<div class="apassorow ${p.done ? 'on' : ''}"><button data-an="ptog" data-o="${o.id}" data-p="${p.id}">${p.done ? '✓' : '○'}</button><span>${esc(p.t)}</span>${p.done ? `<small>${dIt(p.done)}</small>` : ''}<button class="nmdel" data-an="pdel" data-o="${o.id}" data-p="${p.id}">×</button></div>`).join('')}
      <form class="aPasso grow" data-o="${o.id}"><input name="t" placeholder="+ un passo piccolo, da fare in un giorno" autocomplete="off"><button class="btn">+</button></form>
      <div class="grow"><button class="glink" data-an="ochiudi" data-o="${o.id}">${o.chiuso ? 'Riapri' : 'Raggiunto ✓'}</button><button class="glink" data-an="odel" data-o="${o.id}">Elimina</button></div></div>`; }).join('') || '<p class="muted" style="text-align:center">Scrivi un obiettivo e dividilo in passi piccoli: ogni giorno ti mostro quello da fare.</p>'}`;
  return shell('Obiettivi in passi', 'ogni giorno il passo da fare', body);
}

// ---------- ruota della vita ----------
const AREE = ['Salute', 'Lavoro', 'Soldi', 'Amore', 'Famiglia', 'Amicizie', 'Crescita', 'Divertimento'];
const ACOL = ['#8ec9a1', '#8fb4e0', '#f2cf6b', '#ee8fae', '#f2a97a', '#c9a5e0', '#7fcbc8', '#f5b3c7'];
function ruotaSvg(v, prev) {
  const c = 110, R = 95, n = AREE.length, pt = (i, r) => { const a = -Math.PI / 2 + (i + 0.5) * 2 * Math.PI / n; return [c + Math.cos(a) * r, c + Math.sin(a) * r]; };
  const sett = (i, r, col, op) => { const a1 = -Math.PI / 2 + i * 2 * Math.PI / n, a2 = a1 + 2 * Math.PI / n; return `<path d="M${c} ${c}L${c + Math.cos(a1) * r} ${c + Math.sin(a1) * r}A${r} ${r} 0 0 1 ${c + Math.cos(a2) * r} ${c + Math.sin(a2) * r}z" fill="${col}" fill-opacity="${op}" stroke="#fff" stroke-width="1.5"/>`; };
  return `<svg class="keep" viewBox="0 0 220 220" width="100%" style="max-width:300px;display:block;margin:0 auto" aria-hidden="true">
    ${AREE.map((_, i) => sett(i, R, ACOL[i], 0.15)).join('')}
    ${[2, 4, 6, 8].map(s => `<circle cx="${c}" cy="${c}" r="${R * s / 10}" fill="none" stroke="#fff" stroke-width=".8"/>`).join('')}
    ${AREE.map((_, i) => v[i] ? sett(i, R * v[i] / 10, ACOL[i], 0.9) : '').join('')}
    ${prev && prev.some(Boolean) ? `<polygon points="${AREE.map((_, i) => pt(i, R * (prev[i] || 0) / 10).join(',')).join(' ')}" fill="none" stroke="#7a2e4c" stroke-width="1.2" stroke-dasharray="3 3"/>` : ''}
  </svg>`;
}
function vRuota() {
  const m = arg || mk(today()), d1 = fromDk(m + '-01'), n = N(), v = n.ruota[m] || [], pm = mk(addMonths(d1, -1)), prev = n.ruota[pm];
  const body = `<div class="grow gweek"><button class="gback" data-an="rm" data-m="${pm}">‹</button><span>${MESI[d1.getMonth()]} ${d1.getFullYear()}</span><button class="gback" data-an="rm" data-m="${mk(addMonths(d1, 1))}">›</button></div>
    <div class="gcard">${ruotaSvg(v, prev)}${prev ? '<p class="muted small" style="text-align:center">La linea tratteggiata è il mese prima.</p>' : ''}</div>
    <div class="gcard"><h2>Da 1 a 10, com'è questa parte della tua vita?</h2>${AREE.map((a, i) => `<div class="arrow"><span style="--c:${ACOL[i]}">${a}</span><div class="arsc">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(s => `<button data-an="rv" data-m="${m}" data-i="${i}" data-v="${s}" class="${v[i] >= s ? 'on' : ''}" style="--c:${ACOL[i]}">${s}</button>`).join('')}</div>${prev && prev[i] && v[i] ? `<small>${v[i] > prev[i] ? '↑' : v[i] < prev[i] ? '↓' : '='}</small>` : '<small></small>'}</div>`).join('')}
      <label class="anote">Cosa voglio migliorare questo mese<textarea data-aq="ruota-${m}" rows="2">${esc(n.q['ruota-' + m] || '')}</textarea></label></div>`;
  return shell('Ruota della vita', 'come va ogni parte, mese dopo mese', body);
}

// ---------- ciclo ----------
const SINTOMI = ['Stanca', 'Dolorante', 'Irritabile', 'Triste', 'Gonfia', 'Affamata', 'Dormo male', 'Con energia', 'Serena', 'Mal di testa'];
const FASI = {
  mestruale: { n: 'Mestruale', t: 'Il rivestimento dell\'utero si sfalda: estrogeni e progesterone sono bassi. È normale sentirsi più stanche.', aiuta: 'Riposo, calore sulla pancia, movimento leggero (camminata, stretching), cibi con ferro.' },
  follicolare: { n: 'Follicolare', t: 'Gli estrogeni salgono, un follicolo matura nell\'ovaio e il rivestimento dell\'utero ricresce. Di solito torna l\'energia.', aiuta: 'Un buon momento per allenamenti più intensi e cose nuove.' },
  ovulatoria: { n: 'Ovulazione', t: 'Gli estrogeni sono al massimo e l\'ovulo viene rilasciato, circa 14 giorni prima del ciclo successivo.', aiuta: 'Energia e voglia di stare con gli altri sono spesso al massimo.' },
  luteale: { n: 'Luteale', t: 'Sale il progesterone; se non c\'è gravidanza, verso la fine calano tutti e due gli ormoni e possono arrivare i sintomi premestruali.', aiuta: 'Sonno regolare, pasti regolari, meno sale e zuccheri, movimento moderato.' }
};
function ciclo() {
  const c = N().ciclo, l = c.inizi.slice().sort();
  const gaps = []; for (let i = 1; i < l.length; i++) { const g = Math.round((fromDk(l[i]) - fromDk(l[i - 1])) / 864e5); if (g >= 18 && g <= 45) gaps.push(g); }
  const len = gaps.length ? Math.round(gaps.slice(-6).reduce((a, b) => a + b, 0) / gaps.slice(-6).length) : (+c.durata || 28);
  const mes = +c.mestr || 5;
  return { l, len, mes, last: l[l.length - 1] };
}
function faseDi(k) {
  const C = ciclo(); if (!C.last || k < C.l[0]) return null;
  let start = C.l.filter(x => x <= k).pop();
  let g = Math.round((fromDk(k) - fromDk(start)) / 864e5) + 1;
  while (g > C.len && start === C.last) { start = dk(addDays(fromDk(start), C.len)); g -= C.len; } // giorni previsti oltre l'ultimo ciclo segnato
  const ov = C.len - 14;
  const f = g <= C.mes ? 'mestruale' : g < ov - 1 ? 'follicolare' : g <= ov + 1 ? 'ovulatoria' : 'luteale';
  return { g, f, len: C.len };
}
function vCiclo() {
  const k = dk(today()), C = ciclo(), F = faseDi(k), c = N().ciclo, note = c.note[k] || [];
  const next = C.last ? (() => { let d = fromDk(C.last); while (d <= today()) d = addDays(d, C.len); return d; })() : null;
  const inCorso = C.last && Math.round((today() - fromDk(C.last)) / 864e5) < C.mes;
  const body = `${A.ponteBtn ? A.ponteBtn('ciclo') : ''}${F ? `<div class="gcard acyc"><div class="acring" style="--p:${Math.round(F.g / F.len * 100)}"><b>Giorno ${F.g}</b><small>su ${F.len}</small></div>
      <div><small>Fase</small><b class="acfase">${FASI[F.f].n}</b>${next ? `<span class="muted">prossimo ciclo verso il ${dIt(dk(next))}</span>` : ''}</div></div>
    <div class="gcard"><h2>Nel tuo corpo</h2><p>${FASI[F.f].t}</p><h2>Cosa ti aiuta</h2><p>${FASI[F.f].aiuta}</p></div>` : `<div class="gcard"><p>Segna il primo giorno dell'ultimo ciclo: da lì calcolo le fasi. Più cicli segni, più la stima diventa precisa.</p></div>`}
    <div class="gcard"><div class="grow"><button class="btn" data-an="cstart">${inCorso ? 'Ciclo segnato ✓' : 'Oggi mi è venuto il ciclo'}</button></div>
      <label class="anote">Oppure scegli la data del primo giorno<input type="date" data-an-date="cdate" max="${k}"></label>
      <div class="asleep"><label>Durata media del ciclo<input type="number" min="21" max="40" data-ac="durata" value="${esc(String(c.durata || 28))}"></label><label>Giorni di mestruazioni<input type="number" min="2" max="9" data-ac="mestr" value="${esc(String(c.mestr || 5))}"></label></div>
      <p class="muted small">${C.l.length >= 2 ? `Dai cicli segnati la durata media è ${C.len} giorni.` : 'Con due cicli segnati la durata la calcolo da sola.'}</p></div>
    <div class="gcard"><h2>Come ti senti oggi?</h2><div class="achips">${SINTOMI.map(s => `<button data-an="csint" data-v="${s}" class="${note.includes(s) ? 'on' : ''}">${s}</button>`).join('')}</div></div>
    ${C.l.length ? `<div class="gcard"><h2>I miei cicli</h2>${C.l.slice().reverse().slice(0, 12).map(x => `<div class="apassorow"><span>${dIt(x)} ${x.slice(0, 4)}</span><button class="nmdel" data-an="cdel" data-k="${x}">×</button></div>`).join('')}</div>` : ''}
    <p class="muted small" style="text-align:center">È una stima basata sulle date: ogni corpo è diverso. Non è un metodo contraccettivo e non sostituisce il medico.</p>`;
  return shell('Ciclo', 'le fasi, come ti senti, cosa ti aiuta', body);
}

// ---------- soldi ----------
function vSoldi() {
  const href = window.BUJO_IPAD ? '../spese/ipad/' : 'spese/';
  const body = `<div class="gcard"><h2>Quanto entra, quanto resta</h2><p>I tuoi soldi li tieni già in <b>Quanto resta</b>: entrate, spese del giorno, scadenze, budget e debiti. Da qui lo apri al volo.</p>
    <a class="btn" href="${href}">Apri Quanto resta</a><p class="muted small">Le spese del giorno le vedi anche nella pagina Oggi.</p></div>`;
  return shell('Soldi', 'quanto entra e dove va', body);
}

// ---------- quaderni ----------
const QUAD = [
  { id: 'lettera', n: `Lettera a me stessa di dicembre ${Y}`, d: 'Scrivila ora, la rileggi a fine anno', tipo: 'testo', righe: 18, domanda: `Cara Elisa di dicembre ${Y}, oggi ti scrivo perché…` },
  { id: '27cose', n: `${String(Y).slice(2)} cose che voglio vivere nel ${Y}`, d: 'Una lista da spuntare durante l\'anno', tipo: 'lista', k: +String(Y).slice(2) },
  { id: '90giorni', n: 'Il mio piano di 90 giorni', d: 'Un obiettivo, 12 settimane, un passo a settimana', tipo: 'settimane' },
  { id: '3giorni', n: 'Ripartire in 3 giorni', d: 'Per quando lascio tutto a metà', tipo: 'campi', campi: ['Giorno 1 · Cosa ho lasciato a metà e perché', 'Giorno 2 · La cosa più piccola che posso fare subito', 'Giorno 3 · L\'ho fatta: come mi sento e cosa viene dopo'] },
  { id: 'mappa', n: `La mia mappa ${Y}`, d: 'Un desiderio per ogni parte della vita', tipo: 'campi', campi: AREE },
  { id: 'difficili', n: 'Per i giorni difficili', d: 'Le cose che mi fanno stare meglio, scritte quando sto bene', tipo: 'lista', k: 12 },
  { id: 'soldi', n: 'Dove vanno i miei soldi', d: 'Tre domande per capire e cambiare', tipo: 'campi', campi: ['Dove vanno i soldi senza che me ne accorga', 'Una spesa che posso togliere o ridurre', 'Per cosa voglio mettere da parte'] },
  { id: 'risparmi', n: 'I miei risparmi da colorare', d: '100 caselle: ne colori una ogni volta che metti da parte', tipo: 'caselle' }
];
function vQuaderni() {
  const q = arg && QUAD.find(x => x.id === arg), n = N(), v = n.q;
  if (!q) return shell('Quaderni', 'da scrivere qui o da stampare', QUAD.map(x => `<button class="gcard aquad" data-an="qopen" data-id="${x.id}"><b>${esc(x.n)}</b><small>${esc(x.d)}</small><span class="glink">›</span></button>`).join(''));
  const key = f => `${q.id}-${f}`;
  let form = '';
  if (q.tipo === 'testo') form = `<textarea data-aq="${key('t')}" rows="14" placeholder="${esc(q.domanda)}">${esc(v[key('t')] || '')}</textarea>${q.id === 'lettera' ? '<p class="muted small">Ti ricordo di rileggerla a dicembre, in cima alla pagina Oggi.</p>' : ''}`;
  if (q.tipo === 'lista') form = Array.from({ length: q.k }, (_, i) => `<div class="aqline"><button data-an="qtog" data-k="${key('c' + i)}" class="${v[key('c' + i)] ? 'on' : ''}">${v[key('c' + i)] ? '✓' : i + 1}</button><input data-aq="${key(i)}" value="${esc(v[key(i)] || '')}"></div>`).join('');
  if (q.tipo === 'campi') form = q.campi.map((c, i) => `<label class="anote">${esc(c)}<textarea data-aq="${key(i)}" rows="2">${esc(v[key(i)] || '')}</textarea></label>`).join('');
  if (q.tipo === 'settimane') form = `<label class="anote">Il mio obiettivo<input data-aq="${key('o')}" value="${esc(v[key('o')] || '')}"></label><label class="anote">Dal giorno<input type="date" data-aq="${key('d')}" value="${esc(v[key('d')] || '')}"></label>` + Array.from({ length: 12 }, (_, i) => `<div class="aqline"><button data-an="qtog" data-k="${key('c' + i)}" class="${v[key('c' + i)] ? 'on' : ''}">${v[key('c' + i)] ? '✓' : 'S' + (i + 1)}</button><input data-aq="${key(i)}" value="${esc(v[key(i)] || '')}" placeholder="settimana ${i + 1}"></div>`).join('');
  if (q.tipo === 'caselle') form = `<div class="aboxes">${Array.from({ length: 100 }, (_, i) => `<button data-an="qtog" data-k="${key('c' + i)}" class="${v[key('c' + i)] ? 'on' : ''}">${i + 1}</button>`).join('')}</div><label class="anote">Ogni casella vale<input data-aq="${key('val')}" value="${esc(v[key('val')] || '')}" placeholder="es. 10 €"></label>`;
  return shell(q.n, q.d, `<div class="gcard aqform">${form}</div><div class="grow"><button class="glink" data-an="nav" data-s="quaderni">‹ Tutti i quaderni</button><button class="btn" data-an="qprint" data-id="${q.id}">Stampa</button></div>`);
}
function stampaQuaderno(id) {
  const q = QUAD.find(x => x.id === id), v = N().q, key = f => `${q.id}-${f}`, righe = (t, n) => { const l = String(t || '').split('\n'); return Array.from({ length: Math.max(n, l.length) }, (_, i) => `<div class="pql">${esc(l[i] || '')}</div>`).join(''); };
  let b = '';
  if (q.tipo === 'testo') b = righe(v[key('t')], q.righe);
  if (q.tipo === 'lista') b = Array.from({ length: q.k }, (_, i) => `<div class="pql"><span class="pqn">${v[key('c' + i)] ? '✓' : i + 1}</span>${esc(v[key(i)] || '')}</div>`).join('');
  if (q.tipo === 'campi') b = q.campi.map((c, i) => `<div class="pqh">${esc(c)}</div>${righe(v[key(i)], 2)}`).join('');
  if (q.tipo === 'settimane') b = `<div class="pqh">Obiettivo</div><div class="pql">${esc(v[key('o')] || '')}</div>` + Array.from({ length: 12 }, (_, i) => `<div class="pql"><span class="pqn">S${i + 1}</span>${esc(v[key(i)] || '')}</div>`).join('');
  if (q.tipo === 'caselle') b = `<div class="pqbox">${Array.from({ length: 100 }, (_, i) => `<span class="${v[key('c' + i)] ? 'on' : ''}">${i + 1}</span>`).join('')}</div>`;
  stampa([`<div class="ppage pquad"><h1 class="pft">${esc(q.n)}</h1>${b}</div>`], 'A5');
}

A.anno = { livelli, disegno, apriZona, passoDi, pct, foto: k => foto(k), imgBox, scegliFoto, put: (k, v) => DB.put(k, v).then(() => { cache[k] = v; }), del: k => DB.del(k).then(() => { delete cache[k]; }) };
A.views.anno = () => ({ oggi: vOggi, foto: vFoto, vision: vVision, obiettivi: vObiettivi, ruota: vRuota, ciclo: vCiclo, soldi: vSoldi, quaderni: vQuaderni }[sub] || vOggi)();

// ---------- in cima a Oggi ----------
A.dayTop.push(key => {
  if (key !== dk(today())) return '';
  const p = passoDi(key), L = livelli(key), c = N().ciclo, F = c.inizi.length ? faseDi(key) : null;
  let h = `<button class="card lunacard" data-an="nav" data-s="oggi">${fig(L, 56)}<span><b>La mia giornata · ${pct(L)}%</b><small>${p && !p.done ? 'Passo di oggi: ' + esc(p.t) : 'sonno, acqua, umore, cose fatte'}</small></span><span class="glink">›</span></button>`;
  if (F && (F.f === 'mestruale' || F.g >= F.len - 2)) h += `<button class="card lunacard" data-an="nav" data-s="ciclo"><span><b>Ciclo · ${FASI[F.f].n}</b><small>giorno ${F.g}</small></span><span class="glink">›</span></button>`;
  if (key.slice(5) >= '12-01' && N().q['lettera-t']) h += `<button class="card lunacard" data-an="qopen" data-id="lettera"><span><b>È dicembre: rileggi la tua lettera</b><small>l'hai scritta a inizio anno</small></span><span class="glink">›</span></button>`;
  return h;
});

// ---------- eventi ----------
let tmr = null;
const later = () => { clearTimeout(tmr); tmr = setTimeout(() => A.save(), 500); };
document.addEventListener('input', e => {
  const el = e.target, n = N(), ds = el.dataset || {};
  if (ds.aq) { n.q[ds.aq] = el.value; later(); }
  else if (ds.as) { const s = n.sonno[ds.k] = n.sonno[ds.k] || {}; s[ds.as] = el.value; later(); }
  else if (ds.ac) { n.ciclo[ds.ac] = +el.value || ''; later(); }
});
document.addEventListener('change', e => {
  const el = e.target, ds = el.dataset || {};
  if (ds.as || ds.ac) { A.save(); A.render(); }
  if (ds.anDate === 'cdate' && el.value) { const c = N().ciclo; if (!c.inizi.includes(el.value)) c.inizi.push(el.value); A.save(); A.render(); }
});
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-an]'); if (!b) return;
  const n = N(), ds = b.dataset, o = ds.o && n.obiettivi.find(x => x.id === ds.o), k = dk(today());
  switch (ds.an) {
    case 'nav': return go(ds.s);
    case 'day': return go('oggi', ds.k);
    case 'zona': return apriZona(ds.z, ds.k || (sub === 'oggi' && arg) || k);
    case 'zchiudi': zAperta = null; return A.closeSheet();
    case 'tk': { const e2 = (A.state().logs[ds.k] || []).find(x => x.id === ds.id); if (e2) { e2.status = e2.status === 'done' ? 'open' : 'done'; A.save(); A.render(); } return; }
    case 'fme': return scegliFoto(async v => { await DB.put('me', v); cache.me = v; n.q.figFoto = 1; A.save(); A.render(); A.flash('Scegli una foto intera, dalla testa ai piedi ✦'); });
    case 'fmeno': n.q.figFoto = 0; A.save(); return A.render();
    case 'acqua': n.acqua[ds.k] = (n.acqua[ds.k] || 0) === +ds.v ? +ds.v - 1 : +ds.v; A.save(); return A.render();
    case 'passo': case 'ptog': { const p = o && o.passi.find(x => x.id === ds.p); if (!p) return; p.done = p.done ? '' : k; A.save(); if (p.done) A.flash('Un passo in più ✦'); return A.render(); }
    case 'pdel': o.passi = o.passi.filter(x => x.id !== ds.p); A.save(); return A.render();
    case 'ochiudi': o.chiuso = !o.chiuso; A.save(); if (o.chiuso) A.flash('Obiettivo raggiunto! ✦'); return A.render();
    case 'odel': if (!(await A.askYes('Eliminare questo obiettivo con i suoi passi?'))) return; n.obiettivi = n.obiettivi.filter(x => x.id !== ds.o); A.save(); return A.render();
    case 'fm': return go('foto', ds.m);
    case 'fadd': case 'fday': return scegliFoto(async v => { await DB.put('f:' + ds.k, v); cache['f:' + ds.k] = v; n.foto[ds.k] = 1; A.save(); A.render(); });
    case 'fdel': await DB.del('f:' + ds.k); delete cache['f:' + ds.k]; delete n.foto[ds.k]; A.save(); return A.render();
    case 'fprint': return stampaFoto(ds.m, ds.o);
    case 'vfoto': return scegliFoto(async v => { const id = uid(); await DB.put('v:' + id, v); cache['v:' + id] = v; const t = await A.askText('Una parola o una frase per questa foto (facoltativa)', ''); n.vision.push({ id, img: 1, t: t || '' }); A.save(); A.render(); });
    case 'vfrase': { const t = await A.askText('La tua frase per il ' + Y, ''); if (!t) return; n.vision.push({ id: uid(), t }); A.save(); return A.render(); }
    case 'vdel': { const x = n.vision.find(v => v.id === ds.id); if (x && x.img) DB.del('v:' + x.id); n.vision = n.vision.filter(v => v.id !== ds.id); A.save(); return A.render(); }
    case 'rm': return go('ruota', ds.m);
    case 'rv': { const r = n.ruota[ds.m] = n.ruota[ds.m] || []; r[+ds.i] = +ds.v; for (let i = 0; i < AREE.length; i++) if (r[i] == null) r[i] = 0; A.save(); return A.render(); }
    case 'cstart': if (!n.ciclo.inizi.includes(k)) n.ciclo.inizi.push(k); A.save(); return A.render();
    case 'cdel': n.ciclo.inizi = n.ciclo.inizi.filter(x => x !== ds.k); A.save(); return A.render();
    case 'csint': { const l = n.ciclo.note[k] = n.ciclo.note[k] || []; const i = l.indexOf(ds.v); if (i >= 0) l.splice(i, 1); else l.push(ds.v); A.save(); return A.render(); }
    case 'qopen': return go('quaderni', ds.id);
    case 'qtog': n.q[ds.k] = !n.q[ds.k]; A.save(); return A.render();
    case 'qprint': return stampaQuaderno(ds.id);
  }
});
document.addEventListener('submit', e => {
  const f = e.target, n = N();
  if (f.id === 'aObj') { e.preventDefault(); const t = f.elements.t.value.trim(); if (!t) return; n.obiettivi.push({ id: uid(), t, area: f.elements.area.value.trim(), passi: [] }); A.save(); return A.render(); }
  if (f.classList && f.classList.contains('aPasso')) { e.preventDefault(); const t = f.elements.t.value.trim(), o = n.obiettivi.find(x => x.id === f.dataset.o); if (!t || !o) return; o.passi.push({ id: uid(), t, done: '' }); A.save(); A.render(); setTimeout(() => { const nf = document.querySelector(`.aPasso[data-o="${o.id}"] input`); if (nf) nf.focus(); }, 50); }
});
})();

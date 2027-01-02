/* App collegate: il journal come punto di partenza per le altre app che usi.
   Ogni collegamento è un pulsante con il nome che vuoi tu (es. "La mia skincare") che apre un'altra app:
   - con un comando rapido dell'iPhone (per le app come Lovi: il comando contiene solo "Apri app")
   - oppure con un indirizzo (per le tue web app: Lista Furba, InTurno, Coach…).
   Il pulsante compare dove scegli: nella Beauty, nel cruscotto, nella pagina Oggi. */
(() => {
'use strict';
const A = window.BUJO, I = window.ICONS;
const { esc, uid } = A;
const ic = (n, s = 18) => I.ic(n, s);
const DOVE = [['beauty', 'Nella Beauty'], ['suoni', 'In Meditazione e respiri'], ['ciclo', 'Nel Ciclo'], ['crescita', 'In Crescita personale'], ['cruscotto', 'Nel cruscotto del Menu'], ['oggi', 'In cima alla pagina Oggi']];
const BASE = [
  { nome: 'La mia skincare', app: 'Lovi', come: 'comando', val: 'Lovi', dove: ['beauty'], icona: 'face' },
  { nome: 'La mia meditazione', app: '7Mind', come: 'comando', val: '7Mind', dove: ['suoni', 'cruscotto'], icona: 'lotus' },
  { nome: 'Il mio ciclo', app: 'Igino', come: 'comando', val: 'Igino', dove: ['ciclo'], icona: 'moon' },
  { nome: 'Impara qualcosa di nuovo', app: 'GenK', come: 'comando', val: 'GenK', dove: ['crescita'], icona: 'book' }
];
const P = () => { // aggiunge una volta sola i collegamenti di base che non ci sono ancora
  const S = A.state(); S.ponti = S.ponti || []; S.pontiBase = S.pontiBase || [];
  BASE.forEach(b => { if (!S.pontiBase.includes(b.app)) { S.pontiBase.push(b.app); if (!S.ponti.some(p => p.app === b.app)) S.ponti.push(Object.assign({ id: uid() }, JSON.parse(JSON.stringify(b)))); } });
  // un collegamento per app: se due dispositivi li hanno creati insieme, ne tengo uno solo
  const visti = new Set(); S.ponti = S.ponti.filter(p => { const k = String(p.app || p.nome).toLowerCase(); if (visti.has(k)) return false; visti.add(k); return true; });
  if (!S.pontiV2) { S.pontiV2 = 1; S.ponti.forEach(p => { if (p.app === 'Lovi') p.dove = (p.dove || []).filter(d => d !== 'cruscotto'); }); } // la skincare ora sta dentro Self-care
  S.ponti.forEach(p => { if (p.app === 'Lovi' && p.icona === 'drop') p.icona = 'face'; if (p.app === '7Mind' && p.icona === 'moon') p.icona = 'lotus'; });
  return S.ponti; };
const href = p => (p.diretto ? p.diretto : p.come === 'comando' ? 'shortcuts://run-shortcut?name=' + encodeURIComponent(p.val || p.app) : p.val);
// indirizzi con cui alcune app si aprono direttamente, senza passare da Comandi: non tutte li hanno, si provano
const PROVE = { lovi: ['lovi://', 'com.lovi.Lovi://', 'lovicare://', 'lovi.care://'], '7mind': ['sevenmind://', 'sevenmind-app://', 'com.sevenmind.app://', 'sevenMind://'] };
const prove = p => PROVE[String(p.app || '').toLowerCase().replace(/\s/g, '')] || [String(p.app || '').toLowerCase().replace(/[^a-z0-9]/g, '') + '://'];
const btn = (p, cls = 'ponte') => `<a class="${cls}" href="${esc(href(p))}" data-ponte="${p.id}"><span class="pic">${ic(p.icona || 'sparkle', 20)}</span><span><b>${esc(p.nome)}</b><small>si apre ${esc(p.app)} ›</small></span></a>`;
A.ponteBtn = dove => P().filter(p => (p.dove || []).includes(dove) && (p.val || p.come === 'comando')).map(p => btn(p)).join('');
A.ponteApri = app => { const p = P().find(x => String(x.app).toLowerCase() === String(app).toLowerCase()); if (p) location.href = href(p); else A.goto.ponti(); };
A.ponteNav = () => P().filter(p => (p.dove || []).includes('cruscotto')).map(p => `<a class="crnav" href="${esc(href(p))}"><span>${ic(p.icona || 'sparkle', 22)}</span><b>${esc((t => t.charAt(0).toUpperCase() + t.slice(1))(p.nome.replace(/^la mia |^il mio |^le mie |^i miei /i, '')))}</b></a>`).join('');
A.dayTop.push(key => (key === A.dk(A.today()) ? A.ponteBtn('oggi') : ''));

const provaBox = p => p.come === 'comando' ? `<details class="pdir" ${p.diretto ? '' : 'open'}><summary>${p.diretto ? 'Si apre direttamente ✓' : 'Aprirla direttamente, senza vedere Comandi'}</summary>
        <p class="muted small">Alcune app hanno un indirizzo tutto loro che le apre subito. ${esc(p.app)} non lo dice pubblicamente, quindi proviamo: tocca le prove una alla volta. Se si apre ${esc(p.app)}, torna qui e tocca «Funziona».</p>
        ${prove(p).map((u, i) => `<div class="pprova"><a class="nmpill" href="${esc(u)}">Prova ${i + 1}</a><button class="nmpill" data-pa="ok" data-id="${p.id}" data-u="${esc(u)}">${p.diretto === u ? '✓ in uso' : 'Funziona'}</button></div>`).join('')}
        ${p.diretto ? `<button class="glink" data-pa="nodir" data-id="${p.id}">Torna al comando rapido</button>` : `<p class="muted small">Se nessuna prova apre ${esc(p.app)}, l'app non ha un indirizzo suo: resta il comando rapido, che passa per un attimo da Comandi.</p>`}</details>` : '';
let ed = null;
function vPonti() {
  const L = P(), e = ed && L.find(p => p.id === ed);
  const form = `<form id="pForm" class="gcard" data-id="${e ? e.id : ''}"><h2>${e ? 'Modifica collegamento' : 'Nuovo collegamento'}</h2>
    <label class="anote">Nome del pulsante<input name="nome" value="${esc(e ? e.nome : '')}" placeholder="es. La mia skincare" required></label>
    <label class="anote">App da aprire<input name="app" value="${esc(e ? e.app : '')}" placeholder="es. Lovi" required></label>
    <label class="anote">Come si apre<select name="come"><option value="comando" ${!e || e.come === 'comando' ? 'selected' : ''}>con un comando rapido (app dell'App Store)</option><option value="link" ${e && e.come === 'link' ? 'selected' : ''}>con un indirizzo (web app)</option></select></label>
    <label class="anote">Nome del comando rapido, oppure indirizzo<input name="val" value="${esc(e ? e.val : '')}" placeholder="es. Lovi  oppure  https://…"></label>
    <div class="anote">Dove compare</div>${DOVE.map(([k, l]) => `<label class="xchk"><input type="checkbox" name="d_${k}" ${e ? ((e.dove || []).includes(k) ? 'checked' : '') : k === 'cruscotto' ? 'checked' : ''}> ${l}</label>`).join('')}
    ${e ? provaBox(e) : ''}<button class="btn">${e ? 'Salva' : 'Aggiungi'}</button>${e ? ` <button type="button" class="glink" data-pa="del" data-id="${e.id}">Elimina</button> <button type="button" class="glink" data-pa="annulla">Annulla</button>` : ''}</form>`;
  const body = `<div class="gcard"><p>Il journal diventa il punto di partenza: da qui apri le altre app che usi, con il nome che dai tu. Per esempio "La mia skincare" apre Lovi.</p></div>
    ${e ? '' : L.map(p => `<div class="gcard pcard">${btn(p)}<div class="pmeta"><small>${p.diretto ? 'si apre direttamente' : p.come === 'comando' ? 'comando rapido «' + esc(p.val || p.app) + '»' : esc(p.val || 'manca l\'indirizzo')} · ${(p.dove || []).map(d => (DOVE.find(x => x[0] === d) || [, d])[1].toLowerCase()).join(', ') || 'da nessuna parte'}</small><button class="glink" data-pa="ed" data-id="${p.id}">Modifica</button></div>
      ${provaBox(p)}</div>`).join('')}
    ${form}
    <details class="gcard xguide" ${L.some(p => p.come === 'comando') ? 'open' : ''}><summary>Come preparo il comando rapido (una volta sola)</summary><ol>
      <li>Apri l'app <b>Comandi</b> sull'iPhone e tocca <b>+</b> in alto a destra.</li>
      <li>Tocca <b>Aggiungi azione</b>, cerca <b>Apri app</b> e toccala.</li>
      <li>Tocca la parola <b>App</b> nell'azione e scegli l'app, per esempio <b>Lovi</b> o <b>7Mind</b>.</li>
      <li>In alto tocca il nome del comando e chiamalo esattamente come qui sopra, per esempio <b>Lovi</b> o <b>7Mind</b>. Tocca <b>Fine</b>. Serve un comando per ogni app.</li>
      <li>Torna nel journal e tocca il pulsante: la prima volta l'iPhone ti chiede il permesso, rispondi <b>Consenti sempre</b>.</li></ol>
      <p class="muted small">Per le tue web app (Lista Furba, InTurno, il Coach…) non serve il comando: scegli "con un indirizzo" e incolla il link.</p></details>`;
  return `<div class="glow xtra"><div class="ghead"><div><h1>App collegate</h1><div class="gsub">apri le tue app dal journal</div></div></div>${body}</div>`;
}
A.views.ponti = vPonti;
A.goto = A.goto || {}; A.goto.ponti = () => { ed = null; A.setView('ponti'); window.scrollTo(0, 0); };

document.addEventListener('click', e => {
  const b = e.target.closest('[data-pa]'); if (!b) return;
  const ds = b.dataset;
  if (ds.pa === 'ed') { ed = ds.id; A.render(); return window.scrollTo(0, 0); }
  if (ds.pa === 'annulla') { ed = null; return A.render(); }
  if (ds.pa === 'ok') { const p = P().find(x => x.id === ds.id); if (p) { p.diretto = ds.u; A.save(); A.flash(`Perfetto: ${p.app} si apre direttamente ✓`); } return A.render(); }
  if (ds.pa === 'nodir') { const p = P().find(x => x.id === ds.id); if (p) { delete p.diretto; A.save(); } return A.render(); }
  if (ds.pa === 'del') { A.state().ponti = P().filter(p => p.id !== ds.id); ed = null; A.save(); return A.render(); }
});
document.addEventListener('submit', e => {
  const f = e.target; if (f.id !== 'pForm') return; e.preventDefault();
  const v = k => String((f.elements[k] || {}).value || '').trim();
  const o = { nome: v('nome'), app: v('app'), come: v('come'), val: v('val') || (v('come') === 'comando' ? v('app') : ''), dove: DOVE.map(d => d[0]).filter(k => f.elements['d_' + k] && f.elements['d_' + k].checked) };
  if (o.come === 'link' && o.val && !/^[a-z]+:/i.test(o.val)) o.val = 'https://' + o.val;
  if (f.dataset.id) Object.assign(P().find(p => p.id === f.dataset.id), o); else P().push(Object.assign({ id: uid(), icona: 'sparkle' }, o));
  ed = null; A.save(); A.flash('Collegamento salvato ✓'); A.render();
});
})();

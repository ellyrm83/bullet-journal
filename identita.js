/* "La nuova me": invece di una lista di obiettivi, descrivi la persona che vuoi diventare
   (come pensa, decide, si veste, si muove, la sua routine, come si parla),
   lasci andare una convinzione e ogni giorno fai una scelta coerente con lei.
   Le sue abitudini si possono mandare al tracker Abitudini o alla Routine del giorno. */
(() => {
'use strict';
const A = window.BUJO, I = window.ICONS;
const { esc, uid, dk, fromDk, addDays, today, fmt } = A;
const ic = (n, s = 18) => I.ic(n, s);
const N = () => { const S = A.state(); const n = S.nuova = S.nuova || {}; n.d = n.d || {}; n.hab = n.hab || []; n.days = n.days || {}; return n; };

let sub = 'home';
const cur = () => (document.querySelector('#tabs .active') || {}).dataset?.view;
A.sub = (old => () => (cur() === 'identita' ? 'identita:' + sub : old()))(A.sub || (() => ''));
function go(s) { sub = s || 'home'; A.setView('identita'); window.scrollTo(0, 0); }
A.goto = A.goto || {}; A.goto.identita = go;

const ANNO = today().getMonth() >= 10 ? today().getFullYear() + 1 : today().getFullYear();
const DOM = [
  ['pensa', 'Come pensa', 'Cosa si dice quando una cosa va storta? Cosa dà per scontato su di sé?'],
  ['decide', 'Come prende le decisioni', 'Veloce o con calma? Chi ascolta? A cosa dice di no?'],
  ['veste', 'Come si veste', 'Colori, capi, come si prepara la mattina'],
  ['atteggia', 'Come si muove e si atteggia', 'Postura, voce, come entra in una stanza, come risponde'],
  ['mattina', 'La sua morning routine', 'Una cosa per riga: diventano voci da aggiungere alla routine'],
  ['rapporto', 'Che rapporto ha con se stessa', 'Come si tratta, come si concede il riposo'],
  ['dialogo', 'Il suo dialogo interiore', 'Le frasi che si ripete. Scrivile in prima persona, al presente']
];
const DOMANDE = [
  'Cosa farebbe oggi la nuova me davanti alla prima cosa difficile della giornata?',
  'Quale piccola cosa farebbe oggi, anche se nessuno la vede?',
  'A cosa direbbe di no oggi?',
  'Come si parlerebbe oggi dopo un errore?',
  'Come si vestirebbe oggi, anche solo per sé?',
  'Che cosa sceglierebbe di mangiare, bere, ascoltare oggi?',
  'Come vivrebbe il turno di oggi, con i colleghi e i passeggeri?'
];
const domanda = k => DOMANDE[(fromDk(k).getDate() + fromDk(k).getMonth()) % DOMANDE.length];

function streak() {
  const n = N(); let s = 0, d = today();
  if (!(n.days[dk(d)] || {}).ok) d = addDays(d, -1);
  while ((n.days[dk(d)] || {}).ok) { s++; d = addDays(d, -1); }
  return s;
}
function ensureRoutine() { const S = A.state(); if (!S.glow || !S.glow.rituals) { try { A.goto.glow && A.views.glow && A.views.glow(); } catch {} } return (A.state().glow || {}).rituals; }

function vHome() {
  const n = N(), d = n.d, k = dk(today()), t = n.days[k] || {};
  const S = A.state(), rit = (S.glow && S.glow.rituals) || [];
  const inTracker = h => S.habits.some(x => x.name.toLowerCase() === h.t.toLowerCase());
  const inRoutine = h => rit.some(x => x.t.toLowerCase() === h.t.toLowerCase());
  const ta = (key, ph, rows = 2) => `<textarea data-nm="${key}" rows="${rows}" placeholder="${esc(ph)}">${esc(d[key] || '')}</textarea>`;
  const mattina = String(d.mattina || '').split('\n').map(x => x.trim()).filter(Boolean);
  return `<div class="glow nme">
    <div class="ghead"><div><h1>La nuova me</h1><div class="gsub">la persona che divento nel ${ANNO}</div></div></div>

    <div class="gcard"><div class="grow"><h2>Oggi</h2><span class="gcount">${ic('sparkle', 15)} <b>${streak()}</b> ${streak() === 1 ? 'giorno' : 'giorni'}</span></div>
      <p class="gq">${esc(domanda(k))}</p>
      <textarea data-nd="${k}" rows="2" placeholder="La mia scelta di oggi, da nuova me…">${esc(t.s || '')}</textarea>
      <button class="btn ${t.ok ? 'ghost' : ''}" data-n="ok" data-k="${k}">${t.ok ? '✓ Fatto, l\'ho scelto' : 'L\'ho fatto'}</button></div>

    <div class="gcard"><h2>Cosa lascio andare</h2>
      <label>La convinzione che lascio nel ${ANNO - 1}${ta('lascio', 'es. «Non sono abbastanza brava per…»')}</label>
      <label>Quella che prendo al suo posto${ta('prendo', 'es. «Imparo in fretta e me lo merito»')}</label></div>

    <div class="gcard"><h2>Chi è la nuova me</h2>
      <p class="muted small">Non una lista di obiettivi: descrivi la persona che ha già quello che vuoi. Si salva da solo.</p>
      <label>In una frase, chi è${ta('chi', 'es. Una donna calma, in forma, che si fida di sé', 2)}</label>
      ${DOM.map(([key, l, ph]) => `<label>${l}${ta(key, ph, key === 'mattina' ? 4 : 2)}</label>`).join('')}
      ${mattina.length ? `<div class="nmadd"><small>Dalla sua morning routine:</small>${mattina.map(x => { const on = rit.some(r => r.t.toLowerCase() === x.toLowerCase()); return `<button class="nmpill ${on ? 'on' : ''}" data-n="tomorn" data-t="${esc(x)}">${on ? '✓ ' : '+ '}${esc(x)}</button>`; }).join('')}<small class="muted">Tocca per aggiungerle alla Routine del giorno (mattina).</small></div>` : ''}</div>

    <div class="gcard"><h2>Le sue abitudini</h2>
      <form id="nmHab" class="grow"><input name="t" placeholder="es. 10 minuti di lettura in inglese" autocomplete="off"><button class="btn">+</button></form>
      ${n.hab.length ? n.hab.map(h => `<div class="nmhab"><span>${esc(h.t)}</span>
        <button class="nmpill ${inTracker(h) ? 'on' : ''}" data-n="totrack" data-id="${h.id}">${inTracker(h) ? '✓' : '+'} Abitudini</button>
        <button class="nmpill ${inRoutine(h) ? 'on' : ''}" data-n="torout" data-id="${h.id}">${inRoutine(h) ? '✓' : '+'} Routine</button>
        <button class="nmdel" data-n="hdel" data-id="${h.id}" aria-label="elimina">×</button></div>`).join('') : '<p class="muted">Scrivi le abitudini della nuova me. Poi le mandi al tracker Abitudini (le segni ogni giorno) o alla Routine del giorno.</p>'}</div>

    <div class="gcard rnota"><b>Da sapere.</b> Il video parla della «legge dell'assunzione» di Neville Goddard: è una pratica spirituale, non una legge scientifica. Il lato pratico che funziona è comportarsi già come la persona che vuoi essere, una scelta alla volta. L'«effetto Pigmalione» (Rosenthal e Jacobson, 1968) esiste, ma gli studi successivi l'hanno trovato più piccolo di quanto si pensava.</div>
  </div>`;
}
A.views.identita = () => vHome();

// in cima a Oggi, finché la scelta del giorno non è fatta
A.dayTop.push(key => {
  const n = N();
  if (key !== dk(today()) || !(n.d.chi || n.d.pensa) || (n.days[key] || {}).ok) return '';
  return `<button class="card gmini" data-n="open">${ic('sparkle', 22)}<span><b>La nuova me</b><small>${esc(domanda(key))}</small></span><span class="glink">›</span></button>`;
});

// ---------- eventi ----------
let tmr = null;
document.addEventListener('input', e => {
  const el = e.target, n = N();
  if (el.dataset.nm) n.d[el.dataset.nm] = el.value;
  else if (el.dataset.nd) { const t = n.days[el.dataset.nd] = n.days[el.dataset.nd] || {}; t.s = el.value; }
  else return;
  clearTimeout(tmr); tmr = setTimeout(() => A.save(), 500);
});
document.addEventListener('change', e => { if (e.target.dataset.nm === 'mattina') { A.save(); A.render(); } });
document.addEventListener('click', e => {
  const b = e.target.closest('[data-n]'); if (!b) return;
  const n = N(), S = A.state(), ds = b.dataset, h = ds.id && n.hab.find(x => x.id === ds.id);
  switch (ds.n) {
    case 'open': return go('home');
    case 'ok': { const t = n.days[ds.k] = n.days[ds.k] || {}; t.ok = !t.ok; A.save(); if (t.ok) A.flash('Una scelta da nuova me ✦'); return A.render(); }
    case 'totrack': if (!S.habits.some(x => x.name.toLowerCase() === h.t.toLowerCase())) { S.habits.push({ id: uid(), name: h.t }); A.save(); A.flash('Aggiunta alle Abitudini'); } return A.render();
    case 'torout': case 'tomorn': {
      const t = ds.n === 'tomorn' ? ds.t : h.t, r = ensureRoutine();
      if (r && !r.some(x => x.t.toLowerCase() === t.toLowerCase())) { r.push({ id: uid(), t, w: 'm', core: false }); A.save(); A.flash('Aggiunta alla Routine del giorno'); }
      return A.render();
    }
    case 'hdel': n.hab = n.hab.filter(x => x.id !== ds.id); A.save(); return A.render();
  }
});
document.addEventListener('submit', e => {
  if (e.target.id !== 'nmHab') return; e.preventDefault();
  const v = String(new FormData(e.target).get('t') || '').trim(); if (!v) return;
  N().hab.push({ id: uid(), t: v }); A.save(); A.render();
});
})();

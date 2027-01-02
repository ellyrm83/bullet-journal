/* Crescita personale: le lingue (minuti di studio, parole nuove con il ripasso a intervalli)
   e gli appunti dalle leggi universali di Camilla Brossa e dal suo libro Antropotech. */
(() => {
'use strict';
const A = window.BUJO, I = window.ICONS;
const { esc, uid, dk, fromDk, addDays, today } = A;
const C = () => { const S = A.state(), c = S.crescita = S.crescita || {}; c.lingue = c.lingue || [{ id: 'en', nome: 'Inglese', livello: '', obiettivo: 'C2', min: 15 }]; c.studio = c.studio || {}; c.parole = c.parole || []; c.appunti = c.appunti || []; return c; };
const GAP = [1, 2, 4, 8, 16, 32]; // giorni tra un ripasso e l'altro, scatola per scatola
let sub = 'lingue', arg = null, rip = null;
const cur = () => (document.querySelector('#tabs .active') || {}).dataset?.view;
A.sub = (old => () => (cur() === 'crescita' ? 'crescita:' + sub + ':' + (arg || '') : old()))(A.sub || (() => ''));
function go(s, a = null) { sub = s; arg = a; rip = null; A.setView('crescita'); window.scrollTo(0, 0); }
A.goto = A.goto || {}; A.goto.crescita = go;
const shell = (t, s2, body) => `<div class="glow xtra"><div class="ghead"><div><h1>${t}</h1>${s2 ? `<div class="gsub">${s2}</div>` : ''}</div></div>${body}</div>`;
const minDi = (k, id) => ((C().studio[k] || {})[id]) || 0;
function serie(id, minimo) { let n = 0, d = today(); if (minDi(dk(d), id) < minimo) d = addDays(d, -1); while (minDi(dk(d), id) >= minimo) { n++; d = addDays(d, -1); } return n; }
const daRipassare = id => C().parole.filter(p => p.l === id && (!p.next || p.next <= dk(today())));

function vLingue() {
  const c = C(), k = dk(today());
  if (rip) return vRipasso();
  const body = c.lingue.map(L => {
    const m = minDi(k, L.id), s = serie(L.id, L.min || 15), due = daRipassare(L.id).length, tot = c.parole.filter(p => p.l === L.id).length;
    const sette = [6, 5, 4, 3, 2, 1, 0].map(i => { const d = addDays(today(), -i), v = minDi(dk(d), L.id); return `<div><i style="height:${Math.min(100, v / Math.max(1, L.min || 15) * 100)}%" class="${v >= (L.min || 15) ? 'ok' : ''}"></i><span>${'DLMMGVS'[d.getDay()]}</span></div>`; }).join('');
    return `<div class="gcard"><div class="grow"><h2>${esc(L.nome)}</h2><span class="gcount">obiettivo ${esc(L.obiettivo || '—')}</span></div>
      <div class="asleep"><label>Il mio livello<input data-cl="livello" data-id="${L.id}" value="${esc(L.livello || '')}" placeholder="es. B2"></label><label>Obiettivo<input data-cl="obiettivo" data-id="${L.id}" value="${esc(L.obiettivo || '')}"></label><label>Minuti al giorno<input type="number" min="5" max="180" data-cl="min" data-id="${L.id}" value="${L.min || 15}"></label></div>
      <div class="clog"><b>${m}</b><span>minuti oggi su ${L.min || 15}${s ? ` · ${s} ${s === 1 ? 'giorno' : 'giorni'} di fila` : ''}</span></div>
      <div class="achips">${[5, 10, 15, 30].map(v => `<button data-cr2="add" data-id="${L.id}" data-v="${v}">+${v} min</button>`).join('')}${m ? `<button data-cr2="add" data-id="${L.id}" data-v="-5">−5</button>` : ''}</div>
      <div class="xbars cbars">${sette}</div>
      <h2 style="margin-top:12px">Parole nuove</h2><p class="muted small">${tot} parole · ${due ? `<b>${due} da ripassare oggi</b>` : 'niente da ripassare oggi'}</p>
      ${due ? `<button class="btn" data-cr2="rip" data-id="${L.id}">Ripassa ora</button>` : ''}
      <form class="cParola" data-id="${L.id}"><div class="asleep"><input name="w" placeholder="parola o frase" autocomplete="off"><input name="m" placeholder="significato" autocomplete="off"></div><input name="e" placeholder="esempio (facoltativo)" autocomplete="off"><button class="btn ghost">Aggiungi</button></form>
      ${c.parole.filter(p => p.l === L.id).slice(-6).reverse().map(p => `<div class="xrow"><span><b>${esc(p.w)}</b><small>${esc(p.m)}${p.e ? ' · ' + esc(p.e) : ''}</small></span><button class="nmdel" data-cr2="pdel" data-id="${p.id}">×</button></div>`).join('')}</div>`;
  }).join('') + `<form id="cLinguaF" class="gcard"><h2>Un'altra lingua</h2><div class="grow"><input name="n" placeholder="es. Spagnolo" autocomplete="off"><button class="btn">+</button></div></form>
    <p class="muted small" style="text-align:center">Le parole tornano da ripassare dopo 1, 2, 4, 8, 16 e 32 giorni: se la sai va avanti, se no ricomincia. È il metodo del ripasso a intervalli.</p>`;
  return shell('Lingue', 'un po\' ogni giorno', (A.ponteBtn ? A.ponteBtn('crescita') : '') + body);
}
function vRipasso() {
  const L = C().lingue.find(x => x.id === rip.l), p = C().parole.find(x => x.id === rip.q[0]);
  if (!p) { rip = null; A.flash('Ripasso finito ✦'); return vLingue(); }
  const body = `<div class="gcard crip"><small>${esc(L ? L.nome : '')} · ne restano ${rip.q.length}</small><p class="cw">${esc(p.w)}</p>
    ${rip.vedi ? `<p class="cm">${esc(p.m)}</p>${p.e ? `<p class="muted">${esc(p.e)}</p>` : ''}<div class="grow"><button class="btn ghost" data-cr2="no">Non la sapevo</button><button class="btn" data-cr2="si">La sapevo ✓</button></div>` : `<button class="btn" data-cr2="vedi">Mostra il significato</button>`}</div>
    <button class="glink" data-cr2="stop">‹ Basta per oggi</button>`;
  return shell('Ripasso', '', body);
}

const LEGGI_N = ['Legge dell\'attrazione', 'Legge della vibrazione', 'Legge dell\'intenzione', 'Legge dell\'azione ispirata', 'Legge del distacco', 'Legge della gratitudine', 'Legge dello specchio', 'Legge della corrispondenza', 'Legge di causa ed effetto', 'Legge del ritmo', 'Legge della polarità', 'Legge del ricevere'];
function vAppunti() {
  const c = C(), L0 = [['attrazione', 'Attrazione'], ['vibrazione', 'Vibrazione'], ['intenzione', 'Intenzione'], ['azione', 'Azione ispirata'], ['distacco', 'Distacco'], ['gratitudine', 'Gratitudine'], ['specchio', 'Specchio'], ['corrispondenza', 'Corrispondenza'], ['causa', 'Causa ed effetto'], ['ritmo', 'Ritmo'], ['polarita', 'Polarità'], ['ricevere', 'Ricevere']];
  const body = `<div class="gcard"><p>Qui raccogli quello che impari dalla serie sulle leggi universali di Camilla Brossa e dal suo libro <i>Antropotech</i>: una nota per ogni legge o capitolo, con le tue parole.</p>
      <button class="glink" data-cr2="leggi">Apri Le leggi della manifestazione ›</button></div>
    <form id="cAppF" class="gcard"><h2>Nuovo appunto</h2>
      <label class="anote">Di cosa parla<input name="t" list="cLeggi" placeholder="es. Legge del distacco, oppure Capitolo 3" autocomplete="off" required></label>
      <datalist id="cLeggi">${LEGGI_N.map(n => `<option value="${n}">`).join('')}<option value="Antropotech · capitolo "></datalist>
      <label class="anote">Cosa ho capito<textarea name="x" rows="4" placeholder="Scrivilo con parole tue: ti resta di più"></textarea></label>
      <label class="anote">Come la metto in pratica<textarea name="p" rows="2"></textarea></label>
      <button class="btn">Salva</button></form>
    ${c.appunti.slice().reverse().map(a => `<div class="gcard"><div class="grow"><h3 style="margin:0">${esc(a.t)}</h3><button class="nmdel" data-cr2="adel" data-id="${a.id}">×</button></div><small class="muted">${a.d ? fromDk(a.d).toLocaleDateString('it-IT', { day: 'numeric', month: 'long' }) : ''}</small>${a.x ? `<p>${esc(a.x).replace(/\n/g, '<br>')}</p>` : ''}${a.p ? `<p class="clp"><b>In pratica:</b> ${esc(a.p)}</p>` : ''}</div>`).join('') || '<p class="muted" style="text-align:center">Ancora nessun appunto.</p>'}`;
  return shell('Leggi universali', 'i miei appunti da Camilla Brossa', body);
}
A.views.crescita = () => ({ lingue: vLingue, appunti: vAppunti }[sub] || vLingue)();

A.dayTop.push(key => {
  if (key !== dk(today())) return '';
  return C().lingue.filter(L => minDi(key, L.id) < (L.min || 15)).slice(0, 1).map(L => { const d = daRipassare(L.id).length; return `<button class="card lunacard" data-cr2="nav" data-s="lingue"><span><b>${esc(L.nome)} · ${minDi(key, L.id)}/${L.min || 15} min</b><small>${d ? d + ' parole da ripassare' : 'un po\' ogni giorno'}</small></span><span class="glink">›</span></button>`; }).join('');
});

let tmr = null;
document.addEventListener('input', e => { const el = e.target, ds = el.dataset || {}; if (!ds.cl) return; const L = C().lingue.find(x => x.id === ds.id); if (!L) return; L[ds.cl] = ds.cl === 'min' ? Math.max(5, +el.value || 15) : el.value; clearTimeout(tmr); tmr = setTimeout(() => A.save(), 500); });
document.addEventListener('click', e => {
  const b = e.target.closest('[data-cr2]'); if (!b) return;
  const ds = b.dataset, c = C(), k = dk(today());
  switch (ds.cr2) {
    case 'nav': return go(ds.s);
    case 'leggi': return A.goto.manif && A.goto.manif('leggi');
    case 'add': { const s = c.studio[k] = c.studio[k] || {}; s[ds.id] = Math.max(0, (s[ds.id] || 0) + +ds.v); A.save(); const L = c.lingue.find(x => x.id === ds.id); if (L && s[ds.id] >= (L.min || 15) && +ds.v > 0) A.flash('Obiettivo di oggi fatto ✦'); return A.render(); }
    case 'pdel': c.parole = c.parole.filter(p => p.id !== ds.id); A.save(); return A.render();
    case 'rip': rip = { l: ds.id, q: daRipassare(ds.id).map(p => p.id), vedi: false }; return A.render();
    case 'vedi': rip.vedi = true; return A.render();
    case 'si': case 'no': { const p = c.parole.find(x => x.id === rip.q[0]); if (p) { p.b = ds.cr2 === 'si' ? Math.min(GAP.length - 1, (p.b || 0) + 1) : 0; p.next = dk(addDays(today(), ds.cr2 === 'si' ? GAP[p.b] : 1)); } rip.q.shift(); rip.vedi = false; A.save(); if (!rip.q.length) { rip = null; A.flash('Ripasso finito ✦'); } return A.render(); }
    case 'stop': rip = null; return A.render();
    case 'adel': c.appunti = c.appunti.filter(a => a.id !== ds.id); A.save(); return A.render();
  }
});
document.addEventListener('submit', e => {
  const f = e.target, c = C(), v = n => String((f.elements[n] || {}).value || '').trim();
  if (f.classList.contains('cParola')) { e.preventDefault(); if (!v('w')) return; c.parole.push({ id: uid(), l: f.dataset.id, w: v('w'), m: v('m'), e: v('e'), b: 0, next: dk(addDays(today(), 1)) }); A.save(); A.render(); setTimeout(() => { const i = document.querySelector(`.cParola[data-id="${f.dataset.id}"] input`); if (i) i.focus(); }, 30); return; }
  if (f.id === 'cLinguaF') { e.preventDefault(); if (!v('n')) return; c.lingue.push({ id: uid(), nome: v('n'), livello: '', obiettivo: '', min: 15 }); A.save(); return A.render(); }
  if (f.id === 'cAppF') { e.preventDefault(); if (!v('t')) return; c.appunti.push({ id: uid(), t: v('t'), x: v('x'), p: v('p'), d: dk(today()) }); A.save(); A.flash('Appunto salvato ✓'); return A.render(); }
});
})();

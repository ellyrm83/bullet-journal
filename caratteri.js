/* Carattere della scrittura: lo sceglie Elisa (Menu → Carattere, oppure sotto il foglio della penna).
   Vale per tutte le voci del journal, scritte con la tastiera, con la penna o arrivate dal calendario. */
(() => {
'use strict';
const A = window.BUJO;
// [chiave, nome Google Fonts, grandezza rispetto al normale, gruppo]
const C = [
  ['Sacramento', 1.3, 'Corsivi'], ['Parisienne', 1.08, 'Corsivi'], ['Allura', 1.3, 'Corsivi'], ['Satisfy', 1.02, 'Corsivi'], ['Cookie', 1.2, 'Corsivi'],
  ['Playball', 1, 'Corsivi'], ['Marck Script', 1.05, 'Corsivi'], ['Dancing Script', 1.05, 'Corsivi'],
  ['Patrick Hand', 0.98, 'Stampatello minuscolo'], ['Handlee', 0.95, 'Stampatello minuscolo'], ['Kalam', 0.88, 'Stampatello minuscolo'], ['Caveat', 1.12, 'Stampatello minuscolo'],
  ['Shadows Into Light', 0.98, 'Stampatello minuscolo'], ['Indie Flower', 0.95, 'Stampatello minuscolo'], ['Architects Daughter', 0.82, 'Stampatello minuscolo'], ['Delius', 0.86, 'Stampatello minuscolo'],
  ['Nunito', 0.82, 'Semplici'], ['Quicksand', 0.84, 'Semplici'], ['Cormorant Garamond', 1, 'Semplici'], ['Playfair Display', 0.84, 'Semplici']
];
const MISURE = [['0.88', 'Piccolo'], ['1', 'Medio'], ['1.18', 'Grande']];
const set = () => A.state().settings || {};
const trova = n => C.find(c => c[0] === n);
const fam = n => `'${n}',cursive`;
const url = l => 'https://fonts.googleapis.com/css?family=' + l.map(n => n.replace(/ /g, '+')).join('|') + '&display=swap';
function carica(id, l) {
  let k = document.getElementById(id);
  if (!k) { k = document.createElement('link'); k.rel = 'stylesheet'; k.id = id; document.head.appendChild(k); }
  if (k.getAttribute('href') !== url(l)) k.setAttribute('href', url(l));
}
let messo = '';
function applica() {
  const c = trova(set().carattere), m = +set().carMisura || 1, chi = c ? c[0] + m : '';
  if (chi === messo) return; messo = chi;
  let st = document.getElementById('carStile');
  if (!st) { st = document.createElement('style'); st.id = 'carStile'; document.head.appendChild(st); }
  if (!c) { st.textContent = ''; return; }
  carica('carUno', [c[0]]);
  const px = b => Math.round(b * c[1] * m * 10) / 10 + 'px', f = `font-family:${fam(c[0])}!important;font-style:normal!important;font-weight:400!important;letter-spacing:0!important;line-height:1.25!important;`;
  st.textContent = `html .hw,html .hw.pen,html .pen,html .entry .txt,html .scr-txt,html .linein input,html .ppaper .add input{${f}font-size:${px(21)}!important}
html .plist.small .hw,html .hl .hw{font-size:${px(19)}!important}
html .focusin,html .motto{font-family:${fam(c[0])}!important;font-style:normal;font-weight:400}
html .sheet-card h3{${f}font-size:${px(27)}!important}
html .gform textarea,html .gform .gnum input,html .nme textarea,html #rForm textarea{${f}font-size:${px(20)}!important;line-height:1.4!important}
html .entry .txt .time,html .entry .txt .muted{font-family:var(--sans);font-size:13px}`;
}
function scegli(n) { set().carattere = n; applica(); A.save(); }
const tutti = () => carica('carTutti', C.map(c => c[0]));
const gruppi = () => ['Corsivi', 'Stampatello minuscolo', 'Semplici'].map(g => [g, C.filter(c => c[2] === g)]);
const stile = c => `font-family:${fam(c[0])};font-size:${Math.round(23 * c[1])}px`;

function apri() {
  tutti();
  const dis = () => {
    const ora = set().carattere, m = String(set().carMisura || 1);
    A.sheet(`<div class="carbox"><div class="cartesta"><b>Scegli il carattere</b><button class="btn" data-car-ok="1">Fatto ✓</button></div>
      <div class="carmis">${MISURE.map(([v, l]) => `<button class="scr-b${v === m ? ' on' : ''}" data-car-m="${v}">${l}</button>`).join('')}</div>
      <div class="carlista">${gruppi().map(([g, l]) => `<div class="cargr">${g}</div>${l.map(c => `<button class="carriga${c[0] === ora ? ' on' : ''}" data-car="${c[0]}"><span style="${stile(c)}">Turno alle 15, poi la spesa</span><small>${c[0]}${c[0] === ora ? ' ✓' : ''}</small></button>`).join('')}`).join('')}</div></div>`);
    const b = document.querySelector('.carbox');
    b.onclick = e => {
      const t = e.target.closest('button'); if (!t) return;
      if (t.getAttribute('data-car-ok')) { A.closeSheet(); return A.render(); }
      if (t.getAttribute('data-car')) scegli(t.getAttribute('data-car'));
      if (t.getAttribute('data-car-m')) { set().carMisura = +t.getAttribute('data-car-m'); applica(); A.save(); if (!set().carattere) scegli('Patrick Hand'); }
      const y = b.querySelector('.carlista').scrollTop; dis(); const n = document.querySelector('.carlista'); if (n) n.scrollTop = y;
    };
  };
  dis();
}
A.caratteri = { apri, applica, scegli, tutti, lista: C, stile, ora: () => set().carattere || '' };
document.addEventListener('visibilitychange', () => { if (!document.hidden) applica(); });
// il corsivo scelto da Elisa (lo stesso di "Il mio focus"); si cambia quando si vuole da Menu → Carattere
if (!set().carattere && A.state().settings) A.state().settings.carattere = 'Dancing Script';
setInterval(applica, 5000); // la scelta può arrivare da un altro dispositivo
applica();
})();

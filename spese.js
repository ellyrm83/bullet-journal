/* Spese nel Bullet Journal: in Oggi una scheda con le spese del giorno (scritte a mano e fisse che scadono),
   e nel Menu il pulsante per aprire "Quanto resta" (cartella spese/). I dati stanno in spese-dati.js. */
(() => {
'use strict';
const A = window.BUJO, D = window.SPESE;
if (!A || !D) return;
const { esc, dk, today } = A;
const CAT = { spesa: 'Spesa', casa: 'Casa', bollette: 'Bollette', auto: 'Auto', salute: 'Salute', svago: 'Svago', figli: 'Figli', vestiti: 'Vestiti', animali: 'Animali', rate: 'Rate', abb: 'Abbonamenti', altro: 'Altro' };
const cats = X => { const o = Object.assign({}, CAT); delete o.altro; Object.keys(X).forEach(k => { if (X[k].k === 'cat') o[k] = X[k].n; }); o.altro = 'Altro'; return o; };
const eur = c => { const s = (Math.abs(c) / 100).toFixed(2).split('.'); return (c < 0 ? '−' : '') + s[0].replace(/\B(?=(\d{3})+$)/g, '.') + ',' + s[1] + ' €'; };
const parse = t => { t = String(t || '').replace(/[€\s]/g, ''); if (t.indexOf(',') >= 0) t = t.replace(/\./g, '').replace(',', '.'); else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, ''); return /^\d+(\.\d{0,2})?$/.test(t) ? Math.round(Number(t) * 100) : NaN; };
const mi = m => Number(m.slice(0, 4)) * 12 + Number(m.slice(5, 7));

// spese fisse che cadono in quel giorno
function fixed(X, key) {
  const m = key.slice(0, 7), g = Number(key.slice(8)), last = new Date(Number(key.slice(0, 4)), Number(key.slice(5, 7)), 0).getDate(), out = [];
  Object.keys(X).forEach(id => {
    const f = X[id];
    if (f.k !== 'fix' || f.t !== 'out' || f.x || Math.min(f.g, last) !== g || m < f.st || (f.en && m > f.en) || (mi(m) - mi(f.st)) % f.ev || X[id + '_' + m]) return;
    let a = f.h[0].a; f.h.forEach(h => { if (h.m <= m) a = h.a; });
    out.push({ id, n: f.n, a, au: f.au });
  });
  return out;
}
const HREF = window.BUJO_IPAD ? '../spese/ipad/' : 'spese/';
let last = null, draft = { a: '', n: '', c: 'spesa' };

function inner(key) {
  const X = D.all(), t = dk(today()), CT = cats(X);
  const mv = Object.keys(X).filter(id => X[id].k === 'mov' && X[id].t === 'out' && X[id].d === key).map(id => Object.assign({ id }, X[id])).sort((a, b) => (a.at || 0) - (b.at || 0));
  const fx = fixed(X, key), tot = mv.concat(fx).reduce((s, x) => s + x.a, 0);
  const st = D.state(), warn = st === 'nokey' ? 'Le spese restano solo su questo dispositivo: collega la chiave in Menu → Impostazioni.' : st === 'auth' ? 'La chiave di GitHub non funziona più: rimettila in Menu → Impostazioni.' : '';
  return `<h2>Spese del giorno</h2>${mv.length || fx.length ? `<b class="sptot">${eur(tot)}</b>` : ''}
    <ul class="splist">${mv.map(x => `<li><span>${esc(x.n || CT[x.c] || 'Spesa')}</span><b>${eur(x.a)}</b><button data-spdel="${esc(x.id)}" aria-label="Elimina ${esc(x.n || 'spesa')}">×</button></li>`).join('')}
    ${fx.map(x => `<li class="spfix"><span>${esc(x.n)} <small>${x.au ? (key <= t ? 'addebito automatico' : 'in automatico') : 'da pagare'}</small></span><b>${eur(x.a)}</b><i></i></li>`).join('')}</ul>
    ${mv.length || fx.length ? '' : '<p class="muted">Nessuna spesa segnata.</p>'}
    <form class="spadd" data-key="${key}"><input id="spA" inputmode="decimal" autocomplete="off" placeholder="0,00 €" aria-label="Importo" value="${esc(draft.a)}"><input id="spN" autocomplete="off" maxlength="80" placeholder="Che cos'era?" aria-label="Che cos'era" value="${esc(draft.n)}"><select id="spC" aria-label="Categoria">${Object.keys(CT).map(c => `<option value="${esc(c)}"${c === draft.c ? ' selected' : ''}>${esc(CT[c])}</option>`).join('')}</select><button class="btn" type="submit">Segna</button></form>
    ${warn ? `<p class="muted">${warn}</p>` : ''}${HREF ? `<a class="splink" href="${HREF}">Apri Quanto resta</a>` : ''}`;
}
A.dayExtras.push(key => { last = key; return `<div class="card spcard" id="spCard">${inner(key)}</div>`; });

// aggiorna solo la scheda, senza ridisegnare la pagina e senza togliere il cursore a chi sta scrivendo
function refresh() {
  const c = document.getElementById('spCard'); if (!c || !last) return;
  const f = document.activeElement; if (f && c.contains(f) && /^sp[AN]$/.test(f.id)) return;
  c.innerHTML = inner(last);
}
D.onChange(refresh);
document.addEventListener('input', e => { const k = { spA: 'a', spN: 'n', spC: 'c' }[e.target.id]; if (k) draft[k] = e.target.value; });
document.addEventListener('submit', e => {
  const f = e.target; if (!f.classList || !f.classList.contains('spadd')) return;
  e.preventDefault(); e.stopPropagation();
  const a = parse(document.getElementById('spA').value);
  if (!(a > 0)) { A.flash('Scrivi l\'importo, per esempio 12,50.'); return; }
  const n = document.getElementById('spN').value.trim(), c = document.getElementById('spC').value;
  draft = { a: '', n: '', c }; if (document.activeElement) document.activeElement.blur();
  D.put('b' + A.uid(), { k: 'mov', t: 'out', a, c, n, d: f.dataset.key, at: Date.now() });
  refresh(); A.flash('Segnato: ' + (n || cats(D.all())[c] || 'Spesa') + ' ' + eur(a));
}, true);
document.addEventListener('click', async e => {
  const b = e.target.closest && e.target.closest('[data-spdel]');
  if (b) { if (await A.askYes('Eliminare questa spesa?')) { D.del(b.dataset.spdel); refresh(); } return; }
  if (e.target.closest && e.target.closest('[data-spopen]')) { if (HREF) location.href = HREF; else { A.setView('day', today()); } }
});

// pulsante nel Menu
const ic = window.ICONS ? window.ICONS.ic('chart', 26) : '';
const menu = A.views.menu;
if (menu) A.views.menu = async () => (await menu()).replace(/<\/div>\s*$/, `<section class="mgroup"><h2 style="--gc:#F0D2E4">I miei conti</h2><div class="mtiles"><button class="mtile" data-spopen style="--gc:#F0D2E4"><span class="mic">${ic}</span><b>${HREF ? 'Quanto resta' : 'Spese del giorno'}</b><small>${HREF ? 'budget, scadenze, debiti' : 'nella pagina Oggi'}</small></button></div></section></div>`);

const css = document.createElement('style');
css.textContent = '.spcard{position:relative}.sptot{float:right;font-size:20px;margin-top:4px}.splist{list-style:none;margin:6px 0;padding:0;clear:both}.splist li{display:-webkit-flex;display:flex;-webkit-align-items:center;align-items:center;padding:7px 0;border-bottom:1px dashed var(--line)}.splist span{-webkit-flex:1;flex:1;min-width:0}.splist b{white-space:nowrap;margin-left:10px}.splist small{opacity:.75}.splist button,.splist i{width:36px;min-height:32px;border:0;background:none;color:inherit;font-size:20px}.spadd{display:-webkit-flex;display:flex;-webkit-flex-wrap:wrap;flex-wrap:wrap;margin:10px -3px 0}.spadd>*{margin:3px;min-height:44px;font-size:16px;box-sizing:border-box}.spadd input,.spadd select{border:1px solid var(--line);border-radius:10px;background:transparent;color:inherit;padding:6px 10px;min-width:0}#spA{width:104px}#spN{-webkit-flex:1 1 130px;flex:1 1 130px}#spC{-webkit-flex:1 1 110px;flex:1 1 110px}#spC option{color:#222;background:#fff}.splink{display:inline-block;margin-top:8px;padding:8px 0;color:inherit;font-weight:600}';
document.head.appendChild(css);
if (document.getElementById('page')) A.render();
})();

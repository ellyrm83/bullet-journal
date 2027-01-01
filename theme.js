/* Temi dell'app: "witchy" (scuro, gotico) e "carta" (chiaro, quello originale).
   Il tema scuro ricolora i fogli di stile, gli stili scritti nelle pagine e le illustrazioni,
   così non serve riscrivere ogni sezione. Le pagine da stampare restano chiare (risparmio d'inchiostro). */
(() => {
'use strict';
const KEY = 'bujo.theme';
// 'rosa' planner rosa (predefinito), 'strega' chiaro witchy, 'notte' scuro, 'carta' quello originale
const theme = () => { let t; try { t = localStorage.getItem(KEY); } catch {} return t === 'notte' || t === 'carta' || t === 'strega' ? t : 'rosa'; };
const isWitch = () => theme() === 'notte'; // solo il tema scuro ricolora le pagine
window.BUJO_THEME = {
  get: theme,
  set(t) { try { localStorage.setItem(KEY, t); } catch {} location.reload(); }
};
// colore del journal (sui temi chiari): ricolora i rosa nella tinta scelta
const colore = () => { try { return localStorage.getItem('bujo.colore') || 'rosa'; } catch { return 'rosa'; } };
const TINTE = { ocra: [38, .62], salvia: [105, .24], blu: [212, .45], malva: [292, .26], nude: [16, .38], grigio: [300, .03] };
const MODE = isWitch() ? 'dark' : TINTE[colore()] ? 'tint' : null;
window.BUJO_THEME.colore = colore;
if (!MODE) return;

// ---------- conversione dei colori ----------
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
function parse(s) {
  s = s.trim();
  let m = s.match(/^#([0-9a-f]{3,8})$/i);
  if (m) {
    let h = m[1];
    if (h.length <= 4) h = h.split('').map(c => c + c).join('');
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1];
  }
  m = s.match(/^rgba?\(([^)]+)\)$/i);
  if (m) { const p = m[1].split(/[\s,/]+/).filter(Boolean).map(parseFloat); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; }
  return null;
}
function toHsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn, s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn);
  const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
function fromHsl(h, s, l) {
  h = ((h % 360) + 360) % 360 / 360;
  const f = (p, q, t) => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < .5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  if (!s) return [l, l, l].map(x => Math.round(x * 255));
  const q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  return [f(p, q, h + 1 / 3), f(p, q, h), f(p, q, h - 1 / 3)].map(x => Math.round(x * 255));
}
const towards = (h, t, k) => { let d = ((t - h + 540) % 360) - 180; return h + d * k; };
// kind: 'ui' per testi, sfondi e bordi; 'art' per le illustrazioni (diventano "pietre preziose" su fondo scuro)
function mapColor(rgba, kind) {
  const [h, s, l] = toHsl(rgba);
  if (MODE === 'tint') {
    if (s < .14 || !(h >= 285 || h <= 22)) return rgba[3] < 1 ? `rgba(${rgba[0]},${rgba[1]},${rgba[2]},${rgba[3]})` : '#' + rgba.slice(0, 3).map(x => Math.round(x).toString(16).padStart(2, '0')).join('');
    const [th, ts] = TINTE[colore()], [r2, g2, b2] = fromHsl(th, clamp(s * ts / .6, 0, .9), l);
    return rgba[3] < 1 ? `rgba(${r2},${g2},${b2},${+rgba[3].toFixed(3)})` : '#' + [r2, g2, b2].map(x => x.toString(16).padStart(2, '0')).join('');
  }
  let H = h, S = s, L = l;
  if (kind === 'art') {
    if (l >= .6) { H = towards(h, 285, .25); S = clamp(s * .75, .18, .5); L = .26 + (l - .6) * .45; }
    else if (l <= .5) { H = s < .12 ? 42 : h; S = s < .12 ? .35 : clamp(s, 0, .45); L = .74 - l * .25; }
    else { S = clamp(s, 0, .55); L = .58; }
  } else if (kind === 'text') {
    if (l >= .6) { H = towards(h, 285, .3); S = clamp(s, 0, .3); L = Math.max(.88, l * .95); }
    else if (l <= .45) { H = s < .15 ? 285 : h; S = clamp(s, .08, .3); L = .9 - l * .42; }
    else { H = towards(h, 285, .15); S = clamp(s, .2, .55); L = .74; }
  } else {
    // 'bg' (sfondi e bordi) e 'var' (variabili, usate sia per sfondi sia per testi)
    if (l >= .6) { H = towards(h, 278, .4); S = clamp(s * .6, .08, .32); L = .085 + (l - .6) * .32; }
    else if (l <= .45) { H = s < .15 ? 280 : h; S = clamp(s, .12, .45); L = kind === 'var' ? .55 : .3 + l * .3; }
    else { H = towards(h, 285, .15); S = clamp(s, .2, .5); L = kind === 'var' ? .55 : .45; }
  }
  const [r, g, b] = fromHsl(H, S, clamp(L));
  return rgba[3] < 1 ? `rgba(${r},${g},${b},${+rgba[3].toFixed(3)})` : '#' + [r, g, b].map(x => x.toString(16).padStart(2, '0')).join('');
}
const cache = new Map();
function recolorValue(v, kind = 'bg') {
  if (!v || !/#|rgb/i.test(v)) return v;
  const k = kind + v; if (cache.has(k)) return cache.get(k);
  const out = v.replace(/#[0-9a-f]{3,8}\b|rgba?\([^)]*\)/gi, m => { const c = parse(m); return c ? mapColor(c, kind) : m; });
  cache.set(k, out); return out;
}

// ---------- fogli di stile ----------
const PROPS = ['color', 'background-color', 'background-image', 'background', 'border-color', 'border-top-color', 'border-bottom-color', 'border-left-color', 'border-right-color',
  'outline-color', 'box-shadow', 'fill', 'stroke', 'text-decoration-color', 'caret-color', 'accent-color'];
const doneRules = new WeakSet();
const swaps = []; // [stile, proprietà, valore chiaro, valore scuro, priorità]
function recolorRules(rules) {
  for (const r of rules) {
    if (doneRules.has(r)) continue; doneRules.add(r);
    if (r.media) { if (/print/.test(r.media.mediaText) && !/screen/.test(r.media.mediaText)) continue; recolorRules(r.cssRules); continue; }
    if (!r.style || !r.selectorText || (MODE === 'tint' ? /#print|\.ppage|\.keep\b|\.stk/ : /#print|\.ppage|th-witch|th-dark|th-rosa|\.keep\b|\.wsc|\.stk/).test(r.selectorText)) continue;
    for (let i = 0; i < r.style.length; i++) {
      const p = r.style[i];
      if (p.startsWith('--') || PROPS.includes(p) || /color$/.test(p)) {
        const v = r.style.getPropertyValue(p), nv = recolorValue(v, p === 'fill' || p === 'stroke' ? 'art' : p === 'color' || p === 'caret-color' ? 'text' : p.startsWith('--') ? 'var' : 'bg');
        if (nv !== v) { const pr = r.style.getPropertyPriority(p); swaps.push([r.style, p, v, nv, pr]); r.style.setProperty(p, nv, pr); }
      }
    }
  }
}
function recolorSheets() {
  for (const sh of document.styleSheets) {
    if (sh.ownerNode?.dataset?.keep != null) continue;
    try { if (sh.ownerNode?.closest?.('#print')) continue; recolorRules(sh.cssRules); } catch { /* fogli esterni (font) */ }
  }
}

// ---------- elementi delle pagine ----------
const ATTR = ['fill', 'stroke', 'stop-color', 'flood-color'];
const mine = new WeakMap(); // valori già ricolorati da qui, per non ricolorarli due volte
function setOnce(el, a, kind) {
  const v = el.getAttribute(a); if (!v) return;
  const m = mine.get(el) || {}; if (m[a] === v) return;
  const nv = a === 'style' ? v.split(';').map(d => { const i = d.indexOf(':'); if (i < 0) return d; const prop = d.slice(0, i).trim().toLowerCase();
    return d.slice(0, i + 1) + recolorValue(d.slice(i + 1), kind === 'art' && (prop === 'fill' || prop === 'stroke') ? 'art' : prop === 'color' ? 'text' : prop.startsWith('--') ? 'var' : kind === 'art' ? 'art' : 'bg'); }).join(';') : recolorValue(v, kind);
  m[a] = nv; mine.set(el, m);
  if (nv !== v) { el.setAttribute('data-wl-' + a, v); el.setAttribute(a, nv); }
}
function fixEl(el) {
  if (el.nodeType !== 1 || el.closest('#print, .keep')) return;
  const inSvg = el instanceof SVGElement;
  if (el.hasAttribute('style')) setOnce(el, 'style', inSvg ? 'art' : 'bg');
  if (inSvg) ATTR.forEach(a => setOnce(el, a, 'art'));
  if (el.tagName === 'STYLE' && !el.closest('#print')) queueMicrotask(recolorSheets);
}
function fixTree(root) {
  if (root.nodeType !== 1) return;
  fixEl(root);
  root.querySelectorAll('[style],[fill],[stroke],[stop-color],style').forEach(fixEl);
}
const mo = new MutationObserver(list => {
  for (const m of list) {
    if (m.type === 'childList') m.addedNodes.forEach(fixTree);
    else if (m.type === 'attributes') fixEl(m.target);
  }
});
function start() {
  recolorSheets();
  fixTree(document.body);
  mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'fill', 'stroke'] });
}
// ---------- stampa: sempre su base bianca, con i colori chiari originali ----------
let printing = false;
function toLight() {
  if (printing) return; printing = true; mo.disconnect();
  // se il telefono non avvisa la fine della stampa, si torna allo scuro al primo tocco
  setTimeout(() => window.addEventListener('pointerdown', toDark, { once: true }), 800);
  document.documentElement.classList.remove('th-witch', 'th-dark');
  swaps.forEach(([st, p, light, , pr]) => st.setProperty(p, light, pr));
  document.querySelectorAll('[data-wl-style],[data-wl-fill],[data-wl-stroke],[data-wl-stop-color]').forEach(el => {
    ['style', 'fill', 'stroke', 'stop-color'].forEach(a => { const o = el.getAttribute('data-wl-' + a); if (o != null) { el.setAttribute('data-wd-' + a, el.getAttribute(a) || ''); el.setAttribute(a, o); } });
  });
}
function toDark() {
  if (!printing) return; printing = false;
  document.documentElement.classList.add('th-witch', 'th-dark');
  swaps.forEach(([st, p, , dark, pr]) => st.setProperty(p, dark, pr));
  document.querySelectorAll('[data-wd-style],[data-wd-fill],[data-wd-stroke],[data-wd-stop-color]').forEach(el => {
    ['style', 'fill', 'stroke', 'stop-color'].forEach(a => { const d = el.getAttribute('data-wd-' + a); if (d != null) { el.setAttribute(a, d); el.removeAttribute('data-wd-' + a); } });
  });
  mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'fill', 'stroke'] });
}
if (MODE === 'dark') {
window.addEventListener('beforeprint', toLight);
window.addEventListener('afterprint', toDark);
try { matchMedia('print').addEventListener('change', e => (e.matches ? toLight() : toDark())); } catch {}
window.BUJO_THEME.light = toLight; window.BUJO_THEME.dark = toDark;
}
const css = document.querySelector('link[rel=stylesheet][href*="style.css"]');
if (css && !css.sheet) css.addEventListener('load', start); else start();
})();

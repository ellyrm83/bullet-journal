/* Adesivi "dolci" disegnati a mano (originali): tazza con marshmallow, alberello, ghirlanda con scritta,
   fiocco, biscotti, bastoncino di zucchero, pacchetto, stella, cuore, tè, fiori, nuvoletta.
   Ognuno ha il bordo bianco da adesivo e una leggera ombra. */
(() => {
'use strict';
const W = (body, vb = '0 0 100 100') => `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" class="stk keep" aria-hidden="true"><g stroke="#fff" stroke-width="7" stroke-linejoin="round" paint-order="stroke">${body}</g></svg>`;
const S = {
  tazza: W(`<path d="M18 40h52v26a20 20 0 0 1-20 20h-12a20 20 0 0 1-20-20z" fill="#E7819F"/><path d="M70 48h6a10 10 0 0 1 0 20h-7" fill="none" stroke="#E7819F" stroke-width="7"/>
    <ellipse cx="44" cy="40" rx="26" ry="6" fill="#8A5A44" stroke="none"/><rect x="26" y="30" width="12" height="12" rx="3" fill="#FFF6F1" stroke="none" transform="rotate(-12 32 36)"/>
    <rect x="40" y="28" width="12" height="12" rx="3" fill="#FFE3EC" stroke="none" transform="rotate(10 46 34)"/><rect x="52" y="32" width="11" height="11" rx="3" fill="#FFF6F1" stroke="none"/>
    <path d="M24 56c6 4 34 4 40 0" fill="none" stroke="#F7B6C8" stroke-width="3" stroke-linecap="round"/><circle cx="34" cy="64" r="2.2" fill="#fff" stroke="none"/><circle cx="50" cy="68" r="2.2" fill="#fff" stroke="none"/>`),
  albero: W(`<path d="M50 10l26 40H62l18 26H20l18-26H24z" fill="#4E7A5C"/><rect x="44" y="76" width="12" height="12" rx="2" fill="#9A6B4F"/>
    <g stroke="none"><circle cx="40" cy="44" r="5" fill="#F4A6BF"/><circle cx="60" cy="38" r="4.5" fill="#FFE2EA"/><circle cx="34" cy="66" r="5" fill="#E7819F"/><circle cx="56" cy="62" r="5.5" fill="#F4A6BF"/><circle cx="68" cy="70" r="4" fill="#FFE2EA"/><circle cx="48" cy="28" r="3.5" fill="#E7819F"/></g>
    <path d="M50 2l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z" fill="#F2C96B"/>`),
  ghirlanda: W(`<circle cx="50" cy="50" r="38" fill="none" stroke="#5D8A69" stroke-width="13"/>
    <g stroke="none" fill="#7FA987">${Array.from({ length: 14 }, (_, i) => { const a = i / 14 * Math.PI * 2, x = 50 + Math.cos(a) * 38, y = 50 + Math.sin(a) * 38; return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="7" ry="3.2" transform="rotate(${(a * 180 / Math.PI + 60).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`; }).join('')}</g>
    <g stroke="none" fill="#E25C7F"><circle cx="20" cy="40" r="3"/><circle cx="78" cy="30" r="3"/><circle cx="84" cy="62" r="3"/><circle cx="30" cy="80" r="3"/></g>
    <circle cx="50" cy="50" r="27" fill="#FFF4F6" stroke="none"/><text x="50" y="47" text-anchor="middle" font-family="'Dancing Script','Caveat',cursive" font-size="17" fill="#D9466F" stroke="none" font-weight="700">Gioia</text>
    <text x="50" y="63" text-anchor="middle" font-family="'Dancing Script','Caveat',cursive" font-size="12" fill="#D9466F" stroke="none">al mondo</text>
    <path d="M42 86l8-6 8 6-4 8-4-4-4 4z" fill="#E7819F"/>`),
  fiocco: W(`<path d="M50 48C36 30 14 30 16 46s22 12 34 2zM50 48c14-18 36-18 34-2s-22 12-34 2z" fill="#D9466F"/><path d="M46 50l-12 36 10-4 6 8 2-40zM54 50l12 36-10-4-6 8-2-40z" fill="#C23A60"/><circle cx="50" cy="48" r="7" fill="#E7819F"/>`),
  biscotto: W(`<path d="M50 10c8 0 12 6 12 12 0 3-1 5-3 7h18c6 0 8 8 2 10l-15 4 6 26c1 6-6 9-10 5L50 62 40 74c-4 4-11 1-10-5l6-26-15-4c-6-2-4-10 2-10h18c-2-2-3-4-3-7 0-6 4-12 12-12z" fill="#C98B5E"/>
    <g stroke="none"><circle cx="45" cy="21" r="2" fill="#4A2E2A"/><circle cx="55" cy="21" r="2" fill="#4A2E2A"/><path d="M45 27q5 4 10 0" stroke="#4A2E2A" stroke-width="2" fill="none"/><circle cx="50" cy="42" r="3" fill="#F4A6BF"/><circle cx="50" cy="52" r="3" fill="#F4A6BF"/></g>
    <path d="M28 37q6 3 12 0M60 37q6 3 12 0" stroke="#fff" stroke-width="2.5" fill="none"/>`),
  bastoncino: W(`<path d="M36 90V36a16 16 0 0 1 32 0v6" fill="none" stroke="#FFF" stroke-width="20" stroke-linecap="round"/><path d="M36 90V36a16 16 0 0 1 32 0v6" fill="none" stroke="#FCEFF2" stroke-width="12" stroke-linecap="round"/>
    <path d="M36 90V36a16 16 0 0 1 32 0v6" fill="none" stroke="#E25C7F" stroke-width="12" stroke-linecap="round" stroke-dasharray="7 7"/>`),
  regalo: W(`<rect x="18" y="42" width="64" height="44" rx="5" fill="#F4A6BF"/><rect x="14" y="32" width="72" height="14" rx="4" fill="#E7819F"/><rect x="45" y="32" width="10" height="54" fill="#FFF4F6" stroke="none"/>
    <path d="M50 32c-8-14-24-12-20-2 2 4 12 3 20 2zM50 32c8-14 24-12 20-2-2 4-12 3-20 2z" fill="#D9466F"/>`),
  stella: W(`<path d="M50 8l11 25 27 3-20 18 6 27-24-14-24 14 6-27-20-18 27-3z" fill="#E9B24C"/><path d="M50 22l6 14 15 2-11 10 3 15-13-8" fill="none" stroke="#FFF4D6" stroke-width="3" stroke-linecap="round"/>`),
  cuore: W(`<path d="M50 84C16 62 10 44 16 32c7-14 26-14 34 2 8-16 27-16 34-2 6 12 0 30-34 52z" fill="#E7819F"/><path d="M28 34c4-6 12-6 16 0" fill="none" stroke="#FFE2EA" stroke-width="4" stroke-linecap="round"/>`),
  te: W(`<path d="M16 46h56v14a26 26 0 0 1-26 26h-4a26 26 0 0 1-26-26z" fill="#CDB8E6"/><path d="M72 52h4a9 9 0 0 1 0 18h-6" fill="none" stroke="#CDB8E6" stroke-width="7"/><ellipse cx="44" cy="46" rx="28" ry="6" fill="#B98F6A" stroke="none"/>
    <path d="M36 34c-4-6 4-8 0-14M50 34c-4-6 4-8 0-14" fill="none" stroke="#E8DDF4" stroke-width="4" stroke-linecap="round"/><path d="M30 66c4 3 24 3 28 0" stroke="#fff" stroke-width="3" fill="none"/>`),
  fiori: W(`<g transform="translate(50 50)">${[0, 72, 144, 216, 288].map(a => `<ellipse rx="12" ry="20" cy="-18" fill="#F7C2D2" transform="rotate(${a})"/>`).join('')}<circle r="10" fill="#F2C96B"/></g>
    <g transform="translate(78 78) scale(.5)">${[0, 72, 144, 216, 288].map(a => `<ellipse rx="12" ry="20" cy="-18" fill="#CDB8E6" transform="rotate(${a})"/>`).join('')}<circle r="10" fill="#fff"/></g>`),
  nuvola: W(`<path d="M24 74a16 16 0 0 1 2-32 22 22 0 0 1 42-6 18 18 0 0 1 10 38z" fill="#FFE2EA"/><text x="50" y="62" text-anchor="middle" font-family="'Dancing Script','Caveat',cursive" font-size="17" fill="#D9466F" stroke="none" font-weight="700">ciao!</text>`)
};
window.STICKERS = S;
})();

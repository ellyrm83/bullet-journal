/* Icone a linea e illustrazioni "sticker" in stile bullet journal. */
(() => {
'use strict';
const L = {
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M9 21h6"/>',
  peso: '<path d="M7 8v8M17 8v8M4.5 10v4M19.5 10v4M7 12h10"/><rect x="5.5" y="7" width="3" height="10" rx="1"/><rect x="15.5" y="7" width="3" height="10" rx="1"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6"/>',
  sunset: '<path d="M6.5 16a5.5 5.5 0 0 1 11 0"/><path d="M3 16h18M6 19.5h12M12 5v2.4M5.3 8.6l1.6 1.5M18.7 8.6l-1.6 1.5"/>',
  moon: '<path d="M19.5 14.2A7.8 7.8 0 1 1 9.8 4.5a6.2 6.2 0 0 0 9.7 9.7z"/><path d="M16.5 4.5l.5 1.3 1.3.5-1.3.5-.5 1.3-.5-1.3-1.3-.5 1.3-.5z" stroke-width="1.1"/>',
  drop: '<path d="M12 3.2c3.3 4 5.8 7.1 5.8 10.2a5.8 5.8 0 0 1-11.6 0C6.2 10.3 8.7 7.2 12 3.2z"/><path d="M9.3 14.2a2.8 2.8 0 0 0 2.2 2.4"/>',
  leaf: '<path d="M5 19.5C5 11 10 5 19.5 4.5 19 14 13.5 19.5 5 19.5z"/><path d="M5 19.5 14.5 10M9.5 15h4M12 12.6V9"/>',
  sprig: '<path d="M12 21V8"/><path d="M12 14c-3.5 0-5.5-2-6-5 3.2 0 5.5 2 6 5zM12 11c3.5 0 5.5-2 6-5-3.2 0-5.5 2-6 5zM12 8c-1.6-1.4-1.6-3.6 0-5 1.6 1.4 1.6 3.6 0 5z"/>',
  flower: '<circle cx="12" cy="12" r="2"/><path d="M12 10c-1.8-2.6-1.2-5.6 0-6.5 1.2.9 1.8 3.9 0 6.5zM14 12c2.6-1.8 5.6-1.2 6.5 0-.9 1.2-3.9 1.8-6.5 0zM12 14c1.8 2.6 1.2 5.6 0 6.5-1.2-.9-1.8-3.9 0-6.5zM10 12c-2.6 1.8-5.6 1.2-6.5 0 .9-1.2 3.9-1.8 6.5 0z"/>',
  sparkle: '<path d="M10 3.5l1.7 4.8 4.8 1.7-4.8 1.7L10 16.5l-1.7-4.8L3.5 10l4.8-1.7z"/><path d="M18 14l.8 2.2 2.2.8-2.2.8L18 20l-.8-2.2-2.2-.8 2.2-.8z"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/><path d="M7.5 13h2M11 13h2M14.5 13h2M7.5 16.5h2M11 16.5h2" stroke-width="1.8"/>',
  bottle: '<path d="M9 8.5h6v2.2c1.8.6 3 2.2 3 4.1V19a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-4.2c0-1.9 1.2-3.5 3-4.1z"/><path d="M10 8.5V5.5h4v3M10.5 5.5c0-1.4.6-2.5 1.5-2.5s1.5 1.1 1.5 2.5M8.5 15h7"/>',
  heart: '<path d="M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.6 4.2 4.2 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>',
  chart: '<path d="M4 20.5h16"/><path d="M6.5 20.5V13M11 20.5V8M15.5 20.5v-5M20 20.5V5"/>',
  order: '<path d="M6.5 4v15.5M3.8 16.8l2.7 2.7 2.7-2.7M12.5 6h8M12.5 11.5h6M12.5 17h4"/>',
  wand: '<path d="M4.5 19.5 15 9"/><path d="M15 9l2.5-2.5"/><path d="M17.5 3v2M20.5 6.5h-2M19.6 4.4l-1.4 1.4"/><path d="M8 13.5l2.5 2.5"/>',
  face: '<path d="M12 3.5c4.3 0 7 3.7 7 8.3 0 4.8-3 8.7-7 8.7s-7-3.9-7-8.7c0-4.6 2.7-8.3 7-8.3z"/><path d="M9 10.5h.01M15 10.5h.01M9.8 15c1.3 1 3.1 1 4.4 0" stroke-width="1.8"/>',
  clock: '<circle cx="12" cy="12.5" r="8"/><path d="M12 8v4.5l3 2"/>',
  bell: '<path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 2H5z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  printer: '<path d="M7 9V3.5h10V9"/><rect x="3.5" y="9" width="17" height="8" rx="2"/><path d="M7 14.5h10V21H7z"/>',
  warn: '<path d="M12 4 21 19.5H3z"/><path d="M12 10v4.2M12 17h.01" stroke-width="1.8"/>',
  book: '<path d="M4 5.5c2.8-1 5.5-.8 8 1 2.5-1.8 5.2-2 8-1V19c-2.8-1-5.5-.8-8 1-2.5-1.8-5.2-2-8-1z"/><path d="M12 6.5V20"/>',
  pen: '<path d="M15.5 4.5l4 4L9 19H5v-4z"/><path d="M13.5 6.5l4 4"/>',
  highlight: '<path d="M14 4l6 6-7 7H8v-5z"/><path d="M8 17l-3 3h6"/><path d="M11 7l6 6"/>',
  eraser: '<path d="M8.5 19H20"/><path d="M4.6 14.6l8.8-8.8a2 2 0 0 1 2.8 0l3 3a2 2 0 0 1 0 2.8L12 19H8.5l-3.9-3.9a1 1 0 0 1 0-1.4z"/><path d="M9 10l6 6"/>',
  hand: '<path d="M8 12V6a1.5 1.5 0 0 1 3 0v5"/><path d="M11 10.5V4.5a1.5 1.5 0 0 1 3 0v6"/><path d="M14 10.5V6a1.5 1.5 0 0 1 3 0v7c0 4-2.5 7-6.5 7-2.8 0-4.2-1.4-5.7-3.6L3.4 13.5a1.4 1.4 0 0 1 2.2-1.7L8 14"/>',
  camera: '<path d="M4 8.5h3.2l1.6-2.5h6.4l1.6 2.5H20v10.5H4z"/><circle cx="12" cy="13.5" r="3.3"/>',
  play: '<path d="M8 5.5v13l10-6.5z"/>',
  star: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/>',
  habit: '<circle cx="6" cy="7" r="2"/><circle cx="12" cy="7" r="2"/><circle cx="18" cy="7" r="2"/><circle cx="6" cy="14" r="2"/><circle cx="12" cy="14" r="2"/><path d="M16.5 14.5l1.3 1.3 2.7-3"/>',
  week: '<rect x="3.5" y="4.5" width="17" height="16" rx="2.5"/><path d="M3.5 9h17M9 9v11.5M15 9v11.5"/>',
  future: '<path d="M4 12a8 8 0 1 0 2.5-5.8"/><path d="M4 4v4.5h4.5"/><path d="M12 8v4l2.5 2.5"/>',
  today: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M8 3v4M16 3v4"/><circle cx="12" cy="14" r="2.6"/>',
  journal: '<path d="M6 3.5h11.5a1.5 1.5 0 0 1 1.5 1.5v14.5a1.5 1.5 0 0 1-1.5 1.5H6z"/><path d="M6 3.5v17M3.8 7.5h4.4M3.8 12h4.4M3.8 16.5h4.4M10.5 8.5h5.5M10.5 12h4"/>',
  house: '<path d="M4 11l8-6.5 8 6.5"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-5.5h4V20"/>',
  wallet: '<rect x="3.5" y="6.5" width="17" height="13" rx="2.5"/><path d="M6 6.5l9-3 1.5 3M15.5 12h5v4h-5a2 2 0 0 1 0-4z"/>',
  dumbbell: '<path d="M3 10v4M6 7.5v9M18 7.5v9M21 10v4M6 12h12"/>',
  cup: '<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 10.5h1.5a2.5 2.5 0 0 1 0 5H16M8.5 3.5c-.8 1 .8 2 0 3M12 3.5c-.8 1 .8 2 0 3"/>',
  globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.5 3.5 5.5 3.5 8.5s-1 6-3.5 8.5c-2.5-2.5-3.5-5.5-3.5-8.5s1-6 3.5-8.5z"/>',
  lotus: '<path d="M12 6c2 2 2.5 5 0 9-2.5-4-2-7 0-9z"/><path d="M12 15c-3.5-.5-6-2.5-7-6 3 .2 5.5 1.6 7 4 1.5-2.4 4-3.8 7-4-1 3.5-3.5 5.5-7 6z"/><path d="M4 18.5h16"/>',
  users: '<circle cx="9" cy="8.5" r="3"/><path d="M3.5 19c.5-3.5 2.8-5.5 5.5-5.5s5 2 5.5 5.5"/><circle cx="16.5" cy="9.5" r="2.4"/><path d="M15.5 14c2.8 0 4.6 1.8 5 4.8"/>',
  broom: '<path d="M14.5 3.5l-4 8"/><path d="M8 11l5 2.5-1.5 7c-3-.5-6-2.5-7.5-4.5z"/><path d="M8.5 16l-1 2M11 17l-.6 2.2"/>',
  ribbon: '<path d="M12 11c-2-3-6-4-6-1s4 2 6 1zM12 11c2-3 6-4 6-1s-4 2-6 1z"/><path d="M11 12l-2.5 7 2-1 1 2 .5-8M13 12l2.5 7-2-1-1 2-.5-8"/>'
};
function ic(name, size = 20, cls = '') {
  return `<svg class="ic ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${L[name] || L.drop}</svg>`;
}

// ---------- illustrazioni sticker (48×48) ----------
const C = { cipria: '#E3D6EE', salvia: '#D9CCE8', salviaD: '#9B7FB8', beige: '#E8DDD1', pesca: '#F4D9C6', arancio: '#F5D3A6', burro: '#F2E6BC', lavanda: '#DED5E8', menta: '#D3E4DE', rosa: '#F1D6DC' };
const ST = 'stroke="#7a716b" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round"';
const shine = (x, y, h) => `<path d="M${x} ${y}v${h}" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".8"/>`;
const A = {
  dropper: c => `<rect x="15" y="20" width="18" height="23" rx="5" fill="${c}" ${ST}/><rect x="19" y="15.5" width="10" height="5" rx="1" fill="#fff" ${ST}/><path d="M20 15.5v-5a4 4 0 0 1 8 0v5" fill="#8f9e8c" ${ST}/><rect x="18.5" y="28" width="11" height="8" rx="1.5" fill="#fff" opacity=".85"/><path d="M21 31.5h6" stroke="#b9aaa0" stroke-width="1"/>${shine(18.5, 23, 3)}`,
  pump: c => `<rect x="13" y="19" width="22" height="24" rx="6" fill="${c}" ${ST}/><rect x="20.5" y="14" width="7" height="5" fill="#fff" ${ST}/><path d="M17 9.5h11v4.5H17z" fill="#fff" ${ST}/><path d="M28 11h6" ${ST}/><path d="M22.5 9.5V7h3v2.5" fill="#fff" ${ST}/><circle cx="24" cy="31" r="4.5" fill="#fff" opacity=".8"/>${shine(16.5, 23, 4)}`,
  spray: c => `<rect x="14" y="18" width="20" height="25" rx="4" fill="${c}" ${ST}/><rect x="19" y="10" width="10" height="8" rx="2" fill="#fff" ${ST}/><path d="M29 12.5h3" ${ST}/><circle cx="36" cy="10" r=".9" fill="#7a716b"/><circle cx="38.5" cy="13" r=".9" fill="#7a716b"/><circle cx="36.5" cy="15.5" r=".9" fill="#7a716b"/><path d="M18 30c4-3 8 3 12 0" stroke="#fff" stroke-width="1.6" fill="none"/>${shine(17.5, 22, 4)}`,
  jar: c => `<rect x="9" y="22" width="30" height="18" rx="6" fill="${c}" ${ST}/><rect x="8" y="15" width="32" height="8" rx="3" fill="#fff" ${ST}/><path d="M12 19h24" stroke="#d9ccc0" stroke-width="1"/><path d="M19 31c1.5-2 3.5-2 5 0s3.5 2 5 0" stroke="#fff" stroke-width="1.6" fill="none"/>${shine(13, 26, 5)}`,
  tube: c => `<path d="M15 6h18l-3 29H18z" fill="${c}" ${ST}/><rect x="18" y="35" width="12" height="7" rx="2" fill="#fff" ${ST}/><path d="M15 6h18" stroke="#7a716b" stroke-width="2.4"/><path d="M20.5 17h7M21 21h6" stroke="#fff" stroke-width="1.6"/>`,
  spf: c => `<path d="M14 9h17l-3 27H17z" fill="${c}" ${ST}/><rect x="17" y="36" width="11" height="6" rx="2" fill="#fff" ${ST}/><circle cx="22.5" cy="20" r="3.5" fill="#F5C77E" ${ST}/><path d="M22.5 13.5v1.5M22.5 25v1.5M16 20h1.5M27.5 20H29" ${ST}/><circle cx="36" cy="11" r="3" fill="#F5C77E" opacity=".7"/>`,
  eye: c => `<path d="M18 5h12l-2 25h-8z" fill="${c}" ${ST}/><rect x="19.5" y="30" width="9" height="11" rx="2" fill="#fff" ${ST}/><path d="M33 35c2.5-3 6.5-3 9 0-2.5 3-6.5 3-9 0z" fill="#fff" ${ST}/><circle cx="37.5" cy="35" r="1.4" fill="#7a716b"/><path d="M34 32l-1-1.5M37.5 31v-1.8M41 32l1-1.5" ${ST}/>`,
  mask: c => `<path d="M24 6c8 0 13 6.5 13 15 0 9.5-6 18-13 18s-13-8.5-13-18c0-8.5 5-15 13-15z" fill="${c}" ${ST}/><path d="M17 20c1.5-1.5 4-1.5 5.5 0M25.5 20c1.5-1.5 4-1.5 5.5 0" ${ST} fill="none"/><path d="M20 29c2.5 1.8 5.5 1.8 8 0" ${ST} fill="none"/><path d="M15 13l-3-3M33 13l3-3" ${ST}/>`,
  ampoule: c => `<path d="M20 6h8v4l2 4v24a3 3 0 0 1-3 3h-6a3 3 0 0 1-3-3V14l2-4z" fill="${c}" ${ST}/><path d="M18 22h12" stroke="#fff" stroke-width="1.6"/><path d="M33 9l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1z" fill="#F5C77E" stroke="none"/>${shine(21, 26, 6)}`,
  led: c => `<path d="M24 5c9 0 14 7 14 16 0 10-6.5 19-14 19s-14-9-14-19c0-9 5-16 14-16z" fill="${c}" ${ST}/>${[[18, 13], [24, 11], [30, 13], [16, 21], [32, 21], [18, 30], [24, 33], [30, 30], [24, 24]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.6" fill="#E89B8F"/>`).join('')}<path d="M19 19.5h3M26 19.5h3" ${ST}/>`,
  guasha: c => `<path d="M10 22c0-8 6-13 12-11 3 1 4 3 7 3 5 0 9 4 9 10s-5 12-14 12-14-6-14-14z" fill="${c}" ${ST}/><path d="M17 26c3 3 9 4 14 1" stroke="#fff" stroke-width="1.8" fill="none"/>${shine(15, 19, 4)}`,
  roller: c => `<rect x="12" y="8" width="20" height="9" rx="4.5" fill="${c}" ${ST}/><path d="M17 17l4 7M27 17l-4 7" ${ST}/><path d="M22 24v17" stroke="#7a716b" stroke-width="2.6" stroke-linecap="round"/><rect x="28" y="29" width="10" height="6" rx="3" fill="${c}" ${ST}/><path d="M22 27l6 4" ${ST}/>`,
  device: c => `<rect x="18" y="12" width="12" height="30" rx="6" fill="${c}" ${ST}/><circle cx="24" cy="12" r="6" fill="#fff" ${ST}/><circle cx="24" cy="24" r="1.6" fill="#7a716b"/><path d="M21.5 30h5" ${ST}/><path d="M34 8l1 2 2 1-2 1-1 2-1-2-2-1 2-1z" fill="#F5C77E"/>`,
  drop: c => `<path d="M24 6c7 8.5 12 15 12 21a12 12 0 0 1-24 0c0-6 5-12.5 12-21z" fill="${c}" ${ST}/><path d="M18 29a6 6 0 0 0 4.5 5" stroke="#fff" stroke-width="2" stroke-linecap="round" fill="none"/>`,
  makeup: c => `<rect x="10" y="20" width="28" height="18" rx="5" fill="${c}" ${ST}/><path d="M14 20c0-6 4-10 10-10s10 4 10 10" fill="#fff" ${ST}/><circle cx="24" cy="29" r="4" fill="#fff" opacity=".8"/>`,
  massage: c => `<path d="M14 36c-2-8 0-17 6-20l4 8 4-8c6 3 8 12 6 20z" fill="${c}" ${ST}/><path d="M18 9c2 1 2 3 0 4M24 7c2 1 2 3 0 4M30 9c2 1 2 3 0 4" ${ST} fill="none"/>`
};
const CAT = {
  'Detergenti': ['pump', C.cipria], 'Tonici': ['spray', C.menta], 'Sieri': ['dropper', C.pesca], 'Vitamina C': ['dropper', C.arancio],
  'Acidi ed esfolianti': ['dropper', C.burro], 'Retinoidi e altri attivi': ['dropper', C.lavanda], 'Creme viso': ['jar', C.rosa],
  'Contorno occhi': ['eye', C.beige], 'Protezione solare': ['spf', C.burro], 'Maschere': ['mask', C.salvia], 'Trattamenti specifici': ['ampoule', C.lavanda],
  'Dispositivi beauty': ['led', C.lavanda]
};
const DEV = { 'LED Mask': ['led', C.lavanda], 'Gua sha': ['guasha', C.menta], 'Roller': ['roller', C.rosa], 'Massaggiatore viso': ['massage', C.pesca] };
const STEP = [[/strucc/i, 'makeup', C.cipria], [/deters/i, 'pump', C.cipria], [/tonic/i, 'spray', C.menta], [/sier/i, 'dropper', C.pesca], [/vitamina/i, 'dropper', C.arancio],
  [/contorno/i, 'eye', C.beige], [/protez|spf|solare/i, 'spf', C.burro], [/crema notte/i, 'jar', C.lavanda], [/crema|idrata/i, 'jar', C.rosa], [/masch/i, 'mask', C.salvia],
  [/massag/i, 'massage', C.pesca], [/dispositiv/i, 'led', C.lavanda], [/ritocc/i, 'makeup', C.rosa], [/tratt/i, 'ampoule', C.lavanda]];
function art(kind, color, size = 48, cls = '') {
  const f = A[kind] || A.drop;
  return `<svg class="art ${cls}" width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true">${f(color || C.cipria)}</svg>`;
}
function artFor(item, label, size) {
  if (item) {
    const m = item.kind === 'device' ? (DEV[item.type] || ['device', C.lavanda]) : (CAT[item.cat] || ['drop', C.cipria]);
    return art(m[0], m[1], size);
  }
  const s = STEP.find(([re]) => re.test(label || ''));
  return art(s ? s[1] : 'drop', s ? s[2] : C.beige, size, 'faded');
}

// ---------- faccine umore disegnate a mano ----------
function mood(n, size = 30) {
  const mouths = ['M9 17c1.8-2 4.2-2 6 0', 'M9 16.5c2-.8 4-.8 6 0', 'M9 16h6', 'M9 15c1.8 1.6 4.2 1.6 6 0', 'M8.5 14.5c2 3 5 3 7 0'];
  const fills = ['#DED5E8', '#E8DDD1', '#F2E6BC', '#F1D6DC', '#D9CCE8'];
  const extra = n === 5 ? '<path d="M7 11.5c.6-.8 1.6-.8 2.2 0M14.8 11.5c.6-.8 1.6-.8 2.2 0"/>' : n === 1 ? '<path d="M8 10.5l2 .7M16 10.5l-2 .7"/><circle cx="9" cy="12" r=".6" fill="#7a716b"/><circle cx="15" cy="12" r=".6" fill="#7a716b"/>' : '<circle cx="9" cy="11.5" r=".7" fill="#7a716b"/><circle cx="15" cy="11.5" r=".7" fill="#7a716b"/>';
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#7a716b" stroke-width="1.3" stroke-linecap="round" aria-hidden="true"><path d="M12 3.2c5 0 8.8 3.6 8.8 8.7 0 5.2-3.9 8.9-8.8 8.9s-8.8-3.8-8.8-8.9C3.2 6.9 7 3.2 12 3.2z" fill="${fills[n - 1]}"/>${extra}<path d="${mouths[n - 1]}"/>${n === 4 || n === 5 ? '<circle cx="6.8" cy="14.5" r="1.2" fill="#E8B4AC" stroke="none"/><circle cx="17.2" cy="14.5" r="1.2" fill="#E8B4AC" stroke="none"/>' : ''}</svg>`;
}

// ---------- decorazioni ----------
const sprigDeco = (w = 70) => `<svg class="sprig" width="${w}" height="${w}" viewBox="0 0 70 70" aria-hidden="true" fill="none" stroke="#9B7FB8" stroke-width="1.3" stroke-linecap="round"><path d="M10 64C26 50 40 34 60 8"/>${[[20, 54, -1], [28, 45, 1], [36, 36, -1], [44, 27, 1], [51, 18, -1]].map(([x, y, s]) => `<path d="M${x} ${y}c${s * 9} ${-2} ${s * 13} ${-8} ${s * 12} ${-14}c${-s * 7} ${2} ${-s * 12} ${7} ${-s * 12} ${14}z" fill="#D9CCE8" fill-opacity=".55"/>`).join('')}<circle cx="60" cy="8" r="2.4" fill="#E3D6EE" stroke="none"/></svg>`;
const flowerDeco = (s = 34, c = '#E3D6EE') => `<svg class="flo" width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true">${[0, 72, 144, 216, 288].map(a => `<ellipse cx="12" cy="6.8" rx="3.2" ry="4.6" fill="${c}" stroke="#c9a9a2" stroke-width=".6" transform="rotate(${a} 12 12)"/>`).join('')}<circle cx="12" cy="12" r="2.4" fill="#F2E6BC" stroke="#c9b27a" stroke-width=".6"/></svg>`;


// ---------- illustrazioni originali "casa e tenerezza" (stile vintage acquerello) ----------
const O = 'stroke="#7a6a62" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"';
const wash = (id, a, b) => `<defs><radialGradient id="${id}" cx="40%" cy="35%" r="75%"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient></defs>`;
const SC = {
  tazza: () => `${wash('gT', '#fff6f2', '#f1d9d2')}<ellipse cx="60" cy="86" rx="40" ry="8" fill="#efe3d6" ${O}/>
    <path d="M30 50h52l-5 26a10 10 0 0 1-10 8H45a10 10 0 0 1-10-8z" fill="url(#gT)" ${O}/>
    <path d="M82 56c12 0 13 16 0 17" fill="none" ${O}/>
    <ellipse cx="56" cy="50" rx="26" ry="5" fill="#d9b8a0" ${O}/>
    <g transform="translate(48 63)"><circle r="3.2" fill="#e9a99c"/><circle cx="-5" cy="2" r="2.4" fill="#f3c9bf"/><circle cx="5" cy="2" r="2.4" fill="#f3c9bf"/><path d="M-2 5c-3 4-7 4-9 3M2 5c3 4 7 4 9 3" stroke="#9fb39a" stroke-width="1.2" fill="none"/></g>
    <path d="M50 40c-4-6 4-9 0-16M62 40c-4-6 4-9 0-16" fill="none" stroke="#c9b9b0" stroke-width="1.4" stroke-linecap="round"/>
    <path d="M56 22c-3-4-9-1-6 4l6 5 6-5c3-5-3-8-6-4z" fill="#ecb2a6" stroke="#c98c80" stroke-width="1"/>`,
  cestino: () => `${wash('gB', '#f6e9d6', '#e2c9a6')}<path d="M30 52c0-26 60-26 60 0" fill="none" stroke="#b9956f" stroke-width="3" stroke-linecap="round"/>
    ${[[44, 44, '#ecb2a6'], [58, 38, '#f3d58f'], [72, 44, '#d9c3e3'], [52, 48, '#f6d3cb'], [66, 48, '#c7dcc3']].map(([x, y, c]) => `<g transform="translate(${x} ${y})">${[0, 72, 144, 216, 288].map(a => `<ellipse cy="-4" rx="3" ry="4.5" fill="${c}" stroke="#b88f84" stroke-width=".7" transform="rotate(${a})"/>`).join('')}<circle r="2.2" fill="#f5e3a8" stroke="#c4a659" stroke-width=".6"/></g>`).join('')}
    <path d="M36 50c-6-6-12-4-14 0 5 2 10 2 14 0zM84 50c6-6 12-4 14 0-5 2-10 2-14 0z" fill="#b8cbb3" ${O}/>
    <path d="M26 54h68l-7 30a6 6 0 0 1-6 5H39a6 6 0 0 1-6-5z" fill="url(#gB)" ${O}/>
    <path d="M28 64h64M30 74h60" stroke="#c9a77f" stroke-width="1.1"/><path d="M40 55l3 33M52 55l1 34M64 55v34M76 55l-1 34M86 55l-3 33" stroke="#c9a77f" stroke-width="1"/>
    <path d="M26 54h68" stroke="#7a6a62" stroke-width="2"/>`,
  finestra: () => `<rect x="24" y="14" width="72" height="66" rx="6" fill="#eaf1f4" ${O}/>
    <circle cx="76" cy="32" r="8" fill="#f6dc9a" opacity=".9"/><path d="M30 64c10-8 20-8 30 0s20 8 34 0v14H30z" fill="#cfe0cb" opacity=".9"/>
    <path d="M60 14v66M24 47h72" ${O}/>
    <path d="M24 14c14 0 18 20 8 34-4 6-4 14-8 18z" fill="#f3d4cc" ${O}/><path d="M96 14c-14 0-18 20-8 34 4 6 4 14 8 18z" fill="#f3d4cc" ${O}/>
    <circle cx="29" cy="48" r="2.2" fill="#A98BC4"/><circle cx="91" cy="48" r="2.2" fill="#A98BC4"/>
    <rect x="18" y="80" width="84" height="7" rx="2" fill="#e8d8c6" ${O}/>
    <path d="M50 80l3-10h14l3 10z" fill="#e3a98d" ${O}/><path d="M60 70c0-8-6-12-10-12M60 70c0-9 5-14 10-14M60 70v-12" fill="none" stroke="#8fa98a" stroke-width="1.4" stroke-linecap="round"/>
    <circle cx="50" cy="58" r="3" fill="#ecb2a6"/><circle cx="70" cy="56" r="3" fill="#f3d58f"/><circle cx="60" cy="56" r="3" fill="#d9c3e3"/>`,
  cagnolino: () => `${wash('gD', '#fbf3e6', '#ecd6b8')}<ellipse cx="60" cy="80" rx="44" ry="12" fill="#f1d9d2" ${O}/><path d="M20 80c0-6 18-10 40-10s40 4 40 10" fill="#f7e4de" ${O}/>
    <path d="M36 74c-2-14 10-24 28-24 16 0 26 8 26 18 0 4-2 7-6 8z" fill="url(#gD)" ${O}/>
    <path d="M84 76c8 1 12-4 9-9" fill="none" ${O}/>
    <path d="M40 72c-8-2-12-10-8-18 4-6 12-8 18-4 4 3 5 8 4 12" fill="url(#gD)" ${O}/>
    <path d="M33 56l-8-14 13 7M47 50l4-15 5 14" fill="#f2d4c4" ${O}/>
    <path d="M36 62c1.5 1 3 1 4 0M44 61c1.5 1 3 1 4 0" fill="none" stroke="#6b5a52" stroke-width="1.3" stroke-linecap="round"/>
    <ellipse cx="42" cy="66" rx="2" ry="1.4" fill="#6b5a52"/><circle cx="34" cy="66" r="2.2" fill="#efb3a8" opacity=".7"/><circle cx="50" cy="65" r="2.2" fill="#efb3a8" opacity=".7"/>
    <text x="74" y="40" font-family="Caveat,cursive" font-size="14" fill="#a79a92">z</text><text x="82" y="30" font-family="Caveat,cursive" font-size="11" fill="#bdb1aa">z</text>`,
  lettera: () => `<path d="M22 36h76v48H22z" fill="#fffaf3" ${O}/><path d="M22 36l38 28 38-28" fill="#f6ece0" ${O}/><path d="M22 84l28-22M98 84L70 62" fill="none" ${O}/>
    <path d="M60 58c-4-5-11-1-7 5l7 6 7-6c4-6-3-10-7-5z" fill="#e39a8c" stroke="#b9776b" stroke-width="1"/>
    ${[[26, 26, '#ecb2a6'], [94, 28, '#d9c3e3'], [100, 74, '#f3d58f']].map(([x, y, c]) => `<g transform="translate(${x} ${y})">${[0, 72, 144, 216, 288].map(a => `<ellipse cy="-3.5" rx="2.6" ry="4" fill="${c}" stroke="#b88f84" stroke-width=".6" transform="rotate(${a})"/>`).join('')}<circle r="1.8" fill="#f5e3a8"/></g>`).join('')}
    <path d="M30 92c8 4 16 4 24 0" fill="none" stroke="#b8cbb3" stroke-width="1.4" stroke-linecap="round"/>`,
  ombrello: () => `<path d="M24 54c0-22 16-34 36-34s36 12 36 34c-6-5-12-5-18 0-6-5-12-5-18 0-6-5-12-5-18 0-6-5-12-5-18 0z" fill="#f3d4cc" ${O}/>
    <path d="M42 54c0-18 6-30 18-34M78 54c0-18-6-30-18-34" fill="none" stroke="#d6aba0" stroke-width="1.2"/>
    <path d="M60 20v-5M60 54v26c0 6 8 6 8 0" fill="none" ${O}/>
    ${[[30, 70], [40, 82], [86, 70], [94, 84], [20, 84]].map(([x, y]) => `<path d="M${x} ${y}c-2 3-2 5 0 6 2-1 2-3 0-6z" fill="#cfe0ea" stroke="#9fb7c4" stroke-width=".8"/>`).join('')}`
};

// ---------- illustrazioni "witchy" (tema scuro): stessi nomi, colori dalle classi .wsc ----------
const W = 'class="g"';
const star = (x, y, r = 3) => `<path class="st" d="M${x} ${y - r}l${r * .3} ${r * .7} ${r * .7} ${r * .3}-${r * .7} ${r * .3}-${r * .3} ${r * .7}-${r * .3}-${r * .7}-${r * .7}-${r * .3} ${r * .7}-${r * .3}z"/>`;
const dots = pts => pts.map(([x, y, r]) => `<circle class="st" cx="${x}" cy="${y}" r="${r || 1}"/>`).join('');
const WSC = {
  // calderone con vapore e stelle
  tazza: () => `<ellipse class="f0" cx="60" cy="90" rx="40" ry="6"/>
    <path class="f2 g" d="M26 50h68c0 22-12 36-34 36S26 72 26 50z"/><ellipse class="f1 g" cx="60" cy="50" rx="34" ry="7"/>
    <ellipse class="fl" cx="60" cy="50" rx="27" ry="4.4" opacity=".55"/><path class="ln" d="M34 84l-6 7M86 84l6 7M22 50h8M90 50h8"/>
    <path class="ln" d="M48 40c-5-7 5-10 0-18M60 38c-5-7 5-10 0-20M72 40c-5-7 5-10 0-18"/>${star(84, 22, 4)}${star(36, 18, 3)}${dots([[96, 34], [26, 32, 1.2]])}`,
  // cristalli
  cestino: () => `<ellipse class="f0" cx="60" cy="88" rx="42" ry="6"/>
    <path class="f1 g" d="M36 88l-6-30 10-14 10 14-4 30z"/><path class="f2 g" d="M50 88l-2-44 12-20 12 20-2 44z"/><path class="f1 g" d="M74 88l-4-30 10-12 10 12-6 30z"/>
    <path class="ln" d="M60 24v64M40 44l-2 44M80 46l-2 42"/>${star(26, 26, 4)}${star(96, 30, 3)}${dots([[86, 16], [32, 40, 1.2], [100, 52]])}`,
  // finestra gotica con luna e candela
  finestra: () => `<path class="f0 g" d="M28 86V44c0-20 14-32 32-32s32 12 32 32v42z"/>
    <path class="ln" d="M60 12v74M28 52h64"/><path class="fl" d="M76 30a10 10 0 1 1-8-12 8 8 0 0 0 8 12z"/>${star(42, 30, 3)}${dots([[50, 22], [44, 42, 1.2]])}
    <rect class="f2 g" x="18" y="86" width="84" height="6" rx="2"/><rect class="f1 g" x="52" y="68" width="10" height="18" rx="2"/>
    <path class="fl" d="M57 58c4 4 3 9 0 10-3-1-4-6 0-10z"/><path class="ln" d="M57 68v-2"/>`,
  // cagnolino con cappello da strega che dorme sul cuscino
  cagnolino: () => `<ellipse class="f1 g" cx="60" cy="80" rx="44" ry="12"/>
    <path class="f2 g" d="M38 76c-2-14 10-22 26-22 14 0 24 7 24 16 0 4-2 6-5 7z"/><path class="ln" d="M84 76c7 1 10-4 8-8"/>
    <path class="f2 g" d="M42 74c-8-2-12-9-8-16 4-6 11-7 17-3 4 3 5 7 4 11"/><path class="f2 g" d="M35 58l-9-11 13 5M48 54l5-12 4 13"/>
    <path class="ln" d="M38 64c1.5 1 3 1 4 0M46 63c1.5 1 3 1 4 0"/>
    <path class="f0 g" d="M30 52l14-30 10 26z"/><path class="f1 g" d="M24 52c8-4 24-6 34-2"/><path class="fl" d="M38 46h8v3h-8z"/>
    ${star(80, 30, 4)}${dots([[92, 40], [70, 22, 1.2]])}<text class="tx" x="88" y="56" font-family="Caveat,cursive" font-size="13">z</text>`,
  // carta dei tarocchi con luna ed occhio
  lettera: () => `<rect class="f0 g" x="38" y="10" width="44" height="76" rx="4"/><rect class="ln" x="42" y="14" width="36" height="68" rx="2" fill="none"/>
    <path class="fl" d="M68 30a10 10 0 1 1-8-12 8 8 0 0 0 8 12z"/><path class="ln" d="M48 60c6-6 18-6 24 0-6 6-18 6-24 0z"/><circle class="f2 g" cx="60" cy="60" r="3"/>
    <path class="ln" d="M48 74h24"/>${star(28, 30, 4)}${star(94, 64, 3)}${dots([[24, 70], [96, 22, 1.2]])}`,
  // funghi sotto la luna
  ombrello: () => `<path class="fl" d="M98 24a10 10 0 1 1-8-12 8 8 0 0 0 8 12z"/>
    <path class="f1 g" d="M54 86c0-12 1-20 2-26h10c1 6 2 14 2 26z"/><path class="f2 g" d="M34 60c0-16 12-26 27-26s27 10 27 26z"/>
    <path class="f1 g" d="M30 86c0-6 1-10 2-14h6c1 4 1 8 1 14z"/><path class="f2 g" d="M22 72c0-8 6-13 13-13s13 5 13 13z"/>
    ${dots([[50, 46, 2.5], [66, 42, 3], [76, 52, 2], [30, 66, 1.6]])}<path class="ln" d="M14 86h92"/>${star(40, 20, 3)}${star(20, 40, 2.5)}`
};
const SCENES = Object.keys(SC);
const witch = () => document.documentElement.classList.contains('th-witch');
function scene(name, size = 96, cls = '') {
  if (witch()) { const w = WSC[name] || WSC.tazza; return `<svg class="scene wsc keep ${cls}" width="${size}" height="${Math.round(size * 100 / 120)}" viewBox="0 0 120 100" aria-hidden="true">${w()}</svg>`; }
  const f = SC[name] || SC.tazza;
  return `<svg class="scene ${cls}" width="${size}" height="${Math.round(size * 100 / 120)}" viewBox="0 0 120 100" aria-hidden="true">${f()}</svg>`;
}

const moonDeco = (w = 70) => `<svg class="sprig wsc keep" width="${w}" height="${w}" viewBox="0 0 70 70" aria-hidden="true"><path class="fl" d="M44 40a16 16 0 1 1-13-19 13 13 0 0 0 13 19z"/>${star(54, 16, 5)}${star(14, 54, 3.5)}${dots([[58, 46, 1.4], [20, 14, 1.2], [40, 60, 1]])}</svg>`;
const starDeco = (s = 34) => `<svg class="flo wsc keep" width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true">${star(12, 12, 8)}${dots([[4, 5, .8], [20, 19, .8]])}</svg>`;
window.ICONS = { ic, art, artFor, mood, sprigDeco: (...a) => (witch() ? moonDeco(...a) : sprigDeco(...a)), flowerDeco: (...a) => (witch() ? starDeco(a[0]) : flowerDeco(...a)), witch, star, dots, C, scene, SCENES };
})();

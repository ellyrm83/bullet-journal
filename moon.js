/* Lune piene: date e ore calcolate per l'Italia (formule di Meeus, "Astronomical Algorithms"),
   con i nomi tradizionali e per cosa è bella ciascuna. Valgono per qualsiasi anno. */
(() => {
'use strict';
// ---------- calcolo (precisione di qualche minuto) ----------
function fullMoonJDE(k) {
  const T = k / 1236.85, r = Math.PI / 180;
  let J = 2451550.09766 + 29.530588861 * k + 0.00015437 * T * T - 0.00000015 * T * T * T + 0.00000000073 * T * T * T * T;
  const E = 1 - 0.002516 * T - 0.0000074 * T * T;
  const M = (2.5534 + 29.1053567 * k - 0.0000014 * T * T) * r, Mp = (201.5643 + 385.81693528 * k + 0.0107582 * T * T) * r;
  const F = (160.7108 + 390.67050284 * k - 0.0016118 * T * T) * r, Om = (124.7746 - 1.56375588 * k + 0.0020672 * T * T) * r;
  J += -0.40614 * Math.sin(Mp) + 0.17302 * E * Math.sin(M) + 0.01614 * Math.sin(2 * Mp) + 0.01043 * Math.sin(2 * F) + 0.00734 * E * Math.sin(Mp - M)
    - 0.00515 * E * Math.sin(Mp + M) + 0.00209 * E * E * Math.sin(2 * M) - 0.00111 * Math.sin(Mp - 2 * F) - 0.00057 * Math.sin(Mp + 2 * F)
    + 0.00056 * E * Math.sin(2 * Mp + M) - 0.00042 * Math.sin(3 * Mp) + 0.00042 * E * Math.sin(M + 2 * F) + 0.00038 * E * Math.sin(M - 2 * F)
    - 0.00024 * E * Math.sin(2 * Mp - M) - 0.00017 * Math.sin(Om);
  return J;
}
// distanza Terra-Luna in km (Meeus cap. 47): sotto i 363.500 km la luna piena è una superluna
// distanza Terra-Luna (Meeus cap. 47, termini principali), km
function moonDist(jd){const T=(jd-2451545)/36525,r=Math.PI/180;
const D=(297.8501921+445267.1114034*T)*r,M=(357.5291092+35999.0502909*T)*r,Mp=(134.9633964+477198.8675055*T)*r,F=(93.2720950+483202.0175233*T)*r,E=1-0.002516*T;
const t=[[0,0,1,0,-20905355],[2,0,-1,0,-3699111],[2,0,0,0,-2955968],[0,0,2,0,-569925],[0,1,0,0,48888*E],[0,0,0,2,-3149],[2,0,-2,0,246158],[2,-1,-1,0,-152138*E],[2,0,1,0,-170733],[2,-1,0,0,-204586*E],[0,1,-1,0,-129620*E],[1,0,0,0,108743],[0,1,1,0,104755*E],[2,0,0,-2,10321],[0,0,1,2,0],[4,0,-1,0,-34782],[0,0,3,0,-23210],[4,0,-2,0,-21636],[2,1,-1,0,24208*E],[2,1,0,0,30824*E],[1,0,-1,0,-8379],[1,1,0,0,-16675*E],[2,-1,1,0,-12831*E],[2,0,2,0,-10445],[4,0,0,0,-11650],[2,0,-3,0,14403],[0,1,-2,0,-7003*E],[2,-1,-2,0,10056*E],[1,0,1,0,6322],[2,-2,0,0,-9884*E*E],[0,1,2,0,5751*E],[2,-2,-1,0,-4950*E*E],[2,0,1,-2,4130],[4,-1,-1,0,-3958*E],[3,0,-1,0,3258],[2,1,1,0,2616*E],[2,1,-2,0,-1897*E],[0,2,-1,0,-2117*E*E],[2,2,-1,0,2354*E*E],[2,0,-1,-2,0],[0,0,1,-2,0],[0,0,0,0,0]];
let s=0;for(const[a,b,c,d,k] of t)s+=k*Math.cos(a*D+b*M+c*Mp+d*F);return 385000.56+s/1000;}
const SUPER_KM = 363500;
// ora italiana (ora solare / ora legale dall'ultima domenica di marzo all'ultima di ottobre, alle 01:00 UTC)
function lastSunday(y, m) { const d = new Date(Date.UTC(y, m + 1, 0, 1)); d.setUTCDate(d.getUTCDate() - d.getUTCDay()); return d; }
function toRome(d) { const y = d.getUTCFullYear(), dst = d >= lastSunday(y, 2) && d < lastSunday(y, 9); return new Date(d.getTime() + (dst ? 2 : 1) * 3600e3); }
const pad = n => (n < 10 ? '0' : '') + n;

const INFO = [
  ['Luna del Lupo', 'protezione e forza interiore', '#F2B65E', '#D98A3A'],
  ['Luna della Neve', 'lasciar andare', '#E4ECF4', '#A9B8C9'],
  ['Luna del Verme', 'nuovi inizi e crescita', '#E6D7BE', '#B39C7C'],
  ['Luna Rosa', 'amore e tenerezza', '#F1C9D2', '#C98C9A'],
  ['Luna dei Fiori', 'desideri e sogni grandi', '#D4D2F0', '#8E8CC4'],
  ['Luna delle Fragole', 'dolcezza e attrazione', '#F6B9A2', '#D9775F'],
  ['Luna del Cervo', 'fiducia e coraggio', '#F2DC98', '#C9A54A'],
  ['Luna dello Storione', 'svolte e cambiamenti', '#E2A7A2', '#A9615E'],
  ['Luna del Raccolto', 'gratitudine e abbondanza', '#F0CF7E', '#C49A3C'],
  ['Luna del Cacciatore', 'concentrazione e chiarezza', '#E8A06A', '#B5602E'],
  ['Luna del Castoro', 'casa e sicurezza', '#D8CFC4', '#9C8F82'],
  ['Luna Fredda', 'riflessione e riposo', '#E6EAEE', '#A3ACB6']
];
// eclissi di luna (data italiana del massimo)
const ECLISSI = { '2026-03-03': 'eclissi totale', '2026-08-28': 'eclissi parziale', '2027-02-21': 'eclissi di penombra', '2027-07-18': 'eclissi di penombra', '2027-08-17': 'eclissi di penombra',
  '2028-01-12': 'eclissi parziale', '2028-07-06': 'eclissi parziale', '2028-12-31': 'eclissi totale' };

const cache = {};
function fullMoons(year) {
  if (cache[year]) return cache[year];
  const out = [];
  for (let k = Math.floor((year - 2000) * 12.3685) - 2; ; k++) {
    const jd = fullMoonJDE(k + 0.5) - 69 / 86400, utc = new Date((jd - 2440587.5) * 864e5), it = toRome(utc);
    const y = it.getUTCFullYear(); if (y < year) continue; if (y > year) break;
    const m = it.getUTCMonth(), key = `${y}-${pad(m + 1)}-${pad(it.getUTCDate())}`;
    const blue = out.length && out[out.length - 1].month === m;
    const inf = INFO[m];
    const km = Math.round(moonDist(jd + 69 / 86400) / 100) * 100;
    out.push({ key, month: m, day: it.getUTCDate(), time: `${pad(it.getUTCHours())}:${pad(it.getUTCMinutes())}`, name: blue ? 'Luna Blu' : inf[0], mean: blue ? 'magia rara, un desiderio in più' : inf[1], c1: blue ? '#C9D6F2' : inf[2], c2: blue ? '#7F93C9' : inf[3], blue, eclipse: ECLISSI[key] || '', km, superluna: km < SUPER_KM });
  }
  return (cache[year] = out);
}
const forDay = key => fullMoons(+key.slice(0, 4)).find(x => x.key === key) || null;

// disegno della luna, con crateri, nei colori del mese
let n = 0;
function moonSvg(x, size = 72) {
  const id = 'mg' + (++n);
  return `<svg class="moonimg keep" width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true"><defs><radialGradient id="${id}" cx="38%" cy="35%" r="70%"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="${x.c1}"/><stop offset="1" stop-color="${x.c2}"/></radialGradient></defs>
    <circle cx="50" cy="50" r="46" fill="url(#${id})"/><g fill="${x.c2}" opacity=".35"><circle cx="36" cy="40" r="9"/><circle cx="62" cy="30" r="5"/><circle cx="60" cy="62" r="11"/><circle cx="32" cy="66" r="5"/><circle cx="72" cy="48" r="4"/></g>
    <circle cx="50" cy="50" r="46" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.5"/></svg>`;
}
// ---------- fasi principali (luna nuova, primo quarto, luna piena, ultimo quarto) ----------
function phaseJDE(k, q) {
  const kk = k + q / 4, T = kk / 1236.85, r = Math.PI / 180;
  let J = 2451550.09766 + 29.530588861 * kk + 0.00015437 * T * T - 0.00000015 * T * T * T;
  const E = 1 - 0.002516 * T - 0.0000074 * T * T;
  const M = (2.5534 + 29.1053567 * kk) * r, Mp = (201.5643 + 385.81693528 * kk + 0.0107582 * T * T) * r, F = (160.7108 + 390.67050284 * kk - 0.0016118 * T * T) * r, Om = (124.7746 - 1.56375588 * kk) * r;
  if (q === 0) J += -0.40720 * Math.sin(Mp) + 0.17241 * E * Math.sin(M) + 0.01608 * Math.sin(2 * Mp) + 0.01039 * Math.sin(2 * F) + 0.00739 * E * Math.sin(Mp - M) - 0.00514 * E * Math.sin(Mp + M) + 0.00208 * E * E * Math.sin(2 * M) - 0.00111 * Math.sin(Mp - 2 * F) - 0.00057 * Math.sin(Mp + 2 * F) + 0.00056 * E * Math.sin(2 * Mp + M) - 0.00042 * Math.sin(3 * Mp) + 0.00042 * E * Math.sin(M + 2 * F) + 0.00038 * E * Math.sin(M - 2 * F) - 0.00024 * E * Math.sin(2 * Mp - M) - 0.00017 * Math.sin(Om);
  else if (q === 2) return fullMoonJDE(k + 0.5);
  else {
    J += -0.62801 * Math.sin(Mp) + 0.17172 * E * Math.sin(M) - 0.01183 * E * Math.sin(Mp + M) + 0.00862 * Math.sin(2 * Mp) + 0.00804 * Math.sin(2 * F) + 0.00454 * E * Math.sin(Mp - M) + 0.00204 * E * E * Math.sin(2 * M) - 0.00180 * Math.sin(Mp - 2 * F) - 0.00070 * Math.sin(Mp + 2 * F) - 0.00040 * Math.sin(3 * Mp) - 0.00034 * E * Math.sin(2 * Mp - M);
    const W = 0.00306 - 0.00038 * E * Math.cos(M) + 0.00026 * Math.cos(Mp) - 0.00002 * Math.cos(Mp - M) + 0.00002 * Math.cos(Mp + M) + 0.00002 * Math.cos(2 * F);
    J += q === 1 ? W : -W;
  }
  return J;
}
const jdToRome = jd => toRome(new Date((jd - 69 / 86400 - 2440587.5) * 864e5));
const keyOf = it => `${it.getUTCFullYear()}-${pad(it.getUTCMonth() + 1)}-${pad(it.getUTCDate())}`;
// tutte le fasi principali tra due date (oggetti Date locali)
function phasesBetween(a, b) {
  const out = [];
  let k = Math.floor((a.getFullYear() + a.getMonth() / 12 - 2000) * 12.3685) - 1;
  for (; ; k++) {
    for (let q = 0; q < 4; q++) {
      const it = jdToRome(phaseJDE(k, q)), key = keyOf(it);
      const d = new Date(it.getUTCFullYear(), it.getUTCMonth(), it.getUTCDate());
      if (d < a) continue; if (d > b) return out;
      out.push({ q, key, time: `${pad(it.getUTCHours())}:${pad(it.getUTCMinutes())}`, date: d });
    }
  }
}
// solstizi ed equinozi (Meeus cap. 27, valori medi)
function seasons(year) {
  const Y = (year - 2000) / 1000;
  const J = [
    2451623.80984 + 365242.37404 * Y + 0.05169 * Y * Y - 0.00411 * Y * Y * Y - 0.00057 * Y ** 4,
    2451716.56767 + 365241.62603 * Y + 0.00325 * Y * Y + 0.00888 * Y * Y * Y - 0.00030 * Y ** 4,
    2451810.21715 + 365242.01767 * Y - 0.11575 * Y * Y + 0.00337 * Y * Y * Y + 0.00078 * Y ** 4,
    2451900.05952 + 365242.74049 * Y - 0.06223 * Y * Y - 0.00823 * Y * Y * Y + 0.00032 * Y ** 4];
  return J.map(j => { const it = jdToRome(j); return { key: keyOf(it), time: `${pad(it.getUTCHours())}:${pad(it.getUTCMinutes())}` }; });
}
window.LUNE = { fullMoons, forDay, moonSvg, phasesBetween, seasons };

// nella pagina Oggi, il giorno della luna piena
const A = window.BUJO;
if (A && A.dayTop) A.dayTop.push(key => {
  const x = forDay(key); if (!x) return '';
  return `<button class="card lunacard" data-g="nav" data-s="lune">${moonSvg(x, 54)}<span><b>${x.superluna ? 'Superluna' : 'Luna piena'} alle ${x.time} · ${x.name}</b><small>${x.superluna ? 'superluna · ' : ''}per ${x.mean}${x.eclipse ? ' · ' + x.eclipse : ''}</small></span><span class="glink">›</span></button>`;
});
})();

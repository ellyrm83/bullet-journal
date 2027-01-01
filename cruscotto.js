/* Il cruscotto in cima al Menu: la giornata intera in uno sguardo.
   Saluto, quattro numeri (sonno, acqua, umore, peso), oggi ora per ora, la settimana,
   le abitudini, i tre obiettivi e una frase gentile. Poi le scorciatoie e tutte le sezioni. */
(() => {
'use strict';
const A = window.BUJO, I = window.ICONS;
const { esc, dk, fromDk, addDays, today, fmt } = A;
const ic = (n, s = 18) => I.ic(n, s);
const pad = n => String(n).padStart(2, '0');
const WD = ['Dom', 'Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab'];
const COL = ['#d9cdf3', '#cfe0f7', '#fbe3a6', '#f8d0dc', '#d3ead1'];
const FRASI = ['Stai andando meglio di quanto pensi.', 'Una cosa alla volta: va benissimo così.', 'Oggi basta fare il possibile.', 'Sei più forte di quanto ti senti.', 'Anche il riposo è un passo avanti.', 'Sii gentile con te, come lo sei con gli altri.', 'Piccoli passi, ogni giorno: è così che si arriva.', 'Sei esattamente dove devi essere.', 'Guarda quanta strada hai già fatto.', 'Il tuo meglio di oggi è abbastanza.'];

const stella = `<svg class="keep" width="58" height="58" viewBox="0 0 64 64" aria-hidden="true"><path d="M32 5l7.6 15.6 17.2 2.4-12.5 12.1 3 17.1L32 44.1l-15.3 8.1 3-17.1L7.2 23l17.2-2.4z" fill="#ffd45e" stroke="#f0b93a" stroke-width="2" stroke-linejoin="round"/><circle cx="26" cy="29" r="2.4" fill="#4a3530"/><circle cx="38" cy="29" r="2.4" fill="#4a3530"/><path d="M27.5 35q4.5 4 9 0" fill="none" stroke="#4a3530" stroke-width="2" stroke-linecap="round"/><circle cx="22" cy="34" r="2.6" fill="#f59aa8" opacity=".6"/><circle cx="42" cy="34" r="2.6" fill="#f59aa8" opacity=".6"/></svg>`;
function avatar() {
  const an = A.anno, S = A.state();
  if (S.anno && S.anno.q && S.anno.q.figFoto && an) { an.foto('me'); }
  const d = an ? an.disegno() : '';
  return `<div class="cravatar"><svg class="keep" viewBox="66 20 68 74" width="100%" height="100%" aria-hidden="true">${d}</svg></div>`;
}
async function eventiDi(da, a) {
  try { if (!A.fetchEvents) return {}; return A.byDay(await A.fetchEvents(da, a)); } catch { return {}; }
}
A.cruscotto = async () => {
  const S = A.state(), k = dk(today()), an = A.anno, L = an ? an.livelli(k) : null;
  const nome = (S.care || {}).name || 'Elisa', h = new Date().getHours();
  const saluto = h < 5 ? 'Buonanotte' : h < 13 ? 'Buongiorno' : h < 18 ? 'Buon pomeriggio' : 'Buonasera';
  // numeri del giorno
  const tr = S.trainer || {}, w = (tr.weights || []).slice().sort((a, b) => a.date.localeCompare(b.date)), wl = w[w.length - 1];
  const mese0 = w.filter(x => x.date < k.slice(0, 7) + '-01').pop() || w[0];
  const MO = ['giù', 'così così', 'ok', 'bene', 'benissimo'];
  const tile = (cls, icn, t, v, sub, act) => `<button class="crtile ${cls}" ${act}><span class="cric">${icn}</span><small>${t}</small><b>${v}</b><em>${sub}</em></button>`;
  const ore = L && L.ore ? `${Math.floor(L.ore)}<i>h</i> ${Math.round((L.ore % 1) * 60)}<i>m</i>` : '—';
  const tiles = [
    tile('c1', ic('moon', 22), 'Sonno', ore, L && L.ore ? (L.ore >= 7 ? 'hai riposato bene' : 'stasera a letto prima') : 'tocca per segnarlo', 'data-an="zona" data-z="sonno"'),
    tile('c2', ic('drop', 22), 'Acqua', L ? `${L.bicchieri}<i>/8</i>` : '—', L && L.bicchieri >= 8 ? 'perfetto ✓' : 'bicchieri di oggi', 'data-an="zona" data-z="acqua"'),
    wl ? tile('c3', ic('peso', 22), 'Peso', `${String(wl.kg).replace('.', ',')}<i>kg</i>`, mese0 && mese0 !== wl ? `${(wl.kg - mese0.kg > 0 ? '+' : '')}${(wl.kg - mese0.kg).toFixed(1).replace('.', ',')} kg questo mese` : 'ultimo peso', 'data-cr="go" data-m="trainer" data-s="progressi"')
       : tile('c3', ic('chart', 22), 'Cose fatte', L ? `${L.fatti}<i>/${L.tot}</i>` : '—', 'di oggi', 'data-an="zona" data-z="missioni"'),
    tile('c4', ic('heart', 22), 'Mi sento', L && L.mood ? MO[L.mood - 1] : '—', L && L.mood ? 'come ti senti oggi' : 'tocca per dirlo', 'data-an="zona" data-z="umore"')
  ].join('');
  // oggi, ora per ora
  const map = await eventiDi(today(), addDays(today(), 8));
  const evOggi = (map[k] || []).filter(e => !e.allDay).map(e => ({ t: e.title, h: e.start.getHours() * 60 + e.start.getMinutes(), at: `${pad(e.start.getHours())}:${pad(e.start.getMinutes())}`, g: 1 }));
  const mie = (S.logs[k] || []).filter(e => e.at && e.status !== 'migrated').map(e => ({ t: e.text, h: +e.at.slice(0, 2) * 60 + +e.at.slice(3, 5), at: e.at, done: e.status === 'done' }));
  const seen = new Set(), oggi = evOggi.concat(mie).filter(x => { const s = x.at + x.t; if (seen.has(s)) return false; seen.add(s); return true; }).sort((a, b) => a.h - b.h);
  const allday = (map[k] || []).filter(e => e.allDay).map(e => e.title);
  const ora = new Date().getHours() * 60 + new Date().getMinutes();
  let righe = '', messa = false;
  oggi.forEach((x, i) => {
    if (!messa && x.h > ora) { righe += `<div class="crnow"><span>${pad(Math.floor(ora / 60))}:${pad(ora % 60)}</span><i></i><em>adesso</em></div>`; messa = true; }
    righe += `<div class="crev ${x.h < ora ? 'past' : ''}"><span>${x.at}</span><b style="background:${COL[i % COL.length]}" class="${x.done ? 'done' : ''}">${esc(x.t)}</b></div>`;
  });
  if (oggi.length && !messa) righe += `<div class="crnow"><span>${pad(Math.floor(ora / 60))}:${pad(ora % 60)}</span><i></i><em>adesso</em></div>`;
  // la settimana: cose da fare e impegni dei prossimi giorni
  const sett = [];
  for (let i = 0; i < 7; i++) {
    const d = addDays(today(), i), kk = dk(d);
    (S.logs[kk] || []).filter(e => e.type === 'task' && e.status !== 'migrated' && e.status !== 'cancelled').forEach(e => sett.push({ kk, d, t: e.text, id: e.id, done: e.status === 'done', sub: e.prio ? 'importante' : '' }));
    if (i > 0) (map[kk] || []).filter(e => !/turno/i.test(e.title)).forEach(e => sett.push({ kk, d, t: e.title, sub: e.allDay ? 'tutto il giorno' : `alle ${pad(e.start.getHours())}:${pad(e.start.getMinutes())}`, ev: 1 }));
  }
  const settV = sett.slice(0, 7);
  // abitudini della settimana
  const lun = addDays(today(), -((today().getDay() + 6) % 7));
  const hab = (S.habits || []).slice(0, 5).map((hb, j) => `<div class="crhab"><span>${esc(hb.name)}</span>${[0, 1, 2, 3, 4, 5, 6].map(i => { const kk = dk(addDays(lun, i)), on = (S.habitLog[kk] || []).includes(hb.id); return `<button class="hdot ${on ? 'on' : ''}" style="--hc:${['#a99ee0', '#8fc79a', '#f2c94c', '#f29bb3', '#8fb8e8'][j % 5]}" data-act="habit" data-id="${hb.id}" data-day="${kk}" aria-label="${esc(hb.name)}"></button>`; }).join('')}</div>`).join('');
  // tre obiettivi
  const ob = ((S.anno || {}).obiettivi || []).filter(o => !o.chiuso).slice(0, 3);
  const frase = FRASI[(today().getDate() + today().getMonth() * 3) % FRASI.length];
  const sc = (l, icn, m, s2, extra = '') => `<button class="crnav" data-cr="go" data-m="${m}" data-s="${s2}" ${extra}><span>${icn}</span><b>${l}</b></button>`;
  return `<div class="crpage">
    <div class="crhead">${avatar()}<div><div class="crhi">Ciao, ${esc(nome)}! 👋</div><div class="crdate">${saluto} · ${fmt(today(), { weekday: 'long', day: 'numeric', month: 'long' })}</div></div></div>
    <div class="crtiles">${tiles}</div>
    <div class="crrow">
      <div class="crcard"><div class="crt"><h3>Oggi</h3><button class="glink" data-act="goday" data-day="${k}">apri ›</button></div>
        ${allday.length ? `<div class="crall2">${allday.map(esc).join(' · ')}</div>` : ''}
        ${righe || '<p class="muted small">Niente con l\'orario, oggi. Giornata libera ♡</p>'}</div>
      <div class="crcard"><div class="crt"><h3>Questa settimana</h3><button class="glink" data-act="goview" data-view="week">apri ›</button></div>
        ${settV.length ? settV.map(x => `<div class="crwk ${x.done ? 'on' : ''}">${x.ev ? '<span class="crdot"></span>' : `<button data-cr="tk" data-k="${x.kk}" data-id="${x.id}">${x.done ? '✓' : ''}</button>`}<span><b>${esc(x.t)}</b>${x.sub ? `<small>${esc(x.sub)}</small>` : ''}</span><em>${x.kk === k ? 'Oggi' : WD[x.d.getDay()]}</em></div>`).join('') : '<p class="muted small">Settimana tranquilla: niente da fare segnato.</p>'}</div>
    </div>
    <div class="crrow">
      <div class="crcard"><div class="crt"><h3>Abitudini</h3><button class="glink" data-act="goview" data-view="habits">apri ›</button></div>
        ${hab ? `<div class="crhab crhd"><span></span>${['L', 'M', 'M', 'G', 'V', 'S', 'D'].map(x => `<i>${x}</i>`).join('')}</div>${hab}` : '<p class="muted small">Aggiungi le abitudini da seguire: acqua, movimento, lettura…</p>'}</div>
      <div class="crcard"><div class="crt"><h3>I miei 3 obiettivi</h3><button class="glink" data-cr="go" data-m="anno" data-s="obiettivi">apri ›</button></div>
        ${ob.length ? ob.map((o, i) => { const f = o.passi.filter(p => p.done).length, t = o.passi.length, pc = t ? Math.round(f / t * 100) : 0; return `<div class="crgoal"><span class="crn" style="background:${COL[i]}">${i + 1}</span><div><b>${esc(o.t)}</b><div class="crbar"><i style="width:${pc}%;background:${['#a99ee0', '#8fc79a', '#f2c94c'][i]}"></i></div></div><em>${pc}%</em></div>`; }).join('') : '<p class="muted small">Scrivi i tuoi obiettivi e dividili in passi piccoli.</p>'}</div>
    </div>
    <div class="crmsg">${stella}<b>${frase}</b></div>
    <div class="crnavs">
      ${sc('Oggi', ic('today', 22), 'day', '', 'data-act="goday" data-day="' + k + '"')}
      ${sc('Famiglia', ic('heart', 22), 'extra', 'contatti')}
      ${sc('Self-care', ic('sparkle', 22), 'glow', 'oggi')}
      ${sc('Il mio 2027', ic('star', 22), 'anno', 'oggi')}
      ${sc('Casa', ic('finestra', 22), 'extra', 'casa')}
      ${sc('Soldi', ic('jar', 22), 'soldi', '')}
    </div>
  </div>`;
};

document.addEventListener('click', e => {
  const b = e.target.closest('[data-cr]'); if (!b || b.dataset.act) return;
  const ds = b.dataset, S = A.state();
  if (ds.cr === 'go') {
    if (ds.m === 'soldi') { location.href = window.BUJO_IPAD ? '../spese/ipad/' : 'spese/'; return; }
    if (A.goto && A.goto[ds.m]) A.goto[ds.m](ds.s || undefined); else A.setView(ds.m);
    window.scrollTo(0, 0); return;
  }
  if (ds.cr === 'tk') { const x = (S.logs[ds.k] || []).find(en => en.id === ds.id); if (x) { x.status = x.status === 'done' ? 'open' : 'done'; A.save(); A.render(); } }
});
})();

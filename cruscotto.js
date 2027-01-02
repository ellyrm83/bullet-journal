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
// faccina disegnata: viso tondo, occhioni, capelli ricci, maglione lilla
const FACCINA = `<svg class="keep" viewBox="0 0 120 120" width="100%" height="100%" aria-hidden="true">
  <defs><radialGradient id="crSk" cx="45%" cy="40%" r="65%"><stop offset="0" stop-color="#ffe0c8"/><stop offset="1" stop-color="#f1b994"/></radialGradient>
  <radialGradient id="crHr" cx="40%" cy="30%" r="75%"><stop offset="0" stop-color="#8a5a3c"/><stop offset="1" stop-color="#4e2f1f"/></radialGradient>
  <linearGradient id="crSw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c7b6ef"/><stop offset="1" stop-color="#a590dc"/></linearGradient></defs>
  <rect width="120" height="120" fill="#f3eefc"/>
  <g fill="url(#crHr)"><circle cx="30" cy="58" r="15"/><circle cx="26" cy="78" r="14"/><circle cx="32" cy="96" r="13"/><circle cx="90" cy="58" r="15"/><circle cx="94" cy="78" r="14"/><circle cx="88" cy="96" r="13"/><circle cx="36" cy="38" r="15"/><circle cx="84" cy="38" r="15"/></g>
  <path fill="url(#crSw)" d="M22 120c2-20 16-30 38-30s36 10 38 30z"/><path fill="#b4a1e6" d="M46 92c4 6 24 6 28 0v10c-6 5-22 5-28 0z"/>
  <rect x="53" y="76" width="14" height="16" rx="6" fill="#eaa985"/>
  <ellipse cx="60" cy="58" rx="25" ry="27" fill="url(#crSk)"/>
  <g fill="url(#crHr)"><circle cx="45" cy="32" r="12"/><circle cx="60" cy="27" r="13"/><circle cx="75" cy="32" r="12"/><circle cx="37" cy="44" r="9"/><circle cx="83" cy="44" r="9"/><path d="M40 40c6 6 14 6 22 2 6 4 14 4 18-2-2-8-10-14-20-14s-18 6-20 14z"/></g>
  <g fill="none" stroke="#a0674a" stroke-width="1.2" opacity=".55"><path d="M41 30q4-4 8 0M57 24q4-4 8 0M71 30q4-4 8 0M33 60q-4 4 0 8M87 60q4 4 0 8"/></g>
  <ellipse cx="50" cy="60" rx="4.2" ry="5" fill="#3a2620"/><ellipse cx="70" cy="60" rx="4.2" ry="5" fill="#3a2620"/>
  <circle cx="51.5" cy="58" r="1.6" fill="#fff"/><circle cx="71.5" cy="58" r="1.6" fill="#fff"/>
  <path d="M44 52q6-4 11-1M65 51q5-3 11 1" stroke="#5a3a2a" stroke-width="1.6" fill="none" stroke-linecap="round"/>
  <ellipse cx="42" cy="69" rx="5" ry="3.2" fill="#f58ea0" opacity=".45"/><ellipse cx="78" cy="69" rx="5" ry="3.2" fill="#f58ea0" opacity=".45"/>
  <path d="M60 62q-1.5 4 .5 5" stroke="#d99272" stroke-width="1.3" fill="none" stroke-linecap="round"/>
  <path d="M52 72q8 7 16 0" fill="#c95c6a"/><path d="M54 72.4q6 3 12 0" fill="#fff" opacity=".85"/>
  <circle cx="34" cy="70" r="2.6" fill="#f2c14e"/><circle cx="86" cy="70" r="2.6" fill="#f2c14e"/></svg>`;
function avatar() {
  const an = A.anno, S = A.state(), mia = S.anno && S.anno.q && S.anno.q.avatarFoto;
  return `<button class="cravatar" data-cr="avatar" aria-label="cambia la faccina">${mia && an ? an.imgBox('avatar', 'crav') : FACCINA}</button>`;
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
    <div class="crhead"><div><div class="crhi">Ciao, ${esc(nome)}! 👋</div><div class="crdate">${saluto} · ${fmt(today(), { weekday: 'long', day: 'numeric', month: 'long' })}</div></div></div>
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
      ${sc('Quaderno', ic('book', 22), 'quaderno', 'imposta')}
      ${sc('Famiglia', ic('heart', 22), 'extra', 'contatti')}
      ${sc('Self-care', ic('sparkle', 22), 'glow', 'oggi')}
      ${sc('Il mio 2027', ic('star', 22), 'anno', 'oggi')}
      ${sc('Casa', ic('finestra', 22), 'extra', 'casa')}
      ${sc('Soldi', ic('jar', 22), 'soldi', '')}
      ${sc('Crescita', ic('sparkle', 22), 'manif', 'leggi')}
      ${A.ponteNav ? A.ponteNav() : ''}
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
  if (ds.cr === 'avatar') {
    const mia = S.anno && S.anno.q && S.anno.q.avatarFoto;
    A.sheet(`<h3>La tua faccina</h3><p class="muted">Puoi usare una tua foto: scegline una con il viso ben visibile, la metto nel cerchio.</p>
      <button class="btn" data-cr="avfoto" style="width:100%">Scegli una foto</button>${mia ? '<button class="btn ghost" data-cr="avdis" style="width:100%;margin-top:8px">Torna alla faccina disegnata</button>' : ''}<button class="btn ghost" data-cr="avx" style="width:100%;margin-top:8px">Chiudi</button>`);
    return;
  }
  if (ds.cr === 'avx') return A.closeSheet();
  if (ds.cr === 'avfoto') { A.closeSheet(); return A.anno.scegliFoto(async v => { await A.anno.put('avatar', v); S.anno = S.anno || {}; S.anno.q = S.anno.q || {}; S.anno.q.avatarFoto = 1; A.save(); A.render(); }); }
  if (ds.cr === 'avdis') { A.closeSheet(); S.anno.q.avatarFoto = 0; A.save(); return A.render(); }
  if (ds.cr === 'tk') { const x = (S.logs[ds.k] || []).find(en => en.id === ds.id); if (x) { x.status = x.status === 'done' ? 'open' : 'done'; A.save(); A.render(); } }
});
})();

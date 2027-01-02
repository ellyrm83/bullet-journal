/* Pagina Menu: tutte le sezioni del journal in un'unica pagina, divise per gruppi,
   con icone grandi. Si apre dal pulsante "Menu" in alto, sempre visibile. */
(() => {
'use strict';
const A = window.BUJO, I = window.ICONS;
const $ = s => document.querySelector(s);
const dumbbell = '<svg class="ic" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 7v10M3.5 9.5v5M17.5 7v10M20.5 9.5v5M6.5 12h11"/></svg>';
const ic = n => n === 'dumbbell' ? dumbbell : I.ic(n, 26);

// [titolo gruppo, colore, voci: [etichetta, icona, descrizione, azione]]
const go = (mod, s) => () => { if (A.goto && A.goto[mod]) A.goto[mod](s); else A.setView(mod); };
const view = v => () => A.setView(v);
const GROUPS = [
  ['Il mio journal', '#E7DDF2', [
    ['Oggi', 'today', 'la pagina del giorno', view('day')],
    ['Settimana', 'week', 'i 7 giorni', view('week')],
    ['Mese', 'calendar', 'giorno per giorno', view('month')],
    ['Futuro', 'future', 'i prossimi 6 mesi', view('future')],
    ['Abitudini', 'habit', 'tracker e umore', view('habits')],
    ['Il mio quaderno', 'book', 'le pagine da copiare a mano', go('quaderno', 'imposta')],
    ['Parla e annoto', 'mic', 'dillo a voce, va in agenda', go('extra', 'parla')],
    ['Il mese a riquadri', 'order', 'tutto il mese in una pagina', go('extra', 'mese')],
    ['Anno a colpo d\'occhio', 'calendar', '12 mesi e date importanti', go('extra', 'annuale')],
    ['Il mio anno', 'chart', 'com\'è andato, mese per mese', go('extra', 'anno')]
  ]],
  ['La mia era', '#EFE1EC', [
    ['La nuova me', 'sparkle', 'chi divento, una scelta al giorno', go('identita', 'home')],
    ['Sfide', 'star', '30, 60, 90 giorni', go('glow', 'sfide')],
    ['Diario', 'book', 'la tua pagina di oggi', go('glow', 'diario')],
    ['Analisi', 'chart', 'come è andata la settimana', go('glow', 'settimana')],
    ['Reset del mese', 'sparkle', 'mood board e obiettivi', go('glow', 'reset')],
  ]],
  ['Il mio 2027', '#F7D6E2', [
    ['Il mio 2027', 'heart', 'la tua giornata e tutto l\'anno', go('anno', 'oggi')],
    ['Foto del giorno', 'camera', 'il foglio del mese da stampare', go('anno', 'foto')],
    ['Vision board', 'star', 'foto e frasi del tuo anno', go('anno', 'vision')],
    ['Obiettivi in passi', 'chart', 'ogni giorno il passo da fare', go('anno', 'obiettivi')],
    ['Ruota della vita', 'sun', 'come va, mese dopo mese', go('anno', 'ruota')],
    ['Ciclo', 'moon', 'fasi, come ti senti, cosa aiuta', go('anno', 'ciclo')],
    ['Quaderni', 'book', 'da scrivere o da stampare', go('anno', 'quaderni')]
  ]],
  ['Manifesta', '#F9DDE6', [
    ['Le leggi della manifestazione', 'sparkle', 'una legge al giorno, domanda e gesto', go('manif', 'leggi')],
    ['Affermazione del giorno', 'heart', 'le tue frasi, una al giorno', go('manif', 'aff')],
    ['Rituale di luna nuova', 'moon', 'semina e raccogli con la luna', go('manif', 'luna')],
    ['Chiudo l\'anno, scrivo il nuovo', 'pen', 'pagine guidate', go('manif', 'anno')],
    ['Menù della settimana', 'tazza', 'pranzi, cene e spesa', go('manif', 'menu')]
  ]],
  ['Rituali', '#E4DCEF', [
    ['Fasi della luna', 'moon', 'oggi e le prossime fasi', go('rituali', 'fasi')],
    ['Lune piene', 'moon', "le 12 lune dell'anno", go('glow', 'lune')],
    ['Ruota dell\'anno', 'sun', 'le feste e la loro storia', go('rituali', 'ruota')],
    ['Corrispondenze', 'sparkle', 'pianeti, pietre, piante', go('rituali', 'corr')],
    ['Diario dei rituali', 'book', 'cosa hai fatto e come', go('rituali', 'diario')]
  ]],
  ['Per me', '#F6DDD6', [
    ['Per te', 'heart', 'il messaggio del giorno', go('care', 'home')],
    ['Visite mediche', 'calendar', 'appuntamenti e promemoria', go('care', 'visite')],
    ['Cose importanti', 'star', 'da non dimenticare', go('care', 'importanti')],
    ['Cose belle', 'sparkle', 'il barattolo', go('care', 'cose')],
    ['Contatti e compleanni', 'heart', 'persone e messaggi pronti', go('extra', 'contatti')],
    ['Casa in ordine', 'finestra', 'pulizie stanza per stanza', go('extra', 'casa')],
    ['Suoni e respiri', 'bell', 'pioggia, campane, respirazioni', go('extra', 'suoni')]
  ]],
  ['Beauty & Fit', '#DCE8D6', [
    ['Routine del giorno', 'sun', 'mattina, pomeriggio, sera', go('glow', 'oggi')],
    ['Il mio piano', 'dumbbell', 'allenamento e trattamenti di oggi', go('trainer', 'oggi')],
    ['Settimana fit', 'week', 'piano sui turni', go('trainer', 'settimana')],
    ['Prodotti e apparecchi', 'bottle', 'in uso e in coda', go('trainer', 'prodotti')],
    ['Progressi', 'chart', 'corpo e costanza', go('trainer', 'progressi')],
    ['Routine viso', 'drop', 'mattina, pomeriggio, sera', go('beauty', 'oggi')],
    ['Scheda pelle', 'face', 'come sta la pelle', go('beauty', 'pelle')]
  ]],
  ['Strumenti', '#F3E6C4', [
    ['Carattere', 'pen', 'scegli la tua scrittura', () => A.caratteri.apri()],
    ['Colore', 'flower', 'il colore di tutto il journal', go('extra', 'colore')],
    ['Copie automatiche', 'jar', 'una copia al giorno, da ripristinare', go('extra', 'copie')],
    ['App collegate', 'sparkle', 'apri Lovi e le altre app dal journal', () => A.goto.ponti()],
    ['Stampa', 'printer', 'pagine A6 da forare', view('print')],
    ['Impostazioni', 'gear', 'dispositivi, calendari, turni, backup', view('settings')],
    ['Impostazioni fit', 'bell', 'promemoria allenamento', go('trainer', 'imposta')],
    ['Tema', 'moon', ({ rosa: 'ora: Rosa · tocca per Strega', strega: 'ora: Strega (chiaro) · tocca per Notte', notte: 'ora: Notte (scuro) · tocca per Carta', carta: 'ora: Carta · tocca per Rosa' })[window.BUJO_THEME ? BUJO_THEME.get() : 'rosa'], () => BUJO_THEME.set(({ rosa: 'strega', strega: 'notte', notte: 'carta', carta: 'rosa' })[BUJO_THEME.get()])]
  ]]
];

A.views.menu = async () => {
  let cr = ''; try { cr = A.cruscotto ? await A.cruscotto() : ''; } catch (e) { console.error(e); }
  const name = (A.state().care || {}).name || 'Elisa';
  const h = new Date().getHours(), saluto = h < 13 ? 'Buongiorno' : h < 18 ? 'Buon pomeriggio' : 'Buonasera';
  return `<div class="mpage">
    ${cr || `<div class="mhello">${I.scene(I.SCENES[new Date().getDate() % I.SCENES.length], 84)}<div><div class="mh1">${saluto}, ${name}</div><div class="mh2">Dove vuoi andare?</div></div></div>`}
    ${cr ? '<h2 class="crall">Tutte le sezioni</h2>' : ''}
    ${GROUPS.map(([t, c, items], g) => `<section class="mgroup"><h2 style="--gc:${c}">${t}</h2>
      <div class="mtiles">${items.map(([l, i, d], k) => `<button class="mtile" data-menu="${g}-${k}" style="--gc:${c}"><span class="mic">${ic(i)}</span><b>${l}</b><small>${d}</small></button>`).join('')}</div></section>`).join('')}
    ${window.BUJO_IPAD ? `<p class="muted" style="text-align:center;font-size:12px;margin:18px 0">Versione iPad ${window.BUJO_IPAD_VER}</p>` : ''}
  </div>`;
};

document.addEventListener('click', e => {
  const t = e.target.closest('[data-menu]');
  if (t) { const [g, k] = t.dataset.menu.split('-').map(Number); GROUPS[g][2][k][3](); window.scrollTo(0, 0); return; }
  if (e.target.closest('#menuBtn')) { A.setView('menu'); window.scrollTo(0, 0); }
});
// il pulsante Menu cambia aspetto quando sei già nel menu
const upd = () => { const on = ($('#tabs .active') || {}).dataset?.view === 'menu'; $('#menuBtn').classList.toggle('on', on); };
const obs = new MutationObserver(upd); upd();
obs.observe($('#tabs'), { attributes: true, subtree: true, attributeFilter: ['class'] });
})();

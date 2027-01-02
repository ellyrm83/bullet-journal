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
    ['Il mese a riquadri', 'order', 'tutto il mese in una pagina', go('extra', 'mese')],
    ['Futuro', 'future', 'i prossimi 6 mesi', view('future')],
    ['Anno a colpo d\'occhio', 'calendar', '12 mesi e date importanti', go('extra', 'annuale')],
    ['Abitudini', 'habit', 'tracker e umore', view('habits')],
    ['Parla e annoto', 'mic', 'dillo a voce, va in agenda', go('extra', 'parla')],
    ['Il mio quaderno', 'book', 'le pagine da copiare a mano', go('quaderno', 'imposta')]
  ]],
  ['La mia vita', '#DDE7F2', [
    ['In arrivo', 'today', 'tutto quello che arriva, in ordine', go('vita', 'oggi')],
    ['Scadenze e documenti', 'calendar', 'bollette, auto, documenti, tasse', go('vita', 'scad')],
    ['Salute', 'heart', 'visite, farmaci, esami e referti', go('vita', 'salute')],
    ['Famiglia', 'users', 'Adriano, Fabio, Fly: scuola, calcio, veterinario', go('vita', 'fam')],
    ['Lavoro e progetti', 'clock', 'turni, cambi turno, le tue app e i libri', go('vita', 'lavoro')]
  ]],
  ['Il mio 2027', '#F7D6E2', [
    ['La mia giornata', 'heart', 'sonno, acqua, umore, cose fatte', go('anno', 'oggi')],
    ['Obiettivi in passi', 'chart', 'ogni giorno il passo da fare', go('anno', 'obiettivi')],
    ['Vision board', 'star', 'foto e frasi del tuo anno', go('anno', 'vision')],
    ['Foto del giorno', 'camera', 'il foglio del mese da stampare', go('anno', 'foto')],
    ['Ruota della vita', 'sun', 'come va, mese dopo mese', go('anno', 'ruota')],
    ['Sfide', 'star', '30, 60, 90 giorni', go('glow', 'sfide')],
    ['Reset del mese', 'sparkle', 'mood board e obiettivi', go('glow', 'reset')],
    ['Com\'è andata la settimana', 'week', 'routine, diario, energia', go('glow', 'settimana')],
    ['Il mio anno', 'calendar', 'com\'è andato, mese per mese', go('extra', 'anno')]
  ]],
  ['Crescita personale', '#F9DDE6', [
    ['Leggi universali', 'sparkle', '15 leggi ispirate a Camilla Brossa', go('manif', 'leggi')],
    ['Affermazione del giorno', 'heart', 'le tue frasi, una al giorno', go('manif', 'aff')],
    ['La nuova me', 'star', 'chi divento, una scelta al giorno', go('identita', 'home')],
    ['Meditazione e respiri', 'lotus', '7Mind, suoni e respirazioni', go('extra', 'suoni')],
    ['Lingue', 'globe', 'inglese: minuti di studio e parole nuove', go('crescita', 'lingue')],
    ['Reset del nervo vago', 'lotus', '5 minuti guidati per calmare il corpo', go('extra', 'suoni')],
    ['Impara qualcosa di nuovo', 'book', 'GenK: 5 minuti di cultura al giorno', () => A.ponteApri('GenK')],
    ['Diario', 'book', 'la tua pagina di oggi', go('glow', 'diario')],
    ['Chiudo l\'anno, scrivo il nuovo', 'pen', 'pagine guidate', go('manif', 'anno')],
    ['Quaderni guidati', 'pen', 'lettera a te, 90 giorni, 27 cose…', go('anno', 'quaderni')]
  ]],
  ['Rituali e luna', '#E4DCEF', [
    ['Fasi della luna', 'moon', 'oggi e le prossime fasi', go('rituali', 'fasi')],
    ['Rituale di luna nuova', 'moon', 'semina e raccogli con la luna', go('manif', 'luna')],
    ['Ruota dell\'anno', 'sun', 'le feste e la loro storia', go('rituali', 'ruota')],
    ['Corrispondenze', 'sparkle', 'pianeti, pietre, piante', go('rituali', 'corr')],
    ['Diario dei rituali', 'book', 'cosa hai fatto e come', go('rituali', 'diario')]
  ]],
  ['Per me e la casa', '#F6DDD6', [
    ['Per te', 'heart', 'il messaggio del giorno', go('care', 'home')],
    ['Cose belle', 'sparkle', 'il barattolo', go('care', 'cose')],
    ['Cose importanti', 'star', 'da non dimenticare', go('care', 'importanti')],
    ['Contatti e compleanni', 'users', 'persone e messaggi pronti', go('extra', 'contatti')],
    ['Casa in ordine', 'broom', 'pulizie stanza per stanza', go('extra', 'casa')],
    ['Menù della settimana', 'cup', 'pranzi, cene e spesa', go('manif', 'menu')]
  ]],
  ['Beauty, fit e salute', '#DCE8D6', [
    ['Self-care e skincare', 'flower', 'pelle, corpo e mente · apre Lovi', go('glow', 'oggi')],
    ['Scheda pelle', 'sprig', 'come sta la pelle', go('beauty', 'pelle')],
    ['Il mio piano', 'dumbbell', 'allenamento e trattamenti di oggi', go('trainer', 'oggi')],
    ['Settimana fit', 'week', 'piano sui turni', go('trainer', 'settimana')],
    ['Prodotti e apparecchi', 'bottle', 'in uso e in coda', go('trainer', 'prodotti')],
    ['Progressi', 'chart', 'corpo e costanza', go('trainer', 'progressi')],
    ['Sonno e acqua', 'drop', 'dall\'Apple Watch e da Salute', go('salute')],
    ['Ciclo', 'moon', 'fasi, come ti senti, cosa aiuta', go('anno', 'ciclo')],
  ]],
  ['Strumenti', '#F3E6C4', [
    ['Carattere', 'pen', 'scegli la tua scrittura', () => A.caratteri.apri()],
    ['Colore e tema', 'flower', 'colore, chiaro o scuro', go('extra', 'colore')],
    ['Copie automatiche', 'journal', 'una copia al giorno, da ripristinare', go('extra', 'copie')],
    ['App collegate', 'sparkle', 'apri Lovi e le altre app dal journal', () => A.goto.ponti()],
    ['Stampa', 'printer', 'pagine A6 da forare', view('print')],
    ['Impostazioni', 'gear', 'dispositivi, calendari, turni, backup', view('settings')],
    ['Impostazioni fit', 'bell', 'promemoria allenamento', go('trainer', 'imposta')],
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

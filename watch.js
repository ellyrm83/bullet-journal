/* Apple Watch: il Watch non apre app web, quindi le voci di oggi passano dai Promemoria dell'iPhone.
   Il pulsante avvia il comando rapido "Bullet Watch" (da creare una volta sola), che le aggiunge
   all'elenco "Bullet" dei Promemoria: il Watch le mostra da solo e si spuntano al polso. */
(() => {
'use strict';
const A = window.BUJO;
const SHORTCUT = 'Bullet Watch';
const isIphone = () => /iPhone/.test(navigator.userAgent || '');
const hhmm = d => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
const sym = { task: '•', note: '–', event: '○' };

async function righeDiOggi() {
  const key = A.dk(A.today()), S = A.state(), out = [];
  try {
    const evs = (A.byDay(await A.fetchEvents(A.today(), A.addDays(A.today(), 1)))[key] || []);
    evs.forEach(e => out.push(e.allDay ? `○ ${e.title}` : `${hhmm(e.start)} ${e.title}`));
  } catch (e) {}
  ((S.logs || {})[key] || []).filter(e => e.status === 'open' && e.type !== 'note').forEach(e => out.push(`${sym[e.type] || '•'} ${e.text}`));
  return out;
}
// voci già mandate oggi (per non creare doppioni)
const SENT = 'bujo.watch.sent', AUTO = 'bujo.watch.auto';
const sentToday = () => { try { const o = JSON.parse(localStorage.getItem(SENT) || '{}'); return o.day === A.dk(A.today()) ? o.lines || [] : []; } catch (e) { return []; } };
const markSent = lines => { try { localStorage.setItem(SENT, JSON.stringify({ day: A.dk(A.today()), lines: Array.from(new Set(sentToday().concat(lines))) })); } catch (e) {} };
const autoOn = () => { try { return localStorage.getItem(AUTO) === 'on'; } catch (e) { return false; } };
const runUrl = t => 'shortcuts://x-callback-url/run-shortcut?name=' + encodeURIComponent(SHORTCUT) + '&input=text&text=' + encodeURIComponent(t) + '&x-success=' + encodeURIComponent(location.href.split('#')[0]);
// invio automatico: la prima volta che apri il Bullet (e quando ci sono voci nuove), senza toccare niente
async function auto() {
  if (window.BUJO_IPAD || !isIphone() || !autoOn() || document.hidden) return;
  const righe = await righeDiOggi(), nuove = righe.filter(r => !sentToday().includes(r));
  if (!nuove.length) return;
  markSent(nuove);
  location.href = runUrl(nuove.join('\n'));
}
let autoT;
const planAuto = () => { clearTimeout(autoT); autoT = setTimeout(auto, 2500); };
window.addEventListener('load', planAuto);
document.addEventListener('visibilitychange', () => { if (!document.hidden) planAuto(); });
async function manda() {
  // le voci vanno anche negli Appunti: il comando le prende da lì (è il modo più semplice da preparare)
  const testo = righeDiOggi().then(r => r.join('\n'));
  try {
    if (window.ClipboardItem && navigator.clipboard && navigator.clipboard.write) await navigator.clipboard.write([new ClipboardItem({ 'text/plain': testo.then(t => new Blob([t], { type: 'text/plain' })) })]);
    else if (navigator.clipboard) await navigator.clipboard.writeText(await testo);
  } catch (e) {}
  const t = await testo;
  if (!t) { A.flash('Oggi non c\'è niente da mandare al Watch ♡'); return; }
  markSent(t.split('\n'));
  location.href = runUrl(t);
}
function guida() {
  A.sheet(`<h2>⌚ Bullet sul Watch</h2>
    <p>Si prepara una volta sola, con l'app <b>Comandi</b> dell'iPhone:</p>
    <ol class="wguide">
      <li>Apri <b>Comandi</b> → tocca <b>+</b> e chiama il comando <b>${SHORTCUT}</b>.</li>
      <li>Cerca <b>dividi</b> e aggiungi <b>Dividi testo</b>. Tocca la parola <b>Testo</b> e scegli <b>Input comando rapido</b>. Deve risultare: Dividi <b>[Input comando rapido]</b> per <b>Nuove righe</b>.</li>
      <li>Cerca <b>ripeti</b> e aggiungi <b>Ripeti con ognuno</b>.</li>
      <li>Cerca <b>promemoria</b> e aggiungi <b>Aggiungi nuovo promemoria</b> dentro la ripetizione: titolo = <b>Elemento ripetuto</b>, elenco = <b>Bullet</b> (crealo nei Promemoria se non c'è).</li>
      <li>Fatto: quando apri il Bullet le voci nuove di oggi diventano promemoria da sole (c'è anche il pulsante <b>Manda al Watch</b>); il Watch le mostra.</li>
    </ol>
    <p class="muted">Gli impegni del calendario arrivano sul Watch anche da soli, se l'account Google è aggiunto in Impostazioni → Calendario → Account.</p>
    <div class="acts"><button class="btn" onclick="window.BUJO.closeSheet()">Ho capito</button></div>`);
}
A.dayExtras.push(key => {
  if (window.BUJO_IPAD || !isIphone() || key !== A.dk(A.today())) return '';
  return `<div class="card wcard"><h2>⌚ Al polso</h2>
    <p class="muted">Manda impegni e attività aperte di oggi ai Promemoria: li vedi e li spunti sull'Apple Watch.</p>
    <div class="tdaynav"><button class="btn" data-watch="send">Manda al Watch</button><button class="btn ghost" data-watch="help">Come si prepara</button></div>
    <p class="muted small" style="margin-top:8px">Gli impegni con l'orario scritti nel Programma vanno anche in Google Calendar con l'avviso 10 minuti prima: la notifica arriva sul Watch da sola.</p></div>`;
});
document.addEventListener('change', e => { if (e.target.hasAttribute && e.target.hasAttribute('data-watch-auto')) { try { localStorage.setItem(AUTO, e.target.checked ? 'on' : 'off'); } catch (x) {} } });
document.addEventListener('click', e => {
  const b = e.target.closest('[data-watch]'); if (!b) return;
  if (b.dataset.watch === 'send') manda(); else guida();
});
A.watchLines = righeDiOggi;
})();

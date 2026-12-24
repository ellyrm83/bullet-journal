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
async function manda() {
  const righe = await righeDiOggi();
  if (!righe.length) { A.flash('Oggi non c\'è niente da mandare al Watch ♡'); return; }
  location.href = 'shortcuts://run-shortcut?name=' + encodeURIComponent(SHORTCUT) + '&input=text&text=' + encodeURIComponent(righe.join('\n'));
}
function guida() {
  A.sheet(`<h2>⌚ Bullet sul Watch</h2>
    <p>Si prepara una volta sola, con l'app <b>Comandi</b> dell'iPhone:</p>
    <ol class="wguide">
      <li>Apri <b>Comandi</b> → tocca <b>+</b> e chiama il comando <b>${SHORTCUT}</b> (proprio così).</li>
      <li>Tocca <b>Aggiungi azione</b> e nella ricerca scrivi <b>testo</b>: scegli l'azione che divide il testo. A seconda della versione dell'iPhone si chiama <b>Dividi testo</b> o <b>Suddividi testo</b> (icona gialla). Imposta: testo = <b>Input comando rapido</b>, separatore = <b>Nuove righe</b>.</li>
      <li>Cerca <b>ripeti</b> e aggiungi <b>Ripeti con ognuno</b> (o <b>Ripeti con ciascuno</b>).</li>
      <li>Dentro la ripetizione cerca <b>promemoria</b> e aggiungi <b>Aggiungi nuovo promemoria</b>: titolo = <b>Elemento ripetuto</b>, elenco = <b>Bullet</b> (crealo nei Promemoria se non c'è).</li>
      <li>Se Comandi chiede da dove riceve l'input, scegli <b>Testo</b>.</li>
      <li>Fatto: da ora il pulsante <b>Manda al Watch</b> mette le voci di oggi nei Promemoria, e il Watch le mostra.</li>
    </ol>
    <p><b>Versione più semplice</b>, se non trovi l'azione per dividere il testo: metti solo <b>Aggiungi nuovo promemoria</b> con titolo = <b>Input comando rapido</b> ed elenco = <b>Bullet</b>. Arriva un promemoria unico con tutte le voci di oggi, da leggere sul Watch.</p>
    <p class="muted">Gli impegni del calendario arrivano sul Watch anche da soli, se l'account Google è aggiunto in Impostazioni → Calendario → Account.</p>
    <div class="acts"><button class="btn" onclick="window.BUJO.closeSheet()">Ho capito</button></div>`);
}
A.dayExtras.push(key => {
  if (window.BUJO_IPAD || !isIphone() || key !== A.dk(A.today())) return '';
  return `<div class="card wcard"><h2>⌚ Al polso</h2>
    <p class="muted">Manda impegni e attività aperte di oggi ai Promemoria: li vedi e li spunti sull'Apple Watch.</p>
    <div class="tdaynav"><button class="btn" data-watch="send">Manda al Watch</button><button class="btn ghost" data-watch="help">Come si prepara</button></div></div>`;
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-watch]'); if (!b) return;
  if (b.dataset.watch === 'send') manda(); else guida();
});
A.watchLines = righeDiOggi;
})();

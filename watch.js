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
  // le voci vanno anche negli Appunti: il comando le prende da lì (è il modo più semplice da preparare)
  const testo = righeDiOggi().then(r => r.join('\n'));
  try {
    if (window.ClipboardItem && navigator.clipboard && navigator.clipboard.write) await navigator.clipboard.write([new ClipboardItem({ 'text/plain': testo.then(t => new Blob([t], { type: 'text/plain' })) })]);
    else if (navigator.clipboard) await navigator.clipboard.writeText(await testo);
  } catch (e) {}
  const t = await testo;
  if (!t) { A.flash('Oggi non c\'è niente da mandare al Watch ♡'); return; }
  location.href = 'shortcuts://run-shortcut?name=' + encodeURIComponent(SHORTCUT) + '&input=text&text=' + encodeURIComponent(t);
}
function guida() {
  A.sheet(`<h2>⌚ Bullet sul Watch</h2>
    <p>Si prepara una volta sola, con l'app <b>Comandi</b> dell'iPhone:</p>
    <ol class="wguide">
      <li>Apri <b>Comandi</b> → tocca <b>+</b> e chiama il comando <b>${SHORTCUT}</b>.</li>
      <li>Cerca <b>dividi</b> e aggiungi <b>Dividi testo</b>. Tocca la parola <b>Testo</b>: sopra la tastiera compare <b>Appunti</b>, toccalo. Deve risultare: Dividi <b>[Appunti]</b> per <b>Nuove righe</b>.</li>
      <li>Cerca <b>ripeti</b> e aggiungi <b>Ripeti con ognuno</b>.</li>
      <li>Cerca <b>promemoria</b> e aggiungi <b>Aggiungi nuovo promemoria</b> dentro la ripetizione: titolo = <b>Elemento ripetuto</b>, elenco = <b>Bullet</b> (crealo nei Promemoria se non c'è).</li>
      <li>Fatto: il pulsante <b>Manda al Watch</b> copia le voci di oggi e le fa diventare promemoria; il Watch le mostra.</li>
    </ol>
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

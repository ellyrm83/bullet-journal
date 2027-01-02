/* Sonno e acqua dall'app Salute (Apple Watch e app dell'acqua che scrivono in Salute).
   Una pagina web non può leggere Salute: lo fa un comando rapido che copia i numeri ("SONNO 23:30 07:10 ACQUA 1500"),
   e il journal li prende dagli appunti con un tocco. Il comando può partire da solo ogni mattina (automazione). */
(() => {
'use strict';
const A = window.BUJO, I = window.ICONS;
const { esc, dk, today } = A;
const NOME = 'Salute journal';
const BICCHIERE = 250; // ml
const pad = n => String(n).padStart(2, '0');
const ora = s => { const m = String(s || '').match(/(\d{1,2})[:.](\d{2})/); return m ? `${pad(+m[1] % 24)}:${m[2]}` : ''; };
function capisci(t) {
  t = String(t || '');
  const out = {};
  const seg = (t.match(/SONNO([\s\S]*?)(?=ACQUA|$)/i) || [, ''])[1];
  const hh = seg.match(/\d{1,2}[:.]\d{2}/g) || [];
  if (hh.length >= 2) { out.da = ora(hh[0]); out.a = ora(hh[hh.length - 1]); }
  else { const h = seg.match(/([\d]+(?:[.,]\d+)?)\s*(h|ore)?/i); if (h) out.ore = parseFloat(h[1].replace(',', '.')); }
  const w = t.match(/ACQUA\s*[:=]?\s*([\d.,]+)\s*(ml|l|litri)?/i);
  if (w) { let v = parseFloat(w[1].replace(/\.(?=\d{3}\b)/, '').replace(',', '.')); if ((w[2] || '').toLowerCase().startsWith('l') || v < 10) v *= 1000; out.ml = Math.round(v); }
  return out;
}
function metti(o, k = dk(today())) {
  const S = A.state(), n = S.anno = S.anno || {}; n.sonno = n.sonno || {}; n.acqua = n.acqua || {};
  const fatto = [];
  if (o.da && o.a) { n.sonno[k] = { da: o.da, a: o.a, da_salute: 1 }; fatto.push(`sonno ${o.da}–${o.a}`); }
  else if (o.ore) { const fine = new Date(); const ini = new Date(fine.getTime() - o.ore * 36e5); n.sonno[k] = { da: `${pad(ini.getHours())}:${pad(ini.getMinutes())}`, a: `${pad(fine.getHours())}:${pad(fine.getMinutes())}`, da_salute: 1 }; fatto.push(`sonno ${o.ore} ore`); }
  if (o.ml != null) { n.acqua[k] = Math.min(12, Math.round(o.ml / BICCHIERE)); fatto.push(`acqua ${o.ml} ml`); }
  if (fatto.length) { A.save(); A.flash('Da Salute: ' + fatto.join(' · ') + ' ✓', 5000); A.render(); }
  return fatto.length;
}
async function dagliAppunti(silenzio) {
  try { const t = await navigator.clipboard.readText(); const o = capisci(t); if (metti(o)) { try { sessionStorage.removeItem('bujo.salute.wait'); } catch {} return true; } }
  catch {}
  if (!silenzio) A.flash('Negli appunti non ci sono i dati di Salute: fai partire il comando «' + NOME + '».', 6000);
  return false;
}
A.salute = { capisci, metti, dagliAppunti };
const link = 'shortcuts://run-shortcut?name=' + encodeURIComponent(NOME);
A.saluteBtn = () => `<div class="sal"><a class="nmpill" href="${link}" data-sal="via">Prendi da Salute</a><button class="nmpill" data-sal="incolla">Inserisci i dati copiati</button></div>`;

// quando torni nel journal dopo il comando, un tocco per inserire i dati
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  let w = null; try { w = sessionStorage.getItem('bujo.salute.wait'); } catch {}
  if (!w || Date.now() - +w > 10 * 6e4) return;
  A.sheet(`<h3>Sonno e acqua da Salute</h3><p class="muted">Tocca qui sotto e, se l'iPhone lo chiede, tocca <b>Incolla</b>.</p><button class="btn" data-sal="incolla" style="width:100%">Inserisci i dati</button>`);
});

function vSalute() {
  const k = dk(today()), n = (A.state().anno || {}), s = (n.sonno || {})[k], a = (n.acqua || {})[k];
  const body = `<div class="gcard"><p>Il sonno lo registra l'Apple Watch, l'acqua la registri tu o la tua app dell'acqua: tutto finisce nell'app <b>Salute</b>. Il journal non può leggere Salute da solo, quindi lo fa un comando rapido che copia i numeri; il journal li prende con un tocco.</p>
      <p><b>Oggi:</b> ${s ? `sonno ${esc(s.da)}–${esc(s.a)}${s.da_salute ? ' (da Salute)' : ''}` : 'sonno non ancora segnato'} · ${a != null ? `acqua ${a} bicchieri` : 'acqua non ancora segnata'}</p>
      ${A.saluteBtn()}</div>
    <details class="gcard xguide" open><summary>Prepara il comando «${NOME}» (una volta sola)</summary><ol>
      <li>Apri <b>Comandi</b>, tocca <b>+</b> e chiamalo <b>${NOME}</b> (tocca il nome in alto → Rinomina).</li>
      <li><b>Sonno.</b> Aggiungi <b>Trova campioni di salute</b>. Tocca <i>Tipo</i> e scegli <b>Analisi del sonno</b>; tocca <i>Aggiungi filtro</i> → <b>Data di inizio</b> → <b>negli ultimi</b> <b>1 giorni</b>. Ordina per <b>Data di inizio</b>, dal <b>meno recente</b>.</li>
      <li>Aggiungi <b>Ottieni elemento da elenco</b> → <b>Primo elemento</b>. Poi <b>Ottieni dettagli dei campioni di salute</b> → <b>Data di inizio</b>. Poi <b>Formatta data</b> → Formato data <b>Nessuno</b>, Formato ora <b>Breve</b>.</li>
      <li>Aggiungi di nuovo <b>Ottieni elemento da elenco</b>: tocca l'ingresso e scegli <b>Campioni di salute</b> (quelli del primo passo), poi <b>Ultimo elemento</b>. Poi <b>Ottieni dettagli</b> → <b>Data di fine</b>, e <b>Formatta data</b> come sopra.</li>
      <li><b>Acqua.</b> Aggiungi <b>Trova campioni di salute</b> → Tipo <b>Acqua</b>, filtro <b>Data di inizio</b> → <b>è oggi</b>. Poi <b>Calcola statistiche</b> → <b>Somma</b>.</li>
      <li>Aggiungi <b>Testo</b> e scrivi: <b>SONNO</b> [prima data formattata] [seconda data formattata] <b>ACQUA</b> [Somma]. Le parti tra parentesi le inserisci toccando le variabili sopra la tastiera.</li>
      <li>Ultima azione: <b>Copia negli appunti</b>. Tocca <b>Fine</b>.</li>
      <li>Torna qui e tocca <b>Prendi da Salute</b>: la prima volta l'iPhone chiede il permesso di leggere Salute, rispondi <b>Consenti</b>.</li></ol>
      <p class="muted small">Ogni mattina in automatico: in Comandi → <b>Automazione</b> → <b>+</b> → <b>Sveglia</b> → <b>Al risveglio</b> (o "Quando la sveglia si ferma") → <b>Esegui immediatamente</b> → scegli «${NOME}». Poi, quando apri il journal, tocca <b>Inserisci i dati copiati</b>.</p></details>
    <div class="gcard"><h2>Prova a mano</h2><p class="muted small">Se vuoi, incolla qui il testo copiato dal comando per vedere che cosa capisce il journal.</p><textarea id="salT" rows="2" placeholder="SONNO 23:30 07:10 ACQUA 1500"></textarea><button class="btn" data-sal="prova">Inserisci</button></div>`;
  return `<div class="glow xtra"><div class="ghead"><div><h1>Sonno e acqua</h1><div class="gsub">dall'Apple Watch e dall'app Salute</div></div></div>${body}</div>`;
}
A.views.salute = vSalute;
A.goto = A.goto || {}; A.goto.salute = () => { A.setView('salute'); window.scrollTo(0, 0); };

document.addEventListener('click', e => {
  const b = e.target.closest('[data-sal]'); if (!b) return;
  const a = b.dataset.sal;
  if (a === 'via') { try { sessionStorage.setItem('bujo.salute.wait', String(Date.now())); } catch {} return; } // il link apre il comando
  if (a === 'incolla') { A.closeSheet && A.closeSheet(); e.preventDefault(); return dagliAppunti(false); }
  if (a === 'prova') { const t = (document.getElementById('salT') || {}).value || ''; if (!metti(capisci(t))) A.flash('Non ho capito: scrivi per esempio SONNO 23:30 07:10 ACQUA 1500'); }
});
})();

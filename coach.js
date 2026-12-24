/* Collegamento con l'app Coach (allenamento e dati di Salute di Elisa).
   - manda al Coach i turni (quelli di InTurno salvati nel journal)
   - mostra in Oggi i parametri di Salute e l'allenamento del Coach
   - segna come fatto l'allenamento del giorno quando l'ha fatto nel Coach */
(function () {
  'use strict';
  var A = window.BUJO; if (!A) return;
  var KEY = 'bujo.coach', CACHE = 'bujo.coach.dati';
  function cfg() { try { var c = JSON.parse(localStorage.getItem(KEY) || '{}'); c.url = c.url || 'https://coach-dati.e-piersantelli.workers.dev'; return c; } catch (e) { return { url: 'https://coach-dati.e-piersantelli.workers.dev' }; } }
  function cache() { try { return JSON.parse(localStorage.getItem(CACHE) || '{}'); } catch (e) { return {}; } }
  function base() { return cfg().url.replace(/\/$/, ''); }
  function chiama(path, opt) { var c = cfg(); opt = opt || {}; opt.headers = opt.headers || {}; opt.headers['X-Chiave'] = c.chiave; return fetch(base() + path, opt).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  function turniJournal() { try { var S = A.state(); return (S.trainer && S.trainer.turni && S.trainer.turni.giorni) || null; } catch (e) { return null; } }
  var ultimoInvio = '';
  function mandaTurni() {
    var c = cfg(), g = turniJournal(); if (!c.chiave || !g) return;
    var s = JSON.stringify(g); if (s === ultimoInvio) return;
    chiama('/turni', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ giorni: g }) }).then(function () { ultimoInvio = s; }).catch(function () {});
  }
  function aggiorna(ridisegna) {
    var c = cfg(); if (!c.chiave) return;
    Promise.all([chiama('/salute?giorni=3').catch(function () { return null; }), chiama('/stato').catch(function () { return null; })]).then(function (r) {
      var salute = r[0], stato = r[1], k = A.dk(A.today()), oggi = null, i;
      if (salute) for (i = 0; i < salute.length; i++) if (salute[i].data === k) oggi = salute[i];
      var logs = stato && stato.logs ? stato.logs.filter(function (l) { return l.data === k; }) : [];
      localStorage.setItem(CACHE, JSON.stringify({ quando: Date.now(), k: k, oggi: oggi, logs: logs, caviglia: stato && stato.infortunio || null }));
      /* allenamento fatto nel Coach → spuntato anche nel Beauty & Fit */
      if (logs.some(function (l) { return l.tipo === 'forza' || l.tipo === 'g-routine' || l.tipo === 'caviglia'; })) {
        try { var S = A.state(); if (S.trainer) { S.trainer.done = S.trainer.done || {}; var dn = S.trainer.done[k] = S.trainer.done[k] || {}; if (!dn.wo) { dn.wo = true; dn.daCoach = true; A.save(); } } } catch (e) {}
      }
      if (ridisegna) try { A.render(); } catch (e) {}
    });
    mandaTurni();
  }
  function n(v, d) { return v == null ? '' : (Math.round(v * 10) / 10) + (d || ''); }
  A.dayTop.push(function (key) {
    if (key !== A.dk(A.today())) return '';
    var c = cfg(), x = cache(), o = (x.k === key && x.oggi) || {}, logs = (x.k === key && x.logs) || [];
    if (!c.chiave) return '<div class="bcard coachlink"><h2>♡ Collega il Coach</h2><p class="muted">Così qui vedi i dati di Salute e l\'allenamento, e il Coach riceve i tuoi turni.</p>' +
      '<label>Chiave del Coach<input type="password" id="coK" placeholder="La chiave segreta del Coach"></label><button class="bbtn sage" id="coSave" type="button">Collega</button></div>';
    var voci = [['Passi', n(o.passi)], ['Battito a riposo', n(o.fc, ' bpm')], ['Pressione', o.pas ? o.pas + '/' + o.pad : ''], ['Ossigeno', n(o.spo2, '%')], ['Sonno', n(o.sonno, ' h')], ['Peso', n(o.peso, ' kg')], ['Mangiato', o.kcalCibo ? Math.round(o.kcalCibo) + ' kcal' : '']].filter(function (v) { return v[1]; });
    var fatti = logs.map(function (l) { return { forza: 'Allenamento', 'g-routine': 'Gambe leggere', 'g-sera': 'Rituale della sera', 'g-attiva': 'Attivazione', 'g-respiro': 'Respiro', caviglia: 'Esercizi caviglia', collo: 'Collo' }[l.tipo] || null; }).filter(Boolean);
    return '<div class="bcard coachlink"><h2>♡ Dal Coach</h2>' +
      (voci.length ? '<div class="cogrid">' + voci.map(function (v) { return '<div><b>' + A.esc(v[1]) + '</b><span>' + v[0] + '</span></div>'; }).join('') + '</div>' : '<p class="muted">Nessun dato di Salute per oggi, per ora.</p>') +
      (fatti.length ? '<p>✓ Fatto oggi: ' + A.esc(fatti.join(', ')) + '</p>' : '') +
      '<a class="bbtn sage" href="' + A.esc(base()) + '/" target="_blank" rel="noopener">Apri l\'allenamento nel Coach</a></div>';
  });
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.id === 'coSave' ? e.target : null; if (!b) return;
    var v = (document.getElementById('coK').value || '').trim(); if (!v) return;
    var c = cfg(); c.chiave = v; localStorage.setItem(KEY, JSON.stringify(c)); aggiorna(true);
  });
  setTimeout(function () { aggiorna(true); }, 1500);
  setInterval(function () { aggiorna(false); }, 15 * 60 * 1000);
})();

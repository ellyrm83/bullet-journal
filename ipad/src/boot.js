/* Avvio della versione per iPad vecchi (iOS 9).
   - Chiede la chiave GitHub una volta sola (o la riceve dal link "Collega l'iPad" del telefono).
   - Scarica dal repository privato bullet-dati la copia dei dati salvata dal telefono (stato.json).
   - Poi carica l'app. Sull'iPad si consulta: le modifiche non tornano sul telefono.
   Scritto in ES5 di proposito. */
(function () {
  'use strict';
  window.BUJO_IPAD = true;
  var GHKEY = 'bujo.gh', DATAKEY = 'bujo.v1', REPO = 'ellyrm83/bullet-dati';
  var SCRIPTS = ['config.js', 'icons.js', 'app.js', 'beauty.js', 'care.js', 'trainer.js', 'sync.js', 'print.js', 'menu.js'];
  var VER = window.BUJO_IPAD_VER || '1';
  var page = document.getElementById('page');

  function getCfg() { try { return JSON.parse(localStorage.getItem(GHKEY) || '{}') || {}; } catch (e) { return {}; } }
  function setCfg(c) { try { localStorage.setItem(GHKEY, JSON.stringify(c)); } catch (e) {} }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  // chiave ricevuta dal link del telefono: ...#t=github_pat_...
  (function () {
    var m = /[#&]t=([^&]+)/.exec(location.hash || '');
    if (m) {
      var tok = decodeURIComponent(m[1]);
      if (/^(github_pat_|ghp_)/.test(tok)) setCfg({ repo: REPO, token: tok });
      try { history.replaceState(null, '', location.pathname); } catch (e) { location.hash = ''; }
    }
  })();

  function askKey(msg) {
    page.innerHTML = '<div class="card ipadkey"><h2>Bullet Journal sull\'iPad</h2>' +
      (msg ? '<p class="ipaderr">' + esc(msg) + '</p>' : '') +
      '<p>Per vedere qui i tuoi dati serve la chiave di GitHub (inizia con <b>github_pat_</b>), la stessa che usi sul telefono.</p>' +
      '<p class="muted">Il modo più comodo: sul telefono apri il Bullet → Beauty &amp; Fit → Impostazioni → <b>Collega l\'iPad</b> e manda il link all\'iPad con AirDrop.</p>' +
      '<label>Chiave<input type="password" id="ipadTok" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="github_pat_…"></label>' +
      '<button class="btn" id="ipadGo">Apri il journal</button></div>';
    document.getElementById('ipadGo').onclick = function () {
      var tok = (document.getElementById('ipadTok').value || '').replace(/\s/g, '');
      if (!/^(github_pat_|ghp_)/.test(tok)) { askKey('La chiave deve iniziare con github_pat_'); return; }
      setCfg({ repo: REPO, token: tok });
      start();
    };
  }

  function loadScripts(i) {
    if (i >= SCRIPTS.length) {
      // l'app disegna la pagina appena caricata, prima che arrivino gli altri moduli: ridisegno il Menu alla fine
      if (window.BUJO && window.BUJO.setView) window.BUJO.setView('menu');
      return;
    }
    var s = document.createElement('script');
    s.src = SCRIPTS[i] + '?v=' + VER;
    s.onload = function () { loadScripts(i + 1); };
    s.onerror = function () { page.innerHTML = '<div class="card"><h2>Ops</h2><p>Non riesco a caricare ' + esc(SCRIPTS[i]) + '. Controlla la connessione e ricarica la pagina.</p></div>'; };
    document.body.appendChild(s);
  }

  function openApp(note) {
    // l'iPad è autorizzato dalla chiave GitHub: niente accesso Google (non funziona su iOS 9)
    var allowed = ((window.BUJO_CONFIG || {}).allowed || ['e.piersantelli@gmail.com']);
    try { localStorage.setItem('bujo.unlock', JSON.stringify({ email: allowed[0] || 'e.piersantelli@gmail.com', t: Date.now() })); } catch (e) {}
    var bar = document.createElement('div');
    bar.className = 'ipadbar';
    bar.innerHTML = 'Versione iPad · solo consultazione' + (note ? ' · ' + esc(note) : '');
    document.body.insertBefore(bar, document.body.firstChild);
    loadScripts(0);
  }

  function start() {
    var c = getCfg();
    if (!c.token) { askKey(); return; }
    page.innerHTML = '<p class="muted">Scarico i tuoi dati…</p>';
    fetch('https://api.github.com/repos/' + (c.repo || REPO) + '/contents/stato.json', {
      headers: { Authorization: 'Bearer ' + c.token, Accept: 'application/vnd.github.raw', 'X-GitHub-Api-Version': '2022-11-28' },
      cache: 'no-store'
    }).then(function (r) {
      if (r.status === 401 || r.status === 403) throw new Error('auth');
      if (r.status === 404) return null;
      if (!r.ok) throw new Error('GitHub ' + r.status);
      return r.text();
    }).then(function (txt) {
      var note = '';
      if (txt) {
        var j = JSON.parse(txt), dati = j && j.dati;
        if (dati) {
          try { localStorage.setItem(DATAKEY, JSON.stringify(dati)); } catch (e) { note = 'spazio pieno, dati non aggiornati'; }
          if (!note && j.salvato) {
            var d = new Date(j.salvato);
            note = 'dati del ' + d.getDate() + '/' + (d.getMonth() + 1) + ' alle ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
          }
        }
      } else note = 'nessun dato salvato dal telefono';
      openApp(note);
    }).catch(function (e) {
      if (e && e.message === 'auth') { setCfg({ repo: REPO, token: '' }); askKey('La chiave non funziona: controlla di averla copiata tutta.'); return; }
      openApp('senza connessione, ultimi dati scaricati');
    });
  }

  start();
})();

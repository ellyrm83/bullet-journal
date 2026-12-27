/* Avvio della versione compatibile (Safari vecchi, es. iPad con iOS 9).
   È la stessa app degli altri dispositivi, tradotta in JavaScript vecchio.
   - La chiave GitHub arriva dal link "Collega un altro dispositivo" o si scrive una volta sola.
   - Resta salvata sia nella memoria di Safari sia in un cookie.
   - Accesso al journal con la chiave (l'accesso Google non funziona su iOS 9).
   Scritto in ES5 di proposito. */
(function () {
  'use strict';
  window.BUJO_IPAD = true;
  var GHKEY = 'bujo.gh', REPO = 'ellyrm83/bullet-dati', COOKIE = 'bujo_gh';
  var SCRIPTS = ['config.js', 'theme.js', 'icons.js', 'app.js', 'beauty.js', 'care.js', 'trainer.js', 'moon.js', 'glow.js', 'rituali.js', 'identita.js', 'stickers.js', 'ink.js', 'sync.js', 'print.js', 'menu.js', 'caratteri.js', 'scrivi.js', 'watch.js', 'spese-dati.js', 'spese.js', 'coach.js'];
  var VER = window.BUJO_IPAD_VER || '1';
  var page = document.getElementById('page');

  var canStore = (function () { try { localStorage.setItem('bujo.test', '1'); localStorage.removeItem('bujo.test'); return true; } catch (e) { return false; } })();
  function readCookie() { var m = new RegExp('(?:^|; )' + COOKIE + '=([^;]*)').exec(document.cookie || ''); return m ? decodeURIComponent(m[1]) : ''; }
  function getCfg() {
    var c = {};
    try { c = JSON.parse(localStorage.getItem(GHKEY) || '{}') || {}; } catch (e) { c = {}; }
    if (!c.token) {
      try { c = JSON.parse(readCookie() || '{}') || {}; } catch (e) { c = {}; }
      if (c.token) { try { localStorage.setItem(GHKEY, JSON.stringify(c)); } catch (e) {} }
    }
    return c;
  }
  function setCfg(c) {
    try { localStorage.setItem(GHKEY, JSON.stringify(c)); } catch (e) {}
    var path = location.pathname.replace(/[^\/]*$/, '');
    document.cookie = COOKIE + '=' + encodeURIComponent(JSON.stringify(c)) + '; max-age=' + (c.token ? 315360000 : 0) + '; path=' + path + '; secure';
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  // chiave ricevuta dal link: ...#t=github_pat_...
  (function () {
    var m = /[#&]t=([^&]+)/.exec(location.hash || '');
    if (m) {
      var tok = decodeURIComponent(m[1]);
      if (/^(github_pat_|ghp_)/.test(tok)) setCfg({ repo: REPO, token: tok });
      try { history.replaceState(null, '', location.pathname); } catch (e) { location.hash = ''; }
    }
  })();
  // tengo il cookie allineato anche quando la chiave cambia dalle Impostazioni
  (function () { var c = getCfg(); if (c.token) setCfg(c); })();

  function askKey(msg) {
    page.innerHTML = '<div class="card ipadkey"><h2>Il mio Bullet Journal</h2>' +
      (msg ? '<p class="ipaderr">' + esc(msg) + '</p>' : '') +
      '<p>Per aprire qui il journal serve la chiave di GitHub (inizia con <b>github_pat_</b>), la stessa degli altri dispositivi.</p>' +
      '<p class="muted">Il modo più comodo: sul telefono apri il Bullet → Menu → <b>Impostazioni</b> → <b>Collega un altro dispositivo</b> e manda il link qui con AirDrop.</p>' +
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

  function start() {
    if (!getCfg().token) { askKey(); return; }
    var allowed = ((window.BUJO_CONFIG || {}).allowed || ['e.piersantelli@gmail.com']);
    try { localStorage.setItem('bujo.unlock', JSON.stringify({ email: allowed[0], t: Date.now() })); } catch (e) {}
    if (!canStore) {
      var bar = document.createElement('div');
      bar.className = 'ipadbar ipadpriv';
      bar.innerHTML = 'Safari è in navigazione privata: i dati non restano salvati. Tocca i due quadrati in basso a destra e poi «Privata» per disattivarla.';
      document.body.insertBefore(bar, document.body.firstChild);
    }
    page.innerHTML = '<p class="muted">Caricamento…</p>';
    loadScripts(0);
  }

  start();
})();

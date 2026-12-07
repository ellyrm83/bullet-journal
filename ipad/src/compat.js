/* Compatibilità per iPad vecchi (iOS 9): date in italiano senza Intl, TextEncoder/TextDecoder.
   Scritto in ES5 di proposito: deve funzionare anche prima dei polyfill. */
(function () {
  'use strict';
  var GG = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
  var GGs = ['dom', 'lun', 'mar', 'mer', 'gio', 'ven', 'sab'];
  var MM = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
  var MMs = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
  function p2(n) { return (n < 10 ? '0' : '') + n; }

  function dateItalian(d, o) {
    var parts = [];
    if (o.weekday) parts.push(o.weekday === 'long' ? GG[d.getDay()] : GGs[d.getDay()]);
    var numericMonth = o.month === 'numeric' || o.month === '2-digit';
    if (numericMonth) {
      var bits = [];
      if (o.day) bits.push(o.day === '2-digit' ? p2(d.getDate()) : d.getDate());
      bits.push(o.month === '2-digit' ? p2(d.getMonth() + 1) : d.getMonth() + 1);
      if (o.year) bits.push(o.year === '2-digit' ? String(d.getFullYear()).slice(-2) : d.getFullYear());
      parts.push(bits.join('/'));
    } else {
      if (o.day) parts.push(o.day === '2-digit' ? p2(d.getDate()) : d.getDate());
      if (o.month) parts.push(o.month === 'long' ? MM[d.getMonth()] : MMs[d.getMonth()]);
      if (o.year) parts.push(o.year === '2-digit' ? String(d.getFullYear()).slice(-2) : d.getFullYear());
    }
    return parts.join(' ');
  }
  function timeItalian(d, o) {
    var t = [];
    if (o.hour) t.push(p2(d.getHours()));
    if (o.minute) t.push(p2(d.getMinutes()));
    if (o.second) t.push(p2(d.getSeconds()));
    return t.join(':');
  }
  function clean(o) {
    var r = {}; o = o || {};
    ['weekday', 'day', 'month', 'year', 'hour', 'minute', 'second'].forEach(function (k) { if (o[k]) r[k] = o[k]; });
    return r;
  }
  function has(o, keys) { for (var i = 0; i < keys.length; i++) if (o[keys[i]]) return true; return false; }

  if (typeof window.Intl === 'undefined') {
    Date.prototype.toLocaleDateString = function (loc, opts) {
      var o = clean(opts);
      if (!has(o, ['weekday', 'day', 'month', 'year'])) o = { day: 'numeric', month: 'numeric', year: 'numeric' };
      return dateItalian(this, o);
    };
    Date.prototype.toLocaleTimeString = function (loc, opts) {
      var o = clean(opts);
      if (!has(o, ['hour', 'minute', 'second'])) o = { hour: '2-digit', minute: '2-digit', second: '2-digit' };
      return timeItalian(this, o);
    };
    Date.prototype.toLocaleString = function (loc, opts) {
      var o = clean(opts);
      if (!has(o, ['weekday', 'day', 'month', 'year', 'hour', 'minute', 'second'])) {
        o = { day: 'numeric', month: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' };
      }
      var a = dateItalian(this, o), b = timeItalian(this, o);
      return a && b ? a + ', ' + b : (a || b);
    };
    window.Intl = {
      DateTimeFormat: function (loc, opts) {
        return {
          format: function (d) { return new Date(d).toLocaleString(loc, opts); },
          resolvedOptions: function () { return { timeZone: 'Europe/Rome', locale: 'it-IT' }; }
        };
      }
    };
  }

  // TextEncoder / TextDecoder (UTF-8) per la sincronizzazione con GitHub
  if (typeof window.TextEncoder === 'undefined') {
    window.TextEncoder = function () {};
    window.TextEncoder.prototype.encode = function (s) {
      var bin = unescape(encodeURIComponent(String(s))), out = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
      return out;
    };
  }
  if (typeof window.TextDecoder === 'undefined') {
    window.TextDecoder = function () {};
    window.TextDecoder.prototype.decode = function (u8) {
      var s = '', b = u8 || new Uint8Array(0);
      for (var i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, Array.prototype.slice.call(b, i, i + 0x8000));
      try { return decodeURIComponent(escape(s)); } catch (e) { return s; }
    };
  }
})();

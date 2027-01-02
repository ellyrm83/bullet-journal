/* Crea la versione per iPad vecchi (iOS 9) nella cartella ipad/.
   Traduce i file dell'app in JavaScript "vecchio" (ES5) e aggiunge i polyfill.
   Uso:  npm install @babel/core @babel/preset-env core-js-bundle@3 regenerator-runtime whatwg-fetch terser
         node tools/build-ipad.cjs
   (ricostruire dopo ogni modifica dell'app, poi pubblicare anche la cartella ipad/) */
const fs = require('fs'), path = require('path');
const babel = require('@babel/core');
const { minify } = require('terser');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'ipad');
const SRC = path.join(OUT, 'src');
const FILES = ['config.js', 'theme.js', 'icons.js', 'app.js', 'beauty.js', 'care.js', 'trainer.js', 'moon.js', 'glow.js', 'rituali.js', 'identita.js', 'anno.js', 'extra.js', 'cruscotto.js', 'manifesta.js', 'quaderno.js', 'ponti.js', 'crescita.js', 'vita.js', 'salute.js', 'stickers.js', 'ink.js', 'sync.js', 'print.js', 'menu.js', 'caratteri.js', 'scrivi.js', 'watch.js', 'spese-dati.js', 'spese.js', 'coach.js'];
const mod = n => require.resolve(n, { paths: [process.cwd(), ROOT] });

(async () => {
  // 1) polyfill: core-js (funzioni moderne), regenerator (async/await), fetch, poi date italiane e TextEncoder
  const poly = [
    fs.readFileSync(mod('core-js-bundle/minified.js'), 'utf8'),
    fs.readFileSync(mod('regenerator-runtime/runtime.js'), 'utf8'),
    fs.readFileSync(mod('whatwg-fetch/dist/fetch.umd.js'), 'utf8'),
    fs.readFileSync(path.join(SRC, 'compat.js'), 'utf8')
  ].join('\n;\n');
  fs.writeFileSync(path.join(OUT, 'polyfills.js'), (await minify(poly, { ecma: 5, safari10: true })).code);

  // 2) file dell'app tradotti per Safari 9
  // con ONLY="file.js,…" si traducono solo quei file
  const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
  for (const f of FILES.concat(['boot.js']).filter(f => !only || only.includes(f))) {
    const from = f === 'boot.js' ? path.join(SRC, f) : path.join(ROOT, f);
    // prima passata: solo i template `...` (evita un errore di Babel con await dentro i template)
    const r0 = await babel.transformAsync(fs.readFileSync(from, 'utf8'), {
      filename: f, sourceType: 'script', babelrc: false, configFile: false, compact: false,
      plugins: [mod('@babel/plugin-transform-template-literals')]
    });
    const r = await babel.transformAsync(r0.code, {
      filename: f, sourceType: 'script', babelrc: false, configFile: false, compact: false, comments: false,
      presets: [[mod('@babel/preset-env'), { targets: { ios: '9' }, modules: false, useBuiltIns: false }]]
    });
    // ogni file chiuso in una funzione: le funzioni di aiuto di Babel non finiscono globali
    // (Safari di iOS 9 dà "readonly property" se due file dichiarano la stessa funzione globale)
    const m = await minify('(function(){\n' + r.code + '\n})();', { ecma: 5, safari10: true, compress: { passes: 1 }, mangle: true });
    fs.writeFileSync(path.join(OUT, f), m.code);
  }
  // 3) "Quanto resta" per iPad vecchi: spese/ → spese/ipad/ (colori chiari fissi + correzioni per iOS 9)
  if (!only || only.includes('spese/app.js')) {
    const SP = path.join(ROOT, 'spese'), SO = path.join(SP, 'ipad');
    const a0 = await babel.transformAsync(fs.readFileSync(path.join(SP, 'app.js'), 'utf8'), { filename: 'app.js', sourceType: 'script', babelrc: false, configFile: false, compact: false, plugins: [mod('@babel/plugin-transform-template-literals')] });
    const a1 = await babel.transformAsync(a0.code, { filename: 'app.js', sourceType: 'script', babelrc: false, configFile: false, compact: false, comments: false, presets: [[mod('@babel/preset-env'), { targets: { ios: '9' }, modules: false, useBuiltIns: false }]] });
    fs.writeFileSync(path.join(SO, 'app.js'), (await minify('(function(){\n' + a1.code + '\n})();', { ecma: 5, safari10: true, compress: { passes: 1 }, mangle: true })).code);
    const css = fs.readFileSync(path.join(SP, 'stile.css'), 'utf8').replace(/light-dark\(([^,]+),[^)]+\)/g, '$1').replace('color-scheme:light dark;', '');
    fs.writeFileSync(path.join(SO, 'stile.css'), css + '\n' + fs.readFileSync(path.join(SO, 'vecchio.css'), 'utf8'));
  }
  fs.copyFileSync(path.join(SRC, 'ipad.css'), path.join(OUT, 'ipad.css'));
  console.log('Versione iPad creata in ipad/');
})().catch(e => { console.error(e); process.exit(1); });

// Avvio delle pagine TV. Molte TV (per esempio le LG fino a webOS 22 e le Samsung fino al 2022) hanno un browser
// vecchio che non capisce il JavaScript e il CSS moderni: a loro si dà la versione tradotta,
// creata da "npm run build:tv". Questo file va scritto in JavaScript di una volta (niente ?. o =>).
// Con l'attributo data-solo-stile (sala giochi, pagine delle regole) sistema solo gli stili.
(function () {
  var io = document.currentScript;
  function prova(codice) { try { new Function(codice); return true; } catch (e) { return false; } }
  function moderno() {
    return prova('class C { #x = 1; } var a, b; a ??= b; return a?.b;') && !!([].at && window.structuredClone);
  }
  // il minimo per la versione tradotta: più o meno Chromium 53 (TV dal 2018 in poi)
  function abbastanza() {
    return prova('class C {} let a = (x) => x; const [b, ...c] = [1]; for (const d of c) {} return `${a}`;') &&
      !!(window.Promise && window.WebSocket && window.Map && window.CSS && CSS.supports && CSS.supports('color', 'var(--a)'));
  }
  function cssModerno() {
    return !!(window.CSS && CSS.supports && CSS.supports('width', '1cqw') && CSS.supports('inset', '0') && CSS.supports('aspect-ratio', '1'));
  }
  function versione() {
    var m = navigator.userAgent.match(/(Chrom(?:e|ium)|Firefox|Version)\/(\d+)/);
    return (m ? m[1] + ' ' + m[2] : 'browser sconosciuto') + (/Web0S|webOS/i.test(navigator.userAgent) ? ', LG' : /Tizen/i.test(navigator.userAgent) ? ', Samsung' : '');
  }
  function striscia(testo, pieno) {
    var d = document.getElementById('avvisoBrowser') || document.createElement('div');
    d.id = 'avvisoBrowser';
    d.style.cssText = 'position:fixed;left:0;right:0;z-index:99999;font:bold 20px/1.4 sans-serif;text-align:center;color:#fff;background:#b3261e;' +
      (pieno ? 'top:0;bottom:0;padding:18vh 10vw 0;font-size:3vw;background:#1c2340;' : 'bottom:0;padding:10px 16px;font-size:16px;');
    d.innerHTML = testo;
    document.body.appendChild(d);
  }

  if (!cssModerno()) {
    var link = document.querySelector('link[rel="stylesheet"]');
    link.href = link.getAttribute('href').replace(/\.css$/, '.vecchie-tv.css');
    // al posto dell'unità cqw: un centesimo della larghezza di ogni carta
    var misura = function () {
      var c = document.querySelectorAll('.carta');
      for (var i = 0; i < c.length; i++) {
        var w = c[i].clientWidth;
        if (w && c[i]._w !== w) { c[i]._w = w; c[i].style.setProperty('--cq', w / 100 + 'px'); }
      }
      requestAnimationFrame(misura);
    };
    if (io.hasAttribute('data-carte')) requestAnimationFrame(misura);
  }
  if (io.hasAttribute('data-solo-stile')) return;

  if (!abbastanza()) {
    striscia('Il browser di questa TV è troppo vecchio per questo gioco (' + versione() + ').<br><br>' +
      '<span style="font-weight:normal">Si gioca lo stesso: apri il gioco su un computer, un tablet o un telefono e mandane lo schermo alla TV ' +
      '(cavo HDMI, Chromecast, AirPlay, «Condivisione schermo»), oppure usa una chiavetta tipo Fire TV o Google TV.</span>', true);
    return;
  }

  // Se qualcosa va storto all'avvio lo si legge sullo schermo: basta una foto per capire cosa correggere.
  var errori = 0;
  window.addEventListener('error', function (e) {
    if (errori++ > 2 || !e.message || /ResizeObserver/.test(e.message)) return;
    striscia('Qualcosa non va su questo browser (' + versione() + '): ' + String(e.message).slice(0, 140) +
      (e.filename ? ' — ' + String(e.filename).split('/').pop() + ':' + e.lineno + ':' + e.colno : '') + '. Prova a ricaricare la pagina.');
    setTimeout(function () { var d = document.getElementById('avvisoBrowser'); if (d && d.parentNode) d.parentNode.removeChild(d); }, 30000);
  });

  var s = document.createElement('script');
  if (moderno()) { s.type = 'module'; s.src = 'js/tv.js'; } else { s.src = 'js/tv.vecchie-tv.js'; }
  document.body.appendChild(s);
})();

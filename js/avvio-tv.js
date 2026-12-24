// Avvio delle pagine TV. Molte TV (per esempio le LG fino a webOS 22) hanno un browser vecchio
// che non capisce il JavaScript e il CSS moderni: a loro si dà la versione tradotta,
// creata da "npm run build:tv". Questo file va scritto in JavaScript di una volta (niente ?. o =>).
(function () {
  var io = document.currentScript;
  function moderno() {
    try {
      new Function('a', 'b', 'class C { #x = 1; } a ??= b; return a?.b;');
      return !!([].at && window.structuredClone);
    } catch (e) { return false; }
  }
  function cssModerno() {
    return !!(window.CSS && CSS.supports && CSS.supports('width', '1cqw') && CSS.supports('inset', '0') && CSS.supports('aspect-ratio', '1'));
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

  var s = document.createElement('script');
  if (moderno()) { s.type = 'module'; s.src = 'js/tv.js'; } else { s.src = 'js/tv.vecchie-tv.js'; }
  document.body.appendChild(s);
})();

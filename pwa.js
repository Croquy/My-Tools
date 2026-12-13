// Rend My Tools installable comme une application (PWA).
// Le service worker est à côté de pwa.js (racine du site), même quand la page est dans un sous-dossier.
var SW_URL = new URL('sw.js', document.currentScript ? document.currentScript.src : location.href).href;
(function () {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () { navigator.serviceWorker.register(SW_URL).catch(function () {}); });
  }
  var standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  var deferred = null;
  function button() { return document.getElementById('install-app'); }
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); deferred = e;
    var b = button(); if (b) b.hidden = false;
  });
  window.addEventListener('appinstalled', function () { var b = button(); if (b) b.hidden = true; });
  document.addEventListener('DOMContentLoaded', function () {
    var b = button(); if (!b || standalone) return;
    var ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    if (ios) b.hidden = false;
    b.addEventListener('click', function () {
      if (deferred) { deferred.prompt(); deferred.userChoice.finally(function () { deferred = null; b.hidden = true; }); }
      else if (ios) alert('Sur iPhone : touche le bouton Partager, puis « Sur l\'écran d\'accueil ».');
    });
  });
})();

// Mode « site pour ordinateur » sur téléphone (Brave, Chrome…) : la page est rendue sur ~980 px puis réduite. On recompense avec un zoom.
(function () {
  var f = function () {
    var sw = Math.min(screen.width, screen.height) || 0, iw = innerWidth, b = document.body;
    if (!b) return;
    b.style.zoom = matchMedia('(pointer:coarse)').matches && sw && iw > sw * 1.4 ? (iw / sw).toFixed(3) : '';
  };
  addEventListener('DOMContentLoaded', f); addEventListener('resize', f);
})();

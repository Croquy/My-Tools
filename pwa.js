// Rend My Tools installable comme une application (PWA).
(function () {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('/sw.js').catch(function () {}); });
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

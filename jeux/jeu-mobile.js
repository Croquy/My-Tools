// Snippet de croquy/Ref_coding (snippets/jeu-mobile.js). Copié tel quel dans un projet ; toute correction se fait ICI d'abord,
// puis se recopie — jamais patché seulement en local, sinon chaque projet finit avec sa propre version qui diverge.
//
// Briques communes des petits jeux mobiles (navigateur, <script> classique, sans dépendance). Provenance : My Tools (Sable chill,
// Sable de Minuit, Brick Workshop, Roche to Gem), décembre 2026 : ces bouts étaient recopiés dans chaque jeu.
//
//   <script src="jeu-mobile.js"></script>     dans <head>, avant le code du jeu
//
// Jeu.antiZoom(sauf)        Pas de zoom au double tap ni au pincement, même quand le navigateur l'impose (Brave). `sauf` : sélecteur
//                           des éléments où le double tap reste permis (par défaut les contrôles de formulaire et les liens).
//                           À compléter en CSS par  touch-action: manipulation  et le viewport  maximum-scale=1, user-scalable=no.
// Jeu.largeurUtile()        Largeur et hauteur de l'écran en px CSS, zoom de <body> compris (mode « site pour ordinateur » de Brave :
// Jeu.hauteurUtile()        une hauteur en 100vh y est multipliée par le zoom et le bas de la page sort de l'écran).
// Jeu.reglage(cle, defaut)  Réglage oui/non mémorisé en localStorage : .val, .set(v), .bascule(). Ex. Jeu.reglage('monJeuSon', true).
// Jeu.reglagesSonVibration(prefixe)
//                           Les deux réglages que tout jeu qui fait du bruit ou vibre doit offrir : { son, vibration }.
// Jeu.vibre(motif)          navigator.vibrate, seulement si le réglage vibration (créé par reglagesSonVibration) est activé.
// Jeu.alea(graine)          Générateur pseudo-aléatoire à graine (même suite à chaque fois) : décor dessiné, tests reproductibles.
(function () {
  function zoom() { return parseFloat(document.body && document.body.style.zoom) || 1; }
  var vib = null;
  var Jeu = {
    antiZoom: function (sauf) {
      sauf = sauf || 'button,input,select,textarea,a,label';
      var last = 0;
      document.addEventListener('touchend', function (e) {
        var n = Date.now();
        if (n - last < 350 && !(e.target.closest && e.target.closest(sauf))) e.preventDefault();
        last = n;
      }, { passive: false });
      document.addEventListener('dblclick', function (e) { e.preventDefault(); }, { passive: false });
      document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
    },
    largeurUtile: function () { return innerWidth / zoom(); },
    hauteurUtile: function () { return innerHeight / zoom(); },
    reglage: function (cle, defaut) {
      var val = defaut;
      try { var s = localStorage.getItem(cle); if (s !== null) val = s === '1'; } catch (e) {}
      var r = {
        get val() { return val; },
        set: function (v) { val = !!v; try { localStorage.setItem(cle, val ? '1' : '0'); } catch (e) {} return val; },
        bascule: function () { return r.set(!val); }
      };
      return r;
    },
    reglagesSonVibration: function (prefixe) {
      var r = { son: Jeu.reglage(prefixe + 'Son', true), vibration: Jeu.reglage(prefixe + 'Vibration', true) };
      vib = r.vibration;
      return r;
    },
    vibre: function (motif) { if (vib && vib.val && typeof navigator !== 'undefined' && navigator.vibrate) try { navigator.vibrate(motif); } catch (e) {} },
    alea: function (graine) {
      var v = graine >>> 0;
      return function () { return (v = (Math.imul(v, 1664525) + 1013904223) >>> 0) / 4294967296; };
    }
  };
  if (typeof window !== 'undefined') window.Jeu = Jeu;
  if (typeof module !== 'undefined') module.exports = Jeu;
})();

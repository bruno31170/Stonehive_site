// SITE07 — la musique de taverne du jeu, sur un bouton ([data-musique] : en haut près de FR / EN, et à l'étage de la taverne).
// Coupée par défaut et jamais lancée seule : le fichier n'est demandé au serveur qu'au premier clic. Volume modéré, fondu à
// l'allumage et à l'arrêt. Le choix n'est pas retenu : à chaque visite, la page s'ouvre en silence.
// Le morceau : musique/taverne.mp3 = ../Stonehive/data/musique/taverne-1.ogg (« Boots on the Oak »), passé en MP3.
(function () {
  'use strict';
  var boutons = Array.prototype.slice.call(document.querySelectorAll('[data-musique]'));
  if (!boutons.length || !window.Audio) return;
  var TEXTES = window.STONEHIVE_TEXTES || {};
  var FICHIER = 'musique/taverne.mp3';
  var VOLUME = 0.4;     // (le plein volume du fichier est celui du jeu : ici, moins de la moitié)
  var MONTEE = 1600;    // ms de fondu à l'allumage
  var DESCENTE = 700;   // ms de fondu à l'arrêt
  var lecteur = null, joue = false, fondu = 0;

  function texte(cle) {
    var t = TEXTES[document.documentElement.lang] || TEXTES.fr || {};
    return t[cle] || '';
  }
  // l'état sur les boutons : enfoncé ou non, et le bon texte (js/langue.js relit ces clés quand la langue change)
  function afficher() {
    boutons.forEach(function (b) {
      b.setAttribute('aria-pressed', joue ? 'true' : 'false');
      b.classList.toggle('joue', joue);
      var mots = b.querySelector('[data-t]');
      if (mots) {
        mots.setAttribute('data-t', joue ? 'musique_couper' : 'musique_taverne');
        mots.textContent = texte(mots.getAttribute('data-t'));
      } else {
        var cle = joue ? 'musique_couper' : 'musique_jouer';
        b.setAttribute('data-t-aria', cle);
        b.setAttribute('data-t-title', cle);
        b.setAttribute('aria-label', texte(cle));
        b.setAttribute('title', texte(cle));
      }
    });
  }
  // le volume glisse vers « but » en « duree » ms (un minuteur, pas requestAnimationFrame : il tourne aussi dans un onglet caché)
  function glisser(but, duree, fin) {
    clearInterval(fondu);
    var depart = lecteur.volume, t0 = Date.now();
    fondu = setInterval(function () {
      var p = Math.min(1, (Date.now() - t0) / duree);
      lecteur.volume = Math.min(1, Math.max(0, depart + (but - depart) * p));
      if (p >= 1) { clearInterval(fondu); if (fin) fin(); }
    }, 40);
  }
  function rater() { clearInterval(fondu); joue = false; afficher(); }
  function allumer() {
    if (!lecteur) {
      lecteur = new Audio();
      lecteur.loop = true;
      lecteur.preload = 'auto';
      lecteur.addEventListener('error', rater);
      lecteur.src = FICHIER; // (c'est ici, et seulement ici, que le fichier est demandé)
    }
    lecteur.volume = 0;
    joue = true;
    afficher();
    var essai = lecteur.play();
    if (essai && essai.catch) essai.catch(rater); // (lecture refusée : le bouton revient à « coupée »)
    glisser(VOLUME, MONTEE);
  }
  function couper() {
    joue = false;
    afficher();
    glisser(0, DESCENTE, function () { if (!joue) lecteur.pause(); });
  }

  boutons.forEach(function (b) {
    b.hidden = false; // (cachés sans JavaScript : un bouton qui ne ferait rien)
    b.addEventListener('click', function () { if (joue) couper(); else allumer(); });
  });
  afficher();
  // pour les vérifications (outils/captures.mjs) : l'état du lecteur, sans rien entendre
  window.STONEHIVE_MUSIQUE = function () {
    return lecteur ? { src: lecteur.currentSrc, arretee: lecteur.paused, temps: lecteur.currentTime, volume: lecteur.volume, duree: lecteur.duration, boucle: lecteur.loop } : null;
  };
})();

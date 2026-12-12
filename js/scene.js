// SITE14 — l'horloge commune des animations de la page : UNE seule boucle requestAnimationFrame pour tout le monde.
// Qui veut bouger s'inscrit : STONEHIVE_SCENE.inscrire({ tour: function (e) { … return encore; }, el, marge, defilement, toujours }).
//   tour(e) est appelé à chaque image tant qu'il rend true (« je bouge encore ») ; e = { t, dt (s), y (défilement), v (vitesse
//   du défilement, lissée, px/s, positive en descendant), h (hauteur de l'écran), defile (la page a bougé depuis l'image d'avant) }.
//   el : seulement quand cet élément est à l'écran (marge : de combien d'avance, '200px') ; defilement : rappelé à chaque
//   défilement même s'il dormait ; toujours : une information (jauge, compteur), pas un mouvement → tourne même avec « moins d'animations ».
// L'horloge s'endort quand plus rien ne bouge et que la page est immobile ; un défilement, un changement de taille ou
// .reveiller() la relance. Avec « moins d'animations », seuls les « toujours » sont appelés, et seulement quand la page bouge.
// Sans ce fichier : la page se lit, la jauge reste à son premier état, les nains restent immobiles.
(function () {
  'use strict';
  var moinsAnimer = window.matchMedia('(prefers-reduced-motion: reduce)');
  var LISSAGE = 0.09; // (s) : la vitesse du défilement suit le doigt ou la molette avec ce retard, sans à-coups
  var abonnes = [];
  var enMarche = false, tAvant = 0, yAvant = window.scrollY, v = 0, bouge = true;
  var etat = { t: 0, dt: 0, y: yAvant, v: 0, h: window.innerHeight, defile: true };

  function reveiller() { if (!enMarche) { enMarche = true; requestAnimationFrame(tour); } }

  function tour(t) {
    var vrai = tAvant ? (t - tAvant) / 1000 : 1 / 60; // (le vrai temps depuis l'image d'avant : la vitesse se compte avec lui)
    var dt = Math.min(0.05, vrai);
    tAvant = t;
    var y = window.scrollY;
    // la vitesse instantanée, lissée (exponentielle) : un défilement à la molette arrive par saccades, le poids ne doit pas trembler
    var vi = vrai ? (y - yAvant) / vrai : 0; // (SITE16 : pas avec dt, borné à 50 ms : une image lente faisait croire à un défilement rapide)
    v += (vi - v) * (1 - Math.exp(-dt / LISSAGE));
    yAvant = y;
    etat.t = t; etat.dt = dt; etat.y = y; etat.v = v; etat.h = window.innerHeight;
    etat.defile = bouge; bouge = false;
    var calme = moinsAnimer.matches, encore = false;
    for (var k = 0; k < abonnes.length; k++) {
      var a = abonnes[k];
      if (!a.visible || (calme && !a.toujours)) continue;
      if (a.actif || (etat.defile && a.defilement)) {
        a.actif = !!a.tour(etat);
        if (a.actif) encore = true;
      }
    }
    if (Math.abs(v) > 3 && !calme) encore = true; // (la vitesse retombe encore : le poids doit la voir arriver à zéro)
    if (encore) requestAnimationFrame(tour);
    else { enMarche = false; tAvant = 0; v = 0; }
  }

  function inscrire(o) {
    var a = { tour: o.tour, toujours: !!o.toujours, defilement: !!o.defilement, visible: true, actif: true };
    if (o.el && 'IntersectionObserver' in window) {
      a.visible = false;
      new IntersectionObserver(function (vues) {
        a.visible = vues[vues.length - 1].isIntersecting;
        if (a.visible) { a.actif = true; reveiller(); }
      }, { rootMargin: (o.marge || '0px') + ' 0px' }).observe(o.el);
    }
    abonnes.push(a);
    reveiller();
    return { reveiller: function () { a.actif = true; reveiller(); } };
  }

  function secouer() { bouge = true; reveiller(); }
  window.addEventListener('scroll', secouer, { passive: true });
  window.addEventListener('resize', secouer);
  if (moinsAnimer.addEventListener) moinsAnimer.addEventListener('change', function () { abonnes.forEach(function (a) { a.actif = true; }); secouer(); });

  window.STONEHIVE_SCENE = { inscrire: inscrire, reveiller: secouer, etat: etat };
})();

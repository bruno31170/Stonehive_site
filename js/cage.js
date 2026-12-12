// SITE15 — la cage d'ascenseur (idée 12 du créateur) : « la jauge de profondeur devient une vraie cage suspendue à sa corde,
// avec un nain dedans, qui descend le long de l'écran en même temps que le visiteur et se balance quand on s'arrête ».
// Le dessin est dans style/cage.css (la cage en haut du puits). js/descente.js dit où elle doit être (STONEHIVE_ETAGE.p : 0 = le
// sommet, 1 = le trésor) ; ici on la fait SUIVRE avec un léger retard (un ressort sans rebond : elle rattrape en douceur), en ne
// touchant que cinq pièces (le porteur de la cage, sa corde, le contrepoids, sa corde, la poulie : translate, scale, rotate),
// et on fait vibrer la corde quand le visiteur s'arrête net. Le balancement, lui, vient de js/poids.js
// (le même pendule que les enseignes). Sur l'horloge commune (js/scene.js) : rien ne tourne quand la page est immobile.
// Puits fin (téléphone, écrans moyens) : le retard seulement. « Moins d'animations » : la cage est posée à son étage, sans retard ni vibration.
// Sans ce fichier : la cage reste en haut du puits ; les lanternes des paliers disent toujours l'étage (js/descente.js).
(function () {
  'use strict';

  // ── Réglages ──
  var RETARD = 0.22;      // (s) : le temps que met la cage à rattraper ; plus grand = plus paresseuse
  var ELAN = 700;         // (px/s) : s'arrêter net depuis au moins cette vitesse fait vibrer la corde
  var ELAN_PLEIN = 2000;  // (px/s) : à cette vitesse, la vibration est entière
  var VIBRE_LARGE = 5;    // (points) : de combien la corde s'écarte au milieu, au plus fort
  var VIBRE_TEMPS = 0.9;  // (s) : la durée de la vibration
  var VIBRE_NOTE = 9;     // (allers-retours par seconde)

  var scene = window.STONEHIVE_SCENE;
  var puits = document.querySelector('.puits');
  if (!scene || !puits) return;
  var etage = window.STONEHIVE_ETAGE || { p: 0 };
  var pendule = puits.querySelector('.cage-pendule');
  var porteur = puits.querySelector('.cage-porteur'), corde = puits.querySelector('.cage-corde'), poulie = puits.querySelector('.poulie');
  var contrepoids = puits.querySelector('.contrepoids'), contreCorde = puits.querySelector('.contrepoids-corde');
  if (!porteur || !corde) return;
  var toile = puits.querySelector('.cage-corde-vive');
  var ctx = toile && toile.getContext ? toile.getContext('2d') : null;
  var moinsAnimer = window.matchMedia('(prefers-reduced-motion: reduce)');
  var FIN = window.matchMedia('(max-width: 1340px)'); // (le puits fin de style/cage.css : sa corde ne vibre pas)

  var W = 2 / RETARD;               // (le ressort : sans rebond, il a rattrapé 90 % de l'écart en 2 × RETARD)
  var y = null, vy = 0, ecrit = -1; // où est la cage (0 à 1), sa vitesse, la hauteur déjà posée (en points)
  var course = 340, mou = 14, R = 1, L = 28, H = 0;
  var elan = 0, arme = false, force = 0, tv = 0;

  // les mesures du dessin (style/cage.css) : la hauteur du trajet et la corde au repos, et la toile de la corde qui vibre
  function tailler() {
    var s = getComputedStyle(puits);
    course = parseFloat(s.getPropertyValue('--course-n')) || 340;
    mou = parseFloat(s.getPropertyValue('--mou')) || 14;
    if (!ctx) return;
    R = Math.min(3, (window.devicePixelRatio || 1) * (parseFloat(s.zoom) || 1)); // (le puits est agrandi sur les grands écrans : la toile reste nette)
    H = course + mou + 4;
    toile.width = Math.round(L * R); toile.height = Math.round(H * R);
  }
  function calmer() {
    force = 0;
    if (ctx) ctx.clearRect(0, 0, toile.width, toile.height);
    if (pendule) pendule.classList.remove('vibre');
  }
  // poser la cage à la hauteur y : le porteur glisse, la corde s'étire, le contrepoids fait le chemin inverse, la poulie tourne
  function poser() {
    var px = Math.round(y * course * 10) / 10; // (au dixième de point : en dessous, l'œil ne voit rien)
    if (px === ecrit) return;
    ecrit = px;
    porteur.style.translate = '0 ' + px + 'px';
    corde.style.scale = '1 ' + ((mou + px) / 100).toFixed(4);
    if (FIN.matches) return; // (le puits fin n'a ni contrepoids ni poulie qui tourne)
    var haut = course + 28 - px * (course + 28) / course;
    if (contrepoids) contrepoids.style.translate = '0 ' + haut.toFixed(1) + 'px';
    if (contreCorde) contreCorde.style.scale = '1 ' + ((14 + haut) / 100).toFixed(4);
    if (poulie) poulie.style.rotate = (px * 8.8).toFixed(1) + 'deg';
  }
  // la corde, de la poulie au crochet, bombée de x points au milieu
  function dessiner(x) {
    var bas = mou + y * course, m = L / 2;
    ctx.setTransform(R, 0, 0, R, 0, 0);
    ctx.clearRect(0, 0, L, H);
    ctx.beginPath(); ctx.moveTo(m, 0); ctx.quadraticCurveTo(m + 2 * x, bas / 2, m, bas);
    ctx.lineWidth = 3; ctx.strokeStyle = '#3b2a14'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(m - 0.2, 0); ctx.quadraticCurveTo(m - 0.2 + 2 * x, bas / 2, m - 0.2, bas);
    ctx.lineWidth = 1.3; ctx.strokeStyle = '#c9a86a'; ctx.stroke();
  }

  function tour(e) {
    var cible = etage.p || 0;
    if (moinsAnimer.matches || y === null) {
      // posée à son étage, d'un coup
      y = cible; vy = 0; elan = 0; arme = false;
      poser();
      if (force) calmer();
      return false;
    }
    var dt = e.dt;
    // la cage rattrape : un ressort sans rebond
    vy += (W * W * (cible - y) - 2 * W * vy) * dt;
    y += vy * dt;
    var bouge = Math.abs(cible - y) > 0.0003 || Math.abs(vy) > 0.003;
    if (!bouge) { y = cible; vy = 0; }
    poser();

    // l'arrêt brusque : la page allait vite il y a un instant (l'élan s'oublie en une demi-seconde) et ne bouge plus
    var va = Math.abs(e.v);
    elan = Math.max(va, elan * Math.exp(-dt / 0.5));
    if (va > 300) arme = true;
    if (arme && va < 80) {
      arme = false;
      if (elan > ELAN && ctx && !FIN.matches) { force = Math.min(1, elan / ELAN_PLEIN); tv = 0; pendule.classList.add('vibre'); }
    }
    if (force) {
      tv += dt;
      if (tv >= VIBRE_TEMPS) calmer();
      else dessiner(VIBRE_LARGE * force * Math.exp(-3.5 * tv / VIBRE_TEMPS) * Math.sin(6.2832 * VIBRE_NOTE * tv));
    }
    return bouge || force > 0 || arme;
  }

  tailler();
  var abonne = scene.inscrire({ tour: tour, defilement: true, toujours: true });
  window.addEventListener('resize', function () { calmer(); tailler(); ecrit = -1; if (y !== null) poser(); abonne.reveiller(); });
})();

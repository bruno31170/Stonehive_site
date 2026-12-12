// SITE06 — les vrais nains du jeu dans les galeries entre les étages, et la foule devant le trésor.
// Les dessins sont ceux du jeu (images/nains.webp : 24 nains de 128 × 128 points, sortis du jeu par outils/vitrine/nains-dessins.mjs,
// tournés vers la droite) ; la page ne fait que les réduire, jamais les agrandir. Ils marchent comme dans le jeu (web/anim.js) :
// une case par pas, en glissant, avec un petit saut de 1/8 de case à chaque pas (HOP_HEIGHT), retournés quand ils vont à gauche,
// une ombre sous les pieds. Chaque <canvas class="nains" data-nains="N"> en reçoit N au plus (moins si la galerie est trop étroite).
// Ils ne marchent que lorsque leur galerie est à l'écran ; immobiles si le visiteur demande moins d'animations.
// SITE11 : sous la souris (ou le doigt, un instant), les nains proches s'arrêtent, se tournent vers elle et sautillent.
// SITE14 : ils tournent sur l'horloge commune (js/scene.js) ; quand la page défile trop vite, js/poids.js les fait trébucher.
(function () {
  'use strict';
  var moinsAnimer = window.matchMedia('(prefers-reduced-motion: reduce)');
  var T = 128, PAR_LIGNE = 8, NB = 24; // (la planche : 8 nains par ligne, 3 lignes)
  var SAUT = 0.125; // (la hauteur du saut, en part de case : HOP_HEIGHT du jeu)
  var TREBUCHE = 0.6; // (s) : la durée d'un trébuchement (SITE14, déclenché par js/poids.js)
  window.STONEHIVE_NAINS = window.STONEHIVE_NAINS || []; // (les galeries, pour js/poids.js)
  var planche = new Image();
  var prete = false, attente = [];
  planche.onload = function () { prete = true; attente.forEach(function (f) { f(); }); attente = []; };
  function charger(f) {
    if (prete) return f();
    attente.push(f);
    if (!planche.src) planche.src = 'images/nains.webp';
  }

  function galerie(toile) {
    var ctx = toile.getContext('2d');
    var foule = toile.classList.contains('foule');
    var voulu = parseInt(toile.getAttribute('data-nains'), 10) || 10;
    var nains = [], L = 0, H = 0, C = 64, R = 1, visible = false, horloge = null;
    var souris = null; // (SITE11 : où est la souris sur la galerie ; « fin » : l'heure où un toucher du doigt s'oublie)
    function viser(e) {
      var r = toile.getBoundingClientRect();
      souris = { x: e.clientX - r.left, fin: e.pointerType === 'mouse' ? 0 : performance.now() + 1800 };
    }
    toile.addEventListener('pointermove', viser);
    toile.addEventListener('pointerdown', viser);
    toile.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') souris = null; });

    function tailler() {
      L = toile.clientWidth; H = toile.clientHeight;
      if (!L || !H) return;
      R = Math.min(2, window.devicePixelRatio || 1);
      toile.width = Math.round(L * R); toile.height = Math.round(H * R);
      // la case : la hauteur d'un nain (64 points sur grand écran, 52 au téléphone) ; jamais plus grand que le dessin du jeu
      C = Math.min(T / R, L < 700 ? 52 : 64);
      var rangs = foule ? Math.max(1, Math.floor((H - C) / (C * 0.32)) + 1) : 2;
      // pas plus de nains que la galerie ne peut en montrer sans qu'ils se cachent tous (les dix du haut restent dix)
      var nb = Math.min(voulu, Math.max(10, Math.round(L / C * rangs * (foule ? 0.9 : 0.42))));
      nains = [];
      for (var k = 0; k < nb; k++) {
        var marche = !foule || Math.random() < 0.3;
        nains.push({
          x: Math.random() * (L + 2 * C) - C,
          rang: Math.floor(Math.random() * rangs),
          d: k % NB, // (chacun son dessin, dans l'ordre : pas deux fois le même côte à côte)
          v: marche ? (1.1 + Math.random() * 0.9) * (Math.random() < 0.5 ? -1 : 1) : 0, // (en cases par seconde)
          gauche: Math.random() < 0.5,
          p: Math.random(), // (où il en est de son pas)
          fete: foule && !marche ? Math.random() * 6.28 : -1,
          tr: -1, repos: 0 // (SITE14 : où il en est d'un trébuchement, de 0 à 1 ; -1 : il marche droit)
        });
      }
      // mélangés, pour que deux voisins n'aient pas le même dessin
      for (var i = nains.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = nains[i].d; nains[i].d = nains[j].d; nains[j].d = t; }
      nains.sort(function (a, b) { return a.rang - b.rang; });
      nains._rangs = rangs;
      peindre(0);
    }
    function peindre(dt) {
      if (!prete) return;
      ctx.setTransform(R, 0, 0, R, 0, 0);
      ctx.clearRect(0, 0, L, H);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      var rangs = nains._rangs, pasRang = foule ? C * 0.32 : C * 0.14;
      var maintenant = performance.now();
      if (souris && souris.fin && maintenant > souris.fin) souris = null;
      for (var k = 0; k < nains.length; k++) {
        var n = nains[k];
        var bond = 0, penche = 0;
        if (n.repos > 0) n.repos -= dt;
        if (n.tr >= 0 && dt) {
          // SITE14 : il trébuche (la page a bougé trop vite) : un pas raté, penché en avant sans avancer, puis un petit saut pour se rattraper
          n.tr += dt / TREBUCHE;
          if (n.tr >= 1) { n.tr = -1; n.repos = 1 + Math.random(); }
          else if (n.tr < 0.55) penche = Math.sin(n.tr / 0.55 * Math.PI) * 0.42;
          else bond = Math.sin((n.tr - 0.55) / 0.45 * Math.PI) * SAUT * C * 2;
        } else if (souris && dt && Math.abs(n.x + C / 2 - souris.x) < C * 1.7) {
          // la souris est là : il s'arrête, la regarde et sautille (chacun à son rythme)
          n.gauche = souris.x < n.x + C / 2;
          bond = Math.abs(Math.sin(maintenant / 1000 * 8 + k * 1.7)) * SAUT * C * 1.6;
        } else if (n.v) {
          // un pas = une case : il glisse d'une case et fait son petit saut (sin de 0 à π), comme dans le jeu
          n.p += Math.abs(n.v) * dt;
          n.p -= Math.floor(n.p);
          n.x += n.v * C * dt;
          if (n.x > L + C) n.x = -C; else if (n.x < -C) n.x = L + C;
          bond = Math.sin(n.p * Math.PI) * SAUT * C;
          n.gauche = n.v < 0;
        } else if (n.fete >= 0) {
          // dans la foule, ceux qui ne marchent pas fêtent le trésor : de petits bonds de temps en temps
          n.fete += dt * 2.4;
          var s = Math.sin(n.fete);
          if (s > 0.7) bond = Math.sin((s - 0.7) / 0.3 * Math.PI / 2) * SAUT * C;
        }
        var y = H - C - (rangs - 1 - n.rang) * pasRang - (foule ? 0 : 4);
        var x = Math.round(n.x);
        // l'ombre au sol, sous les pieds (le jeu en pose une de près)
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.beginPath();
        ctx.ellipse(x + C / 2, y + C * 0.97, C * 0.24 * (1 - bond / C), C * 0.06, 0, 0, 6.2832);
        ctx.fill();
        var sx = (n.d % PAR_LIGNE) * T, sy = Math.floor(n.d / PAR_LIGNE) * T;
        var yy = Math.round((y - bond) * R) / R;
        if (penche) {
          // (penché autour de ses pieds, vers où il allait)
          ctx.save(); ctx.translate(x + C / 2, yy + C); ctx.rotate(n.gauche ? -penche : penche);
          if (n.gauche) ctx.scale(-1, 1);
          ctx.drawImage(planche, sx, sy, T, T, -C / 2, -C, C, C);
          ctx.restore();
        } else if (n.gauche) {
          ctx.save(); ctx.translate(x + C, yy); ctx.scale(-1, 1);
          ctx.drawImage(planche, sx, sy, T, T, 0, 0, C, C);
          ctx.restore();
        } else ctx.drawImage(planche, sx, sy, T, T, x, yy, C, C);
      }
    }
    // SITE14 : une image de l'horloge commune (js/scene.js) ; elle ne nous appelle que si la galerie est à l'écran
    function tour(e) {
      if (!visible || moinsAnimer.matches || !prete || largeur < 0) return false;
      peindre(e.dt);
      return true;
    }
    function lancer() { if (horloge && visible && prete) horloge.reveiller(); }
    // SITE14 : la page a bougé trop vite (js/poids.js) : chaque nain qui marche a cette chance-là, sur cette image, de trébucher
    function secouer(chance) {
      if (foule || !visible) return;
      for (var k = 0; k < nains.length; k++) {
        var n = nains[k];
        if (n.v && n.tr < 0 && n.repos <= 0 && Math.random() < chance) n.tr = 0;
      }
    }
    if (!foule) window.STONEHIVE_NAINS.push({ secouer: secouer });

    var largeur = -1;
    function pret() { tailler(); largeur = L; lancer(); }
    window.addEventListener('resize', function () { if (prete && toile.clientWidth !== largeur) { tailler(); largeur = L; } });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (v) {
        visible = v[0].isIntersecting;
        if (visible) charger(function () { if (largeur < 0) pret(); else lancer(); });
      }, { rootMargin: '200px 0px' }).observe(toile);
    } else charger(pret);
    if (window.STONEHIVE_SCENE) horloge = window.STONEHIVE_SCENE.inscrire({ tour: tour, el: toile, marge: '200px' });
    if (moinsAnimer.addEventListener) moinsAnimer.addEventListener('change', function () { lancer(); peindre(0); });
  }

  var toiles = document.querySelectorAll('canvas.nains');
  if (!toiles.length || !toiles[0].getContext) return;
  Array.prototype.forEach.call(toiles, galerie);
})();

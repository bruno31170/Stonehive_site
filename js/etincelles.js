// SITE16 — les étincelles et la poussière : une seule petite toile (<canvas>) pour toute la page, partagée par la forge des titres
// (js/forge.js), la gravure (js/gravure.js) et, plus tard, l'or et le bouton Steam (SITE19).
//   STONEHIVE_ETINCELLES.lancer({ x, y, n, … })  : n grains partent du point (x, y), compté depuis le haut de la PAGE (pas de l'écran).
//   STONEHIVE_ETINCELLES.couvrir(x0, y0, x1, y1) : prévenir que des grains vont tomber dans ce rectangle (la toile s'y pose d'avance).
// La toile n'est pas grande comme l'écran : elle se pose autour des grains (posée dans la page, elle défile avec elle sans calcul).
// Jamais plus de MAX grains à la fois. Quand le dernier s'éteint : toile vidée, cachée, et l'horloge commune (js/scene.js) ne nous
// appelle plus : au repos, ce fichier ne coûte rien. « Moins d'animations » : rien ne part. Sans ce fichier : pas d'étincelles, rien d'autre.
(function () {
  'use strict';
  var scene = window.STONEHIVE_SCENE;
  if (!scene || !document.createElement('canvas').getContext) return;
  var moinsAnimer = window.matchMedia('(prefers-reduced-motion: reduce)');

  var MAX = 40;        // grains vivants à la fois, tous lanceurs confondus
  var PORTEE = 170;    // (px) : jusqu'où un grain peut aller autour de son point de départ, si le lanceur ne le dit pas
  // du blanc de forge au rouge qui s'éteint : la couleur d'un grain suit son âge
  var FEU = ['#fffbe6', '#fff0c0', '#ffd27a', '#ffb04a', '#ff8a2a', '#e0662a', '#a8431a'];

  var toile = null, ctx = null, zone = null, grains = [], abonne = null;

  function couvrir(x0, y0, x1, y1) {
    var racine = document.documentElement;
    x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0));
    x1 = Math.min(racine.clientWidth, Math.ceil(x1)); y1 = Math.min(racine.scrollHeight, Math.ceil(y1));
    if (x1 <= x0 || y1 <= y0) return;
    if (zone && x0 >= zone.x && y0 >= zone.y && x1 <= zone.x + zone.l && y1 <= zone.y + zone.h) return;
    if (zone && grains.length) { // (des grains vivent encore ailleurs : la toile s'étend jusqu'à eux)
      x0 = Math.min(x0, zone.x); y0 = Math.min(y0, zone.y);
      x1 = Math.max(x1, zone.x + zone.l); y1 = Math.max(y1, zone.y + zone.h);
    }
    if (!toile) {
      toile = document.createElement('canvas');
      toile.setAttribute('aria-hidden', 'true');
      toile.style.cssText = 'position:absolute;z-index:25;pointer-events:none;image-rendering:pixelated';
      document.body.appendChild(toile);
      ctx = toile.getContext('2d');
    }
    zone = { x: x0, y: y0, l: x1 - x0, h: y1 - y0 };
    toile.style.left = x0 + 'px'; toile.style.top = y0 + 'px';
    toile.style.width = zone.l + 'px'; toile.style.height = zone.h + 'px';
    toile.width = zone.l; toile.height = zone.h; // (un point de la toile = un point de la page : les grains sont des carrés nets)
    toile.style.display = '';
  }

  // o : x, y (page) · n · angle (radians, 0 = à droite, −π/2 = vers le haut) · ouverture (radians, de part et d'autre) ·
  //     vitesse [min, max] (px/s) · pesanteur (px/s²) · vie [min, max] (s) · taille [min, max] (px) · couleurs (de la naissance à la fin) · portee (px)
  function lancer(o) {
    if (moinsAnimer.matches) return;
    var p = o.portee === undefined ? PORTEE : o.portee;
    couvrir(o.x - p, o.y - p, o.x + p, o.y + p);
    if (!zone) return;
    var vitesse = o.vitesse || [140, 420], vie = o.vie || [0.3, 0.65], taille = o.taille || [2, 4];
    var angle = o.angle === undefined ? -Math.PI / 2 : o.angle, ouverture = o.ouverture === undefined ? 1.35 : o.ouverture;
    for (var k = 0; k < (o.n || 1) && grains.length < MAX; k++) {
      var a = angle + (Math.random() * 2 - 1) * ouverture;
      var v = vitesse[0] + Math.random() * (vitesse[1] - vitesse[0]);
      grains.push({ x: o.x, y: o.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0,
        vie: vie[0] + Math.random() * (vie[1] - vie[0]), t: taille[0] + Math.random() * (taille[1] - taille[0]),
        g: o.pesanteur === undefined ? 900 : o.pesanteur, c: o.couleurs || FEU });
    }
    abonne.reveiller();
  }

  function tour(e) {
    if (!zone) return false;
    ctx.clearRect(0, 0, zone.l, zone.h);
    var dt = e.dt, vivants = 0;
    for (var k = 0; k < grains.length; k++) {
      var g = grains[k];
      g.age += dt;
      if (g.age >= g.vie) continue;
      g.vy += g.g * dt;
      g.x += g.vx * dt; g.y += g.vy * dt;
      var part = g.age / g.vie;
      ctx.globalAlpha = Math.min(1, (1 - part) * 2.2);
      ctx.fillStyle = g.c[Math.min(g.c.length - 1, Math.floor(part * g.c.length))];
      var t = g.t * (1 - part * 0.4);
      ctx.fillRect(Math.round(g.x - zone.x - t / 2), Math.round(g.y - zone.y - t / 2), Math.ceil(t), Math.ceil(t));
      grains[vivants++] = g;
    }
    grains.length = vivants;
    if (vivants) return true;
    // plus un grain : la toile est vide, on la range et on s'endort
    ctx.globalAlpha = 1;
    toile.style.display = 'none';
    toile.width = 1; toile.height = 1;
    zone = null;
    return false;
  }
  abonne = scene.inscrire({ tour: tour });

  window.STONEHIVE_ETINCELLES = { lancer: lancer, couvrir: couvrir, FEU: FEU, vivants: function () { return grains.length; } };
})();

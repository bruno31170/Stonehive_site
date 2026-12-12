// SITE14 — la page a du poids (idée 17 du créateur) : « quand on défile vite, les enseignes se balancent sur leurs chaînes,
// les lanternes oscillent, les nains trébuchent ; à l'arrêt, tout se stabilise ».
// Chaque chose suspendue est un pendule amorti : un angle, une vitesse, un frottement (pas de sinus par image). La vitesse du
// défilement (lissée par js/scene.js) le pousse : quand elle change, il est secoué ; tant qu'elle reste forte, il est ballotté.
// Le résultat est posé dans une variable CSS par objet (--balance, en degrés) ; style/poids.css en fait une rotation (ou un
// glissement pour les lueurs), qui s'ajoute au survol de SITE11 sans se battre avec lui (rotate s'ajoute à transform).
// Téléphone : enseignes et lueurs seulement, amplitude divisée par deux. « Moins d'animations » : rien (l'horloge ne nous appelle pas).
// Sans ce fichier : rien ne se balance, rien d'autre ne change.
(function () {
  'use strict';

  // ── Réglages ──
  var REGLAGES = {
    // amplitude la plus grande, en degrés, et période propre du balancement (s), par sorte d'objet
    enseigne: { choix: '.enseigne', amplitude: 6, periode: 1.15, telephone: true },
    lueur: { choix: '.fenetre .lueur, .sommet .lueur:not(.or):not(.lave)', amplitude: 10, periode: 0.8, telephone: true },
    cadre: { choix: '.point-image', amplitude: 1, periode: 0.7, telephone: false },
    plaque: { choix: '.compteur', amplitude: 4, periode: 0.9, telephone: false },
    // SITE15 : la cage d'ascenseur pend à sa corde depuis la poulie, et penche un peu autour de son crochet (style/cage.css)
    corde: { choix: '.cage-pendule', amplitude: 2.2, periode: 1.5, telephone: false },
    cage: { choix: '.cage', amplitude: 5, periode: 0.8, telephone: false }
  };
  var CALME = 1.5;          // (s) : le temps pour revenir au calme après l'arrêt (le frottement s'en déduit)
  var VITESSE_PLEINE = 2400; // (px/s) : à cette vitesse de défilement, la poussée est entière
  var SECOUSSE = 1.2;        // démarrer ou freiner d'une vitesse pleine lance le balancement à 1,2 fois l'amplitude
  var BALLOTTE = 1.3;        // tant que la vitesse reste forte : un coup au hasard toutes les 0,25 à 0,6 s, jusqu'à 1,3 fois l'amplitude
  var SEUIL_NAINS = 1300;    // (px/s) : au-delà, les nains des galeries trébuchent
  var CHANCE_NAINS = 1.6;    // par seconde et par nain qui marche, au-delà du seuil (puis il se repose une à deux secondes)
  var TELEPHONE = window.matchMedia('(max-width: 820px)');

  var scene = window.STONEHIVE_SCENE;
  if (!scene || !('IntersectionObserver' in window)) return;

  // les objets : chacun son pendule ; un côté (+1/-1) et une période un peu différente, pour qu'ils ne battent pas ensemble
  var objets = [];
  Object.keys(REGLAGES).forEach(function (sorte) {
    var r = REGLAGES[sorte];
    Array.prototype.forEach.call(document.querySelectorAll(r.choix), function (el, k) {
      var periode = r.periode * (0.88 + ((k * 37) % 25) / 100);
      var w = 2 * Math.PI / periode;
      objets.push({ el: el, r: r, a: 0, v: 0, ecrit: 0, visible: false, cote: k % 2 ? -1 : 1, coup: 0,
        w: w, raideur: w * w, frottement: 2 * (3 / CALME) }); // (l'écart retombe à 5 % en CALME secondes : e^(-3))
      el.classList.add('pend');
    });
  });
  var guet = new IntersectionObserver(function (vues) {
    vues.forEach(function (vue) { vue.target._pend.visible = vue.isIntersecting; });
  }, { rootMargin: '120px 0px' });
  objets.forEach(function (o) { o.el._pend = o; guet.observe(o.el); });

  var vAvant = 0;
  function tour(e) {
    var dt = e.dt;
    if (!dt) return true;
    var tel = TELEPHONE.matches;
    var vn = Math.max(-1.5, Math.min(1.5, e.v / VITESSE_PLEINE));
    var acc = (e.v - vAvant) / VITESSE_PLEINE / dt; // (changement de vitesse, en « vitesses pleines » par seconde)
    vAvant = e.v;
    var fort = Math.abs(vn);
    var bouge = false;
    for (var k = 0; k < objets.length; k++) {
      var o = objets[k];
      if (o.tenu) continue;
      // (hors de l'écran : il se pose d'un coup, sans qu'on le voie ; sinon la page qui défile le ballotterait sans fin, pour personne)
      if (!o.visible) { if (o.a || o.v) { o.a = o.v = 0; o.ecrit = 0; o.el.style.setProperty('--balance', 0); } continue; }
      var A = o.r.amplitude * (tel ? 0.5 : 1);
      if (tel && !o.r.telephone) A = 0;
      // la poussée (l'angle compté en amplitudes) : secoué quand la vitesse change (démarrer, freiner) …
      o.v += -acc * SECOUSSE * o.w * o.cote * dt;
      // … ballotté par des coups au hasard tant qu'elle est forte
      o.coup -= dt;
      if (fort > 0.2 && o.coup <= 0) {
        o.coup = 0.25 + Math.random() * 0.35;
        o.v += (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.5) * BALLOTTE * Math.min(1, fort) * o.w;
      }
      o.v -= (o.raideur * o.a + o.frottement * o.v) * dt;
      o.a += o.v * dt;
      // (jamais au-delà de l'amplitude : l'objet bute doucement, sa vitesse s'amortit)
      if (o.a > 1) { o.a = 1; o.v *= -0.3; } else if (o.a < -1) { o.a = -1; o.v *= -0.3; }
      if (Math.abs(o.a) < 0.002 && Math.abs(o.v) < 0.01 && fort < 0.02) { o.a = 0; o.v = 0; }
      else bouge = true;
      var deg = Math.round(o.a * A * 100) / 100;
      if (deg !== o.ecrit) { o.ecrit = deg; o.el.style.setProperty('--balance', deg); }
    }
    // les nains des galeries trébuchent quand la page file trop vite (pas au téléphone)
    if (!tel && Math.abs(e.v) > SEUIL_NAINS && window.STONEHIVE_NAINS) {
      var chance = CHANCE_NAINS * dt;
      window.STONEHIVE_NAINS.forEach(function (g) { g.secouer(chance); });
    }
    return bouge;
  }
  var abonne = scene.inscrire({ tour: tour, defilement: true });
  // SITE17 : une chiquenaude sur un objet pendu (l'enseigne que les nains viennent d'accrocher, l'image qui se cale) ;
  // force : en amplitudes (1 = il part jusqu'à son amplitude la plus grande)
  // SITE20 : tenir(el, true) : l'objet n'est plus balancé (les nains du chantier le tiennent), jusqu'à tenir(el, false)
  window.STONEHIVE_POIDS = { tenir: function (el, oui) { if (el && el._pend) el._pend.tenu = !!oui; }, pousser: function (el, force) { var o = el && el._pend; if (!o) return; o.visible = true; o.v += force * o.w; abonne.reveiller(); } };
})();

// SITE17 — les nains construisent la page (idée 7 du créateur) : « les titres sont portés par deux nains qui les accrochent à
// leurs chaînes, les images sont hissées par une poulie, le parchemin est déroulé par un nain qui court ».
// Ce fichier : l'atelier commun (STONEHIVE_CHANTIER : les nains du chantier, pour js/poulie.js et js/rouleau.js) et les enseignes
// d'étage portées et accrochées. (js/chantier.js, lui, est la fenêtre « site en construction » : rien à voir.)
// Les nains sont ceux du jeu (images/nains.webp, la planche des galeries), au pas du jeu : un petit saut à chaque pas.
// Choix de fluidité : chaque nain est une vignette posée dans la page et déplacée par le navigateur (element.animate : seulement
// translate, rotate, scale, opacity, chacun sur son calque), pas une grande toile repeinte à chaque image ; aucun calcul par image.
// Une arrivée ne joue qu'une fois, quand le visiteur s'est posé et que l'élément est en vue (la règle commune : js/scene.js) ;
// ensuite il ne reste rien : ni nain, ni classe, ni animation. Téléphone : un seul porteur. « Moins d'animations » : rien.
// Sans ce fichier : les enseignes sont là, accrochées ; les images et les parchemins arrivent sans nain. Style : style/chantier-nains.css.
(function () {
  'use strict';

  // ── Réglages ──
  var PORTER = 650;       // (ms) : les nains entrent en portant l'enseigne
  var LEVER = 280;        // (ms) : ils la lèvent jusqu'aux chaînes (lisible et en place à PORTER + LEVER = 0,93 s)
  var REPOS = 260;        // (ms) : ils la regardent
  var REPARTIR = 1150;    // (ms) : ils repartent d'où ils sont venus
  var LOIN = 560;         // (px) : d'où ils arrivent, au plus (sinon du bord de l'écran)
  var BAS = 16;           // (px) : l'enseigne est portée un peu plus bas que sa place, puis levée
  var HAUT = 0.62;        // l'enseigne doit être montée au-dessus de cette part de l'écran (règle commune)
  var TELEPHONE = window.matchMedia('(max-width: 820px)');

  var scene = window.STONEHIVE_SCENE;
  var moinsAnimer = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!scene || !scene.arrivee || !('IntersectionObserver' in window) || !Element.prototype.animate || moinsAnimer.matches) return;

  function creer(nom, classe) { var e = document.createElement(nom); e.className = classe; e.setAttribute('aria-hidden', 'true'); return e; }
  function taille() { return TELEPHONE.matches ? 52 : 64; } // (la hauteur d'un nain : celle des galeries)
  // un nain du jeu (d : son dessin sur la planche, de 0 à 23), posé en (x, y) dans son parent ; .marche : il sautille ; .gauche : il regarde à gauche
  function nain(d, x, y) {
    var C = taille(), n = creer('i', 'ch-nain'), corps = creer('i', 'ch-corps');
    n.style.cssText = 'left:' + Math.round(x) + 'px;top:' + Math.round(y) + 'px;--c:' + C + 'px';
    corps.style.backgroundPosition = (-(d % 8) * C) + 'px ' + (-Math.floor(d / 8) * C) + 'px';
    n.appendChild(corps);
    return n;
  }
  // SITE20 : tant que les nains la tiennent (cachée, puis portée), l'enseigne n'est pas balancée par js/poids.js : sinon son
  // balancement, réécrit à chaque image, obligerait le navigateur à reprendre son animation (des images lentes pendant l'arrivée)
  function tenir(el, oui) { var p = window.STONEHIVE_POIDS; if (p && p.tenir) p.tenir(el, oui); }
  // (raccourci : une animation du navigateur qui garde son dernier état jusqu'à ce qu'on l'annule)
  function animer(el, images, o) { o.fill = o.fill || 'both'; return el.animate(images, o); }
  var hasard = Math.floor(Math.random() * 24);
  window.STONEHIVE_CHANTIER = { nain: nain, creer: creer, taille: taille, animer: animer, tenir: tenir, TELEPHONE: TELEPHONE,
    dessin: function () { hasard = (hasard + 7) % 24; return hasard; } };

  // ── Les enseignes portées ──
  function porter(E, k) {
    var tete = E.parentNode, C = taille(), tel = TELEPHONE.matches;
    var cote = k % 2 ? 1 : -1; // (d'où ils viennent : −1 de la gauche, +1 de la droite, un étage sur deux)
    var r = E.getBoundingClientRect();
    var D = cote * Math.min(LOIN, cote < 0 ? r.right + 20 : window.innerWidth - r.left + 20);
    var l = E.offsetWidth, T = PORTER + LEVER;
    var porteurs = creer('span', 'ch-porteurs');
    porteurs.style.cssText = 'left:' + E.offsetLeft + 'px;top:' + Math.round(E.offsetTop + E.offsetHeight + BAS - C * 0.22) + 'px;width:' + l + 'px';
    var nains = (tel ? [l / 2 - C / 2] : [Math.min(l * 0.14, 40), l - C - Math.min(l * 0.14, 40)]).map(function (x) {
      var n = nain(window.STONEHIVE_CHANTIER.dessin(), x, 0);
      n.classList.add('marche');
      if (cote > 0) n.classList.add('gauche');
      porteurs.appendChild(n);
      return n;
    });
    tete.appendChild(porteurs);
    E.classList.add('porte-en-cours');
    E.classList.remove('a-porter');
    var doux = 'cubic-bezier(0.2, 0.7, 0.3, 1)';
    var anims = [
      // l'enseigne : portée (elle penche d'un côté puis de l'autre), puis levée un peu trop haut, et elle se pose au bout de ses chaînes
      animer(E, [{ translate: D + 'px ' + BAS + 'px', easing: doux }, { translate: '0px ' + BAS + 'px', offset: PORTER / T, easing: 'ease-out' },
        { translate: '0px -5px', offset: (PORTER + LEVER * 0.6) / T, easing: 'ease-in' }, { translate: '0px 0px' }], { duration: T }),
      animer(E, [{ opacity: 0 }, { opacity: 1 }], { duration: 150 }),
      animer(E, [{ rotate: (-4 * cote) + 'deg' }, { rotate: (3 * cote) + 'deg' }, { rotate: (-2 * cote) + 'deg' }, { rotate: '0deg' }], { duration: PORTER, fill: 'none' }),
      animer(porteurs, [{ translate: D + 'px 0px', easing: doux }, { translate: '0px 0px', offset: PORTER / T, easing: 'ease-out' },
        { translate: '0px ' + (-BAS - 5) + 'px', offset: (PORTER + LEVER * 0.6) / T, easing: 'ease-in' }, { translate: '0px 0px' }], { duration: T }),
      animer(porteurs, [{ opacity: 0 }, { opacity: 1 }], { duration: 150 })
    ];
    setTimeout(function () { nains.forEach(function (n) { n.classList.remove('marche'); }); }, PORTER);
    // accrochée : les maillons se tendent, elle se balance (le pendule de SITE14)
    setTimeout(function () {
      E.classList.remove('porte-en-cours');
      E.classList.add('ch-accroche');
    }, PORTER + LEVER * 0.6);
    setTimeout(function () {
      anims.slice(0, 3).forEach(function (a) { a.cancel(); });
      tenir(E, false);
      if (window.STONEHIVE_POIDS) window.STONEHIVE_POIDS.pousser(E, 0.85 * cote);
    }, T + 20);
    // les nains repartent par où ils sont venus
    setTimeout(function () {
      E.classList.remove('ch-accroche');
      nains.forEach(function (n) { n.classList.add('marche'); n.classList.toggle('gauche', cote < 0); });
      animer(porteurs, [{ translate: '0px 0px', opacity: 1, easing: 'ease-in' }, { translate: (D * 0.45) + 'px 0px', opacity: 1, offset: 0.7 }, { translate: (D * 0.62) + 'px 0px', opacity: 0 }],
        { duration: REPARTIR }).onfinish = function () { if (porteurs.parentNode) porteurs.parentNode.removeChild(porteurs); };
    }, T + REPOS);
  }

  var enseignes = document.querySelectorAll('.tete > .enseigne');
  Array.prototype.forEach.call(enseignes, function (E, k) {
    E.classList.add('a-porter');
    var lacher = function () { E.classList.remove('a-porter'); tenir(E, false); };
    tenir(E, true);
    scene.arrivee(E, { haut: HAUT, presse: 0.3 }, function () { if (moinsAnimer.matches) lacher(); else porter(E, k); }, lacher);
  });
})();

// SITE17 — les grandes images hissées à la poulie (idée 7 du créateur) : une poulie au-dessus du cadre, une corde, l'image monte
// du bas de sa place en trois tirées (la place est réservée depuis le début : rien ne bouge dans la page), un nain tire la corde
// à son coin, l'image se cale avec un petit rebond, la corde tombe, le nain s'en va. La boucle filmée ne se lance qu'une fois
// l'image calée (js/boucle.js attend « stonehive-cale »). Pour les six images des points, le fort qui grandit et la fenêtre du fort.
// Tout est déplacé par le navigateur (element.animate : translate, rotate, scale, opacity) ; rien par image, rien après.
// Une fois par image, quand le visiteur s'est posé et qu'elle est en vue (js/scene.js). Téléphone et économiseur de données :
// la poulie seule, sans nain. « Moins d'animations » : rien. Sans ce fichier : les images sont là. Style : style/poulie.css.
(function () {
  'use strict';

  // ── Réglages ──
  var TIREE = 250;        // (ms) : une tirée de corde ; il y en a trois
  var REBOND = 300;       // (ms) : l'image se cale (en place et lisible à 3 × TIREE + REBOND = 1,05 s)
  var MONTEE = 0.3;       // l'image part de cette part de sa hauteur plus bas (120 px au plus)
  var VIDE = 12;          // (px) : de la poulie au haut du cadre
  var HAUT = 0.6;         // l'image doit être montée au-dessus de cette part de l'écran (règle commune)

  var scene = window.STONEHIVE_SCENE, ch = window.STONEHIVE_CHANTIER;
  var moinsAnimer = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!scene || !scene.arrivee || !ch || moinsAnimer.matches) return;
  var econome = !!(navigator.connection && navigator.connection.saveData);

  function fin(F) {
    if (ch.tenir) ch.tenir(F, false);
    F.classList.remove('a-hisser'); F.classList.remove('hisse-en-cours');
    (F.querySelector('#boucle') || F).dispatchEvent(new CustomEvent('stonehive-cale'));
  }

  function hisser(F) {
    var r = F.getBoundingClientRect(), l = r.width, h = r.height, C = ch.taille();
    var D = Math.min(120, h * MONTEE), T = 3 * TIREE + REBOND;
    var point = F.closest('.point, .fenetre');
    if (point) point.classList.add('vu'); // (l'arrivée de SITE05 ne doit pas la cacher pendant qu'elle monte)
    var cote = F.closest('.point:nth-of-type(even)') ? -1 : 1; // (le nain se met du côté du texte : à droite, ou à gauche un point sur deux)
    // tout l'attirail sur un calque posé dans la page à la place de l'image (il défile avec elle)
    var calque = ch.creer('div', 'ch-calque');
    calque.style.cssText = 'left:' + (r.left + window.scrollX) + 'px;top:' + (r.top + window.scrollY) + 'px;width:' + l + 'px;height:' + h + 'px';
    var poulie = ch.creer('i', 'ch-poulie'), roue = ch.creer('i', 'ch-roue');
    poulie.style.left = (l / 2 - 15) + 'px'; poulie.style.top = (-VIDE - 24) + 'px';
    poulie.appendChild(roue);
    var corde = ch.creer('i', 'ch-corde');
    corde.style.cssText = 'left:' + (l / 2 - cote * 11 - 2) + 'px;top:' + (-VIDE - 6) + 'px;height:' + (VIDE + 6 + D) + 'px';
    calque.appendChild(corde);
    var tire = null, brins = [], renvoi = null, roue2 = null;
    if (!ch.TELEPHONE.matches && !econome) {
      // la corde fait le tour de l'image (retour du créateur, 2026-12-12) : de la poulie elle file à l'horizontale jusqu'à une
      // poulie de renvoi plantée au-delà du bord, puis descend tout droit jusqu'au nain, debout à côté du coin du bas.
      // (pas la place à côté de l'image : le renvoi reste juste à l'intérieur du bord)
      var place = (cote > 0 ? window.innerWidth - r.right : r.left) >= 35 + C + 8;
      var xs = cote > 0 ? (place ? l + 22 : l - 35) : (place ? -22 : 35), xv = xs + cote * 13;
      var y0 = -VIDE - 9, nx = xv - C / 2 + cote * C * 0.18, ny = h - C * 0.42, y1 = ny + C * 0.5;
      tire = ch.nain(ch.dessin(), nx, ny);
      tire.classList.add('ch-tire');
      if (cote > 0) tire.classList.add('gauche');
      tire.style.setProperty('--s', cote);
      var plat = ch.creer('i', 'ch-corde');
      plat.style.cssText = 'left:' + (l / 2 - 2) + 'px;top:' + (y0 - 13) + 'px;height:' + Math.round(Math.abs(xs - l / 2)) + 'px;rotate:' + (-cote * 90) + 'deg';
      var droit = ch.creer('i', 'ch-corde');
      droit.style.cssText = 'left:' + (xv - 2) + 'px;top:' + y0 + 'px;height:' + Math.round(y1 - y0) + 'px';
      renvoi = ch.creer('i', 'ch-poulie'); roue2 = ch.creer('i', 'ch-roue');
      renvoi.style.left = (xs - 15) + 'px'; renvoi.style.top = (-VIDE - 24) + 'px';
      renvoi.appendChild(roue2);
      brins = [plat, droit];
      calque.appendChild(plat); calque.appendChild(droit); calque.appendChild(renvoi);
      calque.appendChild(tire);
    }
    calque.appendChild(poulie);
    document.body.appendChild(calque);

    // la montée : trois tirées, puis le rebond ; la corde raccourcit et la roue tourne du même pas
    var tiree = 'cubic-bezier(0.3, 0.6, 0.3, 1)';
    var pas = [[D, 0, tiree], [D * 0.62, TIREE, tiree], [D * 0.28, 2 * TIREE, tiree], [0, 3 * TIREE, 'ease-out'],
      [-7, 3 * TIREE + REBOND * 0.3, 'ease-in'], [0, 3 * TIREE + REBOND * 0.6, 'ease-out'], [-2, 3 * TIREE + REBOND * 0.8, 'ease-in'], [0, T, 'linear']];
    var images = function (f) { return pas.map(function (p) { var o = f(p[0]); o.offset = p[1] / T; o.easing = p[2]; return o; }); };
    F.classList.add('hisse-en-cours');
    F.classList.remove('a-hisser');
    var monte = [
      ch.animer(F, images(function (v) { return { translate: '0px ' + v + 'px' }; }), { duration: T }),
      ch.animer(F, [{ opacity: 0 }, { opacity: 1 }], { duration: 200 })
    ];
    ch.animer(corde, images(function (v) { return { scale: '1 ' + ((VIDE + 6 + v) / (VIDE + 6 + D)).toFixed(4) }; }), { duration: T });
    [roue, roue2].forEach(function (o) { if (o) ch.animer(o, images(function (v) { return { rotate: (-cote * v * 5) + 'deg' }; }), { duration: T }); });
    ch.animer(calque, [{ opacity: 0 }, { opacity: 1 }], { duration: 160 });

    // calée : la boucle peut jouer, le cadre tremble un peu (pendule de SITE14), la corde et la poulie s'effacent sur place, le nain s'en va
    setTimeout(function () {
      monte.forEach(function (a) { a.cancel(); });
      fin(F);
      if (window.STONEHIVE_POIDS) window.STONEHIVE_POIDS.pousser(F, 0.7 * cote);
      [corde].concat(brins).forEach(function (c) { ch.animer(c, [{ opacity: 1 }, { opacity: 0 }], { duration: 420, delay: 260 }); });
      [poulie, renvoi].forEach(function (o) { if (o) ch.animer(o, [{ opacity: 1 }, { opacity: 0 }], { duration: 420, delay: 260 }); });
      if (tire) {
        tire.classList.remove('ch-tire'); tire.classList.add('marche');
        setTimeout(function () { tire.classList.toggle('gauche', cote < 0); }, 380); // (deux petits sauts de joie, puis il tourne les talons)
        ch.animer(tire, [{ translate: '0px 0px', opacity: 1 }, { translate: (cote * 110) + 'px 0px', opacity: 1, offset: 0.7 }, { translate: (cote * 160) + 'px 0px', opacity: 0 }],
          { duration: 1000, delay: 380, easing: 'ease-in' });
      }
      setTimeout(function () { if (calque.parentNode) calque.parentNode.removeChild(calque); }, 1450);
    }, T + 20);
  }

  var images = document.querySelectorAll('.point .point-image, .grandir .point-image, .fenetre');
  Array.prototype.forEach.call(images, function (F) {
    F.classList.add('a-hisser');
    if (ch.tenir) ch.tenir(F, true); // (pas balancée tant qu'elle attend ou monte : voir js/chantier-nains.js)
    scene.arrivee(F, { haut: HAUT, presse: 0.3 }, function () { if (moinsAnimer.matches) fin(F); else hisser(F); }, function () { fin(F); });
  });
})();

// SITE19 — le bouton Steam forgé (idée 27 du créateur) : « le bouton n'existe pas en arrivant au fond : les nains fondent l'or
// sous les yeux du visiteur et coulent le bouton dans son moule ».
// Le vrai bouton (#steam) est dans la page depuis le début, avec son texte et son lien : il est seulement invisible, et à sa
// place il y a un moule de pierre vide. Quand le visiteur s'est posé (règle commune : js/scene.js) : deux nains du chantier
// apportent un creuset rougi sur une barre, le basculent, l'or coule dans le moule et le remplit de gauche à droite, blanc puis
// doré, étincelles (js/etincelles.js) ; un coup du marteau du jeu, le moule s'ouvre : le bouton est là, il brille une fois.
// Le bouton sert à COUP ms (1,7 s) ; et tout de suite si le visiteur clique, appuie sur une touche ou défile pendant la coulée,
// ou s'il clique sur le moule avant. Passé au-dessus de l'écran sans avoir joué : bouton déjà coulé.
// Tout est déplacé par le navigateur (element.animate : translate, rotate, scale, opacity) ; à la fin il ne reste que le bouton.
// Téléphone : un seul nain, pas de marteau. « Moins d'animations », économiseur de données ou sans ce fichier : le bouton est là.
// Le moule prend la taille de ce qu'il y a à la place du bouton : le jour du cadre Steam (SITE12), c'est lui qui sera coulé.
// Style : style/coulee.css.
(function () {
  'use strict';

  // ── Réglages ── (ms, comptées depuis le moment où le visiteur s'est posé)
  var ENTREE = 420;       // les nains arrivent avec le creuset
  var BASCULE = 180;      // le creuset bascule
  var COULE = 650;        // l'or commence à remplir le moule…
  var REMPLI = 1350;      // … et il est plein
  var COUP = 1700;        // le marteau frappe, le moule s'ouvre : le bouton est là et sert
  var DEPART = 1000;      // les nains repartent
  var LOIN = 170;         // (px) : d'où ils arrivent
  var VERSE = 26;         // (px) : où l'or tombe, compté depuis le bord gauche du bouton
  var MARGE = 12;         // (px) : la pierre du moule autour du bouton (la même est écrite dans style/coulee.css)
  var DEFILE = 60;        // (px) : défiler de plus que cela pendant la coulée la finit d'un coup
  var HAUT = 0.85;        // le bouton doit être monté au-dessus de cette part de l'écran (règle commune)

  var scene = window.STONEHIVE_SCENE, ch = window.STONEHIVE_CHANTIER;
  var moinsAnimer = window.matchMedia('(prefers-reduced-motion: reduce)');
  var steam = document.getElementById('steam'), place = steam && steam.parentNode;
  if (!scene || !scene.arrivee || !ch || !steam || moinsAnimer.matches) return;
  if (navigator.connection && navigator.connection.saveData) return;

  var ATTEND = 0, COULE_EN_COURS = 1, SERT = 2, FINI = 3;
  var etat = ATTEND, minuteurs = [], y0 = 0, guetTaille = null;

  // ── Le moule vide, à la place du bouton ──
  var coulee = ch.creer('div', 'coulee');
  var moitie = ['g', 'd'].map(function (c) {
    var m = ch.creer('i', 'coulee-moule ' + c), pierre = ch.creer('i', 'coulee-pierre');
    pierre.appendChild(ch.creer('i', 'coulee-creux')); pierre.appendChild(ch.creer('i', 'coulee-jet'));
    m.appendChild(pierre); coulee.appendChild(m);
    return m;
  });
  function mesurer() {
    coulee.style.left = steam.offsetLeft + 'px'; coulee.style.top = steam.offsetTop + 'px';
    coulee.style.width = steam.offsetWidth + 'px'; coulee.style.height = steam.offsetHeight + 'px';
    coulee.style.setProperty('--l', (steam.offsetWidth + 2 * MARGE) + 'px');
  }
  place.insertBefore(coulee, steam);
  if (getComputedStyle(coulee).position !== 'absolute') { place.removeChild(coulee); return; } // (sans style/coulee.css : le bouton reste là)
  steam.classList.add('a-couler'); steam.classList.add('coule-en-cours');
  mesurer();
  if ('ResizeObserver' in window) { guetTaille = new ResizeObserver(mesurer); guetTaille.observe(steam); guetTaille.observe(place); }

  function plus(ms, f) { minuteurs.push(setTimeout(f, ms)); }
  function ranger() {
    minuteurs.forEach(clearTimeout); minuteurs.length = 0;
    if (guetTaille) guetTaille.disconnect();
    document.removeEventListener('pointerdown', geste, true);
    document.removeEventListener('keydown', geste, true);
    window.removeEventListener('scroll', defile);
    steam.removeEventListener('focus', finir);
    if (coulee.parentNode) coulee.parentNode.removeChild(coulee);
    steam.classList.remove('coule-en-cours');
    etat = FINI;
  }
  // le bouton tout de suite (le visiteur clique, défile, ou l'arrivée est sautée) : le moule et les nains s'effacent sur place
  function finir() {
    if (etat >= SERT) return;
    etat = SERT;
    minuteurs.forEach(clearTimeout); minuteurs.length = 0;
    steam.classList.remove('a-couler');
    var or = coulee.querySelector('.coulee-or'); if (or) coulee.removeChild(or);
    ch.animer(coulee, [{ opacity: 1 }, { opacity: 0 }], { duration: 180 });
    plus(200, ranger);
  }
  function geste(ev) {
    if (etat === COULE_EN_COURS || (etat === ATTEND && ev.type === 'pointerdown' && place.contains(ev.target))) finir();
  }
  function defile() { if (etat === COULE_EN_COURS && Math.abs(window.scrollY - y0) > DEFILE) finir(); }
  document.addEventListener('pointerdown', geste, true);
  document.addEventListener('keydown', geste, true);
  steam.addEventListener('focus', finir);

  function etincelles(x, y, n, fort) {
    var jet = window.STONEHIVE_ETINCELLES, r = coulee.getBoundingClientRect();
    if (!jet || r.bottom < 0 || r.top > window.innerHeight) return;
    jet.lancer(fort ? { x: r.left + x + window.scrollX, y: r.top + y + window.scrollY, n: n, ouverture: 1.45, vitesse: [130, 430], vie: [0.28, 0.62], taille: [2.5, 5] }
      : { x: r.left + x + window.scrollX, y: r.top + y + window.scrollY, n: n, ouverture: 1.1, vitesse: [70, 230], vie: [0.22, 0.45], taille: [2, 3.5], portee: 110 });
  }

  // ── La coulée ──
  function couler() {
    etat = COULE_EN_COURS; y0 = window.scrollY;
    window.addEventListener('scroll', defile, { passive: true });
    mesurer();
    var C = ch.taille(), tel = ch.TELEPHONE.matches, l = steam.offsetWidth, h = steam.offsetHeight;
    var doux = 'cubic-bezier(0.2, 0.7, 0.3, 1)';

    // l'équipe : deux nains (un seul au téléphone), la barre sur leurs épaules, le creuset pendu au-dessus du jet
    var equipe = ch.creer('div', 'coulee-equipe');
    equipe.style.left = VERSE + 'px'; equipe.style.top = (-MARGE + 5 - C) + 'px';
    var nains = (tel ? [10] : [-8 - C, 8]).map(function (x) {
      var n = ch.nain(ch.dessin(), x, 0);
      n.classList.add('marche');
      equipe.appendChild(n);
      return n;
    });
    var barre = ch.creer('i', 'coulee-barre');
    barre.style.cssText = tel ? 'left:-8px;top:' + Math.round(C * 0.5) + 'px;width:' + Math.round(18 + C / 2) + 'px'
      : 'left:' + Math.round(-8 - C / 2) + 'px;top:' + Math.round(C * 0.5) + 'px;width:' + (16 + C) + 'px';
    var creuset = ch.creer('i', 'coulee-creuset'), braise = ch.creer('i', 'coulee-braise');
    creuset.style.cssText = 'left:-14px;top:' + Math.round(C * 0.5 + 3) + 'px';
    creuset.appendChild(braise);
    equipe.appendChild(creuset); equipe.appendChild(barre);
    // le filet : de la lèvre du creuset basculé jusqu'au fond du moule
    var filet = ch.creer('i', 'coulee-filet'), yf = -MARGE + 5 - C + Math.round(C * 0.5) + 15;
    filet.style.top = yf + 'px'; filet.style.height = Math.round(h * 0.45 - yf) + 'px';
    // l'or : la plaque découverte de gauche à droite, blanche puis dorée
    var or = ch.creer('i', 'coulee-or'), glisse = ch.creer('i', 'coulee-glisse'), plaque = ch.creer('i', 'coulee-plaque'), blanc = ch.creer('i', 'coulee-blanc');
    plaque.appendChild(blanc); glisse.appendChild(plaque); or.appendChild(glisse);
    coulee.appendChild(equipe); coulee.appendChild(or); coulee.appendChild(filet);

    var coule = 'cubic-bezier(0.35, 0, 0.65, 1)', T = REMPLI - COULE, B = COUP - 100 - ENTREE;
    ch.animer(equipe, [{ translate: -LOIN + 'px 0px', opacity: 0, easing: doux }, { opacity: 1, offset: 0.35 }, { translate: '0px 0px', opacity: 1 }], { duration: ENTREE });
    ch.animer(braise, [{ opacity: 0.25 }, { opacity: 1 }], { duration: ENTREE + BASCULE });
    ch.animer(creuset, [{ rotate: '0deg', easing: 'ease-in' }, { rotate: '100deg', offset: BASCULE / B }, { rotate: '100deg', offset: (REMPLI + 30 - ENTREE) / B, easing: 'ease-in-out' }, { rotate: '0deg' }],
      { duration: B, delay: ENTREE });
    ch.animer(filet, [{ scale: '1 0' }, { scale: '1 1' }], { duration: 100, delay: ENTREE + BASCULE - 40 });
    ch.animer(filet, [{ opacity: 1 }, { opacity: 0 }], { duration: 110, delay: REMPLI - 20 });
    ch.animer(glisse, [{ translate: '-101% 0' }, { translate: '0 0' }], { duration: T, delay: COULE, easing: coule });
    ch.animer(plaque, [{ translate: '101% 0' }, { translate: '0 0' }], { duration: T, delay: COULE, easing: coule });
    ch.animer(blanc, [{ opacity: 1 }, { opacity: 0 }], { duration: COUP - REMPLI + 20, delay: REMPLI - 60 });
    plus(ENTREE, function () { nains.forEach(function (n) { n.classList.remove('marche'); }); });
    [COULE + 20, COULE + 240, COULE + 460].forEach(function (t) { plus(t, function () { etincelles(VERSE, h * 0.4, tel ? 3 : 5, false); }); });

    // le marteau du jeu (celui des titres forgés : style/forge.css), sa panne tombe sur le haut du bouton à COUP
    var mx = Math.round(l * 0.6), marteau = null;
    if (!tel) plus(COUP - 300, function () {
      marteau = ch.creer('i', 'forge-marteau');
      marteau.style.left = (mx - 96) + 'px'; marteau.style.top = (6 - 102) + 'px';
      coulee.appendChild(marteau);
    });

    // le coup : le bouton est là (et sert), le moule s'ouvre, une gerbe ; puis il brille une fois et les nains repartent
    plus(COUP, function () {
      etat = SERT;
      steam.classList.remove('a-couler');
      coulee.removeChild(or);
      if (filet.parentNode) coulee.removeChild(filet);
      etincelles(tel ? l / 2 : mx, 4, tel ? 10 : 16, true);
      moitie.forEach(function (m, k) {
        ch.animer(m, [{ translate: '0px 0px', opacity: 1, easing: 'ease-out' }, { translate: (k ? 30 : -30) + 'px 0px', opacity: 1, offset: 0.55 }, { translate: (k ? 38 : -38) + 'px 0px', opacity: 0 }], { duration: 380 });
      });
      var eclat = ch.creer('i', 'coulee-eclat'), lame = ch.creer('i', '');
      eclat.appendChild(lame); coulee.appendChild(eclat);
      ch.animer(lame, [{ translate: '-160% 0' }, { translate: '520% 0' }], { duration: 620, delay: 200, easing: 'ease-in-out' });
      nains.forEach(function (n) { n.classList.add('marche'); });
      ch.animer(equipe, [{ translate: '0px 0px', opacity: 1, easing: 'ease-in' }, { translate: (-LOIN * 0.62) + 'px 0px', opacity: 1, offset: 0.7 }, { translate: (-LOIN * 0.9) + 'px 0px', opacity: 0 }],
        { duration: DEPART, delay: 220 });
      plus(DEPART + 260, ranger);
    });
  }

  scene.arrivee(place, { haut: HAUT, presse: 0.4 }, function () { if (etat !== ATTEND) return; if (moinsAnimer.matches) finir(); else couler(); },
    function () { if (etat === ATTEND) { steam.classList.remove('a-couler'); ranger(); } });
})();

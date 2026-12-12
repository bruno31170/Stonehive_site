// SITE16 — les titres forgés (idée 8 du créateur) : « chaque titre arrive rouge vif, un marteau le frappe (étincelles), il
// refroidit et devient du fer ». Pour les titres des points (.point-texte h3, .atouts h3, .chronique h3), pas pour les enseignes.
// Le vrai titre ne change jamais (lecteurs d'écran, moteurs de recherche) : on pose par-dessus, le temps de la forge, trois
// doublures cachées (blanc-jaune, orange, rouge sombre) qui s'effacent l'une après l'autre (opacity seulement), puis on les retire.
// Le marteau est celui du jeu (images/marteau.webp). Une seule fois par titre ; arrivée hors de l'écran ou en défilant vite : sautée,
// le titre est déjà froid. Après la forge il ne reste rien : ni calque, ni horloge, ni doublure.
// Téléphone : pas de marteau, dix étincelles. Économiseur de données : pas de marteau. « Moins d'animations » : rien.
// Sans ce fichier : les titres sont là, froids. Style : style/forge.css. Étincelles : js/etincelles.js.
(function () {
  'use strict';

  // ── Réglages ──
  var DUREE = 900;        // (ms) : toute la forge d'un titre (la même durée est écrite dans style/forge.css)
  var COUP = 300;         // (ms) : le marteau touche le titre
  var ECART = 150;        // (ms) : deux titres à l'écran ensemble sont frappés l'un après l'autre
  var VITE = 1000;        // (px/s) : au-delà de cette vitesse de défilement, l'arrivée est sautée
  var AVANCE = '35%';     // de combien sous l'écran le titre commence à chauffer (il arrive déjà blanc)
  var LIGNE = '-18%';     // le titre est « arrivé » quand il passe cette ligne, comptée depuis le bas de l'écran
  var ETINCELLES = 18, ETINCELLES_TELEPHONE = 10;
  var TELEPHONE = window.matchMedia('(max-width: 820px)');

  var scene = window.STONEHIVE_SCENE;
  var moinsAnimer = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!scene || !('IntersectionObserver' in window) || moinsAnimer.matches) return;
  var econome = !!(navigator.connection && navigator.connection.saveData);
  var titres = document.querySelectorAll('.point-texte h3, .atouts h3, .chronique h3');
  if (!titres.length) return;

  var NEUF = 0, CHAUD = 1, EN_COURS = 2, FINI = 3;
  var file = [], libre = 0, abonne = null, marteauCharge = false;

  function vite() { return Math.abs(scene.etat.v) > VITE; }
  function oublier(h) { h._forge = FINI; approche.unobserve(h); arrivee.unobserve(h); }

  // sautée : le titre est froid d'un coup (sans la transition de couleur du survol, qui coûterait pendant qu'on défile)
  function sauter(h) {
    var etait = h._forge;
    oublier(h);
    if (etait !== CHAUD) return;
    h.classList.add('forge-fige');
    h.classList.remove('a-forger');
    setTimeout(function () { h.classList.remove('forge-fige'); }, 80);
  }

  // le titre approche : il chauffe (sauf si l'on défile trop vite)
  var approche = new IntersectionObserver(function (vues) {
    vues.forEach(function (vue) {
      var h = vue.target;
      if (h._forge !== NEUF) return;
      if (!vue.isIntersecting) { if (vue.boundingClientRect.bottom < 0) sauter(h); return; } // (déjà au-dessus de l'écran)
      if (vite()) { sauter(h); return; }
      h._forge = CHAUD;
      h.classList.add('a-forger');
      if (!marteauCharge && !econome && !TELEPHONE.matches) { marteauCharge = true; new Image().src = 'images/marteau.webp'; }
    });
  }, { rootMargin: '0px 0px ' + AVANCE + ' 0px' });

  // le titre arrive : on le forge
  var arrivee = new IntersectionObserver(function (vues) {
    vues.forEach(function (vue) {
      var h = vue.target;
      if (h._forge === EN_COURS || h._forge === FINI) return;
      if (!vue.isIntersecting) { if (vue.boundingClientRect.bottom < 0) sauter(h); return; }
      if (h._forge !== CHAUD || vite() || moinsAnimer.matches) { sauter(h); return; }
      h._forge = EN_COURS;
      approche.unobserve(h); arrivee.unobserve(h);
      var t = Math.max(performance.now(), libre);
      libre = t + ECART;
      file.push({ h: h, t: t, t0: 0, frappe: false });
      abonne.reveiller();
    });
  }, { rootMargin: '0px 0px ' + LIGNE + ' 0px' });

  // où est le texte du titre (ses lettres découpées par js/survol.js, sinon son texte)
  function boite(h) {
    var lettres = h.querySelector('.lettres');
    if (lettres) return lettres.getBoundingClientRect();
    var r = document.createRange();
    r.selectNodeContents(h);
    return r.getBoundingClientRect();
  }

  function demarrer(f, t) {
    var h = f.h;
    f.t0 = t;
    f.corps = parseFloat(getComputedStyle(h).fontSize) || 28;
    // les trois doublures : une copie de ce qui se voit du titre (pas le texte caché des lecteurs d'écran)
    var chauffe = document.createElement('span');
    chauffe.className = 'forge-chauffe';
    chauffe.setAttribute('aria-hidden', 'true');
    for (var c = 1; c <= 3; c++) {
      var couche = document.createElement('span');
      couche.className = 'forge-couche c' + c;
      for (var k = 0; k < h.childNodes.length; k++) {
        var n = h.childNodes[k];
        if (n.nodeType === 1 && n.classList.contains('cache')) continue;
        couche.appendChild(n.cloneNode(true));
      }
      chauffe.appendChild(couche);
    }
    f.chauffe = chauffe;
    // le marteau : posé dans le titre (il le suit s'il bouge encore), sa panne tombe au milieu du haut du texte
    if (!TELEPHONE.matches && !econome) {
      var rh = h.getBoundingClientRect(), rt = boite(h);
      var marteau = document.createElement('i');
      marteau.className = 'forge-marteau';
      marteau.setAttribute('aria-hidden', 'true');
      // (image de 92 × 93 : le bout du manche est en (6, 86) ; tourné de 45°, le plat de la tête est 90 px à droite et 16 px sous lui)
      marteau.style.left = Math.round(rt.left - rh.left + rt.width / 2 - 96) + 'px';
      marteau.style.top = Math.round(rt.top - rh.top + f.corps * 0.2 - 102) + 'px';
      f.marteau = marteau;
    }
    h.classList.add('forge-en-cours');
    h.classList.remove('a-forger');
    h.appendChild(chauffe);
    // (sans style/forge.css les doublures se verraient en double à côté du titre : on arrête tout)
    if (getComputedStyle(chauffe).position !== 'absolute') { h.removeChild(chauffe); f.marteau = null; f.frappe = true; f.t0 = t - DUREE; return; }
    if (f.marteau) h.appendChild(f.marteau);
  }

  function frapper(f) {
    f.frappe = true;
    var jet = window.STONEHIVE_ETINCELLES;
    if (!jet) return;
    var rt = boite(f.h);
    if (rt.bottom < 0 || rt.top > window.innerHeight) return;
    jet.lancer({ x: rt.left + rt.width / 2 + window.scrollX, y: rt.top + f.corps * 0.3 + window.scrollY,
      n: TELEPHONE.matches ? ETINCELLES_TELEPHONE : ETINCELLES, ouverture: 1.45, vitesse: [130, 430], vie: [0.28, 0.62], taille: [2.5, 5] });
  }

  function finir(f) {
    if (f.chauffe && f.chauffe.parentNode) f.chauffe.parentNode.removeChild(f.chauffe);
    if (f.marteau && f.marteau.parentNode) f.marteau.parentNode.removeChild(f.marteau);
    f.h.classList.remove('forge-en-cours');
    f.h._forge = FINI;
  }

  function tour(e) {
    for (var k = file.length - 1; k >= 0; k--) {
      var f = file[k];
      if (!f.t0) { if (e.t >= f.t) demarrer(f, e.t); continue; }
      if (!f.frappe && e.t - f.t0 >= COUP) frapper(f);
      if (e.t - f.t0 >= DUREE + 40) { finir(f); file.splice(k, 1); }
    }
    return file.length > 0;
  }
  abonne = scene.inscrire({ tour: tour });

  // (js/langue.js réécrit le texte au changement de langue : les doublures d'une forge en cours partent avec, c'est sans gravité)
  Array.prototype.forEach.call(titres, function (h) { h._forge = NEUF; approche.observe(h); arrivee.observe(h); });
})();

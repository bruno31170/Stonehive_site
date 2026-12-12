// SITE17 — la chronique à la plume (idée 10 du créateur) : « les lignes de la chronique s'écrivent sous les yeux, l'encre sèche,
// et la dernière (la forteresse est perdue) tache le parchemin ».
// Les textes ne changent pas d'un mot et restent dans la page : dès le parchemin déroulé, toute la chronique est lisible, en
// encre pâle (comme tracée d'avance à la mine) ; la plume du jeu (images/plume.webp) repasse alors chaque ligne à l'encre noire
// et brillante, qui sèche en brun. Toute la chronique en 6 s au plus ; un clic, une touche ou un défilement l'achève d'un coup.
// À la dernière ligne la plume s'arrête, une tache d'encre s'étale (elle reste sur le parchemin), la plume tombe.
// L'encre fraîche est une doublure cachée aux lecteurs d'écran, découverte de gauche à droite par deux translate opposés
// (style/plume.css) ; rien n'est calculé par image. Après : il ne reste que la tache. Économiseur de données : sans l'image de la plume.
// « Moins d'animations » : rien (ni encre pâle, ni tache). Sans ce fichier : la chronique est là. Après js/rouleau.js s'il est là.
(function () {
  'use strict';

  // ── Réglages ──
  var TOUT = 5200;        // (ms) : toutes les lignes (avec la tache et la chute de la plume : moins de 6 s)
  var LIGNE = [240, 640]; // (ms) : une ligne, selon sa longueur
  var SECHE = 1400;       // (ms) : l'encre fraîche sèche (la même durée est écrite dans style/plume.css)
  var LACHER = 80;        // (px) : défiler de plus que cela achève la chronique d'un coup

  var scene = window.STONEHIVE_SCENE;
  var moinsAnimer = window.matchMedia('(prefers-reduced-motion: reduce)');
  var page = document.querySelector('.chronique-page'), liste = page && page.querySelector('ol');
  if (!scene || !scene.arrivee || !liste || !Element.prototype.animate || moinsAnimer.matches) return;
  var econome = !!(navigator.connection && navigator.connection.saveData);
  var lignes = Array.prototype.slice.call(liste.children);
  var etat = 0, minuteries = [], y0 = 0, tache = null; // (etat : 0 on attend, 1 la plume écrit, 2 fini)

  function plus(f, ms) { minuteries.push(setTimeout(f, ms)); }

  // la tache : au bout de la dernière ligne (dessous s'il n'y a pas la place à droite) ; replacée si le texte change de place
  function placerTache() {
    if (!tache) return;
    var dernier = lignes[lignes.length - 1].querySelector('span:not(.chron-date):not(.plume-ligne)');
    if (!dernier) return;
    var zone = document.createRange();
    zone.selectNodeContents(dernier);
    var rects = zone.getClientRects(), r = rects[rects.length - 1], p = page.getBoundingClientRect();
    if (!r) return;
    var x = r.right - p.left + 10, y = r.top - p.top + r.height * 0.5 - 13;
    if (x + 40 > p.width - 14) { x = r.right - p.left - 34; y += r.height * 0.8; }
    tache.style.left = Math.round(x) + 'px'; tache.style.top = Math.round(y) + 'px';
  }
  function tacher(seche) {
    if (tache) return;
    tache = document.createElement('i');
    tache.className = 'plume-tache' + (seche ? ' seche' : '');
    tache.setAttribute('aria-hidden', 'true');
    page.appendChild(tache);
    placerTache();
    window.addEventListener('resize', placerTache);
    new MutationObserver(function () { setTimeout(placerTache, 60); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  }

  function finir() {
    if (etat === 2) return;
    var ecrivait = etat === 1;
    etat = 2;
    minuteries.forEach(clearTimeout);
    ['pointerdown', 'keydown'].forEach(function (e) { document.removeEventListener(e, finir, true); });
    window.removeEventListener('scroll', lacher);
    Array.prototype.forEach.call(page.querySelectorAll('.plume-ligne'), function (l) { l.parentNode.removeChild(l); });
    lignes.forEach(function (li) { li.classList.remove('ecrit'); });
    liste.classList.remove('a-ecrire');
    if (!moinsAnimer.matches) tacher(!ecrivait || !page.querySelector('.plume-tache'));
  }
  function lacher() { if (Math.abs(window.scrollY - y0) > LACHER) finir(); }

  function ecrire(k, durees) {
    if (etat !== 1) return;
    var li = lignes[k], D = durees[k], derniere = k === lignes.length - 1;
    // la doublure d'encre fraîche : une copie de la ligne, découverte de gauche à droite, la plume à son bord
    var ligne = document.createElement('span'), cache = document.createElement('span'), encre = document.createElement('span'), porte = document.createElement('span');
    ligne.className = 'plume-ligne'; ligne.setAttribute('aria-hidden', 'true');
    cache.className = 'plume-cache'; porte.className = 'plume-porte';
    encre.className = 'plume-encre' + (li.classList.contains('chron-an') ? ' chron-an' : '');
    Array.prototype.forEach.call(li.children, function (e) { var c = e.cloneNode(true); c.removeAttribute('data-t'); c.removeAttribute('id'); encre.appendChild(c); });
    var plume = document.createElement('i');
    plume.className = 'plume' + (econome ? ' sans-image' : '');
    porte.appendChild(plume); cache.appendChild(encre); ligne.appendChild(cache); ligne.appendChild(porte);
    ligne.style.setProperty('--d', D + 'ms');
    li.appendChild(ligne);
    plus(function () {
      li.classList.add('ecrit');          // (la vraie ligne, brune, est dessous : l'encre noire s'efface, elle a séché)
      ligne.classList.add('seche');
      if (!derniere) { ligne.removeChild(porte); plus(function () { if (ligne.parentNode) li.removeChild(ligne); }, SECHE + 60); ecrire(k + 1, durees); return; }
      // la dernière ligne : la plume s'arrête, la tache s'étale, la plume tombe
      tacher(false);
      plume.classList.add('arretee');
      plus(function () { plume.classList.add('tombe'); }, 320);
      plus(finir, Math.max(SECHE + 60, 1100));
    }, D);
  }

  function commencer(saute) {
    if (etat) return;
    if (saute || moinsAnimer.matches) { finir(); return; }
    etat = 1; y0 = window.scrollY;
    if (!econome) new Image().src = 'images/plume.webp';
    var longueurs = lignes.map(function (li) { return li.textContent.length; });
    var somme = longueurs.reduce(function (a, b) { return a + b; }, 0) || 1;
    var durees = longueurs.map(function (n) { return Math.max(LIGNE[0], Math.min(LIGNE[1], TOUT * n / somme)); });
    var total = durees.reduce(function (a, b) { return a + b; }, 0);
    if (total > TOUT) durees = durees.map(function (d) { return d * TOUT / total; });
    ['pointerdown', 'keydown'].forEach(function (e) { document.addEventListener(e, finir, true); });
    window.addEventListener('scroll', lacher, { passive: true });
    plus(function () { ecrire(0, durees); }, 150);
  }

  liste.classList.add('a-ecrire');
  if (window.STONEHIVE_ROULEAU) page.addEventListener('stonehive-deroule', function (e) { commencer(e.detail && e.detail.saute); });
  else scene.arrivee(page, { haut: 0.55, presse: 0.25 }, function () { commencer(false); }, function () { commencer(true); });
})();

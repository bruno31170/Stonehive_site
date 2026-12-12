// SITE18 — les nains curieux (idée 19 du créateur) : « dans tout le site, des têtes sortent des bords des cadres pour regarder
// où l'on pointe, puis se cachent ». Les cachettes sont choisies à la main : js/curieux-cachettes.js.
// Quand la souris s'arrête un instant près d'une cachette, un nain du jeu (images/nains.webp, par l'atelier de SITE17 :
// STONEHIVE_CHANTIER) sort les yeux, puis la tête, regarde vers la souris (il se retourne et se penche vers elle), et rentre
// après 3 s ; si la souris vient trop près, au clic ou dès que la page défile : il se cache d'un coup. Deux curieux au plus,
// jamais deux fois de suite la même cachette, un temps de repos entre deux : une trouvaille, pas un essaim.
// Une fois sur huit, une surprise : il lève sa chope (celle du jeu), il tend une pièce (celle du tas d'or), ou ils sont deux.
// Après 20 s sans que le visiteur ne bouge, un curieux sort tout seul, hoche la tête, repart (une fois, jusqu'au prochain geste).
// Jamais devant un texte : avant chaque sortie, la place est vérifiée (ni texte, ni image, ni puits dessous, tout à l'écran).
// Fluidité : rien ne tourne quand la souris ne bouge pas (deux minuteries, aucune boucle) ; les sorties sont jouées par le
// navigateur (element.animate : translate seulement) ; le regard passe par l'horloge commune (js/scene.js), une fois par
// mouvement de souris, et ne pose que « rotate » sur la tête sortie. Après chaque sortie il ne reste rien dans la page.
// Téléphone (écran étroit, pas de souris) : seulement le curieux « tout seul », un à la fois, caché au premier toucher.
// « Moins d'animations », économiseur de données : rien. Sans ce fichier : rien ne manque. Style : style/curieux.css.
(function () {
  'use strict';

  // ── Réglages ──
  var POSE = 600;         // (ms) : la souris doit s'arrêter ce temps-là près d'une cachette
  var PRES = 280;         // (px) : « près » : à moins de tant de la cachette…
  var TROP_PRES = 62;     // (px) : … mais pas à moins de tant : là, il se cache d'un coup
  var RESTE = 3000;       // (ms) : il regarde ce temps-là, puis rentre
  var SORTIE = 640;       // (ms) : les yeux, un temps, puis la tête
  var RENTREE = 300;      // (ms) : il rentre tranquillement
  var VITE = 110;         // (ms) : il se cache d'un coup
  var REPOS = 2500;       // (ms) : après une rentrée, personne ne sort pendant ce temps
  var REPOS_CACHETTE = 20000; // (ms) : la même cachette ne resert pas avant
  var SURPRISE = 8;       // une sortie sur tant est une surprise
  var SEUL = 20000;       // (ms) : sans un geste du visiteur, un curieux sort tout seul
  var SEUL_RESTE = 2300;  // (ms) : celui-là reste moins longtemps

  var scene = window.STONEHIVE_SCENE, ch = window.STONEHIVE_CHANTIER, liste = window.STONEHIVE_CACHETTES;
  var moinsAnimer = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!scene || !ch || !liste || !Element.prototype.animate || moinsAnimer.matches) return;
  if (navigator.connection && navigator.connection.saveData) return;
  var sansSouris = ch.TELEPHONE; // (écran étroit : pas de curieux à la souris ; une tablette, elle, en voit un sortir près d'où elle touche)

  var cachettes = [];
  liste.forEach(function (c) {
    var el = document.querySelectorAll(c.sur)[c.no || 0];
    if (el) cachettes.push({ c: c, el: el, libre: 0 });
  });
  if (!cachettes.length) return;

  var dehors = [];                 // (les curieux sortis)
  var mx = -1, my = -1;            // (la souris, dans l'écran)
  var derniere = null;             // (la dernière cachette servie)
  var pasAvant = 0;                // (personne ne sort avant cette heure)
  var poseT = 0, seulT = 0, geste = performance.now(), seulFait = false;
  var textes = null;

  // ── La place : le rectangle d'où il sort (dans l'écran), ou rien ──
  function place(k) {
    var c = k.c, r = k.el.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    var C = ch.taille(), d = c.dedansPart ? r.height * c.dedansPart : (c.dedans || 0);
    if (c.bord === 'haut') {
      var H = Math.round(C * 0.56);
      return { x: Math.round(r.left + r.width * c.ou - C / 2), y: Math.round(r.top + d - H), l: C, h: H, C: C };
    }
    var L = Math.round(C * 0.64), Hc = Math.round(C * 1.12), y = Math.round(r.top + r.height * c.ou - Hc);
    return { x: Math.round(c.bord === 'droite' ? r.right - d : r.left + d - L), y: y, l: L, h: Hc, C: C };
  }
  function touche(p, r, m) { return r.width > 0 && r.height > 0 && r.left < p.x + p.l + m && r.right > p.x - m && r.top < p.y + p.h + m && r.bottom > p.y - m; }
  // libre : tout à l'écran, le cadre arrivé et bien visible, et rien à lire ni à regarder dessous
  function libre(k, p) {
    if (p.x < 8 || p.y < 8 || p.x + p.l > window.innerWidth - 8 || p.y + p.h > window.innerHeight - 8) return false;
    var el = k.el;
    if (el.closest('.a-porter, .porte-en-cours, .a-hisser, .hisse-en-cours, .a-derouler, .deroule-en-cours') ||
      el.querySelector('.a-hisser, .hisse-en-cours, .a-derouler, .deroule-en-cours')) return false;
    for (var x = el, o = 1; x && x.nodeType === 1; x = x.parentNode) { o *= +getComputedStyle(x).opacity; if (o < 0.98) return false; }
    if (!textes) textes = Array.prototype.slice.call(document.querySelectorAll(
      '[data-t], figcaption, .jauge-cran, .puits, .compteur, .outils-haut, main img, main video, canvas.nains, .steam, .zone-nom, .voies'))
      .filter(function (e) { return !e.closest('dialog'); });
    for (var i = 0; i < textes.length; i++) {
      var e = textes[i];
      if (el.contains(e)) continue;
      if (touche(p, e.getBoundingClientRect(), 5)) return false;
    }
    // (et les attirails du chantier de SITE17 : une poulie, des porteurs)
    var att = document.querySelectorAll('.ch-calque > *, .ch-porteurs .ch-nain, .rouleau-tube, .cu-trou');
    for (i = 0; i < att.length; i++) if (touche(p, att[i].getBoundingClientRect(), 5)) return false;
    return true;
  }

  // ── Une tête : la découpe (le bord la coupe), ce qui glisse, ce qui se penche, le nain ──
  function tete(k, p, decale) {
    var c = k.c, C = p.C, haut = c.bord === 'haut', s = c.bord === 'gauche' ? -1 : 1;
    var trou = ch.creer('div', 'cu-trou' + (c.fixe ? ' fixe' : '') + (c.derriere ? ' derriere' : ''));
    var sort = ch.creer('i', 'cu-sort'), regard = ch.creer('i', 'cu-regard'), n = ch.nain(ch.dessin(), 0, 0);
    trou.style.cssText = 'width:' + p.l + 'px;height:' + p.h + 'px;--c:' + C + 'px';
    var x = p.x + (decale ? decale.x : 0), y = p.y + (decale ? decale.y : 0);
    if (c.derriere) {
      // derrière le dessin : posé juste avant lui dans la page (il est peint avant, donc dessous), placé par la mesure
      trou.style.left = '0px'; trou.style.top = '0px';
      k.el.parentNode.insertBefore(trou, k.el);
      var r0 = trou.getBoundingClientRect();
      trou.style.left = Math.round(x - r0.left) + 'px'; trou.style.top = Math.round(y - r0.top) + 'px';
    } else {
      trou.style.left = (x + (c.fixe ? 0 : window.scrollX)) + 'px'; trou.style.top = (y + (c.fixe ? 0 : window.scrollY)) + 'px';
      document.body.appendChild(trou);
    }
    // caché → les yeux → la tête (un petit élan au bout)
    var pas;
    if (haut) {
      sort.style.left = '0px'; sort.style.top = '0px';
      pas = [p.h + 2, p.h * 0.52, -3, 0].map(function (v) { return '0px ' + Math.round(v) + 'px'; });
    } else {
      // de côté : ses pieds restent derrière le bord, il se penche dehors
      sort.style.left = Math.round(s > 0 ? -C * 0.62 : p.l - C * 0.38) + 'px'; sort.style.top = (p.h - C) + 'px';
      pas = [-C * 0.8, -C * 0.36, C * 0.04, 0].map(function (v) { return Math.round(s * v) + 'px 0px'; });
    }
    regard.appendChild(n); sort.appendChild(regard); trou.appendChild(sort);
    var t = { trou: trou, sort: sort, regard: regard, nain: n, pas: pas, base: haut ? 0 : 30 * s, cote: haut ? 0 : s,
      cx: x + (haut ? p.l / 2 : (s > 0 ? p.l * 0.42 : p.l * 0.58)), cy: y + (haut ? p.h * 0.45 : p.h * 0.3) };
    regard.style.rotate = t.base + 'deg';
    return t;
  }
  function monter(t, retard) {
    ch.animer(t.sort, [{ translate: t.pas[0], easing: 'ease-out' }, { translate: t.pas[1], offset: 0.24 },
      { translate: t.pas[1], offset: 0.56, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' }, { translate: t.pas[2], offset: 0.86 }, { translate: t.pas[3] }],
      { duration: SORTIE, delay: retard || 0 });
  }
  // tourner une tête vers un point de l'écran : il se retourne (les dessins regardent à droite) et se penche vers lui
  function tourner(t, x, y) {
    var dx = x - t.cx, dy = y - t.cy, g = dx < 0;
    var penche = t.cote ? Math.max(-9, Math.min(9, dy / 16)) * t.cote : Math.max(-11, Math.min(11, dx / 14));
    if (g !== t.g) { t.g = g; t.nain.classList.toggle('gauche', g); t.regard.classList.toggle('gauche', g); }
    t.regard.style.rotate = (t.base + penche).toFixed(1) + 'deg';
  }

  // ── Les surprises ──
  function objet(t, classe) {
    var o = ch.creer('i', classe);
    t.regard.appendChild(o);
    return o;
  }
  function chope(t) {
    var o = objet(t, 'cu-chope');
    ch.animer(o, [{ translate: '0px 70%', rotate: '0deg', easing: 'ease-out' }, { translate: '0px 0px', rotate: '0deg', offset: 0.22 },
      { translate: '0px -14%', rotate: '-16deg', offset: 0.38 }, { translate: '0px 0px', rotate: '0deg', offset: 0.54 },
      { translate: '0px -14%', rotate: '-16deg', offset: 0.7 }, { translate: '0px 0px', rotate: '0deg', offset: 0.86 }, { translate: '0px 0px', rotate: '0deg' }],
      { duration: 1700, delay: SORTIE });
  }
  function piece(t) {
    var o = objet(t, 'cu-piece');
    ch.animer(o, [{ translate: '0px 90%', scale: '1 1', easing: 'ease-out' }, { translate: '0px 0px', scale: '1 1', offset: 0.25 },
      { translate: '0px 0px', scale: '0.15 1', offset: 0.45 }, { translate: '0px 0px', scale: '1 1', offset: 0.65 },
      { translate: '0px 0px', scale: '0.15 1', offset: 0.85 }, { translate: '0px 0px', scale: '1 1' }], { duration: 1500, delay: SORTIE });
  }

  // ── Sortir, rentrer ──
  function sortir(k, seul, quoi) {
    var p = place(k);
    if (!p || !libre(k, p)) return false;
    var haut = k.c.bord === 'haut', q = { k: k, tetes: [], fin: 0, part: false };
    if (!quoi && !seul && Math.floor(Math.random() * SURPRISE) === 0) quoi = ['chope', 'piece', 'deux'][Math.floor(Math.random() * 3)];
    if (quoi && !haut) quoi = 'deux'; // (penché de côté, il n'a pas les mains libres)
    if (quoi === 'deux' && (dehors.length || k.c.derriere)) quoi = '';
    var d = null;
    if (quoi === 'deux') {
      // un deuxième : à côté et un peu plus bas (bord du haut), ou au-dessus (de côté) ; seulement s'il a la place lui aussi
      d = haut ? { x: (k.c.ou > 0.5 ? -1 : 1) * Math.round(p.C * 0.74), y: 0 } : { x: 0, y: -Math.round(p.C * 0.6) };
      if (!libre(k, { x: p.x + d.x, y: p.y + d.y, l: p.l, h: p.h, C: p.C })) d = null;
    }
    q.tetes.push(tete(k, p));
    if (d) {
      var t2 = tete(k, p, d);
      if (haut) t2.pas = t2.pas.map(function (v, i) { return i < 2 ? v : '0px ' + (i === 2 ? 4 : 7) + 'px'; });
      q.tetes.push(t2);
    }
    q.tetes.forEach(function (t, i) { monter(t, i * 320); if (mx >= 0 && !seul) tourner(t, mx, my); });
    if (quoi === 'chope') chope(q.tetes[0]);
    if (quoi === 'piece') piece(q.tetes[0]);
    if (seul) {
      // tout seul : il regarde l'écran et hoche la tête deux fois
      var t = q.tetes[0];
      ch.animer(t.regard, [{ rotate: t.base + 'deg' }, { rotate: (t.base - 7) + 'deg' }, { rotate: (t.base + 6) + 'deg' }, { rotate: (t.base - 4) + 'deg' }, { rotate: t.base + 'deg' }],
        { duration: 900, delay: SORTIE + 250, fill: 'none', easing: 'ease-in-out' });
    }
    q.fin = setTimeout(function () { rentrer(q, false); }, SORTIE + (seul ? SEUL_RESTE : RESTE) + (q.tetes.length - 1) * 320);
    dehors.push(q);
    derniere = k; k.libre = performance.now() + REPOS_CACHETTE;
    return true;
  }
  function oter(q) {
    q.tetes.forEach(function (t) { if (t.trou.parentNode) t.trou.parentNode.removeChild(t.trou); });
    var i = dehors.indexOf(q);
    if (i >= 0) dehors.splice(i, 1);
  }
  function rentrer(q, vite) {
    if (q.part) return;
    q.part = true; clearTimeout(q.fin);
    pasAvant = performance.now() + REPOS;
    q.tetes.forEach(function (t, i) {
      var a = t.sort.animate([{ translate: getComputedStyle(t.sort).translate }, { translate: t.pas[0] }],
        { duration: vite ? VITE : RENTREE, easing: 'ease-in', fill: 'both', delay: vite ? 0 : (q.tetes.length - 1 - i) * 140 });
      if (i === 0) a.onfinish = function () { oter(q); };
    });
  }
  function cacherTout(vite) { dehors.slice().forEach(function (q) { rentrer(q, vite); }); }

  // ── La souris s'est arrêtée : y a-t-il une cachette tout près ? ──
  function calme() {
    return !document.hidden && !moinsAnimer.matches && Math.abs(scene.etat.v) < 40 && !document.querySelector('dialog[open]');
  }
  function posee() {
    poseT = 0;
    var t = performance.now();
    if (mx < 0 || dehors.length >= 2 || t < pasAvant || !calme() || sansSouris.matches) return;
    var mieux = null, dMieux = PRES;
    cachettes.forEach(function (k) {
      if (k === derniere || t < k.libre) return;
      var p = place(k);
      if (!p) return;
      var d = Math.hypot(mx - (p.x + p.l / 2), my - (p.y + p.h / 2));
      if (d < dMieux && d > TROP_PRES + 30) { dMieux = d; mieux = k; }
    });
    if (mieux) sortir(mieux, false);
  }

  // ── Personne ne bouge : un curieux sort tout seul ──
  function veille() {
    seulT = 0;
    var reste = SEUL - (performance.now() - geste);
    if (reste > 60) { seulT = setTimeout(veille, reste); return; }
    if (seulFait || dehors.length || !calme()) return; // (réarmé au prochain geste)
    seulFait = true;
    var bord = sansSouris.matches, pris = cachettes.filter(function (k) {
      if (bord && (k.c.bord !== 'haut' || k.c.fixe)) return false;
      var p = place(k); return p && libre(k, p);
    });
    if (pris.length) sortir(pris[Math.floor(Math.random() * pris.length)], true);
  }
  function bouge() {
    geste = performance.now(); seulFait = false;
    if (!seulT) seulT = setTimeout(veille, SEUL);
  }

  // le regard : une fois par mouvement de souris, par l'horloge commune (elle se rendort aussitôt)
  var abonne = scene.inscrire({ tour: function () {
    for (var i = 0; i < dehors.length; i++) {
      var q = dehors[i];
      if (q.part) continue;
      for (var j = 0; j < q.tetes.length; j++) {
        var t = q.tetes[j];
        if (Math.hypot(mx - t.cx, my - t.cy) < TROP_PRES) { rentrer(q, true); break; }
        tourner(t, mx, my);
      }
    }
    return false;
  } });

  window.addEventListener('mousemove', function (e) {
    mx = e.clientX; my = e.clientY;
    bouge();
    if (dehors.length) abonne.reveiller();
    clearTimeout(poseT); poseT = setTimeout(posee, POSE);
  }, { passive: true });
  window.addEventListener('scroll', function () {
    bouge();
    if (dehors.length) cacherTout(true);
    // (la page a glissé sous la souris : elle doit se poser à nouveau)
    if (poseT) { clearTimeout(poseT); poseT = setTimeout(posee, POSE); }
  }, { passive: true });
  ['mousedown', 'touchstart', 'keydown'].forEach(function (nom) {
    window.addEventListener(nom, function () { bouge(); if (dehors.length) cacherTout(true); }, { passive: true });
  });
  window.addEventListener('resize', function () { dehors.slice().forEach(oter); });
  document.addEventListener('mouseleave', function () { mx = my = -1; clearTimeout(poseT); poseT = 0; });
  bouge();

  // (pour les outils de mesure : faire sortir la cachette n° i, avec ou sans surprise ; combien sont dehors)
  window.STONEHIVE_CURIEUX = { sortir: function (i, quoi, seul) { return !!cachettes[i] && sortir(cachettes[i], !!seul, quoi); },
    dehors: function () { return dehors.length; }, nombre: cachettes.length };
})();

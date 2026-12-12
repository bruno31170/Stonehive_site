// SITE11 — ce que la feuille style/survol.css ne peut pas faire seule :
// 1. découper les titres en lettres, pour qu'elles se soulèvent l'une après l'autre au survol (le texte entier reste dans la
//    page, caché à l'œil, pour les lecteurs d'écran ; les lettres découpées leur sont cachées) ;
// 2. les pièces qui roulent hors du tas d'or quand on le survole ou le touche ;
// 3. les éclats de pierre du coup de pioche, là où l'on clique.
// Rien d'indispensable : sans ce fichier la page se lit. Rien ne se lance si le visiteur demande moins d'animations.
(function () {
  'use strict';
  var moinsAnimer = window.matchMedia('(prefers-reduced-motion: reduce)');

  // ── 1. les lettres des titres ──
  var TITRES = '.enseigne, .point-texte h3, .atouts h3, .chronique h3, .resume p:first-child, .fin-compte b, .pied .titre-jeu';
  function decouper(el) {
    var texte = el.textContent;
    if (!texte || el.querySelector('.lettres')) return;
    var entier = document.createElement('span');
    entier.className = 'cache';
    entier.textContent = texte;
    var lettres = document.createElement('span');
    lettres.className = 'lettres';
    lettres.setAttribute('aria-hidden', 'true');
    var i = 0;
    // (on ne coupe qu'aux espaces ordinaires : « 10 000 » ou « mot : » restent d'un bloc)
    texte.split(' ').forEach(function (mot, k) {
      if (k) lettres.appendChild(document.createTextNode(' '));
      var bloc = document.createElement('span');
      bloc.className = 'mot';
      Array.from(mot).forEach(function (c) {
        var l = document.createElement('span');
        l.className = 'l';
        l.style.setProperty('--i', i++);
        l.textContent = c;
        bloc.appendChild(l);
      });
      lettres.appendChild(bloc);
    });
    el.textContent = '';
    el.appendChild(entier);
    el.appendChild(lettres);
  }
  if (!moinsAnimer.matches && Array.from && 'MutationObserver' in window) {
    var titres = document.querySelectorAll(TITRES);
    // (js/langue.js réécrit le texte à chaque changement de langue : on redécoupe aussitôt)
    var guet = new MutationObserver(function (changes) {
      changes.forEach(function (c) { decouper(c.target); });
    });
    Array.prototype.forEach.call(titres, function (el) { decouper(el); guet.observe(el, { childList: true }); });
  }

  // ── 2. les pièces du trésor ──
  var tas = document.querySelector('.tas');
  var dernier = 0;
  function pieces() {
    var t = Date.now();
    if (moinsAnimer.matches || t - dernier < 600) return;
    dernier = t;
    var salle = tas.parentNode;
    if (salle.classList.contains('or-vivant')) return; // (SITE19 : les vraies pièces de js/or.js les remplacent)
    for (var k = 0; k < 7; k++) {
      var p = document.createElement('i');
      p.className = 'piece';
      var cote = k % 2 ? 1 : -1;
      p.style.left = (tas.offsetLeft + tas.offsetWidth * (0.5 + cote * (0.08 + Math.random() * 0.2))) + 'px';
      p.style.top = (tas.offsetTop + tas.offsetHeight * (0.6 + Math.random() * 0.12)) + 'px';
      p.style.setProperty('--dx', cote * (90 + Math.random() * 190) + 'px');
      p.style.setProperty('--tours', cote * (360 + Math.random() * 540) + 'deg');
      p.style.setProperty('--t', (0.9 + Math.random() * 0.6) + 's');
      p.style.animationDelay = (k * 45) + 'ms';
      p.addEventListener('animationend', function () { this.remove(); });
      salle.appendChild(p);
    }
  }
  if (tas) {
    tas.addEventListener('pointerenter', pieces);
    tas.addEventListener('pointerdown', pieces);
  }

  // ── 3. le coup de pioche ──
  var COULEURS = ['#ffd27a', '#ff9a3a', '#fff0c0', '#a8977e', '#8a8f97'];
  document.addEventListener('pointerdown', function (e) {
    if (moinsAnimer.matches || e.button > 0) return;
    for (var k = 0; k < 7; k++) {
      var c = document.createElement('i');
      c.className = 'eclat';
      var angle = Math.random() * 6.2832, loin = 22 + Math.random() * 34;
      c.style.left = e.clientX + 'px';
      c.style.top = e.clientY + 'px';
      c.style.setProperty('--dx', Math.cos(angle) * loin + 'px');
      c.style.setProperty('--dy', (Math.sin(angle) * loin - 10) + 'px');
      c.style.setProperty('--c', COULEURS[k % COULEURS.length]);
      c.addEventListener('animationend', function () { this.remove(); });
      document.body.appendChild(c);
    }
  }, { passive: true });
})();

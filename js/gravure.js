// SITE16 — le texte gravé (idée 9 du créateur) : « les lettres se creusent dans la pierre une à une, avec la poussière qui tombe
// dessous ». Pour les phrases courtes seulement : les deux accroches du sommet, la première ligne du résumé, « 10 000 nains » et
// l'accroche du fond. Jamais un paragraphe. La phrase entière est gravée en 1,2 s au plus, quelle que soit sa longueur.
// Les lettres sont découpées comme celles de js/survol.js (le texte entier reste dans la page, caché à l'œil, pour les lecteurs
// d'écran ; les lettres découpées leur sont cachées). On n'anime que opacity et transform (style/gravure.css) ; la poussière est
// dessinée par js/etincelles.js. Une seule fois par phrase ; arrivée hors de l'écran ou en défilant vite : sautée, la phrase est là.
// Après la gravure : plus de classe, plus d'horloge. Téléphone : pas de poussière. « Moins d'animations » : rien.
// Sans ce fichier : les phrases sont là, entières. Sans js/scene.js non plus.
(function () {
  'use strict';

  // ── Réglages ──
  var PHRASE = 1100;      // (ms) : la phrase entière, au plus (1,2 s avec le rangement)
  var LETTRE = 190;       // (ms) : le temps qu'une lettre met à se creuser (le même est écrit dans style/gravure.css)
  var PAS = 90;           // (ms) : d'une lettre à la suivante, au plus (« 10 000 nains » prend son temps ; une longue phrase va plus vite)
  var VITE = 1000;        // (px/s) : au-delà de cette vitesse de défilement, la gravure attend que le visiteur se pose
  var CALME = 250;        // (px/s) : en dessous, il s'est posé
  var LIGNE = '-14%';     // la phrase est « arrivée » quand elle passe cette ligne, comptée depuis le bas de l'écran
  var GRAIN = 20;         // (ms) : un grain de poussière toutes les 20 ms sous la lettre en cours
  var POUSSIERE = ['#efe4cc', '#cdbfa8', '#a8977e', '#8a8f97', '#6f675c'];
  var TELEPHONE = window.matchMedia('(max-width: 820px)');
  // chaque phrase : son bloc (c'est lui qu'on guette), et les morceaux de texte gravés à la suite
  var PHRASES = [
    { bloc: '.accroche', morceaux: '.accroche > span' },
    { bloc: '.resume p:first-child', morceaux: '.resume p:first-child' },
    { bloc: '.fin-compte', morceaux: '.fin-compte > b, .fin-compte > span', haut: 0.55 },
    { bloc: '.fin-accroche', morceaux: '.fin-accroche' }
  ];

  var scene = window.STONEHIVE_SCENE;
  var moinsAnimer = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!scene || !('IntersectionObserver' in window) || !('MutationObserver' in window) || !Array.from || moinsAnimer.matches) return;

  // découper un morceau en lettres, comme js/survol.js (qui a déjà découpé certains : on ne refait rien)
  function decouper(el) {
    var texte = el.textContent;
    if (!texte || el.querySelector('.lettres')) return;
    var entier = document.createElement('span');
    entier.className = 'cache';
    entier.textContent = texte;
    var lettres = document.createElement('span');
    lettres.className = 'lettres';
    lettres.setAttribute('aria-hidden', 'true');
    texte.split(' ').forEach(function (mot, k) {
      if (k) lettres.appendChild(document.createTextNode(' '));
      var bloc = document.createElement('span');
      bloc.className = 'mot';
      Array.from(mot).forEach(function (c) {
        var l = document.createElement('span');
        l.className = 'l';
        l.textContent = c;
        bloc.appendChild(l);
      });
      lettres.appendChild(bloc);
    });
    el.textContent = '';
    el.appendChild(entier);
    el.appendChild(lettres);
  }
  // (js/langue.js réécrit le texte à chaque changement de langue : on redécoupe aussitôt)
  var redecoupe = new MutationObserver(function (changes) { changes.forEach(function (c) { decouper(c.target); }); });

  var enCours = [], abonne = null;

  function finir(p) {
    p.fini = true;
    guet.unobserve(p.bloc);
    p.bloc.classList.remove('a-graver');
    p.bloc.classList.remove('grave-en-cours');
  }

  function graver(p) {
    if (p.fini || p.parti) return;
    var r = p.bloc.getBoundingClientRect();
    if (r.bottom < 0 || r.top > window.innerHeight || moinsAnimer.matches) { finir(p); return; } // (le visiteur est déjà parti)
    p.parti = true;
    guet.unobserve(p.bloc);
    var lettres = [];
    p.morceaux.forEach(function (m) {
      var corps = parseFloat(getComputedStyle(m).fontSize) || 20;
      Array.prototype.forEach.call(m.querySelectorAll('.l'), function (l) { lettres.push({ el: l, corps: corps }); });
    });
    var n = lettres.length;
    if (!n) { finir(p); return; }
    p.pas = Math.min(PAS, (PHRASE - LETTRE) / n);
    p.duree = (n - 1) * p.pas + LETTRE;
    p.poussiere = !TELEPHONE.matches && !!window.STONEHIVE_ETINCELLES;
    // où tombera la poussière : sous chaque lettre, compté depuis le coin du bloc (il peut encore glisser pendant la gravure)
    p.points = [];
    lettres.forEach(function (o, k) {
      o.el.style.setProperty('--g', Math.round(k * p.pas) + 'ms');
      if (p.poussiere) { var b = o.el.getBoundingClientRect(); p.points.push({ x: b.left - r.left, l: b.width, y: b.bottom - r.top - o.corps * 0.2 }); }
    });
    if (p.poussiere) window.STONEHIVE_ETINCELLES.couvrir(r.left + window.scrollX - 30, r.top + window.scrollY - 20, r.right + window.scrollX + 30, r.bottom + window.scrollY + 110);
    p.t0 = 0; p.grain = 0;
    p.bloc.classList.add('grave-en-cours');
    p.bloc.classList.remove('a-graver');
    enCours.push(p);
    abonne.reveiller();
  }

  function tour(e) {
    for (var k = enCours.length - 1; k >= 0; k--) {
      var p = enCours[k];
      if (!p.t0) p.t0 = e.t;
      var t = e.t - p.t0;
      if (t >= p.duree + 60) { finir(p); enCours.splice(k, 1); continue; }
      if (!p.poussiere || t < p.grain) continue;
      p.grain = t + GRAIN;
      var pt = p.points[Math.min(p.points.length - 1, Math.floor(t / p.pas))];
      if (!pt) continue;
      var r = p.bloc.getBoundingClientRect();
      window.STONEHIVE_ETINCELLES.lancer({ x: r.left + window.scrollX + pt.x + Math.random() * pt.l, y: r.top + window.scrollY + pt.y,
        n: 1, portee: 0, angle: Math.PI / 2, ouverture: 0.55, vitesse: [12, 70], pesanteur: 520, vie: [0.35, 0.7], taille: [2, 4], couleurs: POUSSIERE });
    }
    return enCours.length > 0;
  }
  abonne = scene.inscrire({ tour: tour });

  // la page file (molette, clic sur un palier), ou la phrase est très grande : on attend que le visiteur se pose et qu'elle soit
  // montée assez haut (« haut », en part de l'écran) pour être vue, puis on grave. Sortie par le haut : c'est fini ; par le bas : on reguettera.
  function patienter(p) {
    p.attend = true;
    var essai = setInterval(function () {
      var r = p.bloc.getBoundingClientRect(), h = window.innerHeight;
      if (r.bottom < 0) { clearInterval(essai); p.attend = false; finir(p); return; }
      if (r.top > h) { clearInterval(essai); p.attend = false; return; }
      if (Math.abs(scene.etat.v) > CALME || (p.haut && r.top > h * p.haut && r.bottom > h)) return;
      clearInterval(essai); p.attend = false; graver(p);
    }, 120);
  }

  // la phrase arrive. Tout en haut de la page, on attend que la porte soit ouverte et la fenêtre « site en construction » fermée.
  var guet = new IntersectionObserver(function (vues) {
    vues.forEach(function (vue) {
      var p = vue.target._gravure;
      if (!p || p.fini || p.parti || p.attend) return;
      if (!vue.isIntersecting) { if (vue.boundingClientRect.bottom < 0) finir(p); return; }
      if (Math.abs(scene.etat.v) > VITE || p.haut) { patienter(p); return; }
      var fenetre = document.querySelector('dialog.chantier[open]');
      if (fenetre) { p.attend = true; fenetre.addEventListener('close', function () { setTimeout(function () { p.attend = false; graver(p); }, 260); }, { once: true }); return; }
      if (document.documentElement.classList.contains('porte-fermee')) { p.attend = true; setTimeout(function () { p.attend = false; graver(p); }, 700); return; }
      graver(p);
    });
  }, { rootMargin: '0px 0px ' + LIGNE + ' 0px' });

  PHRASES.forEach(function (def) {
    var bloc = document.querySelector(def.bloc);
    if (!bloc) return;
    var p = { bloc: bloc, haut: def.haut || 0, morceaux: Array.prototype.slice.call(document.querySelectorAll(def.morceaux)) };
    p.morceaux.forEach(function (m) { decouper(m); redecoupe.observe(m, { childList: true }); });
    bloc._gravure = p;
    bloc.classList.add('a-graver');
    guet.observe(bloc);
  });
})();

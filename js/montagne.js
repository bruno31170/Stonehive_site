// SITE07 — la montagne de l'entrée répond : chaque salle de l'illustration (js/zones.js) s'éclaire au survol, au doigt ou au
// clavier, son nom apparaît, et un clic descend à l'étage de la page qui lui correspond.
// Sans survol, rien ne se voit : l'entrée est celle de SITE05. Sans ce fichier, la page se lit pareil.
//   souris : survol = la salle s'éclaire, clic = on descend ;
//   doigt  : un premier toucher éclaire et nomme la salle, un second descend ; toucher ailleurs éteint ;
//   clavier : Tab passe de salle en salle, Entrée descend.
(function () {
  'use strict';
  var ZONES = window.STONEHIVE_ZONES;
  var TEXTES = window.STONEHIVE_TEXTES || {};
  var sommet = document.querySelector('.sommet');
  var couche = document.querySelector('.sommet-zones');
  if (!ZONES || !sommet || !couche) return;
  var SVG = 'http://www.w3.org/2000/svg';

  function texte(cle) {
    var t = TEXTES[document.documentElement.lang] || TEXTES.fr || {};
    return t[cle] || '';
  }
  function versTexte(z) { return (z.etage < 5 ? '−' + z.etage + ' · ' : '') + texte('etage_' + z.etage); }

  var svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('preserveAspectRatio', 'none');
  couche.appendChild(svg);

  // l'étiquette : le nom de la salle et l'étage où l'on descend (décor : chaque zone porte déjà ce texte pour les lecteurs d'écran)
  var etiquette = document.createElement('p');
  etiquette.className = 'zone-nom';
  etiquette.setAttribute('aria-hidden', 'true');
  var nom = document.createElement('b');
  var vers = document.createElement('span');
  etiquette.appendChild(nom);
  etiquette.appendChild(vers);
  sommet.appendChild(etiquette);

  var liens = ZONES.map(function (z) {
    var a = document.createElementNS(SVG, 'a');
    a.setAttribute('href', '#' + z.vers);
    a.setAttribute('class', 'zone');
    z.formes.forEach(function (forme) {
      var p = document.createElementNS(SVG, 'polygon');
      p.setAttribute('points', forme.map(function (pt) { return pt[0] + ',' + pt[1]; }).join(' '));
      p.setAttribute('vector-effect', 'non-scaling-stroke');
      a.appendChild(p);
    });
    svg.appendChild(a);
    return a;
  });
  function nommer() {
    liens.forEach(function (a, k) {
      var z = ZONES[k];
      a.setAttribute('aria-label', texte('zone_aria').replace('{salle}', texte(z.nom)).replace('{etage}', texte('etage_' + z.etage)));
    });
    if (choisie >= 0) montrer(choisie);
  }

  var choisie = -1;   // la salle éclairée (−1 : aucune)
  var auDoigt = false; // le dernier appui venait d'un doigt
  var avantAppui = -1; // la salle éclairée juste avant cet appui (le toucher donne aussi le focus, qui éclaire avant le clic)
  function montrer(k) {
    choisie = k;
    liens.forEach(function (a, n) { a.classList.toggle('eclairee', n === k); });
    nom.textContent = texte(ZONES[k].nom);
    vers.textContent = '↓ ' + versTexte(ZONES[k]);
    etiquette.classList.add('visible');
    // au-dessus de la salle, sans sortir de l'écran ; en dessous s'il n'y a pas la place
    var r = liens[k].getBoundingClientRect();
    var s = sommet.getBoundingClientRect();
    var demi = etiquette.offsetWidth / 2 + 8;
    var x = Math.min(Math.max(r.left + r.width / 2 - s.left, demi), s.width - demi);
    var dessus = r.top - s.top - 10;
    var bas = dessus - etiquette.offsetHeight < 4;
    etiquette.classList.toggle('dessous', bas);
    etiquette.style.left = x + 'px';
    etiquette.style.top = (bas ? r.bottom - s.top + 10 : dessus) + 'px';
  }
  function eteindre() {
    choisie = -1;
    liens.forEach(function (a) { a.classList.remove('eclairee'); });
    etiquette.classList.remove('visible');
  }

  liens.forEach(function (a, k) {
    a.addEventListener('pointerdown', function (e) { auDoigt = e.pointerType === 'touch'; avantAppui = choisie; });
    a.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch') montrer(k); });
    a.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'touch' && document.activeElement !== a) eteindre(); });
    a.addEventListener('focus', function () { montrer(k); });
    a.addEventListener('blur', function () { if (choisie === k && !auDoigt) eteindre(); });
    a.addEventListener('click', function (e) {
      if (auDoigt && avantAppui !== k) { e.preventDefault(); montrer(k); return; } // (premier toucher : on montre seulement)
      eteindre();
      a.blur();
    });
  });
  // toucher ou cliquer ailleurs éteint la salle
  document.addEventListener('pointerdown', function (e) {
    if (choisie >= 0 && !(e.target.closest && e.target.closest('.zone'))) { auDoigt = false; eteindre(); }
  });
  document.addEventListener('keydown', function () { auDoigt = false; });
  window.addEventListener('resize', function () { if (choisie >= 0) montrer(choisie); });
  // (le choix de la langue change les noms)
  new MutationObserver(nommer).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  nommer();
})();

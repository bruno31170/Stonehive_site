// SITE10 — les strates : les motifs de roche ne sont demandés qu'en approchant de leur étage (.roche-ici), et la jauge
// dit le nom de la roche qu'on traverse (celle qui est au milieu de l'écran). Sans ce fichier, style/strates.css charge tout.
(function () {
  'use strict';
  // (la classe js-strates est posée dès l'en-tête de index.html : ici ce serait trop tard, les motifs seraient déjà demandés)
  if (!('IntersectionObserver' in window)) return;
  var guet = new IntersectionObserver(function (vues) {
    vues.forEach(function (v) { if (v.isIntersecting) { v.target.classList.add('roche-ici'); guet.unobserve(v.target); } });
  }, { rootMargin: '1000px 0px' });
  document.querySelectorAll('main .etage, .galerie[data-roche]').forEach(function (el) { guet.observe(el); });

  var nom = document.getElementById('roche-nom');
  var couches = Array.prototype.slice.call(document.querySelectorAll('.galerie[data-roche], .roches, .strate, .magma.mer'));
  if (!nom || !couches.length) return;
  var avant = null;
  function dire() {
    var milieu = window.innerHeight / 2, cle = '';
    // (dans l'ordre de la page : la dernière couche qui contient le milieu de l'écran est celle du dessus de la pile)
    for (var k = 0; k < couches.length; k++) {
      var r = couches[k].getBoundingClientRect();
      var c = couches[k].classList;
      // (la mer de magma est tout en bas de la page : on la nomme dès qu'elle occupe le bas de l'écran)
      if (c.contains('magma')) { if (r.top + 40 <= window.innerHeight * 0.9) cle = 'magma'; continue; }
      if (r.top + (c.contains('strate') ? 40 : 0) <= milieu && r.bottom > milieu) cle = couches[k].getAttribute('data-roche');
    }
    if (cle === avant) return;
    avant = cle;
    if (!cle) { nom.removeAttribute('data-t'); nom.removeAttribute('data-roche'); nom.textContent = ''; return; }
    var textes = (window.STONEHIVE_TEXTES || {})[document.documentElement.lang] || {};
    nom.setAttribute('data-t', 'roche_' + cle); // (js/langue.js le retraduit au changement de langue)
    nom.setAttribute('data-roche', cle);
    nom.textContent = textes['roche_' + cle] || '';
  }
  dire();
  // (SITE14 : appelée par l'horloge commune à chaque image où la page a défilé ; une information : même avec « moins d'animations »)
  if (window.STONEHIVE_SCENE) window.STONEHIVE_SCENE.inscrire({ tour: function () { dire(); return false; }, defilement: true, toujours: true });
})();

// La fenêtre « site en construction » : ouverte à chaque arrivée sur le site, fermée par OK (ou Échap).
// Pas rouverte quand on revient de l'autre page du site par la porte (js/porte.js) : le visiteur l'a déjà lue.
// Le texte de la langue de la page est posé par js/langue.js (data-t) ; on ajoute dessous le même texte dans l'autre langue.
(function () {
  'use strict';
  var fenetre = document.querySelector('dialog.chantier');
  if (!fenetre || typeof fenetre.showModal !== 'function') return;
  var TEXTES = window.STONEHIVE_TEXTES || {};
  var autre = fenetre.querySelector('[data-chantier-autre]');

  function poserAutre() {
    var langue = document.documentElement.lang === 'en' ? 'fr' : 'en';
    var t = TEXTES[langue];
    if (!t || !autre) return;
    autre.lang = langue;
    autre.textContent = t.chantier_titre + ' — ' + t.chantier_texte;
  }

  poserAutre();
  // si la langue change (boutons FR / EN), l'autre langue suit
  new MutationObserver(poserAutre).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  if (document.documentElement.classList.contains('porte-fermee')) return;
  fenetre.showModal();
})();

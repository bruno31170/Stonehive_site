// Le choix de la langue (français / anglais) : pose les textes de textes/<langue>.js sur la page.
// data-t="clé" : le texte ; data-t-alt, data-t-aria, data-t-content, data-t-title : l'attribut alt, aria-label, content ou title.
// La langue choisie est retenue (localStorage) ; sans choix : le français si le navigateur est en français, sinon l'anglais.
(function () {
  'use strict';
  var TEXTES = window.STONEHIVE_TEXTES;
  var LIENS = window.STONEHIVE_LIENS || {};
  var CLE = 'stonehive-langue';
  var ATTRIBUTS = { 'data-t-alt': 'alt', 'data-t-aria': 'aria-label', 'data-t-content': 'content', 'data-t-title': 'title' };

  function lireChoix() {
    try { return localStorage.getItem(CLE); } catch (e) { return null; }
  }
  function retenir(langue) {
    try { localStorage.setItem(CLE, langue); } catch (e) { /* stockage bloqué : le choix vaut pour cette visite */ }
  }
  function langueDuNavigateur() {
    var liste = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ''];
    return String(liste[0]).toLowerCase().indexOf('fr') === 0 ? 'fr' : 'en';
  }
  function texte(t, cle) {
    if (!(cle in t)) { console.warn('Texte manquant : ' + cle); return cle; }
    // (français : pas de coupure de ligne avant ; : ? ! ni après «)
    return t === TEXTES.fr ? t[cle].replace(/ ([;:?!»])/g, '\u00a0$1').replace(/« /g, '«\u00a0') : t[cle];
  }

  function poser(langue) {
    var t = TEXTES[langue];
    document.documentElement.lang = langue;
    // le titre de l'onglet : « page_titre », ou la clé donnée par la page (data-titre sur <html> : mods.html)
    document.title = texte(t, document.documentElement.getAttribute('data-titre') || 'page_titre');
    document.querySelectorAll('[data-t]').forEach(function (el) { el.textContent = texte(t, el.getAttribute('data-t')); });
    Object.keys(ATTRIBUTS).forEach(function (a) {
      document.querySelectorAll('[' + a + ']').forEach(function (el) { el.setAttribute(ATTRIBUTS[a], texte(t, el.getAttribute(a))); });
    });
    document.querySelectorAll('[data-langue]').forEach(function (b) {
      var on = b.getAttribute('data-langue') === langue;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    // le bouton Steam : un lien seulement quand l'adresse existe (js/liens.js), sinon « à venir », inactif
    var steam = document.getElementById('steam');
    if (!steam) return; // une page sans bouton Steam (mods.html)
    if (LIENS.steam) {
      steam.setAttribute('href', LIENS.steam);
      steam.removeAttribute('aria-disabled');
      steam.textContent = texte(t, 'steam_lien');
    } else {
      steam.removeAttribute('href');
      steam.setAttribute('aria-disabled', 'true');
      steam.textContent = texte(t, 'steam_avenir');
    }
  }

  document.querySelectorAll('[data-langue]').forEach(function (b) {
    b.addEventListener('click', function () {
      var langue = b.getAttribute('data-langue');
      retenir(langue);
      poser(langue);
    });
  });

  var choix = lireChoix();
  poser(choix === 'fr' || choix === 'en' ? choix : langueDuNavigateur());
})();

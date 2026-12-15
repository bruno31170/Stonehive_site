// SITE29 — la bande-annonce : un bouton sous la montagne (index.html, .sommet-bas) ouvre une fenêtre par-dessus la page,
// avec un lecteur vidéo à commandes. Éteinte tant que « bande_annonce » vaut false dans js/liens.js : le bouton reste caché.
// La vidéo n'est demandée au serveur qu'à l'ouverture de la fenêtre. Fermer (bouton, Échap, clic à côté) l'arrête ;
// l'ouvrir coupe la musique de taverne (js/musique.js) si elle joue.
// Les fichiers attendus, en 1920 × 1080 : video/bande-annonce/bande-annonce.mp4 (et .webm), et l'image d'attente .webp.
(function () {
  'use strict';
  var DOSSIER = 'video/bande-annonce/bande-annonce';
  var WEBM = true;        // false s'il n'y a pas de bande-annonce.webm (seulement le .mp4)
  var PAR_LANGUE = false; // true s'il y a une version par langue : bande-annonce-fr.mp4 / bande-annonce-en.mp4 (et .webm, .webp)

  var bouton = document.querySelector('[data-bande-annonce]');
  var fenetre = document.querySelector('dialog.bande-annonce');
  if (!(window.STONEHIVE_LIENS || {}).bande_annonce || !bouton || !fenetre || typeof fenetre.showModal !== 'function') return;
  var video = fenetre.querySelector('video');
  var chargee = '';

  // les fichiers, posés seulement maintenant (avant le premier clic, le lecteur n'a aucune adresse : rien n'est téléchargé)
  function charger() {
    var nom = DOSSIER + (PAR_LANGUE ? '-' + (document.documentElement.lang === 'en' ? 'en' : 'fr') : '');
    if (nom === chargee) return;
    chargee = nom;
    while (video.firstChild) video.removeChild(video.firstChild);
    var formats = WEBM ? [['webm', 'video/webm'], ['mp4', 'video/mp4']] : [['mp4', 'video/mp4']];
    formats.forEach(function (f) {
      var source = document.createElement('source');
      source.src = nom + '.' + f[0];
      source.type = f[1];
      video.appendChild(source);
    });
    video.poster = nom + '.webp';
    video.preload = 'auto';
    video.load();
  }

  function ouvrir() {
    var musique = document.querySelector('[data-musique][aria-pressed="true"]');
    if (musique) musique.click(); // (le bouton de musique la coupe, avec son fondu)
    charger();
    fenetre.showModal();
    video.focus();
    var essai = video.play();
    if (essai && essai.catch) essai.catch(function () { /* lecture refusée par le navigateur : le visiteur appuie sur lecture */ });
  }

  // fermer arrête la vidéo et la remet au début
  fenetre.addEventListener('close', function () {
    video.pause();
    try { video.currentTime = 0; } catch (e) { /* pas encore chargée */ }
  });
  // un clic à côté de la fenêtre (sur le fond sombre) la ferme
  fenetre.addEventListener('click', function (e) {
    if (e.target !== fenetre) return;
    var r = fenetre.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) fenetre.close();
  });

  bouton.addEventListener('click', ouvrir);
  bouton.hidden = false;
})();

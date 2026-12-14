// La porte entre les pages du site : elle se ferme au clic sur un lien vers une autre page, et se rouvre à l'arrivée.
// L'arrivée porte fermée est posée dès l'en-tête de la page (petit script en ligne), pour qu'aucune image ne passe avant.
(function () {
  var racine = document.documentElement;
  var CLE = 'stonehive-porte';
  var DUREE = 440;
  var calme = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function ouvrir() {
    racine.classList.remove('porte-sans');
    racine.classList.remove('porte-fermee');
  }
  function oublier() { try { sessionStorage.removeItem(CLE); } catch (e) { /* stockage refusé */ } }

  if (racine.classList.contains('porte-fermee')) {
    oublier();
    requestAnimationFrame(function () { requestAnimationFrame(function () { setTimeout(ouvrir, 120); }); });
  }
  // Retour par le bouton « page précédente » du navigateur : la page revient telle quelle, on rouvre.
  window.addEventListener('pageshow', function (e) { if (e.persisted) { oublier(); ouvrir(); } });

  if (calme) return;
  document.addEventListener('click', function (e) {
    var lien = e.target.closest && e.target.closest('a[href="mods.html"], a[href="index.html"], a[href="suite.html"], a[href="presse.html"], a[href="faq.html"]');
    if (!lien || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    try { sessionStorage.setItem(CLE, '1'); } catch (err) { /* stockage refusé : la porte se ferme, la page arrive ouverte */ }
    racine.classList.add('porte-fermee');
    setTimeout(function () { window.location.href = lien.href; }, DUREE);
  });
})();

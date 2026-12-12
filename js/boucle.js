// Les boucles muettes filmées dans le jeu, posées par-dessus leur image fixe (qui est leur première image) :
//   #boucle : la grande boucle de SITE02, dans la fenêtre de l'étage −1 ; [data-boucle="nom"] : les petites boucles des étages (SITE05).
// Aucune n'est chargée si le visiteur a demandé moins d'animations ou d'économiser ses données : l'image fixe reste.
// Chacune ne se charge qu'en arrivant dessus et s'arrête quand on la quitte. Sans son, sans commandes, cachée aux lecteurs d'écran.
(function () {
  'use strict';
  var moinsAnimer = window.matchMedia('(prefers-reduced-motion: reduce)');
  var economie = navigator.connection && navigator.connection.saveData; // « économiseur de données » du téléphone
  if (moinsAnimer.matches || economie || !('IntersectionObserver' in window)) return;
  var videos = [];

  function poser(cadre, nom) {
    var v = document.createElement('video');
    v.muted = true; // (muette avant tout : un navigateur ne lance tout seul qu'une vidéo sans son)
    v.defaultMuted = true;
    v.loop = true;
    v.playsInline = true;
    v.preload = 'auto';
    v.setAttribute('muted', '');
    v.setAttribute('playsinline', '');
    v.setAttribute('aria-hidden', 'true');
    v.setAttribute('tabindex', '-1');
    v.disablePictureInPicture = true;
    [['video/' + nom + '.webm', 'video/webm; codecs=vp9'], ['video/' + nom + '.mp4', 'video/mp4']].forEach(function (f) {
      var s = document.createElement('source');
      s.src = f[0];
      s.type = f[1];
      v.appendChild(s);
    });
    // l'image fixe reste visible tant que la boucle n'a pas commencé (ou si elle ne peut pas jouer)
    v.addEventListener('playing', function () { v.classList.add('joue'); });
    cadre.appendChild(v);
    videos.push(v);
    return v;
  }
  function jouer(v) {
    var essai = v.play();
    if (essai && essai.catch) essai.catch(function () { /* lecture refusée : l'image fixe reste */ });
  }

  var guet = new IntersectionObserver(function (vues) {
    vues.forEach(function (vue) {
      var cadre = vue.target;
      if (vue.isIntersecting) {
        if (!cadre._boucle) cadre._boucle = poser(cadre, cadre.id === 'boucle' ? 'boucle' : cadre.getAttribute('data-boucle'));
        cadre._vue = true;
        // (SITE17 : tant que l'image est hissée à la poulie, js/poulie.js, la boucle attend qu'elle soit calée)
        if (!moinsAnimer.matches && !cadre.closest('.a-hisser, .hisse-en-cours')) jouer(cadre._boucle);
      } else if (cadre._boucle) {
        cadre._vue = false;
        cadre._boucle.pause();
      }
    });
  }, { rootMargin: '200px 0px' });
  document.querySelectorAll('#boucle, [data-boucle]').forEach(function (c) {
    guet.observe(c);
    c.addEventListener('stonehive-cale', function () { if (c._vue && c._boucle && !moinsAnimer.matches) jouer(c._boucle); });
  });

  // demande de moins d'animations en cours de visite : les boucles s'arrêtent et les images fixes reviennent
  var arreter = function (e) { if (e.matches) videos.forEach(function (v) { v.pause(); v.classList.remove('joue'); }); };
  if (moinsAnimer.addEventListener) moinsAnimer.addEventListener('change', arreter);
})();

// SITE17 — les parchemins déroulés (idée 7 du créateur) : la chronique et la lettre arrivent roulées ; un nain part du haut en
// courant vers le bas et déroule le parchemin derrière lui, le rouleau s'amincit puis disparaît, le nain souffle et sort.
// Le parchemin n'est pas repeint : il est derrière une fenêtre (.rouleau-vue) qui descend, pendant que lui remonte d'autant
// (deux translate opposés, menés par le navigateur) ; sa place dans la page est la même du début à la fin, le texte n'est jamais touché.
// Une fois par parchemin, quand le visiteur s'est posé et qu'il est en vue (js/scene.js). À la fin : « stonehive-deroule » sur le
// parchemin (js/plume.js l'attend pour écrire la chronique). Téléphone et économiseur de données : sans nain.
// « Moins d'animations » : rien. Sans ce fichier : les parchemins sont là, déroulés. Style : style/rouleau.css.
(function () {
  'use strict';

  // ── Réglages ──
  var DUREE = [700, 1000]; // (ms) : le déroulé, selon la hauteur du parchemin (lisible à 1 s au plus)
  var HAUT = 0.55;         // le haut du parchemin doit être monté au-dessus de cette part de l'écran (règle commune)

  var scene = window.STONEHIVE_SCENE, ch = window.STONEHIVE_CHANTIER;
  var moinsAnimer = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!scene || !scene.arrivee || !ch || moinsAnimer.matches) return;
  var econome = !!(navigator.connection && navigator.connection.saveData);

  function fin(place, P, saute) {
    place.classList.remove('a-derouler'); place.classList.remove('deroule-en-cours');
    place.classList.add('deroule');
    var figure = place.closest('.chronique');
    if (figure) figure.classList.add('rouleau-fait');
    P.dispatchEvent(new CustomEvent('stonehive-deroule', { detail: { saute: !!saute } }));
  }

  function derouler(place, P) {
    var vue = P.parentNode, H = P.offsetHeight, l = P.offsetWidth, C = ch.taille();
    var T = Math.max(DUREE[0], Math.min(DUREE[1], 450 + H * 0.55));
    var o = { duration: T, easing: 'cubic-bezier(0.35, 0.05, 0.45, 1)' };
    P.classList.add('vu');
    var rouleau = ch.creer('i', 'rouleau-tube');
    rouleau.style.cssText = 'left:' + (P.offsetLeft - 12) + 'px;width:' + (l + 24) + 'px';
    place.appendChild(rouleau);
    var coureur = null;
    if (!ch.TELEPHONE.matches && !econome) {
      coureur = ch.nain(ch.dessin(), P.offsetLeft + l - C - 26, -C + 16);
      coureur.classList.add('marche'); coureur.classList.add('gauche');
      place.appendChild(coureur);
    }
    place.classList.add('deroule-en-cours');
    place.classList.remove('a-derouler');
    var anims = [
      ch.animer(vue, [{ translate: '0px ' + (-H) + 'px' }, { translate: '0px 0px' }], o),
      ch.animer(P, [{ translate: '0px ' + H + 'px' }, { translate: '0px 0px' }], o)
    ];
    ch.animer(rouleau, [{ translate: '0px 0px', scale: '1 1.35' }, { translate: '0px ' + H + 'px', scale: '1 0.45' }], o);
    if (coureur) ch.animer(coureur, [{ translate: '0px 0px' }, { translate: '0px ' + H + 'px' }], o);
    setTimeout(function () {
      anims.forEach(function (a) { a.cancel(); });
      fin(place, P);
      ch.animer(rouleau, [{ opacity: 1 }, { opacity: 0 }], { duration: 160 }).onfinish = function () { if (rouleau.parentNode) place.removeChild(rouleau); };
      if (!coureur) return;
      // il souffle (il s'essuie le front), puis sort par le côté
      coureur.classList.remove('marche'); coureur.classList.add('ch-souffle');
      setTimeout(function () {
        coureur.classList.remove('ch-souffle'); coureur.classList.remove('gauche'); coureur.classList.add('marche');
        ch.animer(coureur, [{ translate: '0px ' + H + 'px', opacity: 1 }, { translate: '110px ' + H + 'px', opacity: 1, offset: 0.7 }, { translate: '160px ' + H + 'px', opacity: 0 }],
          { duration: 950, easing: 'ease-in' }).onfinish = function () { if (coureur.parentNode) place.removeChild(coureur); };
      }, 520);
    }, T + 20);
  }

  var parchemins = document.querySelectorAll('.chronique-page, .etage .lettre');
  if (!parchemins.length) return;
  window.STONEHIVE_ROULEAU = true;
  Array.prototype.forEach.call(parchemins, function (P) {
    // la place du parchemin (même taille, même endroit) et la fenêtre derrière laquelle il se déroule
    var place = document.createElement('div'), vue = document.createElement('div');
    place.className = 'rouleau a-derouler'; vue.className = 'rouleau-vue';
    P.parentNode.insertBefore(place, P);
    place.appendChild(vue); vue.appendChild(P);
    var figure = place.closest('.chronique');
    if (figure) figure.classList.add('rouleau-pris');
    scene.arrivee(place, { haut: HAUT, presse: 0.25 }, function () { if (moinsAnimer.matches) fin(place, P, true); else derouler(place, P); },
      function () { fin(place, P, true); });
  });
})();

// SITE05 — la descente : la jauge de profondeur (quel étage), le compteur de nains (10 en haut, 10 000 au fond),
// les parties qui apparaissent quand on y arrive, et la neige du sommet. Rien d'indispensable : sans ce fichier, la page se lit.
(function () {
  'use strict';
  var moinsAnimer = window.matchMedia('(prefers-reduced-motion: reduce)');
  var etages = Array.prototype.slice.call(document.querySelectorAll('[data-etage]'));
  var jauge = document.querySelector('.jauge');
  var crans = document.querySelectorAll('.jauge-cran');
  var curseur = document.querySelector('.jauge-curseur');
  var compteur = document.getElementById('compteur');

  // le nombre de nains pour une profondeur p (0 = sommet, 1 = fond) : il grossit comme un fort, lentement puis très vite
  function nains(p) {
    var n = 10 * Math.pow(1000, p);
    if (p >= 0.995) return 10000;
    if (n < 100) return Math.round(n);
    if (n < 1000) return Math.round(n / 5) * 5;
    return Math.round(n / 50) * 50;
  }
  function ecrire(n) {
    var langue = document.documentElement.lang === 'fr' ? 'fr-FR' : 'en-US';
    return n.toLocaleString(langue).replace(/ /g, ' ');
  }

  var demande = false;
  function mesurer() {
    demande = false;
    var h = window.innerHeight;
    var total = document.documentElement.scrollHeight - h;
    // (le compte est bon dès que le trésor remplit l'écran, pas seulement tout en bas de la page)
    var fond = etages[etages.length - 1];
    if (fond) total = Math.min(total, fond.offsetTop);
    var p = total > 0 ? Math.min(1, Math.max(0, window.scrollY / total)) : 0;
    // l'étage : le dernier dont le haut a passé le milieu de l'écran ; entre deux étages, le curseur glisse
    var ici = 0, part = 0;
    for (var k = 0; k < etages.length; k++) {
      var r = etages[k].getBoundingClientRect();
      if (r.top <= h * 0.5) { ici = k; part = Math.min(1, Math.max(0, (h * 0.5 - r.top) / Math.max(1, r.height))); }
    }
    if (p >= 0.995) { ici = etages.length - 1; part = 0; }
    var position = Math.min(1, (ici + part) / (etages.length - 1));
    if (curseur) curseur.style.setProperty('--p', position.toFixed(4));
    for (var c = 0; c < crans.length; c++) crans[c].classList.toggle('ici', c === ici);
    if (compteur) compteur.textContent = ecrire(nains(p));
    if (jauge) jauge.classList.toggle('visible', window.scrollY > h * 0.35);
  }
  function demander() { if (!demande) { demande = true; requestAnimationFrame(mesurer); } }
  window.addEventListener('scroll', demander, { passive: true });
  window.addEventListener('resize', demander);
  // (le choix de la langue change l'écriture des nombres : 1 250 ou 1,250)
  new MutationObserver(demander).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  mesurer();

  // les parties apparaissent en montant quand on y arrive
  if ('IntersectionObserver' in window) {
    document.documentElement.classList.add('js-descente');
    var guet = new IntersectionObserver(function (vues) {
      vues.forEach(function (v) { if (v.isIntersecting) { v.target.classList.add('vu'); guet.unobserve(v.target); } });
    }, { rootMargin: '0px 0px -12% 0px' });
    document.querySelectorAll('.point, .atouts li, .lettre, .fenetre, .resume, .chronique').forEach(function (el) { guet.observe(el); });
  }

  // la neige du sommet : quelques flocons lents, seulement quand le sommet est à l'écran
  var toile = document.querySelector('.neige');
  if (toile && toile.getContext && !moinsAnimer.matches) {
    var ctx = toile.getContext('2d');
    var flocons = [], L = 0, H = 0, visible = true, avant = 0;
    var tailler = function () {
      L = toile.clientWidth; H = toile.clientHeight;
      toile.width = L; toile.height = H;
      var nb = Math.round(Math.min(140, L * H / 11000));
      flocons = [];
      for (var k = 0; k < nb; k++) flocons.push({ x: Math.random() * L, y: Math.random() * H, r: 0.8 + Math.random() * 2.1, v: 14 + Math.random() * 30, d: Math.random() * 6.28 });
    };
    var tomber = function (t) {
      if (!visible || moinsAnimer.matches) { avant = 0; if (moinsAnimer.matches) ctx.clearRect(0, 0, L, H); return; }
      var dt = avant ? Math.min(0.05, (t - avant) / 1000) : 0;
      avant = t;
      ctx.clearRect(0, 0, L, H);
      ctx.fillStyle = '#eef3ff';
      for (var k = 0; k < flocons.length; k++) {
        var f = flocons[k];
        f.y += f.v * dt; f.d += dt;
        f.x += (Math.sin(f.d) * 9 + 7) * dt;
        if (f.y > H + 4) { f.y = -4; f.x = Math.random() * L; }
        if (f.x > L + 4) f.x = -4;
        ctx.globalAlpha = Math.min(0.85, 0.25 + f.r / 4) * (1 - Math.max(0, f.y / H - 0.55) * 1.6);
        if (ctx.globalAlpha <= 0) continue;
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.2832); ctx.fill();
      }
      requestAnimationFrame(tomber);
    };
    tailler();
    window.addEventListener('resize', tailler);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (v) {
        var etait = visible; visible = v[0].isIntersecting;
        if (visible && !etait) requestAnimationFrame(tomber);
      }).observe(toile);
    }
    requestAnimationFrame(tomber);
  }
})();

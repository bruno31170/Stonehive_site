// SITE19 — l'or vivant (idée 20 du créateur) : « les pièces sont de vrais objets qui tombent, roulent et s'entassent ; on peut
// les pousser à la souris ». Le tas dessiné (images/tresor.webp) reste le fond ; par-dessus, une toile (<canvas>) où des pièces
// sont de vrais ronds : pesanteur, petit rebond, frottement, chocs rond contre rond (rangés dans une grille : chaque pièce ne
// regarde que ses voisines), et elles s'endorment dès qu'elles sont posées. Écrit à la main, sans bibliothèque.
//   À l'arrivée à l'étage (règle commune : js/scene.js) : une pluie de pièces tombe sur le tas, quelques gemmes du jeu parmi elles.
//   La souris les pousse ; un clic (ou un doigt) sur le tas en fait jaillir une poignée (remplace les pièces de SITE11, js/survol.js).
// Jamais plus de MAX pièces (les plus vieilles s'en vont). Tout dort au plus tard 3 s après le dernier geste : l'horloge commune
// ne nous appelle plus, la toile garde son dernier dessin ; rien ne tourne non plus quand le trésor est hors de l'écran.
// Les pièces passent SOUS le bouton Steam et ne prennent aucun clic. Téléphone : moins de pièces, pas de souris (le doigt fait
// jaillir une poignée) ; on ne lit pas l'inclinaison du téléphone (elle demande un accord).
// « Moins d'animations », économiseur de données ou sans ce fichier : rien, le tas dessiné est là. Style : style/or.css.
(function () {
  'use strict';

  // ── Réglages ──
  var MAX = 150, MAX_TELEPHONE = 60;       // pièces vivantes à la fois
  var PLUIE = 70, PLUIE_TELEPHONE = 26;    // pièces de la pluie d'arrivée
  var DUREE_PLUIE = 1.1;                   // (s)
  var POIGNEE = 8, POIGNEE_TELEPHONE = 5;  // pièces d'un clic sur le tas
  var R = 7;                               // (px) : le rayon d'une pièce
  var PESANTEUR = 1500;                    // (px/s²)
  var REBOND = 0.28;                       // ce qui reste de la vitesse après un choc contre le sol ou le tas
  var ACCROCHE = [1.0, 1.7];               // frottement sur le tas, tiré au sort pour chaque pièce : la plupart restent où elles tombent, quelques-unes dévalent
  var FREIN = 700;                         // (px/s²) : une pièce qui roule par terre ralentit d'autant
  var SOMMEIL = 3;                         // (s) : tout dort au plus tard ce temps après le dernier geste
  var FONDU = 70;                          // (px) : grand écran, une pièce qui roule jusqu'au bord de la toile s'y efface
  var FOND = 26;                           // (px) : chaque pièce s'enfonce plus ou moins dans le tas (sinon elles s'alignent toutes sur son dos, en collier)
  var MAIN = 24;                           // (px) : la souris pousse comme un rond de ce rayon
  var GEMME = 0.09;                        // une pièce sur onze est une gemme
  var LARGEUR = 900;                       // (px) : la toile, au plus (centrée sur le tas)
  var HAUT = 0.78;                         // le tas doit être monté au-dessus de cette part de l'écran (règle commune)
  // le dos du tas dessiné : (part de sa largeur, part de sa hauteur) ; les pièces s'y posent, un peu enfoncées
  var DOS = [[0.1, 0.9], [0.16, 0.66], [0.26, 0.47], [0.36, 0.27], [0.45, 0.13], [0.5, 0.1], [0.55, 0.13], [0.65, 0.27], [0.77, 0.49], [0.87, 0.66], [0.92, 0.9]];
  var TELEPHONE = window.matchMedia('(max-width: 820px)');

  var scene = window.STONEHIVE_SCENE;
  var moinsAnimer = window.matchMedia('(prefers-reduced-motion: reduce)');
  var salle = document.getElementById('tresor'), tas = salle && salle.querySelector('.tas'), steam = document.getElementById('steam');
  if (!scene || !scene.arrivee || !tas || !steam || moinsAnimer.matches || !document.createElement('canvas').getContext) return;
  if (navigator.connection && navigator.connection.saveData) return;

  var toile = document.createElement('canvas'), ctx = toile.getContext('2d');
  toile.className = 'or-toile';
  toile.setAttribute('aria-hidden', 'true');
  var L = 0, H = 0, sol = 0, relief = null;  // la toile, la ligne du sol, et la hauteur du décor (sol ou dos du tas) à chaque point de large
  var pieces = [];                           // { x, y, vx, vy, a (tour), g (gemme : 0 = pièce, 1 à 5), dort, calme }
  var aSemer = 0, semeA = 0, geste = 0, abonne = null, horloge = 0;
  var souris = { x: 0, y: 0, vx: 0, vy: 0, t: 0 };

  // ── Le dessin : une pièce d'or sous douze angles, dessinée une fois ; les gemmes du jeu (images/gemmes.webp) ──
  var TOURS = 12, C = 2 * R + 2;
  var planche = document.createElement('canvas'), gemmes = null;
  (function () {
    planche.width = C * TOURS; planche.height = C;
    var p = planche.getContext('2d');
    for (var k = 0; k < TOURS; k++) {
      var cx = k * C + C / 2, cy = C / 2, a = k / TOURS * Math.PI;
      p.fillStyle = '#7d2433'; p.beginPath(); p.arc(cx, cy, R, 0, 6.2832); p.fill();        // le cerne des pièces du jeu
      p.fillStyle = '#e39a14'; p.beginPath(); p.arc(cx, cy, R - 1, 0, 6.2832); p.fill();    // la tranche
      p.fillStyle = '#ffd034'; p.beginPath(); p.arc(cx - 0.4, cy - 0.6, R - 2.4, 0, 6.2832); p.fill(); // la face
      p.fillStyle = '#fff0a0'; p.beginPath(); p.arc(cx - 1.6, cy - 2, 1.5, 0, 6.2832); p.fill();    // le reflet (il ne tourne pas)
      p.strokeStyle = '#c47f10'; p.lineWidth = 1.4; p.beginPath();                                   // la frappe : c'est elle qu'on voit rouler
      p.moveTo(cx - Math.cos(a) * 3, cy - Math.sin(a) * 3); p.lineTo(cx + Math.cos(a) * 3, cy + Math.sin(a) * 3); p.stroke();
    }
  })();

  // ── La place de la toile : du bas du cadre du nain suivi au haut du bouton, centrée sur le tas ──
  function poser() {
    var rs = salle.getBoundingClientRect(), rt = tas.getBoundingClientRect(), rb = steam.getBoundingClientRect();
    if (!rt.width || !rb.width) return;
    var suivi = salle.querySelector('.suivi'), haut = rt.top - 40;
    if (suivi) { var b = suivi.getBoundingClientRect().bottom; if (b < rt.top + 20 && b > rt.top - 200) haut = b; }
    var l = Math.round(Math.min(rs.width, LARGEUR)), x0 = Math.round(Math.max(0, Math.min(rs.width - l, rt.left + rt.width / 2 - rs.left - l / 2)));
    var s = Math.round(rb.top - haut - 14), h = s + 12;
    toile.style.left = x0 + 'px'; toile.style.top = Math.round(haut - rs.top) + 'px';
    if (l === L && h === H) return;
    // (la place a changé de taille : on repart d'une toile vide)
    L = l; H = h; sol = s;
    toile.width = L; toile.height = H; toile.style.width = L + 'px'; toile.style.height = H + 'px';
    pieces.length = 0; aSemer = 0;
    relief = new Float32Array(L + 1);
    var tx = rt.left - rs.left - x0, ty = rt.top - haut;
    for (var x = 0; x <= L; x++) {
      var u = (x - tx) / rt.width, y = 1e6;
      for (var k = 0; k < DOS.length - 1; k++) {
        if (u >= DOS[k][0] && u <= DOS[k + 1][0]) {
          var p = (u - DOS[k][0]) / (DOS[k + 1][0] - DOS[k][0]);
          y = ty + (DOS[k][1] + (DOS[k + 1][1] - DOS[k][1]) * p) * rt.height;
        }
      }
      relief[x] = y;
    }
    grille = null;
  }

  // ── La grille : chaque pièce est rangée dans sa case ; un choc ne se cherche que dans les neuf cases autour ──
  var grille = null, suite = null, COL = 0, LIG = 0, CASE = 2 * R;
  function ranger() {
    if (!grille) { COL = Math.ceil(L / CASE) + 1; LIG = Math.ceil((H + 200) / CASE) + 1; grille = new Int16Array(COL * LIG); suite = new Int16Array(MAX + 1); }
    grille.fill(-1);
    for (var k = 0; k < pieces.length; k++) {
      var p = pieces[k], c = Math.max(0, Math.min(COL - 1, (p.x / CASE) | 0)), l = Math.max(0, Math.min(LIG - 1, ((p.y + 200) / CASE) | 0));
      p.c = c; p.l = l;
      suite[k] = grille[l * COL + c]; grille[l * COL + c] = k;
    }
  }

  // la hauteur du décor sous une pièce : le dos du tas, plus ou moins enfoncé selon la pièce, ou le sol (lui aussi un peu plus ou moins loin)
  function decor(x, z) { var d = relief[x < 0 ? 0 : x > L ? L : x | 0] + z, s = sol + z * 0.3; return d < s ? d : s; }
  function plafond() { return TELEPHONE.matches ? MAX_TELEPHONE : MAX; }
  function ajouter(x, y, vx, vy) {
    if (pieces.length >= plafond()) { // (les plus vieilles s'en vont, celles qui dorment d'abord)
      var vieille = 0;
      for (var k = 0; k < pieces.length; k++) if (pieces[k].dort) { vieille = k; break; }
      pieces.splice(vieille, 1);
    }
    pieces.push({ x: x, y: y, vx: vx, vy: vy, a: Math.random() * 6.28, g: Math.random() < GEMME ? 1 + Math.floor(Math.random() * 5) : 0, dort: false, calme: 0, c: 0, l: 0,
      z: Math.random() * FOND, f: ACCROCHE[0] + Math.random() * (ACCROCHE[1] - ACCROCHE[0]) });
  }
  function reveillerTout() { geste = horloge; if (abonne) abonne.reveiller(); }

  // ── Un pas de physique (dt en secondes) ──
  function pas(dt) {
    var k, p, n = pieces.length, D2 = 4 * R * R;
    for (k = 0; k < n; k++) {
      p = pieces[k];
      if (p.dort) continue;
      p.vy += PESANTEUR * dt;
      var x0 = p.x, y0 = p.y;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.pose = false;
      if (p.x < -R || p.x > L + R) continue; // (sortie par le côté : tour() la retire)
      // le sol et le dos du tas
      var h = decor(p.x, p.z), creux = p.y + R - h;
      if (creux > 0) {
        var pente = (decor(p.x + 3, p.z) - decor(p.x - 3, p.z)) / 6, inv = 1 / Math.sqrt(1 + pente * pente);
        var nx = pente * inv, ny = -inv;
        p.x += nx * creux * inv; p.y += ny * creux * inv;
        var vn = p.vx * nx + p.vy * ny, vt = p.vx * -ny + p.vy * nx;
        if (vn < 0) {
          // le choc lui-même freine la glissade (sinon une pièce tombée sur la pente la dévale par petits bonds)
          var mord = -vn * p.f * 0.75;
          vt = vt > mord ? vt - mord : vt < -mord ? vt + mord : 0;
          vn = vn < -70 ? -vn * REBOND : 0;
          // frottement : sec sur le tas (une pente douce retient la pièce), un frein doux par terre (elle roule un moment)
          var frein = (h < sol + p.z * 0.3 - 1 ? p.f * PESANTEUR * inv : FREIN) * dt;
          vt = vt > frein ? vt - frein : vt < -frein ? vt + frein : 0;
          p.vx = nx * vn - ny * vt; p.vy = ny * vn + nx * vt;
          p.a += vt * dt / R;
          if (!vn && !vt) { p.x = x0; p.y = y0; } // (retenue par le frottement : elle ne glisse pas d'un cheveu à chaque pas)
        }
        p.pose = true;
      }
    }
    ranger();
    for (k = 0; k < n; k++) {
      p = pieces[k];
      if (p.dort) continue;
      var vite = p.vx * p.vx + p.vy * p.vy > 900;
      for (var dl = -1; dl <= 1; dl++) {
        var l = p.l + dl;
        if (l < 0 || l >= LIG) continue;
        for (var dc = -1; dc <= 1; dc++) {
          var c = p.c + dc;
          if (c < 0 || c >= COL) continue;
          for (var j = grille[l * COL + c]; j >= 0; j = suite[j]) {
            var q = pieces[j];
            if (q === p || (!q.dort && j < k)) continue; // (deux pièces éveillées : la paire n'est vue qu'une fois)
            var dx = p.x - q.x, dy = p.y - q.y, d2 = dx * dx + dy * dy;
            // une pièce endormie posée sur une pièce qui s'en va se réveille (sinon elle resterait en l'air)
            if (q.dort && vite && q.y < p.y - 2 && d2 < D2 + 70) { q.dort = false; q.calme = 0; }
            if (d2 >= D2 || d2 < 0.0001) continue;
            var d = Math.sqrt(d2), ux = dx / d, uy = dy / d, trop = 2 * R - d;
            var rel = (p.vx - q.vx) * ux + (p.vy - q.vy) * uy;
            if (q.dort) {
              p.x += ux * trop; p.y += uy * trop;
              if (rel < 0) {
                var rend = rel < -70 ? 1.2 : 1;
                p.vx -= rend * rel * ux; p.vy -= rend * rel * uy;
                if (rel < -190) { q.dort = false; q.calme = 0; q.vx = rel * ux * 0.45; q.vy = rel * uy * 0.45; } // (un vrai choc la réveille et la pousse)
              }
              p.vx *= 0.985; p.vy *= 0.985;
              if (uy < -0.3) p.pose = true;
            } else {
              p.x += ux * trop * 0.5; p.y += uy * trop * 0.5; q.x -= ux * trop * 0.5; q.y -= uy * trop * 0.5;
              if (rel < 0) { var e = 0.6 * rel; p.vx -= e * ux; p.vy -= e * uy; q.vx += e * ux; q.vy += e * uy; }
              if (uy < -0.3) p.pose = true; else if (uy > 0.3) q.pose = true;
            }
          }
        }
      }
    }
  }

  // ── Une image : la pluie, deux pas de physique, le sommeil, le dessin ──
  function tour(e) {
    horloge = e.t / 1000;
    if (!relief) return false;
    var k, p, dt = Math.min(e.dt, 1 / 30);
    while (aSemer > 0 && horloge >= semeA) {
      var u = (Math.random() + Math.random() + Math.random()) / 3; // (plus souvent au milieu, au-dessus du tas)
      ajouter(L / 2 + (u - 0.5) * Math.min(L - 40, 520), -R - Math.random() * 30, (Math.random() - 0.5) * 90, 160 + Math.random() * 220);
      aSemer--; semeA += DUREE_PLUIE / (TELEPHONE.matches ? PLUIE_TELEPHONE : PLUIE); geste = horloge;
    }
    pas(dt / 2); pas(dt / 2);
    var tard = horloge - geste > SOMMEIL, eveillees = 0;
    for (k = 0; k < pieces.length; k++) {
      p = pieces[k];
      if (p.dort) continue;
      if (p.y + R > decor(p.x, p.z)) p.y = decor(p.x, p.z) - R; // (poussée par ses voisines : jamais sous le sol)
      if (p.y > H + 60 || p.x < -R || p.x > L + R) { pieces.splice(k--, 1); continue; }
      p.calme = p.pose && p.vx * p.vx + p.vy * p.vy < 320 ? p.calme + dt : 0;
      if (p.calme > 0.3 || tard) { p.dort = true; p.vx = p.vy = 0; } else eveillees++;
    }
    ctx.clearRect(0, 0, L, H);
    var fondu = TELEPHONE.matches ? 0 : FONDU;
    for (k = 0; k < pieces.length; k++) {
      p = pieces[k];
      if (fondu) { var bord = Math.min(p.x, L - p.x) / fondu; ctx.globalAlpha = bord >= 1 ? 1 : bord < 0 ? 0 : bord; }
      if (p.g && gemmes) ctx.drawImage(gemmes, (p.g - 1) * 18, 0, 18, 18, Math.round(p.x - 8), Math.round(p.y - 8), 16, 16);
      else {
        var i = Math.floor(p.a / Math.PI * TOURS) % TOURS; if (i < 0) i += TOURS;
        ctx.drawImage(planche, i * C, 0, C, C, Math.round(p.x - C / 2), Math.round(p.y - C / 2), C, C);
      }
    }
    ctx.globalAlpha = 1;
    return eveillees > 0 || aSemer > 0;
  }

  // ── La souris pousse les pièces (un rond qui se déplace) ──
  function pousser(ev) {
    if (ev.pointerType === 'touch' || !relief || !pieces.length) return;
    var r = toile.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top, t = ev.timeStamp / 1000;
    var dt = t - souris.t;
    if (dt > 0 && dt < 0.2) { souris.vx = Math.max(-900, Math.min(900, (x - souris.x) / dt)); souris.vy = Math.max(-900, Math.min(900, (y - souris.y) / dt)); } else { souris.vx = souris.vy = 0; }
    souris.x = x; souris.y = y; souris.t = t;
    if (x < -MAIN || x > L + MAIN || y < -MAIN || y > H + MAIN) return;
    var touche = false, D = MAIN + R;
    for (var k = 0; k < pieces.length; k++) {
      var p = pieces[k], dx = p.x - x, dy = p.y - y, d2 = dx * dx + dy * dy;
      if (d2 >= D * D) continue;
      var d = Math.sqrt(d2) || 1;
      p.dort = false; p.calme = 0;
      p.vx = souris.vx * 0.55 + dx / d * 150; p.vy = souris.vy * 0.55 + dy / d * 150 - 60;
      touche = true;
    }
    if (touche) reveillerTout();
  }

  // ── Un clic sur le tas : une poignée jaillit ──
  function jaillir(ev) {
    if (ev.button > 0 || ev.target !== tas || !relief) return;
    var r = toile.getBoundingClientRect(), x = Math.max(R, Math.min(L - R, ev.clientX - r.left)), y = ev.clientY - r.top;
    y = Math.min(y, decor(x, 0) - R - 1);
    for (var k = 0, n = TELEPHONE.matches ? POIGNEE_TELEPHONE : POIGNEE; k < n; k++)
      ajouter(x + (Math.random() - 0.5) * 16, y - Math.random() * 10, (Math.random() - 0.5) * 380, -260 - Math.random() * 260);
    reveillerTout();
  }

  // ── Mise en place : la toile se pose quand on approche de l'étage (rien avant : ni toile, ni image) ──
  function installer() {
    tas.parentNode.insertBefore(toile, tas.nextSibling);
    if (getComputedStyle(toile).position !== 'absolute') { toile.parentNode.removeChild(toile); return; } // (sans style/or.css : on ne fait rien)
    salle.classList.add('or-vivant');
    poser();
    var img = new Image();
    img.onload = function () { gemmes = img; };
    img.src = 'images/gemmes.webp';
    if ('ResizeObserver' in window) new ResizeObserver(function () { poser(); reveillerTout(); }).observe(salle);
    abonne = scene.inscrire({ tour: tour, el: toile, marge: '60px' });
    salle.addEventListener('pointermove', pousser, { passive: true });
    salle.addEventListener('pointerdown', jaillir, { passive: true });
    scene.arrivee(tas, { haut: HAUT, presse: 0.35 }, function () {
      if (moinsAnimer.matches || !relief) return;
      aSemer = TELEPHONE.matches ? PLUIE_TELEPHONE : PLUIE; semeA = performance.now() / 1000;
      reveillerTout();
    }, function () {});
  }
  var approche = new IntersectionObserver(function (vues) {
    if (!vues[vues.length - 1].isIntersecting) return;
    approche.disconnect();
    if (tas.complete) installer(); else tas.addEventListener('load', installer, { once: true });
  }, { rootMargin: '700px 0px' });
  approche.observe(salle);

  window.STONEHIVE_OR = { etat: function () { return { pieces: pieces.length, eveillees: pieces.filter(function (p) { return !p.dort; }).length, pluie: aSemer }; } };
})();

// SITE18 — les cachettes des nains curieux (js/curieux.js), choisies à la main, comme les salles de js/zones.js.
// Une cachette = le bord d'un cadre de la page d'où une tête de nain peut sortir, toujours du côté vide (jamais sur un texte).
//   sur : le cadre (sélecteur CSS) ; no : lequel, quand il y en a plusieurs (0 = le premier) ;
//   bord : 'haut' (la tête monte de derrière le bord du haut), 'droite' ou 'gauche' (le nain se penche de derrière le côté) ;
//   ou : où le long du bord, de 0 à 1 (bord du haut : de gauche à droite ; côtés : de haut en bas, la place de ses pieds) ;
//   dedans : (px) le bord qui le coupe est en retrait de tant dans le cadre (cadre dessiné avec une marge, parchemin penché) ;
//   derriere : le nain passe derrière le dessin (le tas d'or), dedansPart : le retrait en part de la hauteur du dessin ;
//   fixe : le cadre ne défile pas avec la page (la plaque du compteur).
// Avant chaque sortie, js/curieux.js vérifie de toute façon que la place est libre (ni texte, ni image, ni puits) et à l'écran.
window.STONEHIVE_CACHETTES = [
  // les quatre enseignes d'étage : entre leurs deux chaînes
  { sur: '.tete > .enseigne', no: 0, bord: 'haut', ou: 0.5 },
  { sur: '.tete > .enseigne', no: 1, bord: 'haut', ou: 0.3 },
  { sur: '.tete > .enseigne', no: 2, bord: 'haut', ou: 0.68 },
  { sur: '.tete > .enseigne', no: 3, bord: 'haut', ou: 0.4 },
  // la fenêtre sur le fort : au-dessus de sa poutre
  { sur: '.fenetre', no: 0, bord: 'haut', ou: 0.3, dedans: 16 },
  // quatre des six images de « ce que vous faites » : le haut du cadre, ou le côté sans texte
  { sur: '.point-image.cadre', no: 0, bord: 'haut', ou: 0.8 },
  { sur: '.point-image.cadre', no: 1, bord: 'droite', ou: 0.5 },
  { sur: '.point-image.cadre', no: 3, bord: 'haut', ou: 0.22 },
  { sur: '.point-image.cadre', no: 4, bord: 'haut', ou: 0.6 },
  // les deux parchemins (penchés d'un demi-degré : le bord est pris un peu en retrait)
  { sur: '.chronique-page', no: 0, bord: 'haut', ou: 0.12, dedans: 6 },
  { sur: '.lettre', no: 0, bord: 'haut', ou: 0.86, dedans: 6 },
  // deux des cartes du nain suivi
  { sur: '.suivi', no: 1, bord: 'haut', ou: 0.85 },
  { sur: '.suivi', no: 3, bord: 'haut', ou: 0.12 },
  // le tas d'or : derrière sa pente
  { sur: '.tas', no: 0, bord: 'haut', ou: 0.74, derriere: true, dedansPart: 0.3 },
  // la plaque du compteur, à côté du puits
  { sur: '.compteur', no: 0, bord: 'droite', ou: 1.25, fixe: true },
  // le pied de page : par-dessus ses planches
  { sur: '.pied', no: 0, bord: 'haut', ou: 0.14 },
];

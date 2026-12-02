// SITE07 — les salles de l'illustration de l'entrée (images/montagne.webp), tracées à la main.
// Chaque point est en POURCENTAGES de l'image : [gauche, haut], de 0 à 100. L'image fait 1376 × 768 : un point relevé en
// pixels (x, y) s'écrit [x / 13.76, y / 7.68]. Une salle peut avoir plusieurs formes (les deux dortoirs).
//   nom : la clé du texte (textes/fr.js, textes/en.js) ; vers : l'étage de la page où un clic descend ; etage : son numéro.
// Le comportement (éclairer, nommer, descendre) est dans js/montagne.js.
window.STONEHIVE_ZONES = [
  { nom: 'zone_dortoirs', vers: 'salles', etage: 1, formes: [
    [[39.2, 26.7], [46.7, 26.7], [48.5, 30.2], [48.5, 37.1], [47.2, 39.3], [38.9, 39.3], [37.4, 36.5], [37.4, 30.2]],
    [[30.5, 39.1], [38.5, 39.1], [40.1, 42.3], [40.1, 51.0], [38.5, 54.0], [30.5, 54.0], [28.6, 50.8], [28.6, 42.3]],
  ] },
  { nom: 'zone_forge', vers: 'ateliers', etage: 2, formes: [
    [[48.0, 39.3], [57.0, 39.3], [58.7, 43.0], [58.7, 50.1], [57.0, 53.6], [48.0, 53.6], [46.3, 50.1], [46.3, 43.0]],
  ] },
  { nom: 'zone_taverne', vers: 'taverne', etage: 1, formes: [
    [[58.1, 51.7], [66.5, 51.7], [68.7, 55.3], [68.7, 63.8], [66.7, 67.3], [58.1, 67.3], [56.3, 64.1], [56.3, 55.3]],
  ] },
  { nom: 'zone_tresor', vers: 'tresor', etage: 5, formes: [
    [[73.4, 51.2], [80.8, 51.2], [82.1, 53.4], [82.1, 62.2], [72.1, 62.2], [72.1, 53.6]],
  ] },
  { nom: 'zone_champignonniere', vers: 'profondeurs', etage: 3, formes: [
    [[34.9, 70.3], [43.6, 70.3], [45.5, 73.6], [45.5, 82.0], [43.6, 85.3], [34.9, 85.3], [33.1, 82.3], [33.1, 73.6]],
  ] },
  { nom: 'zone_grande_salle', vers: 'archives', etage: 4, formes: [
    [[70.1, 64.1], [87.6, 64.1], [89.4, 67.4], [89.4, 85.3], [68.5, 85.3], [68.5, 67.4]],
  ] },
  { nom: 'zone_porte', vers: 'salles', etage: 1, formes: [
    [[13.2, 73.7], [23.1, 73.7], [23.1, 90.1], [13.2, 90.1]],
  ] },
];

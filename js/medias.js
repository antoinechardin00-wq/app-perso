// Images des exercices. Une ligne par exercice : identifiant de l'exercice → fichier dans le dossier medias/.
// Tant qu'un exercice n'a pas de ligne ici, l'application affiche un cadre vide à la place.
// Formats acceptés : .webp, .gif, .png, .jpg (image) ou .mp4, .webm (courte boucle vidéo, sans son).
// Exemple :  rowing: 'medias/rowing.webp',
export const MEDIAS = {
};

/** Balise à afficher pour un exercice, ou null s'il n'a pas encore d'image. */
export function media(id, nom, table = MEDIAS) {
  const f = table[id];
  if (!f) return null;
  const alt = `Démonstration : ${nom}`.replace(/"/g, '&quot;');
  return /\.(mp4|webm)$/i.test(f)
    ? `<video class="media" src="${f}" autoplay loop muted playsinline aria-label="${alt}"></video>`
    : `<img class="media" src="${f}" alt="${alt}" loading="lazy">`;
}

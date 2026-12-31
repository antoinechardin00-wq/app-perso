// Repas et courses : remplacements, besoins de la semaine, stock. Fonctions pures.
import { PETITS_DEJ, REPAS, DINERS, SHAKERS, MOMENT_SHAKER, CATEGORIES, ECHANGES } from './programme.js';

export const quantite = (q, unite) => {
  const n = (x) => String(Math.round(x * 10) / 10).replace('.', ',');
  if (unite === 'g') return q >= 1000 ? `${n(q / 1000)} kg` : `${n(q)} g`;
  if (unite === 'ml') return q >= 1000 ? `${n(q / 1000)} L` : `${n(q)} ml`;
  return n(q);
};
export const texteIngredients = (lignes) => lignes.map(([nom, q, unite]) => (unite === '' ? `${quantite(q, unite)} ${nom.toLowerCase()}` : `${nom} ${quantite(q, unite)}`)).join(' · ');

/** Par quoi peut-on remplacer cet aliment ? Même famille (protéine, féculent) ou échange simple. */
export function alternatives(nom) {
  for (const famille of Object.values(CATEGORIES)) if (famille[nom]) return Object.keys(famille).filter((x) => x !== nom);
  return ECHANGES[nom] || [];
}

/** Applique les choix « je n'en veux pas ». remplacements : { 'Poulet': 'Dinde' } ou { 'Lait': '-' } pour retirer sans remplacer. */
export function remplacer(lignes, remplacements = {}) {
  const out = [];
  for (const [nom, q, unite] of lignes) {
    const r = remplacements[nom];
    if (!r) { out.push([nom, q, unite]); continue; }
    if (r === '-') continue;
    const famille = Object.values(CATEGORIES).find((f) => f[nom] && f[r]);
    if (famille) { const ratio = q / famille[nom][0]; out.push([r, Math.round(famille[r][0] * ratio * 10) / 10, famille[r][1]]); } // même nombre de portions
    else out.push([r, q, unite]);
  }
  return out;
}

export const ingredientsDiner = (i, remplacements) => (DINERS[i].ingredients.length ? remplacer([...DINERS[i].ingredients, ...REPAS.diner.base], remplacements) : []);

/** Besoins de la semaine. choix : { petitdej, shaker }. Le repas du midi et le samedi soir ne sont pas comptés. */
export function besoins(choix = {}, remplacements = {}) {
  const total = new Map();
  const ajouter = (lignes, fois = 1) => { for (const [nom, q, unite] of remplacer(lignes, remplacements)) { const k = `${nom}|${unite}`; total.set(k, (total.get(k) || 0) + q * fois); } };
  ajouter((PETITS_DEJ[choix.petitdej] || PETITS_DEJ.express).ingredients, 7);
  ajouter((SHAKERS[choix.shaker] || SHAKERS.maison).ingredients, MOMENT_SHAKER.filter(Boolean).length);
  DINERS.forEach((d) => { if (d.ingredients.length) ajouter([...d.ingredients, ...REPAS.diner.base]); });
  return [...total.entries()].map(([k, q]) => { const [nom, unite] = k.split('|'); return { nom, quantite: q, unite, texte: quantite(q, unite) }; })
    .sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
}
export const listeCourses = besoins; // ancien nom

/** Ce qu'il reste à acheter une fois le stock déduit. stock : [{ nom, quantite, unite }]. */
export function aAcheter(liste, stock = []) {
  const cle = (nom, unite) => `${nom.trim().toLowerCase()}|${unite}`;
  const dispo = new Map();
  for (const s of stock) dispo.set(cle(s.nom, s.unite), (dispo.get(cle(s.nom, s.unite)) || 0) + Number(s.quantite || 0));
  return liste.map((x) => {
    const enStock = dispo.get(cle(x.nom, x.unite)) || 0, reste = Math.max(0, x.quantite - enStock);
    return { ...x, enStock, reste, texteReste: quantite(reste, x.unite) };
  });
}

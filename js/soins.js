// Soins, hygiène et compléments : données reprises de la routine naturelle du 24/11/2026, et fonctions pures.
// Rien ici n'est un avis médical. Les prix sont des relevés datés, pas des prix garantis.

const ETE = [4, 5, 6, 7, 8, 9];          // crème solaire : en gros d'avril à septembre
const HIVER = [10, 11, 12, 1, 2, 3, 4];  // vitamine D3 : d'octobre à avril

export const ROUTINES_SOINS = {
  matin: { id: 'matin', nom: 'Soins du matin', duree: 2, etapes: [
    { texte: 'Rince le visage à l\'eau tiède' },
    { texte: 'Une noisette de gel d\'aloe vera' },
    { texte: 'Crème solaire si tu restes longtemps dehors (indice UV à 3 ou plus)', mois: ETE },
    { texte: 'Déodorant, brossage des dents 2 min' },
  ] },
  soir: { id: 'soir', nom: 'Soins du soir', duree: 3, etapes: [
    { texte: 'Gel nettoyant doux sur le visage' },
    { texte: 'Gel d\'aloe vera, avec 2 gouttes de jojoba si la peau tire' },
    { texte: 'Brossage des dents 2 min, fil ou brossettes' },
  ] },
  sport: { id: 'sport', nom: 'Après le sport', duree: 0, etapes: [
    { texte: 'Douche au gel lavant dans l\'heure, surtout après la lutte et le JJB' },
    { texte: 'Shampooing doux si tu as transpiré de la tête' },
    { texte: 'Rashguard et bandes au lavage après chaque séance' },
  ] },
};

// controle : 'ok' = aucun ingrédient à risque pour un adulte dans le comparateur de l'UFC-Que Choisir ; 'non' = non contrôlé.
export const PRODUITS = [
  { id: 'nettoyant', usage: 'Nettoyant visage', nom: 'Aroma-Zone Gel nettoyant doux', detail: 'Tensioactifs doux d\'origine végétale, aloe vera, zinc. Sans parfum.', controle: 'ok', ou: 'Aroma-Zone (site ou boutiques)', prix: '', lien: 'https://www.aroma-zone.com/info/fiche-technique/base-neutre-gel-nettoyant-doux-prebiotique-zinc-concombre?ae=65' },
  { id: 'aloe', usage: 'Hydratant visage', nom: 'Aroma-Zone Gel natif d\'aloe vera', detail: '5 ingrédients, le jus d\'aloe vera en premier. Au frais, à finir dans les 3 mois après ouverture.', controle: 'ok', ou: 'Aroma-Zone', prix: '', lien: 'https://www.aroma-zone.com/info/fiche-technique/gel-natif-daloe-vera-bio-aroma-zone?sku=00829' },
  { id: 'jojoba', usage: 'Si la peau tire (hiver, piscine)', nom: 'Aroma-Zone Huile de jojoba', detail: 'Un seul ingrédient. 2 gouttes mélangées au gel d\'aloe vera.', controle: 'ok', ou: 'Aroma-Zone', prix: '', lien: 'https://www.aroma-zone.com/info/fiche-technique/huile-vegetale-jojoba-bio-aroma-zone?sku=00319' },
  { id: 'gel-corps', usage: 'Corps', nom: 'Avril Gel lavant neutre haute tolérance', detail: 'Bio, sans parfum. Supporte les douches répétées après le sport.', controle: 'ok', ou: 'Redcare Pharmacie', prix: '7,49 € les 500 ml', lien: 'https://www.redcare-pharmacie.fr/beaute/F00634200/avril-gel-lavant-neutre-haute-tolerance.htm' },
  { id: 'shampooing', usage: 'Cheveux', nom: 'Avril Shampooing douceur cheveux normaux bio', detail: 'Bio, à l\'avoine.', controle: 'non', ou: 'Atida', prix: '9,99 € les 250 ml', lien: 'https://www.atida.fr/avril-cheveux-shampoing-doux-bio-500ml.html' },
  { id: 'deodorant', usage: 'Déodorant', nom: 'Respire Roll-on peaux sensibles', detail: 'Sans aluminium ni bicarbonate. Contient un parfum.', controle: 'ok', ou: 'Respire (site de la marque)', prix: '', lien: 'https://www.respire.co/collections/deodorant' },
  { id: 'dentifrice', usage: 'Dents', nom: 'Coslys Dentifrice fluor protection intégrale', detail: 'Bio, fluor 1 450 ppm, xylitol.', controle: 'non', ou: 'Redcare Pharmacie', prix: '3,79 €', lien: 'https://www.redcare-pharmacie.fr/hygiene-et-sante/F00610014/coslys-dentifrice-protection-integrale.htm' },
  { id: 'solaire', usage: 'Soleil, d\'avril à septembre', nom: 'La Roche-Posay Anthelios UVmune 400 fluide invisible SPF 50', detail: 'Le seul produit non naturel conseillé : aucune crème solaire bio trouvée avec une protection confirmée par un test indépendant.', controle: 'non', ou: 'Pharmacie', prix: '', lien: '', mois: ETE },
];

export const REMPLACANTS = [
  ['Monsavon bio spray aloe vera', 'à la place du déodorant Respire', 'Classé premier par 60 Millions de consommateurs (2024), environ 4 €, en supermarché.'],
  ['Lavera Complete Care', 'à la place du dentifrice Coslys', 'Bio, fluor 1 400 ppm selon l\'étiquette, environ 3,65 €.'],
  ['Savon de Marseille ou d\'Alep', 'à la place du gel lavant Avril', 'Très bien pour le corps. À éviter sur le visage : trop décapant tous les jours.'],
];

// base : pris d'office. option : seulement si tu l'actives. moment : où la case apparaît dans la journée.
export const COMPLEMENTS = [
  { id: 'creatine', nom: 'Créatine 5 g', complet: 'Créatine monohydrate (Creapure)', dose: '5 g', quand: 'Chaque matin', moment: 'matin', base: true, naturel: 'Poudre pure, un seul ingrédient.', ou: 'Nutrimuscle', prix: '16,95 € les 150 g', lien: 'https://eu.nutrimuscle.com/fr/products/creatine-creapure-r-en-poudre' },
  { id: 'whey', nom: 'Whey 30 g', complet: 'Whey', dose: '30 g', quand: 'Dans le shaker, si tu prends la version Whey ou Complet', moment: 'shaker', base: true, naturel: 'Whey nature, sans arôme ni édulcorant : vérifie l\'étiquette.', ou: 'Nutrimuscle', prix: 'dès 36,95 € les 500 g', lien: 'https://eu.nutrimuscle.com/fr/products/whey-native-isolate' },
  { id: 'd3', nom: 'Vitamine D3', complet: 'Vitamine D3', dose: '1 000 à 2 000 UI', quand: 'Le matin, d\'octobre à avril', moment: 'matin', base: true, mois: HIVER, naturel: 'Gouttes de D3 dans de l\'huile, sans additif. La K2 n\'est pas nécessaire.', ou: 'Nutrimuscle ou pharmacie', prix: '', lien: '' },
  { id: 'omega3', nom: 'Oméga-3', complet: 'Oméga-3 (Epax)', dose: '1 g d\'EPA + DHA', quand: 'Avec le petit-déjeuner', moment: 'matin', option: true, condition: 'Seulement si tu ne manges pas de poisson gras 2 fois par semaine.', naturel: 'Par l\'alimentation : sardines ou maquereau.', ou: '', prix: '', lien: '' },
  { id: 'magnesium', nom: 'Magnésium', complet: 'Magnésium bisglycinate', dose: '300 mg', quand: 'Le soir', moment: 'soir', option: true, condition: 'Les semaines chargées.', naturel: 'Par l\'alimentation : amandes, chocolat noir, légumineuses.', ou: '', prix: '', lien: '' },
];

export const DATE_RELEVE = '2026-11-24'; // date des prix et des contrôles

/** Étapes d'une routine pour un mois donné (la crème solaire n'apparaît que d'avril à septembre). */
export const etapesRoutine = (id, mois) => ROUTINES_SOINS[id].etapes.filter((e) => !e.mois || e.mois.includes(mois)).map((e) => e.texte);

/** Compléments à cocher à un moment de la journée : ceux de base en saison, plus les options activées. */
export function complementsDuJour(options, mois, moment) {
  return COMPLEMENTS.filter((c) => c.moment === moment && (!c.mois || c.mois.includes(mois)) && (c.base || !!(options || {})[c.id]));
}

/** Produits et compléments marqués « à racheter », dans l'ordre des listes. */
export function aRacheter(racheter) {
  const r = racheter || {};
  return [...PRODUITS.map((p) => ({ id: p.id, nom: p.nom, ou: p.ou, prix: p.prix, lien: p.lien })), ...COMPLEMENTS.map((c) => ({ id: c.id, nom: c.complet, ou: c.ou, prix: c.prix, lien: c.lien }))].filter((x) => r[x.id]);
}

/** Résumé d'une semaine pour le bilan. */
export function resumeSoins(soins, dans) {
  const jours = Object.entries((soins || {}).faits || {}).filter(([d]) => dans(d));
  const compte = (k) => jours.filter(([, v]) => v[k]).length;
  return { matin: compte('matin'), soir: compte('soir'), sport: compte('sport'),
    options: COMPLEMENTS.filter((c) => c.option && ((soins || {}).options || {})[c.id]).map((c) => c.nom),
    racheter: aRacheter((soins || {}).racheter).map((x) => x.nom) };
}

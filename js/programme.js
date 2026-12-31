// Programme de reprise, version 5 (validée le 30/12/2026). Données seulement, aucune logique d'écran.

export const DEBUT = '2027-01-04'; // lundi de la semaine 1
export const VERSION_PROGRAMME = 5;
export const NB_SEMAINES = 12;

// ---------- dates (toujours en heure locale, format AAAA-MM-JJ) ----------
export const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const ajouterJours = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
export const ecartJours = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
export const indexJour = (s) => (parse(s).getDay() + 6) % 7; // 0 = lundi
export const lundiDe = (s) => ajouterJours(s, -indexJour(s));
const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
export const dateCourte = (s) => { const d = parse(s); return `${d.getDate()} ${MOIS[d.getMonth()]}`; };

export const PHASES = [
  { de: 1, a: 2, nom: 'Reprise', detail: 'Séries de départ, 3 répétitions en réserve partout.' },
  { de: 3, a: 3, nom: 'Montée', detail: 'Tu montes les répétitions vers le haut de chaque fourchette.' },
  { de: 4, a: 4, nom: 'Semaine allégée', detail: 'Moitié moins de séries.', allegee: true },
  { de: 5, a: 7, nom: 'Charge', detail: 'Tu ajoutes de la charge. 1 à 2 répétitions en réserve.' },
  { de: 8, a: 8, nom: 'Semaine allégée et tests', detail: 'Moitié moins de séries, puis les tests.', allegee: true },
  { de: 9, a: 11, nom: 'Variantes plus dures', detail: 'Pieds surélevés, jambes tendues, descentes plus lentes.' },
  { de: 12, a: 12, nom: 'Semaine allégée et tests', detail: 'Moitié moins de séries, puis les tests.', allegee: true },
];

/** Où en est-on dans le cycle à une date donnée. */
export function infoSemaine(jour) {
  const n = Math.floor(ecartJours(DEBUT, jour) / 7) + 1;
  if (n < 1) return { n, etat: 'avant', joursAvant: ecartJours(jour, DEBUT) };
  if (n > NB_SEMAINES) return { n, etat: 'apres' };
  return { n, etat: 'cycle', phase: PHASES.find((p) => n >= p.de && n <= p.a) };
}

// ---------- exercices ----------
// unite : 'reps' ou 's' (tenue en secondes). charge : kg par haltère au départ, null = poids du corps.
const ex = (id, nom, sert, consigne, series, min, max, o = {}) =>
  ({ id, nom, sert, consigne, series, min, max, unite: o.unite || 'reps', charge: o.charge ?? null, repos: o.repos ?? 90, cote: !!o.cote, principal: !!o.principal });

export const SEANCES = {
  A: { id: 'A', nom: 'Séance A · Haut du corps, force', duree: 50, exercices: [
    ex('rowing', 'Rowing à un bras avec haltère', 'Muscler le dos', 'Main libre et genou sur la chaise, dos plat. Tu tires le coude vers la hanche.', 4, 8, 10, { charge: 12, cote: true, principal: true }),
    ex('pompes', 'Pompes sur ta planche, descente en 3 s', 'Pectoraux, amplitude', 'Poitrine au plus bas, corps gainé.', 4, 8, 10, { repos: 120, principal: true }),
    ex('developpe', 'Développé haltères debout', 'Force des épaules', 'Haltères aux épaules, tu pousses au-dessus de la tête, fessiers serrés, sans cambrer.', 3, 8, 10, { charge: 8, repos: 120, principal: true }),
    ex('lsit', 'L-sit', 'Figure, abdos', 'Mains sur les poignées de ta planche ou sur deux chaises, genoux pliés au départ.', 4, 8, 10, { unite: 's', repos: 60 }),
    ex('chandelle', 'Chandelle', 'Abdos', 'Allongé, mains accrochées derrière la tête à un meuble lourd. Bas du dos collé au sol à la descente, en 3 s.', 3, 6, 8, { repos: 75 }),
    ex('roue', 'Roue abdominale, à genoux', 'Tronc solide pour le combat', 'Dos rond, tu vas aussi loin que tu peux revenir sans creuser le dos.', 3, 6, 8, { repos: 60 }),
  ] },
  C: { id: 'C', nom: 'Séance C · Jambes et bas du dos', duree: 50, exercices: [
    ex('pistol', 'Pistol squat', 'Force, équilibre, amplitude', 'Talon au sol, descente contrôlée.', 4, 8, 8, { repos: 120, cote: true, principal: true }),
    ex('bulgare', 'Fente bulgare aux haltères', 'Cuisses et fessiers', 'Pied arrière sur la chaise, un haltère dans chaque main, genou arrière qui descend bas.', 3, 8, 10, { charge: 8, cote: true, principal: true }),
    ex('rdl', 'Soulevé de terre roumain aux haltères', 'Arrière des cuisses, fessiers, bas du dos', 'Bras tendus, tu recules les fesses et tu descends les haltères le long des jambes, dos plat, en 3 s.', 3, 10, 12, { charge: 10, principal: true }),
    ex('nordic', 'Nordic curl', 'Prévention des ischios', 'À genoux sur un coussin, pieds calés sous le lit, descente en 4 s. Pas la place : curl glissé sur une serviette.', 2, 3, 5),
    ex('mollets', 'Mollets sur une marche, une jambe', 'Tendon d\'Achille, course', 'Une marche ou un gros livre. Pause de 2 s en bas.', 3, 12, 15, { repos: 45, cote: true }),
    ex('copenhagen', 'Gainage Copenhagen', 'Prévention de l\'aine', 'Sur le côté, jambe du dessus posée sur la chaise, tu décolles le bassin.', 2, 15, 15, { unite: 's', repos: 45, cote: true }),
  ] },
  B: { id: 'B', nom: 'Séance B · Figures, muscle et abdos', duree: 55, exercices: [
    ex('poirier', 'Poirier ventre au mur', 'Figure, épaules', 'Mains à 20 cm du mur, corps aligné, ventre rentré.', 4, 15, 20, { unite: 's', repos: 45 }),
    ex('pike', 'Pompes pike', 'Force des épaules', 'Fesses en l\'air, tête qui descend entre les mains. Pieds au sol, puis sur la chaise.', 4, 6, 8, { repos: 120, principal: true }),
    ex('rowing-b', 'Rowing à un bras avec haltère', 'Muscler le dos', 'Comme le lundi, un peu plus léger et plus lent.', 3, 10, 12, { charge: 10, cote: true }),
    ex('archer', 'Pompes archer sur ta planche', 'Force, vers la pompe à un bras', 'Mains très écartées, tu descends sur un bras pendant que l\'autre reste tendu.', 3, 5, 6, { cote: true }),
    ex('laterales', 'Élévations latérales aux haltères', 'Largeur des épaules', 'Haltères légers, bras qui montent à l\'horizontale sans élan.', 3, 12, 15, { charge: 4, repos: 45 }),
    ex('hollow', 'Hollow body', 'Abdos, base du poirier', 'Allongé, bas du dos écrasé au sol, épaules et jambes décollées.', 3, 20, 30, { unite: 's', repos: 45 }),
    ex('chandelle-b', 'Chandelle', 'Abdos', 'Comme le lundi.', 3, 6, 8, { repos: 75 }),
  ] },
};

// Séances sans saisie détaillée : une liste et un bouton « fait ».
export const SIMPLES = {
  routine: { id: 'routine', nom: 'Routine du soir', duree: 6, points: ['Squat profond · 2 min', 'Fente basse · 45 s par côté', 'Pike assis · 60 s', 'Pont · 3 × 10 s'] },
  souplesse: { id: 'souplesse', nom: 'Souplesse du dimanche', duree: 20, points: ['Squat profond · 2 min', 'Écart assis (pancake) · 3 × 45 s', 'Pike assis · 3 × 45 s, puis contracter-relâcher', 'Fente basse · 2 × 45 s par côté', 'Pont complet · 3 × 15–20 s'] },
  matin: { id: 'matin', nom: 'Étirements du matin', duree: 3, points: ['Chat-vache, à quatre pattes · 8 allers-retours', 'Squat profond · 1 min', 'Rotation du haut du dos, à quatre pattes · 5 par côté', 'Cercles de hanches · 8 par côté'] },
  cou: { id: 'cou', nom: 'Cou', duree: 8, points: ['Extension au harnais · 2 × 12–15, départ 2 kg', 'Flexion sans charge · 2 × 10–12', 'Inclinaison sans charge · 2 × 10–12 par côté'] },
};

// La semaine type, lundi en premier.
export const SEMAINE = [
  { court: 'Lun', jour: 'Lundi', type: 'renfo', seance: 'A', quoi: 'Séance A · Haut du corps', detail: 'Chez toi · 50 min' },
  { court: 'Mar', jour: 'Mardi', type: 'club', quoi: 'Lutte MMA', detail: 'Club · 20 h 30 · vu avec ton coach' },
  { court: 'Mer', jour: 'Mercredi', type: 'renfo', seance: 'C', quoi: 'Séance C · Jambes', detail: 'Chez toi · 50 min, puis cou 8 min' },
  { court: 'Jeu', jour: 'Jeudi', type: 'club', quoi: 'Boxe thaï ou boxe anglaise', detail: 'Club · vu avec ton coach' },
  { court: 'Ven', jour: 'Vendredi', type: 'renfo', seance: 'B', quoi: 'Séance B · Figures et abdos', detail: 'Chez toi · 55 min' },
  { court: 'Sam', jour: 'Samedi', type: 'club', quoi: 'Course, puis JJB', detail: 'Course à 8 h 30 : 35 à 40 min faciles, fractionné une semaine sur deux · club à 12 h 15' },
  { court: 'Dim', jour: 'Dimanche', type: 'souple', simple: 'souplesse', quoi: 'Souplesse', detail: 'Chez toi · 20 min · natation en option' },
];

// ---------- repas (plan simple : 3 repas et 1 shaker). Quantités de l'ancien plan, à recalculer après la pesée. ----------
// ingredients : [nom, quantité, unité]. Unité '' = à la pièce.
export const PETITS_DEJ = {
  express: { id: 'express', nom: 'Express', contenu: 'Flocons d\'avoine 60 g, lait 250 ml, 1 banane. 2 minutes au micro-ondes, ou préparé la veille au frigo.', ingredients: [['Flocons d\'avoine', 60, 'g'], ['Lait', 250, 'ml'], ['Bananes', 1, '']] },
  emporter: { id: 'emporter', nom: 'À emporter', contenu: '2 tranches de pain complet, beurre de cacahuète, 1 banane. À manger en route.', ingredients: [['Pain complet, tranches', 2, ''], ['Beurre de cacahuète', 20, 'g'], ['Bananes', 1, '']] },
  oeufs: { id: 'oeufs', nom: 'Œufs', contenu: '3 œufs brouillés et 2 tranches de pain complet. 5 minutes.', ingredients: [['Œufs', 3, ''], ['Pain complet, tranches', 2, '']] },
};
export const REPAS = {
  petitdej: { id: 'petitdej', moment: 'Matin', nom: 'Petit-déjeuner' },
  midi: { id: 'midi', moment: 'Midi', nom: 'Repas du midi',
    entreprise: 'Restaurant d\'entreprise. Viande ou poisson : 150 à 180 g, la taille de ta main. Féculents : la moitié de l\'assiette. Légumes : un quart. Un laitage.',
    ecole: 'Gamelle : poulet 180 g, riz 120 g cru, légumes 200 g. Ou un sandwich au poulet ou au thon, avec un fruit.' },
  diner: { id: 'diner', moment: 'Soir', nom: 'Repas du soir', contenu: 'Protéine 180 g, féculent 110 g cru, légumes, 1 cuillère à soupe d\'huile d\'olive, fromage blanc ou skyr 150 g.',
    base: [['Légumes, frais ou surgelés', 200, 'g'], ['Huile d\'olive', 10, 'ml'], ['Fromage blanc ou skyr', 150, 'g']] },
};
// Plat du soir, lundi en premier.
const POISSON = 'Poisson gras en boîte, maquereau ou sardines';
// Trois idées par plat, avec les mêmes aliments et les mêmes quantités. [titre, comment faire]
const R_POULET = [
  ['Riz sauté au poulet', 'Poulet en dés à la poêle 6 min, tu ajoutes le riz cuit et les légumes, un filet de sauce soja, 3 min à feu vif.'],
  ['Poulet au curry rapide', 'Poulet en morceaux doré à l\'huile, une cuillère de curry, le fromage blanc hors du feu pour la sauce. Riz et légumes à côté.'],
  ['Tout sur une plaque', 'Poulet et légumes en morceaux, huile, sel, 25 min au four à 200 °C. Le riz cuit pendant ce temps.'],
];
const R_BOEUF = [
  ['Pâtes à la bolognaise', 'Bœuf haché doré avec un oignon, coulis de tomate, 10 min à feu doux. Légumes en dés dans la sauce.'],
  ['Pâtes tout-en-un', 'Dans une seule casserole : bœuf doré, pâtes crues, légumes, eau à hauteur. 12 min en remuant, jusqu\'à ce que l\'eau soit absorbée.'],
  ['Boulettes à la poêle', 'Bœuf haché salé, roulé en boulettes, 8 min à la poêle. Pâtes à l\'huile d\'olive et légumes à côté.'],
];
const R_POISSON = [
  ['Patate douce farcie', 'Patate douce entière 8 min au micro-ondes, ouverte en deux, garnie de poisson émietté et de fromage blanc citronné.'],
  ['Frites de patate douce et rillettes', 'Patate douce en bâtonnets, huile, 25 min au four. Poisson écrasé avec le fromage blanc et du citron, pour tremper.'],
  ['Écrasé de patate douce', 'Patate douce cuite à l\'eau 15 min, écrasée à la fourchette avec l\'huile. Poisson réchauffé à la poêle, légumes à côté.'],
];
const R_OEUFS = [
  ['Frittata de pâtes', 'Pâtes cuites et légumes dans une poêle huilée, œufs battus par-dessus, 6 min à couvert.'],
  ['Pâtes façon carbonara, sans lardons', 'Hors du feu, tu mélanges les pâtes chaudes avec les œufs battus et du poivre. Ajoute du fromage râpé si tu en as.'],
  ['Omelette aux légumes', 'Légumes revenus 5 min, œufs battus versés dessus, omelette pliée. Pâtes à l\'huile d\'olive à côté.'],
];
// Familles d'aliments : une portion de chacun. Sert à remplacer un aliment par un autre de la même famille.
export const CATEGORIES = {
  proteine: { 'Poulet': [180, 'g'], 'Dinde': [180, 'g'], 'Bœuf haché': [180, 'g'], [POISSON]: [180, 'g'], 'Thon en boîte': [180, 'g'], 'Œufs': [4, ''], 'Lentilles sèches': [100, 'g'] },
  feculent: { 'Riz': [110, 'g'], 'Pâtes': [110, 'g'], 'Semoule': [110, 'g'], 'Patate douce': [350, 'g'], 'Pommes de terre': [350, 'g'] },
};
// Échanges simples, à quantité égale.
export const ECHANGES = { 'Lait': ['Boisson végétale'], 'Bananes': ['Pommes'], 'Fromage blanc ou skyr': ['Yaourt nature'], 'Flocons d\'avoine': ['Muesli sans sucre'], 'Légumes, frais ou surgelés': ['Légumes en conserve'] };
export const DINERS = [
  { nom: 'Poisson gras · patate douce', ingredients: [[POISSON, 180, 'g'], ['Patate douce', 350, 'g']], recettes: R_POISSON },
  { nom: 'Poulet · riz', ingredients: [['Poulet', 180, 'g'], ['Riz', 110, 'g']], recettes: R_POULET },
  { nom: 'Bœuf · pâtes', ingredients: [['Bœuf haché', 180, 'g'], ['Pâtes', 110, 'g']], recettes: R_BOEUF },
  { nom: 'Poulet · riz', ingredients: [['Poulet', 180, 'g'], ['Riz', 110, 'g']], recettes: R_POULET },
  { nom: 'Maquereau · patate douce', ingredients: [[POISSON, 180, 'g'], ['Patate douce', 350, 'g']], recettes: R_POISSON },
  { nom: 'Libre, avec une protéine', ingredients: [], recettes: [] },
  { nom: 'Œufs · pâtes', ingredients: [['Œufs', 4, ''], ['Pâtes', 110, 'g']], recettes: R_OEUFS },
];
export const SHAKERS = {
  achete: { id: 'achete', nom: 'Whey', contenu: 'Acheté. Whey 30 g dans 300 ml de lait ou d\'eau. Environ 35 g de protéines et 260 kcal avec du lait.', ingredients: [['Whey', 30, 'g'], ['Lait', 300, 'ml']] },
  maison: { id: 'maison', nom: 'Fait maison', contenu: 'Sans poudre. Lait 300 ml, fromage blanc 150 g, flocons d\'avoine 60 g, 1 banane, mixés. Environ 30 g de protéines et 540 kcal.', ingredients: [['Lait', 300, 'ml'], ['Fromage blanc ou skyr', 150, 'g'], ['Flocons d\'avoine', 60, 'g'], ['Bananes', 1, '']] },
  complet: { id: 'complet', nom: 'Complet', contenu: 'Whey 30 g, flocons d\'avoine 80 g, lait 300 ml, 1 banane, mixés. Environ 45 g de protéines et 660 kcal : pour prendre du poids.', ingredients: [['Flocons d\'avoine', 80, 'g'], ['Whey', 30, 'g'], ['Lait', 300, 'ml'], ['Bananes', 1, '']] },
};
// Moment du shaker, lundi en premier. null = pas de shaker ce jour-là.
export const MOMENT_SHAKER = ['Vers 16 h 30', 'Après le combat', 'Vers 16 h 30', 'Vers 16 h 30', 'Vers 16 h 30', 'Après la course', null];
// Les compléments sont dans soins.js.
// Boissons : volumes en millilitres.
export const VERRES_EAU = [{ nom: 'Verre', ml: 250 }, { nom: 'Gourde', ml: 500 }, { nom: 'Bouteille', ml: 1000 }];
export const CAFES = { expresso: { id: 'expresso', nom: 'Expresso', ml: 50 }, allonge: { id: 'allonge', nom: 'Allongé', ml: 120 }, grand: { id: 'grand', nom: 'Mug', ml: 250 } };
export const TASSE_THE = 200;

/** Tous les exercices saisissables, à plat. */
// Échauffement unique avant chaque séance de renfo, et cardio en option après les séances du haut du corps (jamais après les jambes).
export const ECHAUFFEMENT = { duree: 5, points: ['Corde à sauter · 2 min', '15 écartés à l\'élastique', 'Cercles de hanches', '2 séries légères du premier exercice'] };
export const CARDIO_OPTION = { seances: ['A', 'B'], texte: 'En option après la séance : 8 × 30 s de corde à sauter, 30 s de repos entre chaque.' };
export const TOUS_EXERCICES = Object.values(SEANCES).flatMap((s) => s.exercices.map((e) => ({ ...e, seance: s.id })));
export const fourchette = (e) => (e.min === e.max ? `${e.min}` : `${e.min}–${e.max}`) + (e.unite === 's' ? ' s' : '');

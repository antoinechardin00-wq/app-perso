// Stockage local : un seul document d'état dans IndexedDB, avec repli sur localStorage puis sur la mémoire.
import { SEUILS_DEPART } from './regles.js';
import { TOUS_EXERCICES } from './programme.js';

export const STRUCTURE = 1; // numéro de version du format des données
const NOM = 'app-perso', MAGASIN = 'etat', CLE = 'etat';

export function etatInitial() {
  const charges = {};
  for (const e of TOUS_EXERCICES) if (e.charge !== null) charges[e.id] = e.charge;
  return {
    structure: STRUCTURE,
    profil: { taille: '', materiel: 'Haltères réglables, élastiques, roue, planche à pompes, corde à sauter' },
    seuils: { ...SEUILS_DEPART },
    charges,          // charge de travail actuelle par exercice
    seances: [],      // séances terminées
    enCours: null,    // séance commencée, pas encore terminée
    simples: {},      // { 'AAAA-MM-JJ': { routine: true, matin: true, ... } }
    repas: {},        // { 'AAAA-MM-JJ': { petitdej: true, midi: true, diner: true, shaker: 'achete' | 'maison', creatine: true, d3: true } }
    boissons: {},     // { 'AAAA-MM-JJ': { eau: [250, 500], the: 2, cafe: ['expresso'] } } : eau en millilitres
    typesJour: {},    // { 'AAAA-MM-JJ': 'ecole' | 'entreprise' }
    choix: { petitdej: 'express', shaker: 'maison' }, // habitudes, pour l'affichage et la liste de courses
    stock: [],        // ce qu'il a chez lui : [{ nom, quantite, unite }]
    remplacements: {}, // { 'Poulet': 'Dinde' } ou { 'Lait': '-' } pour retirer sans remplacer
    gouts: { aime: [], naime: ['Saumon', 'Porc'] },
    soins: { faits: {}, racheter: {}, options: {} }, // faits : { 'AAAA-MM-JJ': { matin, soir, sport } } · racheter : { idProduit: true } · options : { omega3: true }
    courses: {},      // { 'AAAA-MM-JJ du lundi': { 'Lait': true } } : articles cochés
    points: {},       // { 'AAAA-MM-JJ': { coucher, lever, sommeil, energie, courbatures, stress, zone, poids } }
    allegements: {},  // { 'AAAA-MM-JJ': true } : séance allégée acceptée ce jour-là
    decisions: [],    // historique : { date, cle, choix, texte }
    dernierExport: null,
    maj: 0,           // horodatage du dernier enregistrement
  };
}

/** Complète un état lu (ancien ou importé) avec les champs manquants. Refuse un format plus récent. */
export function normaliser(lu) {
  if (!lu || typeof lu !== 'object' || Array.isArray(lu)) throw new Error('Ce texte n\'est pas une sauvegarde de l\'application.');
  if (typeof lu.structure !== 'number') throw new Error('Sauvegarde sans numéro de version.');
  if (lu.structure > STRUCTURE) throw new Error('Cette sauvegarde vient d\'une version plus récente de l\'application.');
  const base = etatInitial();
  const etat = { ...base, ...lu, structure: STRUCTURE };
  etat.seuils = { ...base.seuils, ...(lu.seuils || {}) };
  etat.charges = { ...base.charges, ...(lu.charges || {}) };
  for (const k of ['seances', 'decisions']) if (!Array.isArray(etat[k])) etat[k] = [];
  etat.choix = { ...base.choix, ...(lu.choix || {}) };
  etat.gouts = { aime: [...((lu.gouts || {}).aime || base.gouts.aime)], naime: [...((lu.gouts || {}).naime || base.gouts.naime)] };
  if (!Array.isArray(etat.stock)) etat.stock = [];
  { const s = lu.soins && typeof lu.soins === 'object' ? lu.soins : {}; etat.soins = { faits: { ...(s.faits || {}) }, racheter: { ...(s.racheter || {}) }, options: { ...(s.options || {}) } }; }
  if (!etat.remplacements || typeof etat.remplacements !== 'object') etat.remplacements = {};
  for (const k of ['simples', 'repas', 'boissons', 'typesJour', 'courses', 'points', 'allegements', 'profil']) if (!etat[k] || typeof etat[k] !== 'object') etat[k] = base[k];
  return etat;
}

// Une seule connexion, gardée ouverte : l'écriture part dès l'appui, sans attendre une réouverture.
let base = null;
function ouvrir() {
  if (base) return Promise.resolve(base);
  return new Promise((ok, ko) => {
    const r = indexedDB.open(NOM, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(MAGASIN);
    r.onsuccess = () => { base = r.result; base.onclose = base.onversionchange = () => { try { base.close(); } catch (e) { /* déjà fermée */ } base = null; }; ok(base); };
    r.onerror = () => ko(r.error);
  });
}
function transaction(db, mode, fn) {
  return new Promise((ok, ko) => {
    const tx = db.transaction(MAGASIN, mode);
    const r = fn(tx.objectStore(MAGASIN));
    tx.oncomplete = () => ok(r.result);
    tx.onerror = tx.onabort = () => ko(tx.error);
  });
}
const requete = (mode, fn) => (base ? transaction(base, mode, fn) : ouvrir().then((db) => transaction(db, mode, fn)));

let mode = 'indexeddb'; // 'indexeddb' | 'localstorage' | 'memoire'
export const modeStockage = () => mode;

// Deux copies : IndexedDB (principale) et localStorage (écrite tout de suite, au cas où l'app est fermée
// dans la milliseconde qui suit un appui). Au chargement, on garde la plus récente des deux.
function lireSecours() {
  try { const brut = localStorage.getItem(NOM); return brut ? normaliser(JSON.parse(brut)) : null; } catch (e) { return null; }
}

export async function charger() {
  let principal = null;
  try { const lu = await requete('readonly', (s) => s.get(CLE)); principal = lu ? normaliser(lu) : null; }
  catch (e) { mode = 'localstorage'; }
  const secours = lireSecours();
  if (mode === 'localstorage') { try { localStorage.setItem(`${NOM}-test`, '1'); localStorage.removeItem(`${NOM}-test`); } catch (e) { mode = 'memoire'; } }
  // À horodatage égal, la copie de secours gagne : elle est écrite en premier, donc jamais en retard.
  if (principal && secours) return (secours.maj || 0) >= (principal.maj || 0) ? secours : principal;
  return principal || secours || etatInitial();
}

export async function sauver(etat) {
  etat.maj = Date.now();
  let secoursOk = false;
  try { localStorage.setItem(NOM, JSON.stringify(etat)); secoursOk = true; } catch (e) { /* quota ou stockage refusé */ }
  try {
    if (mode === 'indexeddb') await requete('readwrite', (s) => s.put(etat, CLE));
    return mode === 'indexeddb' || secoursOk;
  } catch (e) { return secoursOk; }
}

// Écrans de l'application. Les règles sont dans regles.js, les données du programme dans programme.js.
import { SEANCES, SIMPLES, SEMAINE, PHASES, NB_SEMAINES, DEBUT, VERSION_PROGRAMME, TOUS_EXERCICES, REPAS, PETITS_DEJ, DINERS, SHAKERS, MOMENT_SHAKER, ECHAUFFEMENT, CARDIO_OPTION, VERRES_EAU, CAFES, TASSE_THE,
  iso, ajouterJours, indexJour, lundiDe, dateCourte, infoSemaine, fourchette } from './programme.js';
import { charger, sauver, etatInitial, normaliser, modeStockage, STRUCTURE } from './store.js';
import { alertesDuJour, progressions, dureeSommeil } from './regles.js';
import { texteBilan } from './bilan.js';
import { dernierePerf, preremplir, historique, pointsCourbe } from './progression.js';
import { ROUTINES_SOINS, PRODUITS, REMPLACANTS, COMPLEMENTS, DATE_RELEVE, etapesRoutine, complementsDuJour, aRacheter } from './soins.js';
import { media } from './medias.js';
import { besoins, aAcheter, alternatives, texteIngredients, ingredientsDiner, quantite } from './courses.js';

const VUES = ['aujourdhui', 'seance', 'planning', 'bilan', 'reglages', 'point', 'courses', 'progression', 'soins'];
const litres = (ml) => `${fr(Math.round(ml / 10) / 100)} L`;
const ZONES = ['Aucune', 'Épaule', 'Coude', 'Poignet', 'Bas du dos', 'Genou', 'Cheville'];
let etat;
let vue = 'aujourdhui';
let simpleOuvert = null;   // 'routine' | 'souplesse' | 'cou'
let brouillonPoint = null; // point du jour en cours de saisie
let decalageBilan = 0;     // 0 = semaine en cours, -1 = semaine précédente
let arme = null;           // bouton à double appui en attente de confirmation
let minuteur = null;       // { fin: horodatage }
let flash = '';
let sauvegardeTexte = '';  // JSON affiché dans Réglages
let importApercu = null;   // { etat, resume } ou { erreur }

const racine = document.getElementById('vue');
const jour = () => iso(new Date());
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fr = (n) => String(n).replace('.', ',');
const garder = async () => { if (!(await sauver(etat))) flash = 'Enregistrement impossible sur cet appareil : fais une sauvegarde dans Réglages.'; };
const fixerHash = (v) => { try { history.replaceState(null, '', '#' + v); } catch (e) { /* sans importance */ } };
const tag = (texte, ton = '') => `<span class="tag ${ton}">${esc(texte)}</span>`;

// ---------- séance en cours ----------
function demarrer(id) {
  const j = jour(), info = infoSemaine(j);
  const allegee = !!etat.allegements[j], moitie = info.etat === 'cycle' && info.phase.allegee;
  const reserve = info.etat === 'cycle' && info.n >= 5 ? 2 : 3;
  const exos = {};
  for (const e of SEANCES[id].exercices) {
    const n = moitie ? Math.ceil(e.series / 2) : Math.max(1, e.series - (allegee ? 1 : 0));
    const depart = preremplir(e, n, etat.charges[e.id], dernierePerf(etat.seances, e.id), reserve);
    exos[e.id] = { douleur: 0, note: '', chargePrevue: e.charge !== null ? (etat.charges[e.id] ?? null) : null, origine: depart.origine, series: depart.series };
  }
  etat.enCours = { date: j, seance: id, i: 0, debut: Date.now(), allegee: allegee || moitie, exos };
}
function terminer() {
  const c = etat.enCours;
  etat.seances.push({ date: c.date, seance: c.seance, version: VERSION_PROGRAMME, allegee: c.allegee, duree: Math.max(1, Math.round((Date.now() - c.debut) / 60000)), exos: c.exos });
  etat.seances.sort((a, b) => a.date.localeCompare(b.date));
  etat.enCours = null; minuteur = null;
  flash = 'Séance enregistrée.';
}
const resumeExo = (def, x) => {
  const faites = x.series.filter((s) => s.fait);
  return `prévu ${def.series} × ${fourchette(def)} · fait ${faites.length ? faites.map((s) => s.reps).join(' / ') : 'rien'}`;
};

/** « 10 / 9 / 8 à 12 kg », ou série par série si les kilos changent. */
const texteSeries = (def, series) => {
  const u = def.unite === 's' ? ' s' : '';
  const kilos = [...new Set(series.map((s) => (s.kg === '' || s.kg == null ? null : Number(s.kg))))];
  if (kilos.length === 1) return `${series.map((s) => s.reps).join(' / ')}${u}${kilos[0] !== null ? ` à ${fr(kilos[0])} kg` : ''}`;
  return series.map((s) => `${s.reps}${u} à ${fr(s.kg)} kg`).join(' / ');
};
const rappelDerniere = (e, x) => {
  const d = dernierePerf(etat.seances, e.id);
  if (!d) return '<p class="petit-texte">Première fois sur cet exercice : les cases partent du bas de la fourchette.</p>';
  const suite = x.origine === 'charge-montee' ? ` La charge est montée à ${fr(x.chargePrevue)} kg : les répétitions repartent du bas de la fourchette.`
    : x.origine === 'charge-changee' ? ` La charge du plan a changé : ${fr(x.chargePrevue)} kg.` : ' Les cases sont préremplies avec ces chiffres : corrige ce qui change.';
  return `<p class="rappel"><b>La dernière fois</b> (${dateCourte(d.date)}) : <span class="mono">${esc(texteSeries(e, d.series))}</span>.${suite}</p>`;
};

// ---------- vues ----------
function vueAujourdhui() {
  const j = jour(), info = infoSemaine(j), ij = indexJour(j), plan = SEMAINE[ij];
  const faite = etat.seances.find((s) => s.date === j);
  const toutes = alertesDuJour(etat, j, plan.type === 'renfo' && !faite);
  const alertes = toutes.filter((a) => a.type !== 'sauvegarde'), aSauver = toutes.find((a) => a.type === 'sauvegarde');
  const vues = new Set(etat.decisions.map((d) => d.cle));
  const props = progressions(etat.seances, etat.charges, etat.seuils).filter((p) => !vues.has(p.cle));
  const ou = info.etat === 'cycle' ? `Semaine ${info.n} sur ${NB_SEMAINES} · ${info.phase.nom}` : info.etat === 'avant' ? `Démarrage dans ${info.joursAvant} jour${info.joursAvant > 1 ? 's' : ''}` : 'Cycle terminé';

  // 1. la séance du jour, tout en haut
  let carte;
  if (plan.type === 'renfo') {
    const s = SEANCES[plan.seance];
    const bouton = etat.enCours ? `<a class="btn clair" href="#seance">Reprendre la séance</a>`
      : faite ? `<p class="fait">Séance faite aujourd'hui · ${faite.duree} min</p>`
      : `<button class="btn clair" data-a="demarrer" data-id="${s.id}">Commencer la séance</button>`;
    carte = `<p class="sur">Séance du jour</p><h2>${esc(s.nom)}</h2><p>Chez toi · ${s.duree} min · ${s.exercices.length} exercices${etat.allegements[j] ? ' · allégée' : ''}</p><small>Échauffement de ${ECHAUFFEMENT.duree} min au début.${CARDIO_OPTION.seances.includes(s.id) ? ` ${CARDIO_OPTION.texte}` : ''}</small>${bouton}`;
  } else if (plan.type === 'souple') {
    carte = `<p class="sur">Séance du jour</p><h2>Souplesse</h2><p>${esc(plan.detail)}</p><button class="btn clair" data-a="ouvrir-simple" data-id="souplesse">Voir la séance</button>`;
  } else {
    const type = etat.typesJour[j];
    const quoi = ij === 3 && type ? (type === 'ecole' ? 'Boxe thaï · 18 h 30' : 'Boxe anglaise · 19 h 30') : plan.quoi;
    carte = `<p class="sur">Séance du jour</p><h2>${esc(quoi)}</h2><p>${esc(plan.detail)}</p>`;
  }
  const avant = info.etat === 'avant' ? `<p class="note">Le cycle démarre le lundi ${dateCourte(DEBUT)}. D'ici là, tu peux essayer n'importe quelle séance dans l'onglet Séance.</p>` : '';

  // 2. la journée, dans l'ordre
  const r = etat.repas[j] || {}, s = etat.simples[j] || {};
  const typeJour = etat.typesJour[j];
  const ingDiner = ingredientsDiner(ij, etat.remplacements);
  const dinerChange = DINERS[ij].ingredients.some(([nom]) => etat.remplacements[nom]);
  const titreDiner = dinerChange ? ingDiner.slice(0, 2).map(([nom]) => nom.split(',')[0]).join(' · ') : DINERS[ij].nom;
  const pd = PETITS_DEJ[etat.choix.petitdej] || PETITS_DEJ.express;
  const b = { eau: [], the: 0, cafe: [], ...(etat.boissons[j] || {}) };
  const eau = b.eau.reduce((a, x) => a + x, 0);
  const cafes = Object.values(CAFES).map((c) => ({ ...c, n: b.cafe.filter((x) => x === c.id).length })).filter((c) => c.n);
  const selecteur = ij <= 4 ? `<div class="duo" role="group" aria-label="Type de journée">${[['ecole', 'Jour d\'école'], ['entreprise', 'Jour d\'entreprise']].map(([v, nom]) => `<button class="btn petit ${typeJour === v ? '' : 'contour'}" data-a="type-jour" data-v="${v}" aria-pressed="${typeJour === v}">${nom}</button>`).join('')}</div>` : '';
  const boissons = `<section class="carte"><div class="entete"><b>Eau</b><span class="mono">${litres(eau)} sur ${fr(etat.seuils.eauLitres)} L</span></div>
    <div class="trois">${VERRES_EAU.map((v) => `<button class="btn petit contour" data-a="eau" data-ml="${v.ml}">+ ${v.nom}<small>${v.ml >= 1000 ? '1 L' : v.ml / 10 + ' cl'}</small></button>`).join('')}</div>
    <div class="duo"><span class="unite"><input id="eau-libre" type="number" inputmode="numeric" min="0" step="50" placeholder="autre" aria-label="Autre quantité d'eau en millilitres"> ml</span><button class="btn petit contour" data-a="eau-libre">Ajouter</button><button class="btn petit danger contour" data-a="boisson-annuler" data-t="eau" ${b.eau.length ? '' : 'disabled'}>− Retirer</button></div>
    <div class="entete separe"><b>Café</b><span class="mono">${cafes.length ? cafes.map((c) => `${c.n} ${c.nom.split(',')[0].toLowerCase()}`).join(' · ') : '0'}</span></div>
    <div class="trois">${Object.values(CAFES).map((c) => `<button class="btn petit contour" data-a="cafe" data-v="${c.id}">+ ${c.nom}<small>${c.ml / 10} cl</small></button>`).join('')}</div>
    <button class="btn petit danger contour" data-a="boisson-annuler" data-t="cafe" ${b.cafe.length ? '' : 'disabled'}>− Retirer le dernier café</button>
    <div class="entete separe"><b>Thé</b><span class="mono">${b.the} tasse${b.the > 1 ? 's' : ''}</span></div>
    <div class="duo"><button class="btn petit contour" data-a="the">+ Tasse<small>${TASSE_THE / 10} cl</small></button><button class="btn petit danger contour" data-a="boisson-annuler" data-t="the" ${b.the ? '' : 'disabled'}>− Retirer</button></div></section>`;
  const pris = (id) => `<button class="btn petit ${r[id] ? '' : 'contour'}" data-a="repas" data-id="${id}" aria-pressed="${!!r[id]}">${r[id] ? 'Pris' : 'Marquer pris'}</button>`;
  const fait = (id, oui, non) => `<button class="btn petit ${s[id] ? '' : 'contour'}" data-a="simple-fait" data-id="${id}" aria-pressed="${!!s[id]}">${s[id] ? oui : non}</button>`;
  const etape = (moment, titre, texte, bouton) => `<div class="etape"><div><p class="sur">${esc(moment)}</p><b>${esc(titre)}</b><small>${texte}</small></div>${bouton}</div>`;
  const mois = Number(j.slice(5, 7));
  const so = etat.soins.faits[j] || {};
  const soin = (id) => `<button class="btn petit ${so[id] ? '' : 'contour'}" data-a="soin-fait" data-id="${id}" aria-pressed="${!!so[id]}">${so[id] ? 'Faits' : 'Marquer faits'}</button>`;
  const pastilles = (moment) => complementsDuJour(etat.soins.options, mois, moment).map((c) => `<button class="pastille large${r[c.id] ? ' on' : ''}" data-a="repas" data-id="${c.id}" aria-pressed="${!!r[c.id]}">${esc(c.nom)}</button>`).join('');
  const complementsSoir = pastilles('soir');
  const complements = pastilles('matin');
  const voir = (id, texte) => `<button class="lien" data-a="ouvrir-simple" data-id="${id}">${texte}</button>`;
  const shaker = MOMENT_SHAKER[ij] ? `<section class="carte"><div><p class="sur">${MOMENT_SHAKER[ij]}</p><b>Shaker</b><small>${r.shaker ? esc(SHAKERS[r.shaker].contenu) : 'Trois versions au choix. Appuie sur celle que tu prends pour voir sa recette.'}</small></div><div class="trois">${Object.values(SHAKERS).map((x) => `<button class="btn petit ${r.shaker === x.id ? '' : 'contour'}" data-a="shaker" data-v="${x.id}" aria-pressed="${r.shaker === x.id}">${r.shaker === x.id ? `Pris · ${x.nom.toLowerCase()}` : x.nom}</button>`).join('')}</div></section>` : '';
  const journee = `<h2 class="titre2">Ta journée, dans l'ordre</h2>
  ${boissons}
  <section class="carte">${etape(REPAS.petitdej.moment, `${REPAS.petitdej.nom} · ${pd.nom}`, esc(pd.contenu), pris('petitdej'))}
    <div class="zones" role="group" aria-label="Choisir le petit-déjeuner">${Object.values(PETITS_DEJ).map((x) => `<button class="pastille large${x.id === pd.id ? ' on' : ''}" data-a="choix-petitdej" data-v="${x.id}" aria-pressed="${x.id === pd.id}">${esc(x.nom)}</button>`).join('')}</div>
    <div class="zones separe" aria-label="Compléments du matin">${complements}</div></section>
  <section class="carte">${etape('Matin', SIMPLES.matin.nom, `3 minutes, en douceur. ${voir('matin', 'Voir les 4 mouvements')}`, fait('matin', 'Faits', 'Marquer faits'))}</section>
  <section class="carte">${etape('Matin', ROUTINES_SOINS.matin.nom, `2 minutes : visage, déodorant, dents. <a href="#soins">Voir les étapes</a>`, soin('matin'))}</section>
  <section class="carte">${etape(REPAS.midi.moment, REPAS.midi.nom, typeJour ? esc(REPAS.midi[typeJour]) : `${esc(REPAS.midi.entreprise)} ${esc(REPAS.midi.ecole)}`, pris('midi'))}</section>
  ${shaker}
  <a class="carte ligne" href="#point"><span><span class="sur">Fin d'après-midi</span><b>Point du jour</b><small>Sommeil, énergie, courbatures · 30 secondes</small></span>${etat.points[j] ? tag('Fait', 'ok') : tag('À faire', 'alerte')}</a>
  <section class="carte">${etape(REPAS.diner.moment, `${REPAS.diner.nom} · ${titreDiner}`, (ingDiner.length ? `${esc(texteIngredients(ingDiner))}. Poids crus.` : 'Repas libre : garde une protéine, environ 180 g.') + (ij === 1 ? ' Le mardi : avant le combat, vers 18 h 50.' : ''), pris('diner'))}
    ${DINERS[ij].recettes.length ? `<details class="recettes"><summary>3 idées de recettes</summary>${DINERS[ij].recettes.map(([t, c]) => `<p><b>${esc(t)}</b><small>${esc(c)}</small></p>`).join('')}${dinerChange ? '<p class="petit-texte">Tu as remplacé un aliment de ce plat : garde la méthode, change l\'aliment.</p>' : ''}</details>` : ''}</section>
  ${plan.type !== 'souple' ? `<section class="carte">${etape('Soir', SIMPLES.routine.nom, `6 minutes. ${voir('routine', 'Voir les 4 positions')}`, fait('routine', 'Faite', 'Marquer faite'))}</section>` : ''}
  <section class="carte">${etape('Soir', ROUTINES_SOINS.soir.nom, `3 minutes : visage, dents.${plan.type !== 'souple' ? ' Après le sport : douche dans l\'heure, tenue au lavage.' : ''} <a href="#soins">Voir les étapes</a>`, soin('soir'))}
    ${complementsSoir ? `<div class="zones separe" aria-label="Compléments du soir">${complementsSoir}</div>` : ''}</section>
  <p class="petit-texte">Les quantités du soir et du shaker viennent de ton ancien plan. Elles seront recalculées après ta pesée.</p>`;

  // 3. la semaine, puis la sauvegarde
  const lundi = lundiDe(j);
  const cases = SEMAINE.map((p, i) => {
    const d = ajouterJours(lundi, i);
    const ok = p.type === 'renfo' ? etat.seances.some((x) => x.date === d && x.seance === p.seance) : p.simple ? !!(etat.simples[d] || {})[p.simple] : false;
    return `<div class="case ${p.type}${d === j ? ' ici' : ''}${ok ? ' ok' : ''}"><span>${p.court}</span><b>${p.seance || (p.type === 'souple' ? 'Soup.' : 'Club')}</b><i>${ok ? 'fait' : ''}</i></div>`;
  }).join('');
  const renfoFaites = SEMAINE.filter((p, i) => p.type === 'renfo' && etat.seances.some((x) => x.date === ajouterJours(lundi, i) && x.seance === p.seance)).length;

  return `<header><p class="sur">${plan.court} ${dateCourte(j)} · ${esc(ou)}</p><h1>Aujourd'hui</h1></header>
  ${horsEcranAccueil() ? '<section class="carte alerte"><p class="sur">Pas encore installée</p><p>Tu es dans Safari. Avant de saisir quoi que ce soit : bouton Partager, puis « Sur l\'écran d\'accueil », et ouvre l\'application depuis son icône. Sinon tes données resteront ici, séparées de celles de l\'icône.</p></section>' : ''}
  ${selecteur}
  ${avant}
  <section class="carte forte">${carte}</section>
  ${alertes.map((a) => `<section class="carte alerte"><p class="sur">${esc(a.titre)}</p><p>${esc(a.texte)}</p><div class="duo">${(a.choix || []).map((c, i) => `<button class="btn petit ${i ? 'contour' : ''}" data-a="decider" data-cle="${esc(a.cle)}" data-choix="${esc(c)}" data-texte="${esc(a.titre)}">${esc(c)}</button>`).join('')}</div></section>`).join('')}
  ${props.map((p) => `<section class="carte"><p class="sur">Proposition · règle de progression</p><b>${esc(p.titre)}</b><div class="avap"><div><small>Avant</small>${esc(p.avant)}</div><div class="apres"><small>Après</small>${esc(p.apres)}</div></div><p class="petit-texte">${esc(p.raison)}</p><div class="duo"><button class="btn petit" data-a="accepter" data-cle="${esc(p.cle)}">Accepter</button><button class="btn petit contour" data-a="refuser" data-cle="${esc(p.cle)}">Refuser</button></div></section>`).join('')}
  ${journee}
  <h2 class="titre2">Ta semaine</h2>
  <section class="carte"><div class="entete"><b>${renfoFaites} séance${renfoFaites > 1 ? 's' : ''} de renfo sur 3</b><a href="#planning">Voir le planning</a></div><div class="semaine">${cases}</div></section>
  <a class="carte ligne" href="#courses"><span><b>Repas et courses</b><small>Courses conseillées, ton stock, ce que tu aimes ou non</small></span><span aria-hidden="true">›</span></a>
  <a class="carte ligne" href="#soins"><span><b>Soins et compléments</b><small>Ta routine, tes produits, ce qu'il faut racheter</small></span><span aria-hidden="true">›</span></a>
  <a class="carte ligne ${aSauver ? 'alerte' : 'douce'}" href="#reglages"><span><b>Sauvegarde${aSauver ? ' à faire' : ''}</b><small>${aSauver ? esc(aSauver.texte) : etat.dernierExport ? `Dernière : ${dateCourte(etat.dernierExport.slice(0, 10))}` : 'Une copie de tes données, à garder ailleurs'}</small></span><span aria-hidden="true">›</span></a>`;
}

function vueSaisie() {
  const c = etat.enCours, def = SEANCES[c.seance], e = def.exercices[c.i], x = c.exos[e.id];
  const faites = x.series.filter((s) => s.fait).length, dernier = c.i === def.exercices.length - 1;
  const charge = etat.charges[e.id];
  const lignes = x.series.map((s, i) => `<div class="serie">
    <span class="num">${i + 1}</span>
    <input type="number" inputmode="numeric" min="0" aria-label="${e.unite === 's' ? 'Secondes' : 'Répétitions'}, série ${i + 1}" data-f="serie" data-i="${i}" data-k="reps" value="${esc(s.reps)}">
    ${e.charge !== null ? `<input type="number" inputmode="decimal" min="0" step="0.5" aria-label="Kilos, série ${i + 1}" data-f="serie" data-i="${i}" data-k="kg" value="${esc(s.kg)}">` : '<span class="vide">—</span>'}
    <input type="number" inputmode="numeric" min="0" max="10" aria-label="Répétitions en réserve, série ${i + 1}" data-f="serie" data-i="${i}" data-k="rir" value="${esc(s.rir)}">
    <button class="btn petit ${s.fait ? '' : 'contour'}" data-a="serie" data-i="${i}" aria-pressed="${s.fait}">${s.fait ? 'Fait' : 'Valider'}</button></div>`).join('');
  return `<header><p class="sur">Séance ${c.seance}${c.allegee ? ' · allégée' : ''} · exercice ${c.i + 1} sur ${def.exercices.length}</p><h1 class="moyen">${esc(e.nom)}</h1></header>
  ${c.i === 0 && !faites ? `<details class="carte" open><summary><b>Échauffement d'abord</b><small>${ECHAUFFEMENT.duree} min</small></summary><ol class="points">${ECHAUFFEMENT.points.map((x) => `<li>${esc(x)}</li>`).join('')}</ol></details>` : ''}
  ${media(e.id, e.nom) || '<div class="media">Emplacement de ton animation</div>'}
  <p>${esc(e.consigne)}</p><p class="petit-texte">Sert à : ${esc(e.sert)}${e.cote ? ' · par côté' : ''}</p>
  <section class="carte"><div class="entete"><b>Prévu : ${x.series.length} × ${fourchette(e)}${charge !== undefined ? ` à ${fr(charge)} kg` : ''}</b><span class="mono">${faites} sur ${x.series.length}</span></div>
    ${rappelDerniere(e, x)}
    <div class="serie titres"><span>Série</span><span>${e.unite === 's' ? 'Sec.' : 'Reps'}</span><span>Kg</span><span>Réserve</span><span></span></div>${lignes}
    <p class="petit-texte"><b>Réserve</b> : le nombre de répétitions que tu aurais encore pu faire à la fin de la série. 0 = impossible d'en faire une de plus, 3 = encore 3 possibles. Corrige les chiffres si tu as fait autre chose que prévu, puis appuie sur Valider.</p></section>
  <section class="carte forte ligne"><span><small class="sur">Repos · ${Math.floor(e.repos / 60)}:${String(e.repos % 60).padStart(2, '0')} prévu</small><span class="chrono" id="chrono">${texteChrono(e.repos)}</span></span><button class="btn clair petit" data-a="minuteur" data-s="${e.repos}">${minuteur ? 'Arrêter' : 'Lancer'}</button></section>
  <section class="carte"><b>Douleur pendant l'exercice</b><div class="echelle">${[0, 2, 4, 6, 8, 10].map((v) => `<button class="pastille${Number(x.douleur) === v ? ' on' : ''}" data-a="douleur" data-v="${v}" aria-pressed="${Number(x.douleur) === v}">${v}</button>`).join('')}</div>
    <p class="petit-texte">0 = aucune · 10 = très forte</p>
    <label for="note"><b>Note</b></label><input id="note" type="text" data-f="note" value="${esc(x.note)}" placeholder="Exemple : dernière série dure à gauche"></section>
  <div class="duo">${c.i > 0 ? `<button class="btn contour" data-a="exo" data-d="-1">Précédent</button>` : ''}${dernier ? `<button class="btn" data-a="terminer">Terminer la séance</button>` : `<button class="btn" data-a="exo" data-d="1">Exercice suivant</button>`}</div>
  <button class="lien danger" data-a="abandonner">${arme === 'abandonner' ? 'Appuie encore pour abandonner cette séance' : 'Abandonner la séance'}</button>`;
}
const texteChrono = (prevu) => {
  const reste = minuteur ? Math.max(0, Math.ceil((minuteur.fin - Date.now()) / 1000)) : prevu;
  return `${Math.floor(reste / 60)}:${String(reste % 60).padStart(2, '0')}`;
};

function vueSeance() {
  if (etat.enCours) return vueSaisie();
  const j = jour();
  if (simpleOuvert) {
    const s = SIMPLES[simpleOuvert], fait = (etat.simples[j] || {})[s.id];
    return `<header><p class="sur">${s.duree} minutes</p><h1 class="moyen">${esc(s.nom)}</h1></header>
    <section class="carte"><ol class="points">${s.points.map((p) => `<li>${esc(p)}</li>`).join('')}</ol></section>
    <p class="petit-texte">${s.id === 'matin' ? 'En douceur, sans forcer : c\'est un réveil du corps, pas un étirement poussé.' : s.id === 'cou' ? 'Toujours lent, 3 répétitions en réserve, jamais de rotation avec une charge.' : 'Tension à 6 ou 7 sur 10, expiration lente, jamais de douleur vive.'}</p>
    <div class="duo"><button class="btn contour" data-a="fermer-simple">Retour</button><button class="btn" data-a="simple-fait" data-id="${s.id}" aria-pressed="${!!fait}">${fait ? 'Faite aujourd\'hui' : 'Marquer faite'}</button></div>`;
  }
  const prevue = SEMAINE[indexJour(j)].seance;
  const histo = etat.seances.slice(-5).reverse().map((s) => `<details class="carte"><summary><b>${dateCourte(s.date)} · séance ${s.seance}</b><small>${s.duree} min${s.allegee ? ' · allégée' : ''}</small></summary>${SEANCES[s.seance].exercices.filter((d) => s.exos[d.id]).map((d) => `<p class="petit-texte"><b>${esc(d.nom)}</b><br>${resumeExo(d, s.exos[d.id])}</p>`).join('')}</details>`).join('');
  return `<header><p class="sur">Renfo, étirements, cou</p><h1>Séances</h1></header>
  ${Object.values(SEANCES).map((s) => `<section class="carte"><div class="entete"><b>${esc(s.nom)}</b>${s.id === prevue ? tag('Prévue aujourd\'hui', 'ok') : ''}</div><p class="petit-texte">${s.duree} min · ${s.exercices.map((e) => esc(e.nom.split(',')[0])).join(' · ')}</p><button class="btn petit" data-a="demarrer" data-id="${s.id}">Commencer</button></section>`).join('')}
  ${Object.values(SIMPLES).map((s) => `<div class="carte ligne"><span><b>${esc(s.nom)}</b><small>${s.duree} min</small></span><button class="btn petit contour" data-a="ouvrir-simple" data-id="${s.id}">Ouvrir</button></div>`).join('')}
  <a class="carte ligne" href="#progression"><span><b>Ta progression</b><small>Une courbe par exercice, séance après séance</small></span><span aria-hidden="true">›</span></a>
  <h2 class="titre2">Dernières séances</h2>${histo || '<p class="petit-texte">Aucune séance enregistrée pour l\'instant.</p>'}`;
}

function vuePoint() {
  const j = jour();
  if (!brouillonPoint) {
    const hier = etat.points[ajouterJours(j, -1)];
    brouillonPoint = etat.points[j] ? { ...etat.points[j] } : { coucher: '23:30', lever: '07:00', sommeil: 7, energie: 6, courbatures: 3, stress: 4, zone: 'Aucune', ...(hier || {}), poids: '' };
  }
  const p = brouillonPoint, h = dureeSommeil(p.coucher, p.lever);
  const curseur = (k, nom, bas, haut) => `<div class="curseur"><div class="entete"><label for="c-${k}"><b>${nom}</b></label><span class="mono" id="v-${k}">${p[k]} / 10</span></div><input id="c-${k}" type="range" min="1" max="10" step="1" value="${p[k]}" data-f="point" data-k="${k}"><div class="bornes"><span>${bas}</span><span>${haut}</span></div></div>`;
  return `<header><p class="sur">${dateCourte(j)} · ${etat.points[j] ? 'déjà rempli, modifiable' : 'valeurs d\'hier préremplies'}</p><h1>Point du jour</h1></header>
  <p class="note">C'est ton ressenti, noté de 1 à 10. Il n'y a pas de bonne réponse : réponds vite, sans réfléchir, toujours au même moment de la journée. Ta montre n'est pas encore reliée à l'application.</p>
  <section class="carte trio"><label>Coucher<input type="time" value="${esc(p.coucher)}" data-f="point" data-k="coucher"></label><label>Lever<input type="time" value="${esc(p.lever)}" data-f="point" data-k="lever"></label><div class="duree"><small>Durée</small><span class="mono" id="v-duree">${h === null ? '—' : fr(h) + ' h'}</span></div></section>
  <section class="carte">${curseur('sommeil', 'Qualité du sommeil', 'Mauvaise', 'Excellente')}${curseur('energie', 'Énergie', 'À plat', 'En forme')}${curseur('courbatures', 'Courbatures', 'Aucune', 'Très fortes')}${curseur('stress', 'Stress', 'Calme', 'Très tendu')}</section>
  <section class="carte"><b>Une douleur aujourd'hui ?</b><div class="zones">${ZONES.map((z) => `<button class="pastille large${p.zone === z ? ' on' : ''}" data-a="zone" data-v="${z}" aria-pressed="${p.zone === z}">${z}</button>`).join('')}</div></section>
  <section class="carte ligne"><label for="poids"><b>Poids</b><small>Seulement les jours où tu te pèses, à jeun</small></label><span class="unite"><input id="poids" type="number" inputmode="decimal" min="30" max="200" step="0.1" value="${esc(p.poids)}" placeholder="—" data-f="point" data-k="poids"> kg</span></section>
  <button class="btn" data-a="enregistrer-point">Enregistrer</button>`;
}

function vuePlanning() {
  const j = jour(), info = infoSemaine(j);
  const n = info.etat === 'cycle' ? info.n : 1;
  const lundi = ajouterJours(DEBUT, (n - 1) * 7), phase = PHASES.find((p) => n >= p.de && n <= p.a);
  const bande = Array.from({ length: NB_SEMAINES }, (_, i) => { const k = i + 1, al = PHASES.find((p) => k >= p.de && k <= p.a).allegee; return `<span class="${k === n ? 'ici' : al ? 'legere' : ''}">${k}</span>`; }).join('');
  const jours = SEMAINE.map((p, i) => {
    const d = ajouterJours(lundi, i);
    const ok = p.type === 'renfo' ? etat.seances.some((s) => s.date === d && s.seance === p.seance) : p.simple ? !!(etat.simples[d] || {})[p.simple] : false;
    return `<article class="jour${d === j ? ' ici' : ''}"><div><span>${p.court}</span><b>${parseInt(d.slice(8), 10)}</b></div><div><div class="entete"><b>${esc(p.quoi)}</b>${ok ? tag('Fait', 'ok') : ''}</div><p>${esc(p.detail)}</p><p class="petit-texte">${p.type === 'souple' ? 'Bilan de la semaine' : 'Le soir : routine d\'étirements'}</p></div></article>`;
  }).join('');
  return `<header><p class="sur">${dateCourte(lundi)} au ${dateCourte(ajouterJours(lundi, 6))} · ${esc(phase.nom)}</p><h1>Semaine ${n} sur ${NB_SEMAINES}</h1></header>
  ${info.etat === 'avant' ? `<p class="note">Aperçu de la première semaine. Le cycle démarre dans ${info.joursAvant} jours.</p>` : info.etat === 'apres' ? '<p class="note">Le cycle est terminé. On construit la suite avec tes résultats.</p>' : ''}
  <div class="bande" aria-label="Les 12 semaines">${bande}</div><p class="petit-texte">En clair : semaines allégées (4, 8 et 12). ${esc(phase.detail)}</p>
  ${jours}
  <h2 class="titre2">Les 12 semaines</h2><section class="carte">${PHASES.map((p) => `<p class="phase"><span class="mono">${p.de === p.a ? p.de : `${p.de}–${p.a}`}</span><span><b>${esc(p.nom)}</b><br><small>${esc(p.detail)}</small></span></p>`).join('')}</section>
  <p class="petit-texte">Le déplacement d'une séance en cas d'imprévu arrive dans un prochain lot.</p>`;
}

function vueBilan() {
  const lundi = ajouterJours(lundiDe(jour()), decalageBilan * 7);
  const dec = etat.decisions.slice(-8).reverse();
  return `<header><p class="sur">Chaque dimanche · 3 minutes</p><h1>Bilan pour Claude</h1></header>
  <section class="carte"><div class="entete"><b>Semaine du ${dateCourte(lundi)}</b><span class="duo serre"><button class="btn petit contour" data-a="bilan-semaine" data-d="-1" aria-label="Semaine précédente">‹</button><button class="btn petit contour" data-a="bilan-semaine" data-d="1" aria-label="Semaine suivante" ${decalageBilan >= 0 ? 'disabled' : ''}>›</button></span></div>
    <p class="petit-texte">Voici exactement ce qui part. Rien n'est envoyé tout seul : tu copies, puis tu colles dans Claude.</p>
    <textarea id="bilan" rows="14" readonly>${esc(texteBilan(etat, lundi))}</textarea>
    <button class="btn" data-a="copier" data-cible="bilan">Copier le bilan</button></section>
  <section class="carte"><b>La réponse de Claude</b><p class="petit-texte">L'import des propositions de Claude, avec accepter ou refuser une par une, arrive dans un prochain lot. Les propositions de la règle de progression fonctionnent déjà, sur l'écran Aujourd'hui.</p></section>
  <h2 class="titre2">Historique des décisions</h2>${dec.length ? `<section class="carte">${dec.map((d) => `<p class="phase"><span class="mono">${dateCourte(d.date)}</span><span><b>${esc(d.texte)}</b><br><small>${esc(d.choix)}</small></span></p>`).join('')}</section>` : '<p class="petit-texte">Aucune décision pour l\'instant.</p>'}`;
}

function vueReglages() {
  const s = etat.seuils;
  const pesees = Object.entries(etat.points).filter(([, p]) => p.poids !== '' && p.poids != null).sort();
  const seuil = (k, nom, aide, pas = 1, unite = '') => `<label class="reglage"><span><b>${nom}</b><small>${aide}</small></span><span class="unite"><input type="number" min="0" step="${pas}" value="${s[k]}" data-f="seuil" data-k="${k}"> ${unite}</span></label>`;
  const stock = { indexeddb: 'Les données sont enregistrées dans ce navigateur.', localstorage: 'Stockage de secours du navigateur : sauvegarde plus souvent.', memoire: 'Ce navigateur refuse le stockage : les données seront perdues à la fermeture.' }[modeStockage()];
  return `<header><p class="sur">Profil · règles · sauvegarde</p><h1>Réglages</h1></header>
  <details class="carte"><summary><b>Comment ça marche</b><small>Les cinq onglets en une minute</small></summary>
    <p class="phase"><span>Aujourd'hui</span><span>Ta journée dans l'ordre. Tu coches ce que tu as fait.</span></p>
    <p class="phase"><span>Séance</span><span>Tu lances une séance, tu valides chaque série, l'app garde tes chiffres.</span></p>
    <p class="phase"><span>Planning</span><span>Ta semaine et les 12 semaines du cycle. Rien à saisir.</span></p>
    <p class="phase"><span>Bilan</span><span>Le résumé de ta semaine, à copier et à coller dans Claude le dimanche.</span></p>
    <p class="phase"><span>Réglages</span><span>Tes charges, les seuils des règles, et la copie de tes données.</span></p></details>
  <section class="carte"><b>Ton profil</b>
    <label class="reglage" for="taille"><span>Taille</span><span class="unite"><input id="taille" type="text" inputmode="decimal" value="${esc(String(etat.profil.taille || '').replace(/\s*m$/, ''))}" placeholder="à renseigner" data-f="profil" data-k="taille" aria-label="Taille en mètres"> m</span></label>
    <p class="phase"><span>Poids</span><span>${pesees.length ? `${fr(pesees.at(-1)[1].poids)} kg, le ${dateCourte(pesees.at(-1)[0])} ${tag('Mesuré', 'ok')}` : `Pas encore de pesée ${tag('À mesurer', 'alerte')}`}</span></p>
    <p class="phase"><span>Matériel</span><span>${esc(etat.profil.materiel)}</span></p></section>
  <section class="carte"><b>Tes charges actuelles</b><p class="petit-texte">Par haltère, barre comprise. Elles préremplissent la saisie.</p>
    ${TOUS_EXERCICES.filter((e) => e.charge !== null).map((e) => `<label class="reglage"><span><b>${esc(e.nom)}</b><small>Séance ${e.seance}</small></span><span class="unite"><input type="number" min="0" step="0.5" value="${etat.charges[e.id]}" data-f="charge" data-k="${e.id}"> kg</span></label>`).join('')}</section>
  <section class="carte"><b>Les règles de l'app</b><p class="petit-texte">Tu n'as rien à faire ici. L'app regarde tes saisies et, quand un seuil est atteint, elle affiche une proposition sur l'écran Aujourd'hui. Tu acceptes ou tu refuses. Change un seuil seulement si elle t'alerte trop souvent ou pas assez.</p>
    ${seuil('progressionSeances', 'Progression', 'Séances de suite en haut de la fourchette', 1, 'séances')}
    ${seuil('sommeilHeures', 'Sommeil court', 'En dessous de cette durée', 0.5, 'h')}
    ${seuil('sommeilNuits', 'Sommeil court', 'Nuits de suite', 1, 'nuits')}
    ${seuil('energieMax', 'Fatigue', 'Énergie à ce niveau ou moins', 1, '/ 10')}
    ${seuil('energieJours', 'Fatigue', 'Jours sur les 7 derniers', 1, 'jours')}
    ${seuil('douleurMin', 'Douleur', 'À partir de ce niveau', 1, '/ 10')}
    ${seuil('douleurFois', 'Douleur', 'Séances de suite', 1, 'fois')}
    ${seuil('sauvegardeJours', 'Sauvegarde', 'Rappel après', 1, 'jours')}
    ${seuil('eauLitres', 'Eau', 'Objectif par jour', 0.5, 'L')}
    <p class="petit-texte">Pas encore branchées : stagnation et écart de poids.</p></section>
  <section class="carte douce"><b>Sauvegarde</b><p class="petit-texte">Il n'y a rien à remplir. Le bouton fabrique une copie de toutes tes données : séances, repas, points du jour, réglages. Tu la gardes ailleurs, et elle te sert si tu changes d'appareil ou si le navigateur efface tout. ${stock}</p>
    <button class="btn" data-a="preparer-export">Préparer la sauvegarde</button>
    ${sauvegardeTexte ? `<textarea id="export" rows="5" readonly>${esc(sauvegardeTexte)}</textarea><button class="btn contour" data-a="copier" data-cible="export">Copier la sauvegarde</button><p class="petit-texte">Colle ce texte dans Notes ou dans un fichier. Dans la version installée, ce sera un fichier enregistré en un geste.</p>` : ''}</section>
  <section class="carte"><b>Restaurer</b><label for="import" class="petit-texte">Colle ici une sauvegarde</label><textarea id="import" rows="4" data-f="import"></textarea>
    <button class="btn contour" data-a="verifier-import">Vérifier</button>
    ${importApercu ? (importApercu.erreur ? `<p class="erreur">${esc(importApercu.erreur)}</p>` : `<p>${esc(importApercu.resume)}</p><button class="btn danger" data-a="appliquer-import">${arme === 'appliquer-import' ? 'Appuie encore pour remplacer tes données' : 'Remplacer mes données'}</button>`) : ''}</section>
  <section class="carte"><b>Tout effacer</b><p class="petit-texte">Remet l'application à zéro sur cet appareil.</p><button class="btn danger contour" data-a="effacer">${arme === 'effacer' ? 'Appuie encore pour tout effacer' : 'Effacer mes données'}</button></section>
  <p class="petit-texte">Programme version ${VERSION_PROGRAMME} · format des données ${STRUCTURE} · version d'essai</p>`;
}

function vueCourses() {
  const lundi = lundiDe(jour()), coches = etat.courses[lundi] || {};
  const liste = aAcheter(besoins(etat.choix, etat.remplacements), etat.stock);
  const aPrendre = liste.filter((x) => x.reste > 0), couverts = liste.filter((x) => x.reste === 0);
  const origine = besoins(etat.choix, {}).map((x) => x.nom);
  const connus = [...new Set([...origine, ...liste.map((x) => x.nom)])].sort((a, b) => a.localeCompare(b, 'fr'));
  const puces = (k) => etat.gouts[k].map((g, i) => `<button class="pastille large on" data-a="gout-retirer" data-k="${k}" data-i="${i}" aria-label="Retirer ${esc(g)}">${esc(g)} ×</button>`).join('');
  return `<header><p class="sur">Semaine du ${dateCourte(lundi)}</p><h1>Repas et courses</h1></header>
  <h2 class="titre2">Courses conseillées</h2>
  <p class="petit-texte">7 petits-déjeuners « ${esc((PETITS_DEJ[etat.choix.petitdej] || PETITS_DEJ.express).nom)} », 6 shakers « ${esc((SHAKERS[etat.choix.shaker] || SHAKERS.maison).nom.toLowerCase())} », 6 repas du soir, moins ce que tu as en stock. Le midi et le samedi soir ne sont pas comptés.</p>
  <section class="carte">${aPrendre.length ? aPrendre.map((x) => `<button class="article${coches[x.nom] ? ' on' : ''}" data-a="course" data-nom="${esc(x.nom)}" aria-pressed="${!!coches[x.nom]}"><span>${esc(x.nom)}${x.enStock ? `<small>Tu en as déjà ${esc(quantite(x.enStock, x.unite))}</small>` : ''}</span><span class="mono">${esc(x.texteReste)}</span></button>`).join('') : '<p>Rien à acheter : ton stock couvre la semaine.</p>'}</section>
  ${couverts.length ? `<p class="petit-texte">Déjà couvert par ton stock : ${couverts.map((x) => esc(x.nom)).join(', ')}.</p>` : ''}

  ${(() => { const l = aRacheter(etat.soins.racheter); return l.length ? `<h2 class="titre2">Soins et compléments à racheter</h2><section class="carte">${l.map((x) => `<div class="reglage"><span><b>${esc(x.nom)}</b><small>${esc([x.ou, x.prix].filter(Boolean).join(' · ') || 'Lieu d\'achat à choisir')}</small></span><button class="btn petit contour" data-a="soin-racheter" data-id="${x.id}">Acheté</button></div>`).join('')}<p class="petit-texte">Prix relevés le ${dateCourte(DATE_RELEVE)} : vérifie-les au moment d'acheter. <a href="#soins">Voir les produits</a></p></section>` : ''; })()}
  <h2 class="titre2">Ton stock</h2>
  <section class="carte"><p class="petit-texte">Note ce que tu as chez toi, même hors plan : gourmandises, cadeaux, restes. La liste du dessus s'ajuste toute seule quand le nom et l'unité correspondent.</p>
    ${etat.stock.map((x, i) => `<div class="reglage"><span><b>${esc(x.nom)}</b></span><span class="unite"><span class="mono">${esc(quantite(x.quantite, x.unite))}${x.unite === '' ? ' pièce(s)' : ''}</span><button class="btn petit danger contour" data-a="stock-retirer" data-i="${i}" aria-label="Retirer ${esc(x.nom)} du stock">−</button></span></div>`).join('')}
    <div class="ajout"><input id="stock-nom" type="text" list="aliments" placeholder="Aliment" aria-label="Nom de l'aliment"><datalist id="aliments">${connus.map((n) => `<option value="${esc(n)}">`).join('')}</datalist>
      <input id="stock-q" type="number" inputmode="decimal" min="0" placeholder="Qté" aria-label="Quantité"><select id="stock-u" aria-label="Unité"><option value="g">g</option><option value="ml">ml</option><option value="">pièces</option></select>
      <button class="btn petit" data-a="stock-ajouter">Ajouter</button></div></section>

  <h2 class="titre2">Je n'en veux pas</h2>
  <section class="carte"><p class="petit-texte">Choisis un remplaçant ou retire l'aliment. Les repas et la liste se recalculent.</p>
    ${origine.map((nom) => { const alt = alternatives(nom), r = etat.remplacements[nom] || ''; return `<label class="reglage"><span><b>${esc(nom)}</b></span><select data-f="remplacer" data-nom="${esc(nom)}"><option value="">Je garde</option>${alt.map((a) => `<option value="${esc(a)}"${r === a ? ' selected' : ''}>→ ${esc(a)}</option>`).join('')}<option value="-"${r === '-' ? ' selected' : ''}>Retirer</option></select></label>`; }).join('')}</section>

  <h2 class="titre2">Tes goûts</h2>
  <section class="carte"><b>J'aime</b><div class="zones">${puces('aime') || '<span class="petit-texte">Rien pour l\'instant.</span>'}</div>
    <div class="ajout deux"><input id="gout-aime" type="text" placeholder="Exemple : riz au curry" aria-label="Ajouter un aliment ou un plat que j'aime"><button class="btn petit" data-a="gout-ajouter" data-k="aime">Ajouter</button></div>
    <b class="separe">Je n'aime pas</b><div class="zones">${puces('naime') || '<span class="petit-texte">Rien pour l\'instant.</span>'}</div>
    <div class="ajout deux"><input id="gout-naime" type="text" placeholder="Exemple : champignons" aria-label="Ajouter un aliment ou un plat que je n'aime pas"><button class="btn petit" data-a="gout-ajouter" data-k="naime">Ajouter</button></div>
    <p class="petit-texte">Ces listes partent dans ton bilan du dimanche, pour que les propositions de repas en tiennent compte. L'app ne trie pas encore les recettes avec.</p></section>
  <a class="btn contour" href="#aujourdhui">Retour à aujourd'hui</a>`;
}

// Petite courbe : ligne discrète, dernier point mis en avant. Une valeur par séance, la plus ancienne à gauche.
function courbe(valeurs, dates, unite) {
  const pts = pointsCourbe(valeurs), fin = pts.at(-1);
  const ligne = pts.length > 1 ? `<polyline points="${pts.map((p) => `${p.x},${p.y}`).join(' ')}" fill="none" stroke="var(--gris)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>` : '';
  const zones = pts.map((p, i) => `<circle cx="${p.x}" cy="${p.y}" r="9" fill="transparent"><title>${esc(dateCourte(dates[i]))} : ${fr(p.v)}${unite}</title></circle>`).join('');
  return `<svg class="courbe" viewBox="0 0 160 44" role="img" aria-label="${pts.length} séance${pts.length > 1 ? 's' : ''}, de ${fr(valeurs[0])} à ${fr(valeurs.at(-1))}${unite}">${ligne}<circle cx="${fin.x}" cy="${fin.y}" r="4.5" fill="var(--sapin)" stroke="var(--carte)" stroke-width="2"/>${zones}</svg>`;
}
const ecart = (a, b, unite) => { const d = Math.round((b - a) * 10) / 10; return d === 0 ? 'stable' : `${d > 0 ? '+' : '−'}${fr(Math.abs(d))}${unite}`; };

function vueProgression() {
  const MAX = 12; // séances affichées par courbe
  const blocs = Object.values(SEANCES).map((s) => {
    const tuiles = s.exercices.map((e) => {
      const h = historique(etat.seances, e.id).slice(-MAX);
      if (!h.length) return '';
      const u = e.unite === 's' ? ' s' : ' rép.', dates = h.map((x) => x.date), dernier = h.at(-1);
      const mesure = (nom, valeurs, unite) => `<div class="mesure"><small>${nom}</small><span class="mono">${valeurs.length > 1 ? `${fr(valeurs[0])} → ` : ''}<b>${fr(valeurs.at(-1))}</b>${unite}</span>${courbe(valeurs, dates, unite)}</div>`;
      const leste = h.some((x) => x.kg !== null);
      const resume = h.length > 1 ? [leste ? ecart(h[0].kg ?? 0, dernier.kg ?? 0, ' kg') : null, ecart(h[0].moyenne, dernier.moyenne, u)].filter(Boolean).join(' · ') : 'Première séance';
      const lignes = [...h].reverse().map((x) => `<tr><td>${dateCourte(x.date)}${x.allegee ? ' · allégée' : ''}</td><td class="mono">${x.reps.join(' / ')}</td><td class="mono">${x.kg !== null ? fr(x.kg) + ' kg' : '—'}</td></tr>`).join('');
      return `<section class="carte"><div class="entete"><b>${esc(e.nom.split(',')[0])}</b>${tag(resume, resume.startsWith('+') ? 'ok' : '')}</div>
        <div class="mesures">${leste ? mesure('Charge', h.map((x) => x.kg ?? 0), ' kg') : ''}${mesure(e.unite === 's' ? 'Secondes par série, en moyenne' : 'Répétitions par série, en moyenne', h.map((x) => x.moyenne), u)}</div>
        <details class="recettes"><summary>Voir les ${h.length > 1 ? `${h.length} séances` : 'chiffres'}</summary><div class="defile"><table class="tableau"><thead><tr><th>Date</th><th>${e.unite === 's' ? 'Secondes' : 'Répétitions'}</th><th>Charge</th></tr></thead><tbody>${lignes}</tbody></table></div></details></section>`;
    }).join('');
    return tuiles ? `<h2 class="titre2">${esc(s.nom)}</h2>${tuiles}` : '';
  }).join('');
  return `<header><p class="sur">Séance après séance</p><h1>Progression</h1></header>
  ${blocs ? `<p class="note">Chaque courbe va de ta plus ancienne séance, à gauche, à la dernière, à droite (${MAX} séances au plus). Quand la charge monte, il est normal que les répétitions redescendent un temps. Ce sont tes chiffres saisis, rien n'est estimé.</p>${blocs}`
    : `<section class="carte"><b>Pas encore de courbe</b><p class="petit-texte">Elles apparaissent dès ta première séance enregistrée : une courbe par exercice, avec la charge et les répétitions.</p></section>`}
  <a class="btn contour" href="#seance">Retour aux séances</a>`;
}

function vueSoins() {
  const j = jour(), mois = Number(j.slice(5, 7)), so = etat.soins.faits[j] || {}, rach = etat.soins.racheter, opt = etat.soins.options;
  const lien = (x) => (x.lien ? `<a href="${esc(x.lien)}" target="_blank" rel="noopener">${esc(x.ou)}</a>` : esc(x.ou));
  const achat = (x) => [x.ou ? lien(x) : '', x.prix ? esc(x.prix) : ''].filter(Boolean).join(' · ');
  const boutonRacheter = (id) => `<button class="btn petit ${rach[id] ? '' : 'contour'}" data-a="soin-racheter" data-id="${id}" aria-pressed="${!!rach[id]}">${rach[id] ? 'Dans la liste' : 'À racheter'}</button>`;
  const routines = Object.values(ROUTINES_SOINS).map((r) => `<section class="carte"><div class="entete"><b>${esc(r.nom)}</b>${r.duree ? `<span class="mono">${r.duree} min</span>` : ''}</div>
    <ol class="points">${etapesRoutine(r.id, mois).map((t) => `<li>${esc(t)}</li>`).join('')}</ol>
    <button class="btn petit ${so[r.id] ? '' : 'contour'}" data-a="soin-fait" data-id="${r.id}" aria-pressed="${!!so[r.id]}">${so[r.id] ? 'Fait aujourd\'hui' : 'Marquer fait'}</button></section>`).join('');
  const complements = COMPLEMENTS.map((c) => {
    const horsSaison = c.mois && !c.mois.includes(mois);
    const etat1 = c.option ? (opt[c.id] ? tag('En cours', 'ok') : tag('En option')) : horsSaison ? tag('Hors saison') : tag('Chaque jour', 'ok');
    return `<section class="carte"><div class="entete"><b>${esc(c.complet)}</b>${etat1}</div>
      <p class="fiche"><span class="mono">${esc(c.dose)}</span> · ${esc(c.quand)}</p>
      ${c.condition ? `<p class="petit-texte">${esc(c.condition)}</p>` : ''}<p class="petit-texte">${esc(c.naturel)}${achat(c) ? ` Où : ${achat(c)}.` : ''}</p>
      <div class="duo">${c.option ? `<button class="btn petit ${opt[c.id] ? '' : 'contour'}" data-a="complement-option" data-id="${c.id}" aria-pressed="${!!opt[c.id]}">${opt[c.id] ? 'Je le prends en ce moment' : 'Je ne le prends pas'}</button>` : ''}${boutonRacheter(c.id)}</div></section>`;
  }).join('');
  const produits = PRODUITS.map((p) => `<section class="carte"><div class="entete"><span class="sur">${esc(p.usage)}</span>${p.controle === 'ok' ? tag('Aucun risque relevé', 'ok') : tag('Non contrôlé')}</div>
    <b>${esc(p.nom)}</b><p class="petit-texte">${esc(p.detail)}${achat(p) ? ` Où : ${achat(p)}.` : ''}</p>${boutonRacheter(p.id)}</section>`).join('');
  return `<header><p class="sur">Hygiène, peau, compléments</p><h1>Soins</h1></header>
  <p class="note">Repris de ta routine naturelle du ${dateCourte(DATE_RELEVE)}. L'application rappelle et note, elle ne remplace pas un médecin, un pharmacien ou un dermatologue.</p>
  <h2 class="titre2">Ta routine</h2>${routines}
  <h2 class="titre2">Tes compléments</h2>${complements}
  <p class="petit-texte">Les compléments en option n'apparaissent dans ta journée que si tu les actives ici. Si tu suis un traitement ou si un médecin te donne une autre dose, c'est son avis qui compte.</p>
  <h2 class="titre2">Tes produits</h2>${produits}
  <p class="petit-texte">« Aucun risque relevé » : aucun ingrédient à risque pour un adulte dans le comparateur de l'UFC-Que Choisir à la date du relevé. « Non contrôlé » : pas de fiche trouvée, ce n'est pas un défaut. Une formule peut changer : vérifie la liste d'ingrédients sur l'emballage.</p>
  <details class="carte"><summary><b>Remplaçants possibles</b><small>Si un produit manque ou ne te convient pas</small></summary>${REMPLACANTS.map(([nom, quoi, pourquoi]) => `<p class="petit-texte"><b>${esc(nom)}</b>, ${esc(quoi)}<br>${esc(pourquoi)}</p>`).join('')}</details>
  <section class="carte alerte"><p class="sur">À savoir</p><p>Naturel ne veut pas dire sans réaction. Teste chaque nouveau produit 2 jours sur l'intérieur du poignet avant de le mettre sur le visage. Une rougeur ou une gêne qui dure : arrête le produit et demande l'avis d'un pharmacien ou d'un dermatologue.</p></section>
  <a class="btn contour" href="#aujourdhui">Retour à aujourd'hui</a>`;
}

const RENDU = { soins: vueSoins, progression: vueProgression, courses: vueCourses, aujourdhui: vueAujourdhui, seance: vueSeance, planning: vuePlanning, bilan: vueBilan, reglages: vueReglages, point: vuePoint };

function afficher() {
  racine.innerHTML = (flash ? `<p class="flash" role="status">${esc(flash)}</p>` : '') + RENDU[vue]();
  flash = '';
  document.querySelectorAll('nav a').forEach((a) => { const ici = a.dataset.vue === (vue === 'point' || vue === 'courses' || vue === 'soins' ? 'aujourdhui' : vue === 'progression' ? 'seance' : vue); a.classList.toggle('ici', ici); if (ici) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
}
function aller(v, defiler = true) {
  vue = VUES.includes(v) ? v : 'aujourdhui';
  if (vue !== 'point') brouillonPoint = null;
  if (vue !== 'seance') simpleOuvert = null;
  arme = null;
  afficher();
  if (defiler) window.scrollTo(0, 0);
}

// ---------- actions ----------
function ajouterBoisson(fn) {
  const j = jour(), b = { eau: [], the: 0, cafe: [], ...(etat.boissons[j] || {}) };
  b.eau = [...b.eau]; b.cafe = [...b.cafe];
  fn(b); etat.boissons[j] = b;
}
const ACTIONS = {
  demarrer: (d) => { demarrer(d.id); vue = 'seance'; fixerHash('seance'); window.scrollTo(0, 0); },
  serie: (d) => { const c = etat.enCours, e = SEANCES[c.seance].exercices[c.i], s = c.exos[e.id].series[Number(d.i)]; s.fait = !s.fait; minuteur = s.fait ? { fin: Date.now() + e.repos * 1000 } : null; },
  minuteur: (d) => { minuteur = minuteur ? null : { fin: Date.now() + Number(d.s) * 1000 }; },
  douleur: (d) => { const c = etat.enCours; c.exos[SEANCES[c.seance].exercices[c.i].id].douleur = Number(d.v); },
  exo: (d) => { etat.enCours.i += Number(d.d); minuteur = null; window.scrollTo(0, 0); },
  terminer: () => { terminer(); window.scrollTo(0, 0); },
  abandonner: () => { if (arme === 'abandonner') { etat.enCours = null; minuteur = null; arme = null; flash = 'Séance abandonnée, rien n\'a été enregistré.'; } else { arme = 'abandonner'; return 'garde-arme'; } },
  'ouvrir-simple': (d) => { simpleOuvert = d.id; vue = 'seance'; fixerHash('seance'); window.scrollTo(0, 0); },
  'fermer-simple': () => { simpleOuvert = null; },
  'simple-fait': (d) => { const j = jour(); etat.simples[j] = { ...(etat.simples[j] || {}), [d.id]: !(etat.simples[j] || {})[d.id] }; },
  repas: (d) => { const j = jour(), r = etat.repas[j] || {}; etat.repas[j] = { ...r, [d.id]: !r[d.id] }; },
  shaker: (d) => { const j = jour(), r = etat.repas[j] || {}; etat.repas[j] = { ...r, shaker: r.shaker === d.v ? null : d.v }; etat.choix.shaker = d.v; },
  'choix-petitdej': (d) => { etat.choix.petitdej = d.v; },
  'type-jour': (d) => { const j = jour(); if (etat.typesJour[j] === d.v) delete etat.typesJour[j]; else etat.typesJour[j] = d.v; },
  eau: (d) => ajouterBoisson((b) => b.eau.push(Number(d.ml))),
  'eau-libre': () => { const v = Number(document.getElementById('eau-libre').value); if (v > 0 && v <= 5000) ajouterBoisson((b) => b.eau.push(Math.round(v))); else flash = 'Indique une quantité en millilitres, par exemple 330.'; },
  cafe: (d) => ajouterBoisson((b) => b.cafe.push(d.v)),
  the: () => ajouterBoisson((b) => { b.the += 1; }),
  'boisson-annuler': (d) => ajouterBoisson((b) => { if (d.t === 'eau') b.eau.pop(); else if (d.t === 'the') b.the = Math.max(0, b.the - 1); else b.cafe.pop(); }),
  'stock-ajouter': () => {
    const nom = document.getElementById('stock-nom').value.trim(), q = Number(document.getElementById('stock-q').value), unite = document.getElementById('stock-u').value;
    if (!nom) { flash = 'Indique le nom de l\'aliment.'; return; }
    etat.stock = [...etat.stock, { nom, quantite: q > 0 ? q : 1, unite }];
  },
  'stock-retirer': (d) => { etat.stock = etat.stock.filter((_, i) => i !== Number(d.i)); },
  'gout-ajouter': (d) => { const v = document.getElementById(`gout-${d.k}`).value.trim(); if (v) etat.gouts[d.k] = [...etat.gouts[d.k], v]; },
  'gout-retirer': (d) => { etat.gouts[d.k] = etat.gouts[d.k].filter((_, i) => i !== Number(d.i)); },
  course: (d) => { const l = lundiDe(jour()), c = etat.courses[l] || {}; etat.courses[l] = { ...c, [d.nom]: !c[d.nom] }; },
  'soin-fait': (d) => { const j = jour(), f = etat.soins.faits[j] || {}; etat.soins.faits[j] = { ...f, [d.id]: !f[d.id] }; },
  'soin-racheter': (d) => { etat.soins.racheter = { ...etat.soins.racheter, [d.id]: !etat.soins.racheter[d.id] }; },
  'complement-option': (d) => { etat.soins.options = { ...etat.soins.options, [d.id]: !etat.soins.options[d.id] }; },
  zone: (d) => { brouillonPoint.zone = d.v; },
  'enregistrer-point': () => { etat.points[jour()] = { ...brouillonPoint }; brouillonPoint = null; flash = 'Point du jour enregistré.'; vue = 'aujourdhui'; fixerHash('aujourdhui'); window.scrollTo(0, 0); },
  decider: (d) => { const j = jour(); etat.decisions.push({ date: j, cle: d.cle, choix: d.choix, texte: d.texte }); if (d.choix === 'Alléger') { etat.allegements[j] = true; flash = 'Séance allégée : une série en moins par exercice.'; } },
  accepter: (d) => { const p = progressions(etat.seances, etat.charges, etat.seuils).find((x) => x.cle === d.cle); if (!p) return; if (p.nouvelleCharge !== null) etat.charges[p.exo] = p.nouvelleCharge; etat.decisions.push({ date: jour(), cle: p.cle, choix: `Acceptée : ${p.apres}`, texte: `Progression · ${p.titre}` }); flash = 'Proposition acceptée.'; },
  refuser: (d) => { const p = progressions(etat.seances, etat.charges, etat.seuils).find((x) => x.cle === d.cle); if (!p) return; etat.decisions.push({ date: jour(), cle: p.cle, choix: 'Refusée : rien ne change', texte: `Progression · ${p.titre}` }); flash = 'Proposition refusée, rien ne change.'; },
  'bilan-semaine': (d) => { decalageBilan = Math.min(0, decalageBilan + Number(d.d)); },
  'preparer-export': () => { etat.dernierExport = new Date().toISOString(); sauvegardeTexte = JSON.stringify({ ...etat, enCours: etat.enCours }); },
  copier: (d) => {
    const zone = document.getElementById(d.cible);
    const fini = (ok) => { flash = ok ? 'Copié.' : 'Texte sélectionné : copie-le à la main.'; afficher(); if (!ok) { const z = document.getElementById(d.cible); z.focus(); z.select(); } };
    try { navigator.clipboard.writeText(zone.value).then(() => fini(true), () => fini(false)); } catch (e) { fini(false); }
    return 'sans-rendu';
  },
  'verifier-import': () => {
    try { const e = normaliser(JSON.parse(document.getElementById('import').value)); importApercu = { etat: e, resume: `Sauvegarde lisible : ${e.seances.length} séance(s), ${Object.keys(e.points).length} point(s) quotidien(s), ${e.decisions.length} décision(s). Elle remplacera tout ce qui est sur cet appareil.` }; }
    catch (err) { importApercu = { erreur: err instanceof SyntaxError ? 'Ce texte n\'est pas une sauvegarde lisible.' : err.message }; }
  },
  'appliquer-import': () => { if (arme === 'appliquer-import') { etat = importApercu.etat; importApercu = null; arme = null; sauvegardeTexte = ''; flash = 'Données restaurées.'; } else { arme = 'appliquer-import'; return 'garde-arme'; } },
  effacer: () => { if (arme === 'effacer') { etat = etatInitial(); arme = null; sauvegardeTexte = ''; importApercu = null; flash = 'Données effacées sur cet appareil.'; } else { arme = 'effacer'; return 'garde-arme'; } },
};

document.addEventListener('click', async (ev) => {
  const lien = ev.target.closest('a[href^="#"]');
  if (lien) { aller(lien.getAttribute('href').slice(1)); return; } // on change d'écran tout de suite, l'adresse suit
  const b = ev.target.closest('[data-a]');
  if (!b || b.disabled) return;
  const r = ACTIONS[b.dataset.a]?.(b.dataset);
  if (r !== 'garde-arme') arme = null;
  if (r === 'sans-rendu') return;
  afficher();            // l'écran répond tout de suite
  await garder();        // puis on enregistre
  if (flash) afficher(); // message seulement si l'enregistrement a échoué
});

// Saisie : on met à jour l'état sans redessiner, pour ne pas perdre le curseur.
let attente = null;
document.addEventListener('input', (ev) => {
  const t = ev.target, f = t.dataset.f;
  if (!f) return;
  if (f === 'serie') { const c = etat.enCours; c.exos[SEANCES[c.seance].exercices[c.i].id].series[Number(t.dataset.i)][t.dataset.k] = t.value === '' ? '' : Number(t.value); }
  else if (f === 'note') { const c = etat.enCours; c.exos[SEANCES[c.seance].exercices[c.i].id].note = t.value; }
  else if (f === 'point') {
    const k = t.dataset.k; brouillonPoint[k] = t.type === 'time' ? t.value : t.value === '' ? '' : Number(t.value);
    const sortie = document.getElementById(`v-${k}`); if (sortie) sortie.textContent = `${t.value} / 10`;
    const h = dureeSommeil(brouillonPoint.coucher, brouillonPoint.lever); document.getElementById('v-duree').textContent = h === null ? '—' : fr(h) + ' h';
    return; // enregistré par le bouton
  }
  else if (f === 'remplacer') { if (t.value) etat.remplacements[t.dataset.nom] = t.value; else delete etat.remplacements[t.dataset.nom]; garder(); afficher(); return; }
  else if (f === 'profil') { etat.profil[t.dataset.k] = t.value.trim(); }
  else if (f === 'seuil') { if (t.value !== '' && Number(t.value) > 0) etat.seuils[t.dataset.k] = Number(t.value); }
  else if (f === 'charge') { if (t.value !== '') etat.charges[t.dataset.k] = Number(t.value); }
  else return;
  clearTimeout(attente); attente = setTimeout(garder, 400);
});

setInterval(() => {
  if (!minuteur) return;
  const el = document.getElementById('chrono'); if (!el) return;
  el.textContent = texteChrono(0);
  if (Date.now() >= minuteur.fin) { minuteur = null; el.textContent = '0:00 · c\'est reparti'; const b = document.querySelector('[data-a="minuteur"]'); if (b) b.textContent = 'Lancer'; try { navigator.vibrate?.(200); } catch (e) { /* pas de vibreur */ } }
}, 250);

window.addEventListener('hashchange', () => { const v = (location.hash || '').slice(1); if (v !== vue) aller(v); });

// Sur iPhone, Safari et l'icône de l'écran d'accueil ont chacun leurs données : on prévient tant que l'app n'est pas installée.
const horsEcranAccueil = () => typeof navigator !== 'undefined' && navigator.standalone === false;
async function lancer(repris) {
  etat = await charger();
  try { navigator.storage?.persist?.(); } catch (e) { /* non géré par ce navigateur */ } // demande au navigateur de ne pas purger les données
  aller((location.hash || '').slice(1) || repris?.vue || 'aujourdhui', false);
  try { window.claude?.hot?.snapshot?.(() => ({ vue })); } catch (e) { /* hors de Claude */ }
}
if (window.claude?.hot?.ready) window.claude.hot.ready((d) => lancer(d || {})); else lancer(window.claude?.hot?.data ?? {});

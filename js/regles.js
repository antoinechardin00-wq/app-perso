// Moteur de règles : fonctions pures, sans écran ni stockage. Elles proposent, elles n'appliquent rien.
import { ajouterJours, ecartJours, lundiDe, TOUS_EXERCICES, fourchette } from './programme.js';

export const SEUILS_DEPART = {
  progressionSeances: 2, // séances de suite en haut de la fourchette
  sommeilHeures: 6, sommeilNuits: 2,
  energieMax: 4, energieJours: 5, // énergie à 4 ou moins, 5 jours sur 7
  douleurMin: 4, douleurFois: 2,
  sauvegardeJours: 7,
  eauLitres: 3, // objectif d'eau par jour, repris du plan validé
};

/** Durée de sommeil en heures, à partir de deux heures « HH:MM ». null si une valeur manque. */
export function dureeSommeil(coucher, lever) {
  if (!coucher || !lever) return null;
  const min = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  let d = min(lever) - min(coucher);
  if (d <= 0) d += 24 * 60;
  return Math.round((d / 60) * 100) / 100;
}

/** Sommeil court N nuits de suite, un jour de séance dure. */
export function alerteSommeil(points, jour, seuils, seanceDure) {
  if (!seanceDure) return null;
  const durees = [];
  for (let i = 0; i < seuils.sommeilNuits; i++) {
    const p = points[ajouterJours(jour, -i)];
    const d = p ? dureeSommeil(p.coucher, p.lever) : null;
    if (d === null || d >= seuils.sommeilHeures) return null;
    durees.push(d);
  }
  return { cle: `sommeil:${jour}`, type: 'sommeil', titre: 'Sommeil court',
    texte: `Moins de ${String(seuils.sommeilHeures).replace('.', ',')} h de sommeil ${seuils.sommeilNuits} nuits de suite, et une séance dure est prévue. Proposition : une série en moins par exercice.`,
    choix: ['Alléger', 'Garder la séance'] };
}

/** Énergie basse sur la plupart des 7 derniers jours. */
export function alerteFatigue(points, jour, seuils) {
  let bas = 0;
  for (let i = 0; i < 7; i++) { const p = points[ajouterJours(jour, -i)]; if (p && Number(p.energie) <= seuils.energieMax) bas++; }
  if (bas < seuils.energieJours) return null;
  return { cle: `fatigue:${lundiDe(jour)}`, type: 'fatigue', titre: 'Fatigue qui dure',
    texte: `Énergie à ${seuils.energieMax} sur 10 ou moins, ${bas} jours sur les 7 derniers. Proposition à discuter dans le bilan : avancer la semaine allégée.`, choix: ['Vu'] };
}

/** Douleur répétée sur un même exercice. Aucun diagnostic : un signalement et un rappel. */
export function alertesDouleur(seances, seuils) {
  const out = [];
  for (const def of TOUS_EXERCICES) {
    const dernieres = seances.filter((s) => s.exos[def.id]).slice(-seuils.douleurFois);
    if (dernieres.length < seuils.douleurFois) continue;
    if (dernieres.every((s) => Number(s.exos[def.id].douleur) >= seuils.douleurMin)) {
      out.push({ cle: `douleur:${def.id}:${dernieres.at(-1).date}`, type: 'douleur', titre: `Douleur sur ${def.nom}`,
        texte: `Douleur notée à ${seuils.douleurMin} sur 10 ou plus, ${seuils.douleurFois} séances de suite. Allège ou remplace cet exercice, et parles-en à un professionnel de santé si elle persiste.`, choix: ['Vu'] });
    }
  }
  return out;
}

/** Dernière sauvegarde trop ancienne (ou jamais faite alors qu'il y a des données). */
export function alerteSauvegarde(etat, jour, seuils) {
  const aDesDonnees = etat.seances.length > 0 || Object.keys(etat.points).length > 0;
  if (!aDesDonnees) return null;
  const age = etat.dernierExport ? ecartJours(etat.dernierExport.slice(0, 10), jour) : null;
  if (age !== null && age <= seuils.sauvegardeJours) return null;
  return { cle: 'sauvegarde', type: 'sauvegarde', titre: 'Sauvegarde à faire', permanent: true,
    texte: age === null ? 'Tu n\'as encore fait aucune sauvegarde.' : `Dernière sauvegarde il y a ${age} jours.` };
}

/** Une série compte « en haut de la fourchette » si elle est faite, au maximum prévu, avec au moins 2 reps en réserve. */
const serieAuTop = (s, def) => s.fait && Number(s.reps) >= def.max && Number(s.rir) >= 2;

/** Propositions de progression : N séances de suite où toutes les séries sont en haut de la fourchette. */
export function progressions(seances, charges, seuils) {
  const out = [];
  for (const def of TOUS_EXERCICES) {
    const dernieres = seances.filter((s) => s.exos[def.id]).slice(-seuils.progressionSeances);
    if (dernieres.length < seuils.progressionSeances) continue;
    const ok = dernieres.every((s) => s.exos[def.id].series.length >= def.series && s.exos[def.id].series.every((x) => serieAuTop(x, def)));
    if (!ok) continue;
    const charge = charges[def.id] ?? def.charge;
    const avecCharge = charge !== null && charge !== undefined;
    out.push({ cle: `progression:${def.id}:${avecCharge ? charge : 'pdc'}:${dernieres.at(-1).date}`, type: 'progression', exo: def.id, titre: def.nom,
      avant: `${def.series} × ${fourchette(def)}${avecCharge ? ` à ${charge} kg` : ''}`,
      apres: avecCharge ? `${def.series} × ${fourchette(def)} à ${charge + 2} kg` : 'Variante plus dure, à choisir dans le bilan',
      nouvelleCharge: avecCharge ? charge + 2 : null,
      raison: `Toutes les séries au maximum prévu, ${seuils.progressionSeances} séances de suite, avec au moins 2 répétitions en réserve.` });
  }
  return out;
}

/** Toutes les alertes du jour, sans celles déjà traitées. */
export function alertesDuJour(etat, jour, seanceDure) {
  const s = etat.seuils;
  const vues = new Set(etat.decisions.map((d) => d.cle));
  return [alerteSommeil(etat.points, jour, s, seanceDure), alerteFatigue(etat.points, jour, s), ...alertesDouleur(etat.seances, s), alerteSauvegarde(etat, jour, s)]
    .filter((a) => a && (a.permanent || !vues.has(a.cle)));
}

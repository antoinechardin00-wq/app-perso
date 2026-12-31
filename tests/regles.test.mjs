import test from 'node:test';
import assert from 'node:assert/strict';
import { dureeSommeil, alerteSommeil, alerteFatigue, alertesDouleur, alerteSauvegarde, progressions, SEUILS_DEPART as S } from '../js/regles.js';
import { infoSemaine, ajouterJours, indexJour, lundiDe, SEANCES } from '../js/programme.js';
import { etatInitial, normaliser } from '../js/store.js';
import { texteBilan } from '../js/bilan.js';
import { dernierePerf, preremplir, historique, pointsCourbe } from '../js/progression.js';
import { PRODUITS, COMPLEMENTS, etapesRoutine, complementsDuJour, aRacheter, resumeSoins } from '../js/soins.js';
import { media } from '../js/medias.js';
import { listeCourses, besoins, remplacer, aAcheter, alternatives, texteIngredients, ingredientsDiner } from '../js/courses.js';

const serie = (reps, rir = 3, kg = 12) => ({ reps, kg, rir, fait: true });
const seance = (date, exos) => ({ date, seance: 'A', exos });

test('durée de sommeil, y compris par-dessus minuit', () => {
  assert.equal(dureeSommeil('23:30', '07:00'), 7.5);
  assert.equal(dureeSommeil('01:00', '06:40'), 5.67);
  assert.equal(dureeSommeil('', '07:00'), null);
});

test('calendrier : semaine 1 le 4 janvier, allégées en 4, 8, 12', () => {
  assert.equal(infoSemaine('2026-12-30').etat, 'avant');
  assert.equal(infoSemaine('2026-12-30').joursAvant, 5);
  assert.equal(infoSemaine('2027-01-04').n, 1);
  assert.equal(infoSemaine('2027-01-10').n, 1);
  assert.equal(infoSemaine('2027-01-11').n, 2);
  assert.equal(infoSemaine('2027-01-25').phase.allegee, true);
  assert.equal(infoSemaine('2027-03-28').n, 12);
  assert.equal(infoSemaine('2027-03-29').etat, 'apres');
  assert.equal(indexJour('2027-01-04'), 0);
  assert.equal(lundiDe('2027-01-10'), '2027-01-04');
});

test('sommeil court : seulement si 2 nuits de suite et séance dure', () => {
  const pts = { '2027-01-04': { coucher: '01:00', lever: '06:30' }, '2027-01-03': { coucher: '00:30', lever: '06:00' } };
  assert.ok(alerteSommeil(pts, '2027-01-04', S, true));
  assert.equal(alerteSommeil(pts, '2027-01-04', S, false), null);
  assert.equal(alerteSommeil({ ...pts, '2027-01-03': { coucher: '23:00', lever: '07:00' } }, '2027-01-04', S, true), null);
  assert.equal(alerteSommeil({ '2027-01-04': pts['2027-01-04'] }, '2027-01-04', S, true), null, 'une nuit sans donnée ne déclenche rien');
});

test('fatigue : énergie à 4 ou moins, 5 jours sur 7', () => {
  const pts = {};
  for (let i = 0; i < 5; i++) pts[ajouterJours('2027-01-10', -i)] = { energie: 4 };
  assert.ok(alerteFatigue(pts, '2027-01-10', S));
  pts['2027-01-10'].energie = 5;
  assert.equal(alerteFatigue(pts, '2027-01-10', S), null);
});

test('progression : il faut 2 séances de suite, toutes les séries au maximum', () => {
  const top = { rowing: { series: [serie(10), serie(10), serie(10), serie(10)], douleur: 0 } };
  const pasTop = { rowing: { series: [serie(10), serie(10), serie(8), serie(6)], douleur: 0 } };
  const charges = etatInitial().charges;
  assert.equal(progressions([seance('2027-01-04', top)], charges, S).length, 0, 'une seule séance ne suffit pas');
  const p = progressions([seance('2027-01-04', top), seance('2027-01-11', top)], charges, S);
  assert.equal(p.length, 1);
  assert.equal(p[0].nouvelleCharge, 14);
  assert.equal(progressions([seance('2027-01-04', top), seance('2027-01-11', pasTop)], charges, S).length, 0, 'une séance en dessous du prévu annule la proposition');
  const sansReserve = { rowing: { series: [serie(10, 0), serie(10, 0), serie(10, 0), serie(10, 0)], douleur: 0 } };
  assert.equal(progressions([seance('2027-01-04', sansReserve), seance('2027-01-11', sansReserve)], charges, S).length, 0, 'sans réserve, pas de hausse');
});

test('progression au poids du corps : variante, pas de kilos', () => {
  const top = { pompes: { series: [serie(10, 3, ''), serie(10, 3, ''), serie(10, 3, ''), serie(10, 3, '')], douleur: 0 } };
  const p = progressions([seance('2027-01-04', top), seance('2027-01-11', top)], etatInitial().charges, S);
  assert.equal(p[0].nouvelleCharge, null);
});

test('douleur : 4 ou plus, deux séances de suite sur le même exercice', () => {
  const ex = (d) => ({ rowing: { series: [serie(10)], douleur: d } });
  assert.equal(alertesDouleur([seance('2027-01-04', ex(5))], S).length, 0);
  assert.equal(alertesDouleur([seance('2027-01-04', ex(5)), seance('2027-01-11', ex(4))], S).length, 1);
  assert.equal(alertesDouleur([seance('2027-01-04', ex(5)), seance('2027-01-11', ex(2))], S).length, 0);
});

test('sauvegarde : rien sans données, alerte après 7 jours', () => {
  const e = etatInitial();
  assert.equal(alerteSauvegarde(e, '2027-01-04', S), null);
  e.points['2027-01-04'] = { energie: 6 };
  assert.ok(alerteSauvegarde(e, '2027-01-04', S));
  e.dernierExport = '2027-01-04T10:00:00';
  assert.equal(alerteSauvegarde(e, '2027-01-11', S), null);
  assert.ok(alerteSauvegarde(e, '2027-01-12', S));
});

test('sauvegarde : aller-retour et refus des formats inconnus', () => {
  const e = etatInitial(); e.points['2027-01-04'] = { energie: 6 };
  const relu = normaliser(JSON.parse(JSON.stringify(e)));
  assert.deepEqual(relu, e);
  assert.throws(() => normaliser({ structure: 99 }));
  assert.throws(() => normaliser([1, 2]));
  assert.throws(() => normaliser({ points: {} }));
});

test('bilan : écart affiché sans conclusion, données de la semaine seulement', () => {
  const e = etatInitial();
  e.seances.push({ date: '2027-01-04', seance: 'A', exos: { pompes: { series: [serie(10, 3, ''), serie(10, 3, ''), serie(8, 2, ''), serie(6, 1, '')], douleur: 0, note: '' } } });
  e.seances.push({ date: '2027-01-12', seance: 'A', exos: {} });
  e.points['2027-01-05'] = { coucher: '23:30', lever: '07:00', sommeil: 7, energie: 6, courbatures: 3, stress: 4, zone: 'Aucune', poids: 62.4 };
  const t = texteBilan(e, '2027-01-04');
  assert.match(t, /^BILAN v1/);
  assert.match(t, /semaine 1 sur 12/);
  assert.match(t, /prévu 4 × 8–10 · fait 10\(r3\) 10\(r3\) 8\(r2\) 6\(r1\)/);
  assert.match(t, /62\.4 kg \(mesuré\)/);
  assert.equal((t.match(/séance A/g) || []).length, 1);
  e.repas['2027-01-05'] = { petitdej: true, midi: true, shaker: 'maison', creatine: true };
  assert.match(texteBilan(e, '2027-01-04'), /5 janv\. · 2 repas sur 3 · shaker fait maison · créatine oui/);
  assert.ok(!/régress/i.test(t));
});

test('programme : 6 à 7 exercices par séance, identifiants uniques', () => {
  const ids = Object.values(SEANCES).flatMap((s) => s.exercices.map((e) => e.id));
  assert.equal(new Set(ids).size, ids.length);
  for (const s of Object.values(SEANCES)) assert.ok(s.exercices.length >= 6 && s.exercices.length <= 7);
});

test('courses : totaux de la semaine selon les habitudes', () => {
  const l = listeCourses({ petitdej: 'express', shaker: 'complet' });
  const q = (nom) => l.find((x) => x.nom === nom);
  assert.equal(q("Flocons d'avoine").quantite, 7 * 60 + 6 * 80);
  assert.equal(q('Lait').texte, '3,6 L');           // 7 × 250 + 6 × 300 = 3 550 ml
  assert.equal(q('Bananes').quantite, 13);
  assert.equal(q('Poulet').texte, '360 g');
  assert.equal(q('Œufs').quantite, 4);
  assert.equal(q('Fromage blanc ou skyr').texte, '900 g'); // 6 dîners cuisinés, le samedi est libre
  const l2 = listeCourses({ petitdej: 'oeufs', shaker: 'achete' });
  assert.equal(l2.find((x) => x.nom === 'Œufs').quantite, 7 * 3 + 4);
  assert.equal(l2.find((x) => x.nom === "Flocons d'avoine"), undefined);
});

test('remplacer : même famille en portions, échange simple, retrait', () => {
  assert.deepEqual(remplacer([['Poulet', 180, 'g'], ['Riz', 110, 'g']], { Poulet: 'Dinde' }), [['Dinde', 180, 'g'], ['Riz', 110, 'g']]);
  assert.deepEqual(remplacer([['Poulet', 180, 'g']], { Poulet: 'Œufs' }), [['Œufs', 4, '']]);
  assert.deepEqual(remplacer([['Riz', 110, 'g']], { Riz: 'Pommes de terre' }), [['Pommes de terre', 350, 'g']]);
  assert.deepEqual(remplacer([['Lait', 250, 'ml'], ['Bananes', 1, '']], { Lait: '-', Bananes: 'Pommes' }), [['Pommes', 1, '']]);
  assert.ok(alternatives('Poulet').includes('Dinde') && !alternatives('Poulet').includes('Riz'));
  assert.deepEqual(alternatives('Whey'), []);
});

test('courses : remplacements et stock déduits', () => {
  const l = besoins({ petitdej: 'express', shaker: 'complet' }, { Poulet: 'Dinde' });
  assert.equal(l.find((x) => x.nom === 'Poulet'), undefined);
  assert.equal(l.find((x) => x.nom === 'Dinde').quantite, 360);
  const a = aAcheter(l, [{ nom: 'lait', quantite: 1000, unite: 'ml' }, { nom: 'Bananes', quantite: 20, unite: '' }, { nom: 'Chocolat', quantite: 1, unite: '' }]);
  assert.equal(a.find((x) => x.nom === 'Lait').texteReste, '2,6 L');   // 3 550 ml de besoin, 1 L en stock
  assert.equal(a.find((x) => x.nom === 'Bananes').reste, 0);
  assert.equal(a.find((x) => x.nom === 'Riz').reste, 220);
});

test('repas du soir : quantités affichées', () => {
  assert.equal(texteIngredients(ingredientsDiner(1, {})), 'Poulet 180 g · Riz 110 g · Légumes, frais ou surgelés 200 g · Huile d\'olive 10 ml · Fromage blanc ou skyr 150 g');
  assert.match(texteIngredients(ingredientsDiner(6, {})), /^4 œufs · Pâtes 110 g/);
  assert.deepEqual(ingredientsDiner(5, {}), []);
});

test('shakers : le fait maison est sans whey, les trois ont du lait', () => {
  const sans = besoins({ petitdej: 'express', shaker: 'maison' });
  assert.equal(sans.find((x) => x.nom === 'Whey'), undefined);
  assert.equal(sans.find((x) => x.nom === 'Fromage blanc ou skyr').quantite, 6 * 150 + 6 * 150);
  assert.equal(besoins({ petitdej: 'express', shaker: 'achete' }).find((x) => x.nom === 'Whey').quantite, 180);
});

const ROW = SEANCES.A.exercices[0], POMPES = SEANCES.A.exercices[1];

test('dernière performance : la séance la plus récente avec au moins une série validée', () => {
  const s = [seance('2027-01-04', { rowing: { series: [serie(10), serie(9)] } }), seance('2027-01-11', { rowing: { series: [{ reps: 8, kg: 12, rir: 3, fait: false }] } })];
  assert.equal(dernierePerf(s, 'rowing').date, '2027-01-04');
  assert.equal(dernierePerf(s, 'pompes'), null);
  assert.equal(dernierePerf([], 'rowing'), null);
});

test('préremplissage : plan au premier passage, puis les chiffres de la dernière fois', () => {
  const premier = preremplir(ROW, 4, 12, null, 3);
  assert.deepEqual(premier.series.map((x) => [x.reps, x.kg, x.rir, x.fait]), Array(4).fill([8, 12, 3, false]));
  assert.equal(premier.origine, 'plan');
  const d = { date: '2027-01-04', chargePrevue: 12, series: [serie(10, 2, 12), serie(9, 2, 12), serie(8, 1, 12)] };
  const suite = preremplir(ROW, 4, 12, d, 2);
  assert.deepEqual(suite.series.map((x) => x.reps), [10, 9, 8, 8]); // la 4e reprend la dernière série faite
  assert.deepEqual(suite.series.map((x) => x.kg), [12, 12, 12, 12]);
  assert.ok(suite.series.every((x) => x.rir === 2 && x.fait === false));
  assert.equal(suite.origine, 'derniere');
});

test('préremplissage : charge montée, charge baissée, kilos réels différents du plan', () => {
  const d = { date: '2027-01-11', chargePrevue: 12, series: [serie(10, 3, 12), serie(10, 3, 12)] };
  const monte = preremplir(ROW, 2, 14, d, 3);
  assert.deepEqual(monte.series.map((x) => [x.reps, x.kg]), [[8, 14], [8, 14]]);
  assert.equal(monte.origine, 'charge-montee');
  const baisse = preremplir(ROW, 2, 10, d, 3);
  assert.deepEqual(baisse.series.map((x) => [x.reps, x.kg]), [[10, 10], [10, 10]]);
  assert.equal(baisse.origine, 'charge-changee');
  // il a soulevé 14 alors que le plan disait 12, et le plan n'a pas bougé : on garde ses 14
  const reel = preremplir(ROW, 2, 12, { date: '2027-01-11', chargePrevue: 12, series: [serie(8, 3, 14), serie(8, 3, 14)] }, 3);
  assert.deepEqual(reel.series.map((x) => x.kg), [14, 14]);
  // ancienne séance sans charge prévue enregistrée : le plan gagne seulement s'il est plus lourd
  const ancien = { date: '2027-01-04', series: [serie(10, 3, 12)] };
  assert.equal(preremplir(ROW, 1, 14, ancien, 3).series[0].kg, 14);
  assert.equal(preremplir(ROW, 1, 12, ancien, 3).series[0].reps, 10);
});

test('préremplissage : exercice sans charge', () => {
  const d = { date: '2027-01-04', series: [{ reps: 9, kg: '', rir: 3, fait: true }] };
  const r = preremplir(POMPES, 2, undefined, d, 3);
  assert.deepEqual(r.series.map((x) => [x.reps, x.kg]), [[9, ''], [9, '']]);
  assert.equal(preremplir(POMPES, 1, undefined, null, 3).series[0].kg, '');
});

test('historique et courbe : une ligne par séance faite, moyenne par série', () => {
  const s = [seance('2027-01-04', { rowing: { series: [serie(8), serie(8), serie(9)] } }), seance('2027-01-11', { rowing: { series: [serie(10, 3, 14), { reps: 10, kg: 14, rir: 3, fait: false }] } }), seance('2027-01-18', { pompes: { series: [serie(9, 3, '')] } })];
  const h = historique(s, 'rowing');
  assert.deepEqual(h.map((x) => [x.date, x.moyenne, x.meilleure, x.kg, x.nb]), [['2027-01-04', 8.3, 9, 12, 3], ['2027-01-11', 10, 10, 14, 1]]);
  assert.equal(historique(s, 'pompes')[0].kg, null);
  const p = pointsCourbe([8, 10, 9]);
  assert.deepEqual([p[0].x, p[2].x], [6, 154]);
  assert.ok(p[1].y < p[2].y && p[2].y < p[0].y); // plus haut = plus grand
  assert.equal(pointsCourbe([5, 5])[0].y, 22);
  assert.equal(pointsCourbe([5]).length, 1);
});

test('soins : crème solaire seulement d\'avril à septembre', () => {
  assert.equal(etapesRoutine('matin', 1).length, 3);
  assert.equal(etapesRoutine('matin', 6).length, 4);
  assert.ok(etapesRoutine('matin', 6).some((t) => t.includes('Crème solaire')));
  assert.equal(etapesRoutine('soir', 6).length, 3);
});

test('compléments du jour : base en saison, options seulement si activées', () => {
  const ids = (o, m, quand) => complementsDuJour(o, m, quand).map((c) => c.id);
  assert.deepEqual(ids({}, 1, 'matin'), ['creatine', 'd3']);
  assert.deepEqual(ids({}, 7, 'matin'), ['creatine']);            // pas de vitamine D3 en été
  assert.deepEqual(ids({ omega3: true }, 7, 'matin'), ['creatine', 'omega3']);
  assert.deepEqual(ids(undefined, 1, 'soir'), []);
  assert.deepEqual(ids({ magnesium: true }, 1, 'soir'), ['magnesium']);
  assert.equal(new Set([...PRODUITS, ...COMPLEMENTS].map((x) => x.id)).size, PRODUITS.length + COMPLEMENTS.length); // identifiants uniques
});

test('soins : à racheter, bilan et anciennes sauvegardes', () => {
  assert.deepEqual(aRacheter({ aloe: true, creatine: true, dentifrice: false }).map((x) => x.id), ['aloe', 'creatine']);
  assert.deepEqual(aRacheter(undefined), []);
  const e = etatInitial();
  e.soins.faits['2027-01-04'] = { matin: true, soir: true }; e.soins.faits['2027-01-05'] = { matin: true, sport: true }; e.soins.faits['2027-01-12'] = { matin: true };
  e.soins.racheter.aloe = true; e.soins.options.magnesium = true;
  const r = resumeSoins(e.soins, (d) => d >= '2027-01-04' && d <= '2027-01-10');
  assert.deepEqual([r.matin, r.soir, r.sport], [2, 1, 1]);
  const t = texteBilan(e, '2027-01-04');
  assert.match(t, /SOINS ET COMPLÉMENTS/); assert.match(t, /soins du matin : 2 jours sur 7/); assert.match(t, /Magnésium/); assert.match(t, /aloe vera/);
  const ancien = normaliser({ structure: 1, seances: [] });   // sauvegarde d'avant l'écran Soins
  assert.deepEqual(ancien.soins, { faits: {}, racheter: {}, options: {} });
  assert.equal(normaliser(JSON.parse(JSON.stringify(e))).soins.racheter.aloe, true);
});

test('images des exercices : cadre vide sans fichier, image ou vidéo sinon', () => {
  assert.equal(media('rowing', 'Rowing'), null);
  assert.match(media('rowing', 'Rowing', { rowing: 'medias/rowing.webp' }), /^<img class="media" src="medias\/rowing\.webp" alt="Démonstration : Rowing"/);
  assert.match(media('pistol', 'Pistol', { pistol: 'medias/pistol.mp4' }), /^<video .*muted playsinline/);
});

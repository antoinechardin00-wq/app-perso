// Dernière performance et historique d'un exercice : fonctions pures, sans écran ni stockage.

const nombre = (v) => (v === '' || v === null || v === undefined ? null : Number(v));
const arrondi = (n) => Math.round(n * 10) / 10;

/** Dernière séance où l'exercice a au moins une série validée. null s'il n'y en a pas. */
export function dernierePerf(seances, exoId) {
  for (let i = seances.length - 1; i >= 0; i--) {
    const x = seances[i].exos?.[exoId];
    const faites = x ? x.series.filter((s) => s.fait) : [];
    if (faites.length) return { date: seances[i].date, series: faites, chargePrevue: x.chargePrevue };
  }
  return null;
}

/**
 * Valeurs de départ des séries d'un exercice.
 * - Jamais fait : bas de la fourchette, charge du plan.
 * - Déjà fait, plan inchangé : les répétitions et les kilos de la dernière fois, série par série.
 * - Charge du plan montée depuis : la nouvelle charge, et les répétitions repartent du bas de la fourchette.
 * - Charge du plan baissée depuis : la nouvelle charge, avec les répétitions de la dernière fois.
 */
export function preremplir(def, nbSeries, plan, derniere, reserve) {
  const leste = def.charge !== null;
  const chargePlan = leste ? nombre(plan) : null;
  const vide = (reps, kg) => ({ reps, kg: leste ? (kg ?? '') : '', rir: reserve, fait: false });
  if (!derniere) return { series: Array.from({ length: nbSeries }, () => vide(def.min, chargePlan)), origine: 'plan' };
  const kilos = derniere.series.map((s) => nombre(s.kg)).filter((k) => k !== null);
  const maxKg = kilos.length ? Math.max(...kilos) : null;
  const planChange = leste && chargePlan !== null && (derniere.chargePrevue !== undefined && derniere.chargePrevue !== null
    ? Number(derniere.chargePrevue) !== chargePlan
    : maxKg !== null && chargePlan > maxKg);
  const monte = planChange && maxKg !== null && chargePlan > maxKg;
  const series = Array.from({ length: nbSeries }, (_, i) => {
    const ref = derniere.series[i] ?? derniere.series.at(-1);
    const reps = monte ? def.min : (nombre(ref.reps) ?? def.min);
    const kg = planChange ? chargePlan : (nombre(ref.kg) ?? chargePlan);
    return vide(reps, kg);
  });
  return { series, origine: monte ? 'charge-montee' : planChange ? 'charge-changee' : 'derniere' };
}

/** Une ligne par séance où l'exercice a été fait : moyenne par série, meilleure série, charge la plus lourde. */
export function historique(seances, exoId) {
  const out = [];
  for (const s of seances) {
    const x = s.exos?.[exoId];
    const faites = x ? x.series.filter((r) => r.fait && nombre(r.reps) !== null) : [];
    if (!faites.length) continue;
    const reps = faites.map((r) => Number(r.reps));
    const kilos = faites.map((r) => nombre(r.kg)).filter((k) => k !== null);
    out.push({ date: s.date, allegee: !!s.allegee, nb: faites.length, reps,
      moyenne: arrondi(reps.reduce((a, b) => a + b, 0) / reps.length), meilleure: Math.max(...reps),
      kg: kilos.length ? Math.max(...kilos) : null });
  }
  return out;
}

/** Points d'une petite courbe dans un cadre l × h. Une seule valeur ou des valeurs égales : ligne au milieu. */
export function pointsCourbe(valeurs, l = 160, h = 44, marge = 6) {
  const min = Math.min(...valeurs), max = Math.max(...valeurs), n = valeurs.length;
  return valeurs.map((v, i) => ({
    x: arrondi(n === 1 ? l - marge : marge + (i * (l - 2 * marge)) / (n - 1)),
    y: arrondi(max === min ? h / 2 : h - marge - ((v - min) * (h - 2 * marge)) / (max - min)),
    v,
  }));
}

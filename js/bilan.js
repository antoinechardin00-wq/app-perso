// Texte du bilan hebdomadaire à coller dans Claude. Fonction pure.
import { SEANCES, VERSION_PROGRAMME, ajouterJours, dateCourte, infoSemaine, fourchette } from './programme.js';
import { dureeSommeil } from './regles.js';
import { resumeSoins } from './soins.js';

export function texteBilan(etat, lundi, inclure = { seances: true, repas: true, points: true, poids: true, notes: true, decisions: true }) {
  const dimanche = ajouterJours(lundi, 6);
  const dans = (d) => d >= lundi && d <= dimanche;
  const info = infoSemaine(lundi);
  const L = ['BILAN v1', `Semaine du ${dateCourte(lundi)} au ${dateCourte(dimanche)}` + (info.etat === 'cycle' ? ` · semaine ${info.n} sur 12 · ${info.phase.nom}` : ' · hors cycle'), `Programme version ${VERSION_PROGRAMME}`, ''];
  const seances = etat.seances.filter((s) => dans(s.date));
  if (inclure.seances) {
    L.push(`SÉANCES (${seances.length} sur 3 de renfo)`);
    for (const s of seances) {
      L.push(`- ${dateCourte(s.date)} · séance ${s.seance}${s.allegee ? ' (allégée)' : ''}${s.duree ? ` · ${s.duree} min` : ''}`);
      for (const def of SEANCES[s.seance].exercices) {
        const x = s.exos[def.id]; if (!x) continue;
        const faites = x.series.filter((r) => r.fait);
        const detail = faites.map((r) => `${r.reps}${r.kg !== '' && r.kg !== null && r.kg !== undefined ? `×${r.kg}kg` : ''}(r${r.rir})`).join(' ');
        L.push(`  ${def.nom} : prévu ${def.series} × ${fourchette(def)} · fait ${faites.length ? detail : 'rien'}${Number(x.douleur) > 0 ? ` · douleur ${x.douleur}/10` : ''}`);
        if (inclure.notes && x.note) L.push(`    note : ${x.note}`);
      }
    }
    const simples = Object.entries(etat.simples).filter(([d]) => dans(d));
    const compte = (k) => simples.filter(([, v]) => v[k]).length;
    L.push(`Routine du soir : ${compte('routine')} fois · souplesse : ${compte('souplesse')} · cou : ${compte('cou')}`, '');
  }
  if (inclure.repas) {
    const jours = Object.entries(etat.repas || {}).filter(([d]) => dans(d)).sort();
    L.push(`REPAS (${jours.length} jours notés sur 7)`);
    for (const [d, r] of jours) {
      const n = ['petitdej', 'midi', 'diner'].filter((k) => r[k]).length;
      L.push(`- ${dateCourte(d)} · ${n} repas sur 3 · shaker ${{ maison: 'fait maison', achete: 'whey', complet: 'complet' }[r.shaker] || 'non'} · créatine ${r.creatine ? 'oui' : 'non'}${r.d3 ? ' · vitamine D3 oui' : ''}${r.omega3 ? ' · oméga-3 oui' : ''}${r.magnesium ? ' · magnésium oui' : ''}`);
    }
    for (const [d, b] of Object.entries(etat.boissons || {}).filter(([d]) => dans(d)).sort()) {
      const eau = (b.eau || []).reduce((a, x) => a + x, 0);
      L.push(`- ${dateCourte(d)} · eau ${String(Math.round(eau / 100) / 10).replace('.', ',')} L · café ${(b.cafe || []).length} · thé ${b.the || 0}`);
    }
    L.push('');
  }
  const points = Object.entries(etat.points).filter(([d]) => dans(d)).sort();
  if (inclure.points) {
    L.push(`POINTS QUOTIDIENS (${points.length} jours sur 7)`);
    for (const [d, p] of points) {
      const h = dureeSommeil(p.coucher, p.lever);
      L.push(`- ${dateCourte(d)} · sommeil ${h === null ? '?' : String(h).replace('.', ',')} h (qualité ${p.sommeil}/10) · énergie ${p.energie}/10 · courbatures ${p.courbatures}/10 · stress ${p.stress}/10${p.zone && p.zone !== 'Aucune' ? ` · douleur : ${p.zone}` : ''}`);
    }
    L.push('');
  }
  if (inclure.poids) {
    const pesees = points.filter(([, p]) => p.poids !== '' && p.poids !== null && p.poids !== undefined);
    L.push('POIDS', pesees.length ? pesees.map(([d, p]) => `- ${dateCourte(d)} : ${p.poids} kg (mesuré)`).join('\n') : '- aucune pesée cette semaine', '');
  }
  if (inclure.decisions) {
    const dec = etat.decisions.filter((d) => dans(d.date));
    L.push('ALERTES ET DÉCISIONS', dec.length ? dec.map((d) => `- ${dateCourte(d.date)} · ${d.texte} → ${d.choix}`).join('\n') : '- aucune', '');
  }
  { const so = resumeSoins(etat.soins, dans);
    L.push('SOINS ET COMPLÉMENTS', `- soins du matin : ${so.matin} jours sur 7 · soins du soir : ${so.soir} · après le sport : ${so.sport}`, `- compléments en option en cours : ${so.options.join(', ') || 'aucun'}`, `- à racheter : ${so.racheter.join(', ') || 'rien'}`, ''); }
  const g = etat.gouts || { aime: [], naime: [] }, rempl = Object.entries(etat.remplacements || {});
  L.push('REPAS : GOÛTS ET STOCK', `- aime : ${g.aime.join(', ') || 'rien de noté'}`, `- n'aime pas : ${g.naime.join(', ') || 'rien de noté'}`,
    `- remplacements : ${rempl.map(([a, b]) => (b === '-' ? `${a} retiré` : `${a} → ${b}`)).join(', ') || 'aucun'}`,
    `- en stock : ${(etat.stock || []).map((x) => `${x.nom} ${x.quantite}${x.unite || ' pièce(s)'}`).join(', ') || 'rien de noté'}`, '');
  L.push('Charges actuelles : ' + Object.entries(etat.charges).map(([k, v]) => `${k} ${v} kg`).join(', '));
  return L.join('\n');
}

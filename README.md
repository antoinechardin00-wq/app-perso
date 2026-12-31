# Application perso

Carnet d'entraînement personnel : séance du jour, repas, boissons, soins et compléments, point quotidien, planning de 12 semaines, progression, bilan hebdomadaire.

- Aucune dépendance, aucune étape de construction : des fichiers HTML, CSS et JavaScript servis tels quels.
- Les données restent sur l'appareil (IndexedDB, avec une copie de secours dans le stockage local). Rien n'est envoyé.
- Installable depuis Safari ou Chrome, utilisable sans connexion une fois ouverte une première fois.

## Tests

```
node --test tests/regles.test.mjs     # règles, calendrier, sauvegarde, bilan, courses
python3 tests/parcours.py             # parcours complet dans Chrome (demande Playwright)
```

## Organisation

| Fichier | Rôle |
|---|---|
| `js/programme.js` | Le programme, les repas et le calendrier : des données, pas de logique d'écran |
| `js/regles.js` | Les règles qui proposent (progression, sommeil, fatigue, douleur, sauvegarde) |
| `js/courses.js` | Besoins de la semaine, remplacements, stock |
| `js/progression.js` | Dernière performance, préremplissage des séries, courbes |
| `js/soins.js` | Routine de soins, produits, compléments |
| `js/medias.js` et `medias/` | Images des exercices |
| `js/bilan.js` | Le texte du bilan hebdomadaire |
| `js/store.js` | Le stockage local |
| `js/app.js` | Les écrans |
| `sw.js` | La copie hors connexion |

## Reprendre l'interface ou ajouter des images

Voir `CAHIER-DES-CHARGES.md` pour le cadre du projet, puis `GUIDE-IA.md` : ce qui peut changer, ce qui ne doit pas casser, et le format des images d'exercices.

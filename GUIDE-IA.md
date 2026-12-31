# Guide pour une IA qui reprend l'interface ou ajoute des images

Ce dépôt est une application web personnelle de suivi d'entraînement (séances, repas, boissons, point du jour, soins, bilan).
Elle est utilisée par une seule personne, sur iPhone, installée depuis Safari. Elle est en ligne ici :
https://antoinechardin00-wq.github.io/app-perso/

Ce guide dit ce que tu peux changer, ce que tu ne dois pas casser, et comment rendre ton travail.
Le cadre complet du projet (contraintes, périmètre, ce qui reste à faire, mission) est dans `CAHIER-DES-CHARGES.md`.

## Règles qui ne se discutent pas

1. **Aucune dépendance, aucune étape de construction.** Pas de React, pas de Tailwind, pas de npm, pas de bibliothèque chargée depuis un CDN. Des fichiers HTML, CSS et JavaScript servis tels quels. La seule ressource externe admise : les polices Google Fonts déjà déclarées.
2. **Aucune donnée personnelle dans le dépôt** : il est public. Pas de nom, d'adresse, de club, de mesure du corps, de donnée de santé, de sauvegarde de l'application.
3. **Aucun appel réseau, aucun traceur, aucune publicité, aucun compte.** Les données restent sur l'appareil (IndexedDB et localStorage).
4. **Budget : 0 €.** Aucun service payant, aucune image sous licence payante.
5. **Ce n'est pas un outil médical.** Ne pas ajouter de conseil de santé, de diagnostic ni de dose.
6. **Ne pas modifier le contenu du programme** (exercices, séries, charges, repas, compléments, règles). Seule la présentation est à retravailler.
7. Textes en français, tutoiement, phrases courtes.

## Où se trouve quoi

| Fichier | Rôle | Tu peux le modifier ? |
|---|---|---|
| `css/app.css` | Toute l'apparence. Couleurs et polices sont des variables en haut du fichier | **Oui, c'est le fichier principal de ton travail** |
| `index.html` | Coquille de la page et barre des cinq onglets | Oui, avec prudence |
| `js/app.js` | Les écrans, écrits en chaînes de gabarit | Oui pour le balisage et les classes, non pour la logique |
| `js/medias.js` | Table des images d'exercices | Oui : une ligne par image ajoutée |
| `medias/` | Les images et boucles vidéo des exercices | Oui : c'est là que vont tes fichiers |
| `js/programme.js`, `js/soins.js` | Contenu du programme, des repas, des soins | Non |
| `js/regles.js`, `js/progression.js`, `js/courses.js`, `js/bilan.js`, `js/store.js` | Calculs, règles, stockage | Non |
| `sw.js`, `manifest.webmanifest`, `icones/` | Installation et usage hors connexion | Non, sauf pour proposer de nouvelles icônes |
| `tests/` | Tests automatiques | Non |

## Retravailler l'interface

- Les couleurs sont définies trois fois en haut de `css/app.css` : thème clair, thème sombre selon le système, thème sombre forcé. **Si tu changes une couleur, change-la dans les trois blocs.** Aucune couleur écrite en dur ailleurs.
- L'écran de référence fait **390 px de large** (iPhone 14). Rien ne doit défiler horizontalement. Zones d'appui d'au moins 44 px de haut.
- Garde un contraste suffisant pour lire en plein jour et pendant une séance (texte normal : rapport de 4,5 au moins).
- Garde les zones de sécurité de l'iPhone (`env(safe-area-inset-*)`) et la barre d'onglets fixée en bas.
- **Ne renomme pas et ne supprime pas** ces repères, le code et les tests s'appuient dessus :
  - les attributs `data-a` (actions des boutons), `data-f` (champs de saisie), `data-vue`, `data-id`, `data-i`, `data-k` ;
  - les identifiants `id="vue"`, `id="chrono"`, `id="bilan"`, `id="export"`, `id="import"`, `id="eau-libre"`, `id="stock-nom"`, `id="stock-q"`, `id="stock-u"`, `id="gout-aime"`, `id="gout-naime"`, `id="poids"`, `id="note"`, `id="taille"` ;
  - les classes `.serie`, `.titres`, `.courbe`, `.media`, `.flash` ;
  - l'attribut `aria-pressed` des boutons à bascule et les `aria-label`.
- Tu peux ajouter des classes, changer la mise en page, les polices, les espacements, les couleurs, les icônes (en SVG écrit dans le code, pas en bibliothèque).
- Ne change pas les textes affichés sans le dire : les tests en vérifient une partie.

## Ajouter les images des exercices

Chaque exercice a un emplacement en haut de son écran de saisie. Pour le remplir :

1. Dépose le fichier dans `medias/`, nommé avec l'identifiant de l'exercice : `medias/rowing.webp`.
2. Ajoute une ligne dans `js/medias.js` : `rowing: 'medias/rowing.webp',`

Contraintes :
- Format **16:9**, 960 × 540 px. Image fixe en `.webp` (ou `.png`, `.jpg`), animation en `.webp` animé, `.gif`, ou courte boucle `.mp4` / `.webm` sans son.
- **200 Ko au plus par image, 600 Ko par boucle vidéo.** L'application se charge sur réseau mobile et se garde hors connexion.
- Un seul style pour toutes les images : même personnage, même cadrage, même fond, lisible en clair et en sombre (fond neutre, pas de blanc pur).
- Le mouvement doit montrer la **consigne** de la colonne « Ce qu'on doit voir » : position de départ et position d'arrivée au minimum.
- Pas de texte dans l'image, pas de logo, pas de marque, pas de personne réelle reconnaissable.
- **Droits** : uniquement des images que tu génères toi-même ou qui sont sous licence libre permettant la réutilisation (domaine public, CC0, CC BY avec la source indiquée dans `medias/LISEZMOI.md`). Pas d'image copiée d'un site, d'une vidéo ou d'une application.
- Matériel disponible, à respecter dans les images : deux haltères réglables, élastiques, roue abdominale, poignées de pompes, une chaise, un mur. **Pas de barre, pas de banc, pas de machine.**

Les 19 exercices :

| Identifiant | Exercice | Séance | Ce qu'on doit voir |
|---|---|---|---|
| `rowing` | Rowing à un bras avec haltère | A | Main libre et genou sur la chaise, dos plat. Tu tires le coude vers la hanche. |
| `pompes` | Pompes sur ta planche, descente en 3 s | A | Poitrine au plus bas, corps gainé. |
| `developpe` | Développé haltères debout | A | Haltères aux épaules, tu pousses au-dessus de la tête, fessiers serrés, sans cambrer. |
| `lsit` | L-sit | A | Mains sur les poignées de ta planche ou sur deux chaises, genoux pliés au départ. |
| `chandelle` | Chandelle | A | Allongé, mains accrochées derrière la tête à un meuble lourd. Bas du dos collé au sol à la descente, en 3 s. |
| `roue` | Roue abdominale, à genoux | A | Dos rond, tu vas aussi loin que tu peux revenir sans creuser le dos. |
| `pistol` | Pistol squat | C | Talon au sol, descente contrôlée. |
| `bulgare` | Fente bulgare aux haltères | C | Pied arrière sur la chaise, un haltère dans chaque main, genou arrière qui descend bas. |
| `rdl` | Soulevé de terre roumain aux haltères | C | Bras tendus, tu recules les fesses et tu descends les haltères le long des jambes, dos plat, en 3 s. |
| `nordic` | Nordic curl | C | À genoux sur un coussin, pieds calés sous le lit, descente en 4 s. Pas la place : curl glissé sur une serviette. |
| `mollets` | Mollets sur une marche, une jambe | C | Une marche ou un gros livre. Pause de 2 s en bas. |
| `copenhagen` | Gainage Copenhagen | C | Sur le côté, jambe du dessus posée sur la chaise, tu décolles le bassin. |
| `poirier` | Poirier ventre au mur | B | Mains à 20 cm du mur, corps aligné, ventre rentré. |
| `pike` | Pompes pike | B | Fesses en l'air, tête qui descend entre les mains. Pieds au sol, puis sur la chaise. |
| `rowing-b` | Rowing à un bras avec haltère | B | Comme le lundi, un peu plus léger et plus lent. |
| `archer` | Pompes archer sur ta planche | B | Mains très écartées, tu descends sur un bras pendant que l'autre reste tendu. |
| `laterales` | Élévations latérales aux haltères | B | Haltères légers, bras qui montent à l'horizontale sans élan. |
| `hollow` | Hollow body | B | Allongé, bas du dos écrasé au sol, épaules et jambes décollées. |
| `chandelle-b` | Chandelle | B | Comme le lundi. |

Séances sans saisie (une image par mouvement serait un plus, sans emplacement prévu pour l'instant) : étirements du matin, routine du soir, souplesse du dimanche, cou.

## Vérifier avant de rendre

```
node --test tests/regles.test.mjs     # doit afficher 0 échec
python3 tests/parcours.py             # doit finir par « PARCOURS OK » (demande Playwright et Chrome)
```

Vérifie aussi à la main, à 390 px de large, en clair et en sombre : Aujourd'hui, une séance en cours de saisie, Point du jour, Planning, Bilan, Réglages, Repas et courses, Soins, Progression.

## Comment rendre ton travail

- Rends des **fichiers complets**, pas des extraits à recoller : la personne qui utilise l'application n'est pas développeur.
- Liste chaque fichier modifié ou ajouté, avec une phrase sur ce qui change.
- Si tu peux ouvrir une demande de fusion sur GitHub, fais-la sur une branche à part, jamais directement sur `main` : `main` est en ligne dans la minute.
- Dis clairement ce que tu n'as pas pu tester.

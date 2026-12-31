# Cahier des charges de l'application perso

Version 1.1 du 31 décembre 2026. Elle reprend le cahier des charges validé le 29 décembre 2026 et le met à jour avec l'état réel de l'application (version 0.7).

- Application en ligne : https://antoinechardin00-wq.github.io/app-perso/
- Code : https://github.com/antoinechardin00-wq/app-perso
- Guide pratique pour modifier le code : `GUIDE-IA.md`, à la racine du dépôt. **À lire juste après ce document.**

Ce document ne contient aucune donnée personnelle de l'utilisateur, volontairement : le dépôt est public.

---

## 1. Le produit

Une application installée sur un iPhone, qui dit chaque jour quoi faire, enregistre ce qui a réellement été fait, et relie sport, récupération, repas, soins et planning pour proposer des ajustements que l'utilisateur valide.

- **Un seul utilisateur.** Pas de comptes, pas de partage, pas de version publique à promouvoir.
- **Usage** : iPhone 14 sous iOS 18, installée depuis Safari sur l'écran d'accueil. Elle doit aussi s'ouvrir dans un navigateur sur ordinateur.
- **L'utilisateur n'est pas développeur.** Il ne code pas et n'installe rien : tout ce qui lui est rendu doit être prêt à l'emploi.
- **Pratique sportive** : renforcement à domicile dans un petit espace (trois séances par semaine), sports de combat en club, course, souplesse.
- **Matériel à domicile** : deux haltères réglables, élastiques, roue abdominale, poignées de pompes, corde à sauter, une chaise, un mur. Pas de barre, pas de banc, pas de machine.

### Objectifs mesurables
- Saisir une séance complète en moins de 2 minutes cumulées, pendant la séance.
- Faire le point quotidien en moins de 30 secondes.
- Aucune perte de données pendant deux semaines d'usage réel, essai de restauration compris.
- Toutes les fonctions de saisie, de consultation et de calcul marchent sans réseau et sans IA.
- Coût : 0 €.

---

## 2. Contraintes absolues

1. **Budget de 0 €.** Aucune dépense engagée ni supposée acceptable sans l'accord de l'utilisateur. Aucune API payante. Aucun service gratuit qui devient payant après une période d'essai sans le prévenir.
2. **Données sur l'appareil.** Aucun envoi automatique vers un service externe. Les données ne sortent que par un export que l'utilisateur déclenche lui-même.
3. **Aucune donnée personnelle, aucune clé, aucun mot de passe dans le code ni dans le dépôt.**
4. **Aucune clé d'API côté client.**
5. **Pas d'outil médical.** L'application ne pose aucun diagnostic, ne recommande aucun traitement et ne remplace pas un professionnel de santé.
6. **Rien d'important ne change sans validation.** Toute modification importante d'un programme, d'une routine ou d'un objectif est proposée, puis acceptée ou refusée par l'utilisateur. Jamais appliquée seule.
7. **Une estimation n'est jamais présentée comme une mesure.**
8. **Ne pas contourner les conditions d'utilisation de Garmin Connect.**
9. **Ne pas inventer une fonctionnalité** ni prétendre qu'elle marche si elle n'a pas été testée. Dire ce qui n'a pas été vérifié.
10. **Simplicité et fiabilité d'abord.** Pas de fonctionnalité inutile. Ne pas supprimer une fonctionnalité existante sans accord.
11. **Documentation et journal des décisions tenus à jour.**

---

## 3. Architecture réelle

| Couche | Choix actuel |
|---|---|
| Type | Application web installable (PWA), servie par GitHub Pages depuis la branche `main` |
| Code | HTML, CSS et JavaScript en modules, **sans dépendance et sans étape de construction** |
| Écrans | `js/app.js` : rendu par chaînes de gabarit, actions par attributs `data-a`, saisies par attributs `data-f`, navigation par ancre (`#aujourdhui`, `#seance`, `#planning`, `#bilan`, `#reglages`, `#point`, `#courses`, `#soins`, `#progression`) |
| Stockage | Un seul document d'état, écrit dans IndexedDB avec une copie dans localStorage ; la copie la plus récente gagne au chargement |
| Règles | Fonctions pures et testées (`js/regles.js`, `js/progression.js`) : elles proposent, elles n'appliquent rien |
| Hors connexion | `sw.js` garde une copie des fichiers ; une mise à jour apparaît au deuxième lancement |
| IA | Aucune dans l'application. Un bilan hebdomadaire en texte, que l'utilisateur copie et colle dans son assistant |
| Tests | `node --test tests/regles.test.mjs` (25 tests) et `python3 tests/parcours.py` (parcours complet dans Chrome) |

**Écart assumé avec le cahier des charges d'origine** : il prévoyait React, TypeScript, Vite et Dexie. L'application a été écrite sans dépendance, parce que l'environnement de développement ne pouvait pas installer de paquets. Ce choix reste en vigueur : ne pas réintroduire de bibliothèque ni d'outil de construction.

---

## 4. Ce que fait l'application aujourd'hui (version 0.7)

| Écran | Contenu |
|---|---|
| **Aujourd'hui** | Type de journée (école ou entreprise), séance du jour, alertes et propositions des règles, puis la journée dans l'ordre : boissons (eau, café, thé), petit-déjeuner et compléments, étirements du matin, soins du matin, repas du midi, shaker, point du jour, repas du soir avec idées de recettes, routine du soir, soins du soir. Ensuite la semaine en sept cases, les courses, les soins, l'état de la sauvegarde |
| **Séance** | Trois séances de renfo (A, C, B) et quatre séances simples (étirements du matin, routine du soir, souplesse, cou). En cours de séance : un exercice à la fois, échauffement au début, emplacement pour une image, consigne, rappel de la dernière performance, séries préremplies, saisie des répétitions, des kilos et de la réserve, minuteur de repos, douleur de 0 à 10, note |
| **Progression** | Par exercice : charge et moyenne par série, petite courbe sur 12 séances au plus, tableau des séances |
| **Point du jour** | Coucher, lever, durée calculée, quatre curseurs (sommeil, énergie, courbatures, stress), zone douloureuse, poids les jours de pesée |
| **Planning** | La semaine en cours et les 12 semaines du cycle, semaines allégées marquées |
| **Repas et courses** | Courses conseillées (besoins moins stock), stock libre, remplacement ou retrait d'un aliment, goûts, soins et compléments à racheter |
| **Soins** | Routines du matin, du soir et d'après le sport, compléments (dont deux en option), produits, remplaçants possibles |
| **Bilan** | Texte de la semaine au format `BILAN v1`, à copier. Historique des décisions |
| **Réglages** | Mode d'emploi, profil, charges, seuils des règles, sauvegarde en texte, restauration avec aperçu, effacement |

### Règles en service
| Situation | Ce que fait l'application |
|---|---|
| Toutes les séries au haut de la fourchette, avec au moins 2 répétitions en réserve, 2 séances de suite | Propose 2 kg de plus, ou une variante plus dure |
| Moins de 6 h de sommeil 2 nuits de suite, un jour de séance dure | Alerte, propose une série en moins par exercice |
| Énergie à 4 sur 10 ou moins, 5 jours sur 7 | Alerte de fatigue |
| Douleur à 4 sur 10 ou plus sur la même zone, 2 séances de suite | Alerte, rappel de consulter si elle dure. Aucun diagnostic |
| Dernière sauvegarde de plus de 7 jours | Bandeau sur l'écran Aujourd'hui |
| Semaines 4, 8 et 12 du cycle | Séances allégées |

Tous les seuils sont réglables dans Réglages.

---

## 5. Ce qui reste à faire

### Prévu en version 1
1. Importer la réponse de l'assistant : chaque proposition s'affiche avec avant, après, raison et source ; l'utilisateur accepte ou refuse une par une ; tout est tracé.
2. Sauvegarde en fichier vers Fichiers ou iCloud Drive (aujourd'hui : texte à copier). Copie automatique avant un changement de structure des données.
3. Règles manquantes : pas de progrès sur 3 séances, écart du poids moyen sur 7 jours, rappel du bilan après 7 jours.
4. Planning : horaires selon le type de journée, report d'une séance avec deux options proposées.
5. Programme versionné, avec retour à une version précédente.
6. Profil et objectifs complets, chaque information avec un statut (confirmée, estimée, à actualiser) et une date.
7. Bilan : pouvoir décocher une catégorie avant de copier.
8. Essais sur l'iPhone de l'utilisateur : installation, usage sans réseau, effacement puis restauration.

### Prévu en version 2
9. Nutrition complète : calories et protéines, table Ciqual de l'Anses embarquée, lecture de codes-barres par Open Food Facts, quantités recalculées selon le poids.
10. Garmin : par la clé d'API personnelle, avec l'import de fichier comme repli. Jamais par une bibliothèque qui se connecte avec le mot de passe.
11. Tests de force et de souplesse aux semaines 8 et 12.
12. Tendances longues : sommeil, énergie, poids.

### Version 3 ou mis de côté
13. Formation et révisions. 14. Photo des repas. 15. Synchronisation entre iPhone et ordinateur. 16. Rappels par export vers le Calendrier. 17. Prix et budget des courses. 18. Tableau de bord personnalisable.

### Hors périmètre
Application de l'App Store, notifications envoyées par un serveur, IA intégrée à l'application, comparaison automatique des prix, diagnostic ou conseil médical.

---

## 6. Mission confiée à l'assistant qui lit ce document

Deux chantiers, et seulement ceux-là :

### A. Retravailler l'interface graphique
- **But** : une interface plus belle et plus agréable, sans rien perdre en lisibilité ni en rapidité de saisie.
- **Où** : surtout `css/app.css`. Le balisage de `js/app.js` peut évoluer, pas sa logique.
- **À respecter** : écran de référence de 390 px de large, aucun défilement horizontal, zones d'appui d'au moins 44 px, thème clair et thème sombre, zones de sécurité de l'iPhone, barre des cinq onglets en bas, contraste suffisant pour lire pendant une séance.
- **À ne pas toucher** : les attributs `data-a`, `data-f`, `data-vue`, `data-id`, `data-i`, `data-k`, les identifiants et les classes listés dans `GUIDE-IA.md`, les textes affichés (une partie est vérifiée par les tests), le contenu du programme, des repas et des soins.
- **Interdit** : toute bibliothèque, tout outil de construction, tout fichier chargé depuis un autre site (hors polices Google Fonts déjà déclarées).

### B. Produire les images des exercices
- Une image ou une courte boucle par exercice : 19 exercices, listés avec leur consigne dans `GUIDE-IA.md`.
- Fichiers dans `medias/`, nommés avec l'identifiant de l'exercice, plus une ligne par image dans `js/medias.js`.
- Format 16:9, 960 × 540 px, 200 Ko au plus par image, 600 Ko par boucle vidéo sans son.
- Un seul style pour toutes : même personnage, même cadrage, même fond neutre, lisible en clair et en sombre.
- Pas de texte, pas de logo, pas de marque, pas de personne réelle reconnaissable. Seulement le matériel listé en section 1.
- **Droits** : uniquement des images générées par toi ou sous licence libre (domaine public, CC0, ou CC BY avec la source notée dans `medias/LISEZMOI.md`). Jamais une image copiée d'un site, d'une vidéo ou d'une application.

### Hors mission
Les points de la section 5, le moteur de règles, le stockage, le contenu du programme. Si tu as une idée sur ces sujets, propose-la en texte : ne la code pas.

---

## 7. Travailler avec GitHub

- Le dépôt est public : tu peux le lire sans compte, à partir du lien en tête de document.
- **Ne modifie jamais la branche `main`** : elle est en ligne dans la minute, sur le téléphone de l'utilisateur.
- Si tu as un accès en écriture au dépôt : travaille sur une branche à part (par exemple `interface` ou `images`) et ouvre une demande de fusion (pull request) vers `main`, avec la liste des fichiers changés et ce que tu n'as pas pu tester.
- Si tu n'as qu'un accès en lecture : rends des **fichiers complets**, prêts à remplacer ceux du dépôt, jamais des extraits à recoller.
- Avant de rendre : `node --test tests/regles.test.mjs` doit afficher 0 échec, et `python3 tests/parcours.py` doit finir par « PARCOURS OK ». Si tu ne peux pas les lancer, dis-le.
- Chaque livraison est relue et testée avant mise en ligne.

---

## 8. Critères d'acceptation

| Chantier | Accepté quand |
|---|---|
| Interface | Les deux séries de tests passent sans modification des tests ; les neuf écrans sont lisibles à 390 px en clair et en sombre ; aucune fonction n'a disparu ; aucune dépendance ajoutée |
| Images | Les 19 exercices ont leur image au bon nom et au bon poids ; chaque image montre la consigne ; le style est le même partout ; l'origine de chaque image est notée |
| Les deux | Aucune donnée personnelle, aucun appel réseau, aucun coût |

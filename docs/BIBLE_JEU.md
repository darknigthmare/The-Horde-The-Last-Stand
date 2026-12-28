# Dernière Ligne — Zéro Repli · Bible du jeu

Version documentaire 1.0 · 13 décembre 2026.

> Cette bible consolide le concept et les règles décrits par les sources citées. Une fonction documentée n’est pas une nouvelle validation en jeu. Les pistes ajoutées pour la production sont signalées comme propositions ou critères.

## 1. Concept fondateur

Le brief du 10 septembre 2026 demande un **jeu de zombies 2D à poste fixe**, avec hordes, arsenal déblocable, progression, aides, pièges et budget. Le dépôt **The-Horde-The-Last-Stand** poursuit cette idée sous le titre **Dernière Ligne — Zéro Repli**. Il s’agit du projet zombie, distinct des modes Stargate portant également le nom Last Stand. [S1–S2]

La promesse est de tenir une position grâce à une préparation réfléchie, de décider sous pression quelles menaces traiter d’abord, puis de réinvestir les gains pour la nuit suivante.

## 2. Piliers

- **Le poste fixe donne du poids à la préparation** : la mobilité ne remplace pas l’armement ou la défense.
- **Des hordes à lire** : chaque menace possède une priorité, un signal et un contre-jeu.
- **Une économie durable** : budget, munitions, consommables et réparations changent les choix.
- **Des routes différentes** : le contexte de défense doit modifier les décisions.
- **La continuité protège l’investissement** : achats, progression et préparation doivent survivre à la reprise. [S1]

## 3. Boucle de jeu

Choisir la route et la nuit ; lire les menaces prévues ; préparer armes, munitions, consommables et installations ; engager la défense ; viser, tirer, recharger et utiliser les aides au bon moment ; terminer la séquence ; lire le bilan ; réparer, acheter et préparer la suite.

Le retour à la préparation doit rendre visibles les conséquences de la nuit. **Critère** : séparer dépenses engagées, ressources restantes et récompenses ; un échec ne doit pas reconstruire silencieusement une préparation différente de celle choisie.

Le contenu historique évoquait vingt-quatre nuits et six postes. La branche actuelle étend les routes ; les anciennes quantités restent des étapes historiques, pas un plafond automatique du jeu.

## 4. Combat et arsenal

La documentation conserve un socle de **45 armes** dans la version 0.44, accompagné d’armurerie, accessoires, conversions, réparation et commandes. Les catégories exactes, compatibilités et statistiques appartiennent aux données du jeu. [S1–S2]

Le combat propose **quatre vues : droite, gauche, face et arrière**. La vue de face est une présentation FPS avec une seule arme ; la vue arrière montre le survivant à distance et ne doit pas conserver l’arme FPS au premier plan. Changer de vue ne doit pas changer artificiellement les résultats du tir ou les ressources.

**Critères de contenu** : une arme possède un rôle, un coût total d’usage et une lecture claire de son état ; les accessoires ne créent pas de combinaison impossible ; les ressources nécessaires restent visibles pendant la préparation.

## 5. Ennemis, pièges et défense

Les sources mentionnent notamment cracheurs et **Sauteur de glissière**. Ce dernier dispose d’un contre-jeu par étourdissement ou leurre ; sa prochaine attaque doit être annoncée. Les aides et pièges doivent être utiles contre des comportements identifiables, pas seulement ajouter des dégâts. [S1]

Les ennemis cachés doivent respecter les règles de visibilité. Une attaque hors champ a besoin d’un signal fiable ; une menace dont l’animation est cachée ne doit pas devenir impossible à anticiper.

Les **six circuits et fusibles de Zone Noire** sont un système distinct de la barricade. Une réparation de l’un ne répare pas automatiquement l’autre. Les ressources et objectifs propres à une route restent reconnaissables.

## 6. Campagnes, routes et progression

La branche documente **huit routes** : **Campagne, Nord, Métro, ARGO-17, Autoroute, Eaux Noires, Ascension et Zone Noire**. [S1] Les réserves propres aux routes et leur préparation doivent rester distinctes.

Les parcours de déplacement ne sont remportés qu’à l’arrivée effective. Le service de **Malik** ajoute deux secondes d’accalmie ; le récit du service doit correspondre à cet effet réel. Les doctrines, contrats et événements radio figurent dans la conception historique et servent de cadre de progression, mais leur inventaire courant doit être relevé dans les données avant toute promesse chiffrée.

**Proposition éditoriale** : chaque route doit définir sa situation, son objectif final, ses menaces dominantes, une contrainte locale et son retour de campagne. Cette fiche permet d’éviter huit habillages d’une même vague.

## 7. Univers, visuel et son

Le monde se raconte depuis les postes, les communications et les survivants rencontrés. Le ton est celui d’une défense désespérée et organisée ; le joueur doit percevoir ce qu’il protège et pourquoi il continue.

La lisibilité prime sur la densité : distinguer zombie ordinaire, menace spéciale, allié et piège à la distance de combat ; garder les corps et impacts cohérents entre les quatre vues ; préserver les lignes de tir.

**Proposition audio** : signature par famille de menace, confirmation de recharge, alerte de défense et communications courtes. Le mix doit laisser audibles les menaces prioritaires sans cacher les informations visuelles.

## 8. Interface et sauvegarde

L’armurerie doit présenter prix, compatibilité, stock et effet réel. Les écrans de route, préparation, défense et bilan doivent former un parcours continu. **Critères d’accessibilité** : lisibilité des petites cibles, contraste des alertes, remappage et réglage des effets à vérifier dans le produit avant de les annoncer acquis.

La documentation actuelle utilise le **schéma de sauvegarde 12**, avec export/import confirmé et secours. Budget, munitions, routes et préparation font partie de la continuité. [S1]

**Critère de reprise** : revenir sur la bonne route avec le même équipement et les bons stocks ; ne pas transformer une fermeture en récompense ou achat répété. Le fonctionnement hors ligne doit conserver les ressources du jeu.

## 9. Production et validation

1. Établir une fiche de chacune des huit routes et de sa condition de victoire.
2. Vérifier les compatibilités de l’armurerie et les coûts de préparation.
3. Jouer chaque menace spéciale et son contre-jeu.
4. Comparer les quatre vues sur une même rencontre.
5. Tester une reprise avant nuit, après achat et après bilan.
6. Parcourir une route complète pour mesurer économie, lisibilité et durée.

La bible ne remplace pas les validations de gameplay. Les comptes d’armes ou de routes décrivent un contenu référencé, pas une certification de finition.

Le [suivi 0.48.0](SUIVI_0_48_0.md) décrit la passe courante (ombres, air, particules), après le [suivi 0.47.0](SUIVI_0_47_0.md) (53 armes, finitions, matières) et le [suivi 0.46.0](SUIVI_0_46_0.md). Le [suivi 0.45.0](SUIVI_0_45_0.md) indique, exigence par exigence, ce qui est livré, testé ou encore ouvert.

## Sources

- [S1 — README actuel](https://github.com/darknigthmare/The-Horde-The-Last-Stand/blob/main/README.md).
- [S2 — Présentation du jeu livré](https://github.com/darknigthmare/The-Horde-The-Last-Stand/blob/main/game/README.md).
- Brief du 10 septembre 2026 : zombies, poste fixe, arsenal, progression, aides et budget ; évolutions de campagne distinguées de la base historique.


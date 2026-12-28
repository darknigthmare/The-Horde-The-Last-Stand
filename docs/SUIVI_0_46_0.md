# Suivi de développement — 0.46.0

> Remplacé par le [suivi 0.48.0](SUIVI_0_48_0.md).

Passe du **22 décembre 2026**, à la suite de la [0.45.0](SUIVI_0_45_0.md). But : rapprocher l'image et le son d'un jeu moderne **uniquement par le code**, sans nouvelle image ni bibliothèque. Les règles, les ressources et le schéma de sauvegarde **12** sont inchangés.

![Avant et après](verification/0.46.0/avant-apres.jpg)

## Livré

- **Relief** : l'arme, les gants, les barricades et les véhicules deviennent des surfaces éclairées. Le volume, le métal, l'usure et les reflets sont calculés depuis leur dessin.
- **Lumières** : jusqu'à huit sources (tir, explosions, incendies, ennemis en feu) éclairent le décor et les personnages.
- **Image finale** : occlusion locale, halos, rayons de lune, contraste, teinte par route, vignettage et grain léger.
- **Effets** : boules de feu, flammes et fumée volumétriques, douilles, étincelles et projections orientées, brume d'impact.
- **Ombres portées** : la silhouette peinte de chaque ennemi au sol est projetée à l'opposé de la lune.
- **Décors générés** : sapins, montagnes enneigées et immeubles avec fenêtres et dégâts.
- **Réverbération** : une réponse par lieu (métro, tunnel, Zone Noire, tour, plein air…), sur le mixeur commun.

Tout suit Options → Ciel, eau et lumière. « Moyenne » et « Élevée » activent l'ensemble ; « Légère » garde les ombres et les décors ; « Désactivée » garde le rendu précédent. La réverbération est indépendante de ce réglage.

## Défauts trouvés et corrigés pendant la passe

- La lueur d'une explosion pouvait survivre une image au changement de manche.
- Halos et rayons coûtaient trop cher à pleine définition : une petite passe les calcule une seule fois.
- Le relief déformait l'enseigne du poste : les textes sont écrits après l'éclairage.
- Le test 0.45.0 des contacts cachés de la Zone Noire n'éteignait pas les circuits et passait sans rien prouver. Il les éteint maintenant réellement, et réussit.

## Vérifications

HTML livré : SHA-256 `32db89197ca874165d30bd22f3f39e706fed3de52763b14f3531db1ad61d7739`. Rapports : [verification/0.46.0/](verification/0.46.0/).

| Suite | Résultat |
| --- | ---: |
| Combat | 67/67 |
| Démarrage hors ligne et HTTP | 55/55 |
| Intégration et profil 0.44.0 | 61/61 |
| Progression, en trois parties | 58/58, 66/66, 11/11 |
| Commandes | 36/36 |
| Audio, mouvement et flashes | 54/54 |
| Stockage | 44/44 |
| Parcours de production, trois formats | 51/51 |
| Bible et atmosphère | 46/46 |
| Éclairage, effets et réverbération (nouvelle) | 10/10 |
| Projection | sans écart |
| Intégrité et reconstruction | conformes |

La nouvelle partie vérifie notamment qu'un combat de même graine donne les mêmes ennemis, dégâts et crédits avec ou sans effets, que les effets se figent en pause, que « Réduire les flashes » atténue la lumière des tirs et qu'un ennemi caché de la Zone Noire n'émet aucune lumière.

### Temps de rendu

Médiane par image, Chromium **sans processeur graphique** ([rapport](verification/0.46.0/rendu.json)). La colonne 0.45.0 est en mode automatique, donc « légère » ici :

| Scène | 0.45.0 | Désactivée | Légère | Moyenne | Élevée |
| --- | ---: | ---: | ---: | ---: | ---: |
| Autoroute, avant | 18,2 ms | 10,6 | 21,3 | 541,2 | 903,5 |
| Eaux Noires, droite | 15,6 ms | 8,9 | 24,1 | 632,8 | 1228,2 |
| Convoi, arrière | 24 ms | 21,1 | 31 | 535,8 | 846,3 |

« Moyenne » et « Élevée » demandent un processeur graphique et coûtent plus qu'en 0.45.0. Le mode automatique choisit « Légère » sans carte graphique et baisse le niveau si les images ralentissent. La fluidité sur un vrai matériel n'a pas été mesurée.

## Reste ouvert

- Essai sur ordinateurs et téléphones réels : fluidité, chauffe, manette et tactile.
- Écoute humaine de la réverbération et du mixage.
- Certains décors (bus, péage, scierie, projecteurs) et les bras en vue avant gardent des formes simples ; les lumières les améliorent sans les redessiner.
- Les ennemis restent des poses peintes, sans animation squelettique.
- Le jeu reste un moteur Canvas 2D enrichi, pas un moteur 3D.

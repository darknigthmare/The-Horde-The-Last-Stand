# Suivi de développement — 0.47.0

> Remplacé par le [suivi 0.48.0](SUIVI_0_48_0.md).

Passe du **26 décembre 2026**, à la suite de la [0.46.0](SUIVI_0_46_0.md). Demande : finitions spéciales, armes alternatives, reprise de tout ce qui restait laid, et les techniques de rendu modernes manquantes. Tout est fait **en code**, sans nouvelle image ni bibliothèque. Le schéma de sauvegarde reste **12** ; seul un champ facultatif `meta.skins470` s'ajoute.

![Avant et après](verification/0.47.0/avant-apres.jpg)

## Armes et finitions

- **Huit armes** achetables aux règles existantes, soit 53 au total : pistolet automatique, projecteur cryogénique, lance-disques, fusil dragon, projecteur Tesla, mitrailleuse rotative, lance-plasma, fusil à rail.
- Trois effets propres : le cryogénique ralentit 2,2 s, le dragon enflamme 2,5 s, l'arc Tesla touche jusqu'à deux voisins de la même voie pour la moitié des dégâts.
- Les 53 armes ont une silhouette peinte, utilisée dans la vue avant et dans l'arsenal, accessoires compris. Bras et gants sont redessinés.
- **17 finitions** dans Équipement → Atelier : 2 libres, 4 liées au rang, 8 aux éliminations de l'arme, 3 à une route (Eaux Noires, Zone Noire, Nord). Aspect seulement. Une finition non gagnée, même écrite dans un profil importé, n'est pas appliquée.

## Techniques demandées

| Technique | Réalisation | Niveaux |
| --- | --- | --- |
| Normal maps | Reconstruites par shader depuis la peinture (armes, barricades, corps) et depuis une hauteur procédurale (sols) | Moyenne, élevée |
| Occlusion ambiante | Cavités des sols, corps et objets, plus l'occlusion d'écran de la 0.46.0 ; ombre de contact | Moyenne, élevée |
| Bruits procéduraux | Bruit de Perlin-Worley 3D partagé : nuages, sols, fissures, neige, brume ; bruit 2D pour les finitions | Tous, selon l'effet |
| Ombres directionnelles douces | Ombre du corps nette aux pieds et floue vers la tête ; ombre courte dans le relief du sol ; ombre floue des objets | Corps : dès « Légère ». Reste : moyenne, élevée |
| Diffusion sous la peau | Lumière enveloppante rougie sur les zones de chair minces | Moyenne, élevée |
| Réflexions planes | Corps inversés dans l'eau et les flaques ; tirs et feux étirés dans le sol mouillé | Moyenne, élevée |
| Caustiques | Dans l'eau peu profonde et sur les coques | Moyenne, élevée |
| Brume volumétrique | Six tranches de densité, éclairées par la lune, les tirs et les feux | Moyenne, élevée |
| Fresnel | Liseré des corps et reflet du métal | Moyenne, élevée |
| ACES | Courbe de film (approximation de Narkowicz) dans l'image finale | Moyenne, élevée |
| Halos d'émission | Masque réservé aux lampes, tirs, feux et finitions lumineuses ; les murs pâles et la neige rayonnent moins | Moyenne, élevée |

Ce sont des techniques adaptées à un jeu dessiné en 2D : il n'y a ni géométrie 3D, ni carte d'ombre, ni rendu physique complet.

## Décors redessinés

Bus, dépôts, péage, scierie, kiosques, portails, glissières et lampadaires, sacs de sable, barricades, projecteurs, générateurs, pièges, intérieurs de tour et de Zone Noire, tunnel de métro, dirigeable et véhicules en contrechamp. Ils sont peints une fois au départ de mission, puis copiés. Le niveau « Désactivée » garde les anciens dessins de décor.

## Vérification

Chromium sans processeur graphique, `file://` hors ligne sauf mention HTTP :

| Contrôle | Résultat |
| --- | --- |
| Armes, finitions, effets, matières, décors au départ (`--part arsenal`) | 11/11 |
| Éclairage et effets | 10/10 |
| Atmosphère, bible, menaces, Autoroute complète | 46/46 |
| Combat | 67/67 |
| Démarrage fichier et HTTP | 55/55 |
| Huit routes et transfert d'un profil 0.44.0 | 61/61 |
| Progression, reprises, pilote natif | 58/58, 66/66, 11/11 |
| Commandes, manette et tactile simulés | 36/36 |
| Signaux et confort visuel | 54/54 |
| Sauvegardes | 44/44 |
| Trois tailles de fenêtre | 51/51 |
| Projection, reconstruction, manifeste | Conformes |

Contrôlé à l'œil en niveau « Moyenne » : les huit routes, les quatre vues (pas toutes les combinaisons), le panneau des finitions sur bureau et en largeur mobile. Le niveau « Élevée » n'a été contrôlé que par les tests automatiques.

### Temps de rendu

Médiane en millisecondes par image, 0.46.0 → 0.47.0, deux mesures successives sur la même machine **sans processeur graphique** ([rapport](verification/0.47.0/rendu.json)). Les niveaux bas varient fortement d'une mesure à l'autre :

| Scène | Désactivée | Légère | Moyenne | Élevée |
| --- | ---: | ---: | ---: | ---: |
| Autoroute, avant | 25,9 → 26,4 | 68 → 49,3 | 814,8 → 1095,6 | 1294,8 → 1972,1 |
| Eaux Noires, droite | 17,7 → 33,8 | 44,4 → 60,9 | 829,9 → 1055,8 | 1672,7 → 2284,1 |
| Convoi, arrière | 45,1 → 38,2 | 47,4 → 48,4 | 729,6 → 818,7 | 1192,9 → 1551,4 |

« Moyenne » coûte de 12 à 35 % de plus et « Élevée » de 30 à 52 % de plus qu'en 0.46.0. Le mode automatique choisit « Légère » sans carte graphique. Les décors sont peints au départ de mission, ce qui ajoute de 0,3 à 1,3 s à cet instant sur cette machine ; sans cela, le premier passage à une vue pouvait figer le combat jusqu'à 0,76 s.

## Reste ouvert

- Aucun essai sur une vraie carte graphique, un téléphone ou avec un joueur. Fluidité, équilibre et prix des huit armes à confirmer en jouant.
- Décors encore simples : porte latérale de la tour, plateformes avant du camion, du bateau et de l'aéronef, flanc du métro, ailes des créatures volantes, bande plate sous les vues latérales, mâts trop serrés sur le viaduc.
- Les ennemis restent des poses peintes, sans animation squelettique. Le jeu reste un moteur Canvas 2D enrichi, pas un moteur 3D.

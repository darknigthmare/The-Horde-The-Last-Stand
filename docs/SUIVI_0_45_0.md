# Suivi de développement — 0.45.0

> Bilan historique conservé. La livraison courante figure dans le [suivi 0.46.0](SUIVI_0_46_0.md).

Passe du **22 décembre 2026**, à la suite de la [0.44.2](SUIVI_0_44_2.md). Elle applique la [bible du jeu](BIBLE_JEU.md) et la demande de rendu moderne : ciel, nuages, météo, eau, lumière, matériaux et niveaux de détail. Le moteur maison, les règles, les ressources et le schéma de sauvegarde **12** sont conservés.

![Avant et après](verification/0.45.0/avant-apres.jpg)

## Exigences de la bible

| Exigence | Livré | Preuve |
| --- | --- | --- |
| Fiche des huit routes : situation, but, victoire, menaces, contrainte, retour | Dossiers → Fiches de route ; rappel dans la préparation | Chaque menace citée existe dans les vagues de sa route |
| Compatibilités et coûts de l'armurerie | Coût d'un chargeur, état et rôle sur les 45 armes | 3 285 couples arme/accessoire : monté ou refusé, sans dépense ni munition créée |
| Menaces spéciales et contre-jeu | Annonce, action, contre-jeu ; étourdir la source annule l'annonce | 15 attaques ; le Sauteur de glissière change de voie, sauf s'il est étourdi |
| Lisibilité des petites cibles et des alertes | Une forme et une couleur par famille, flèche hors champ, option « lisibilité renforcée » | Les contacts cachés de la Zone Noire ne révèlent que leur voie |
| Audio : signature, recharge, défense, communications | Sons par famille, sous-titres, baisse de l'ambiance et de la musique pendant une alerte | Signaux déclenchés dans un navigateur ; pas d'écoute humaine |
| Mêmes rencontres dans les quatre vues | Corps peints communs aux quatre vues | Même graine : ennemis, défense et stocks identiques |
| Reprise avant nuit, après achat, après bilan | Comportement existant conservé | Fermeture réelle de la page puis Reprendre |
| Bilan distinct : dépenses, récompenses, restes | Trois colonnes | Totaux rapprochés du journal ; rouvrir ne paie rien |
| Parcourir une route complète | Autoroute, 12 traversées, règles natives | Pilote automatique : voir ci-dessous |

## Rendu

- **Ciel** : nuages volumétriques, lune et étoiles masquées par les nuages, orages avec tonnerre différé.
- **Eau** : vagues, reflets du ciel, écume, gouttes et sillage. Pluie, neige, brume et sols mouillés suivent la même météo dans les quatre vues.
- **Lumière** : approximation dans l'espace écran inspirée de Lumen. Ce n'est pas Lumen, et ce n'est pas du lancer de rayons.
- **Décors et ennemis** : textures déjà présentes dans le jeu, chargées à la demande, avec niveau de détail selon la distance. Le Ver du métro et le Léviathan aérien gardent leur dessin d'origine.
- **Réglage** : automatique, élevée, moyenne, légère, désactivée. Sans WebGL2, ou si le contexte est perdu, le rendu précédent prend le relais. Sans processeur graphique, le mode automatique choisit « légère ».

## Défauts trouvés et corrigés pendant la passe

- Les nouveaux réglages étaient perdus au rechargement : le profil est lu avant les modules. Leur validation est maintenant insérée avant cette lecture.
- Le tirage des éclairs donnait presque la même valeur à tous les orages : aucun éclair pendant la première minute.
- Le titre du menu était coupé par le panneau de droite (défaut antérieur).
- Le contrôle du dépôt échouait avant cette passe : trois guides ajoutés (`caveman`, `claude-mem`, `ponytail`) manquaient à l'inventaire. Ils y sont désormais, avec leur empreinte.

## Vérifications

HTML livré : SHA-256 `e64c35a54fb212688ee32f73f0817eb3bfd600fecf781e06b4d812a1a1ef82ea`. Rapports : [verification/0.45.0/](verification/0.45.0/).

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
| Bible et atmosphère (nouvelle) | 46/46 |
| Projection | sans écart |
| Intégrité et reconstruction | conformes |

### Autoroute complète

Le pilote vise et tire via l'API de test, achète avec le budget réel et termine les 12 traversées : environ **60 minutes** de temps de jeu, solde de 2 450 à 6 930 crédits, défense jamais sous 312, aucun dégât au survivant. Une attaque préparée a été annoncée dans au moins la moitié des traversées. Cette visée parfaite ne mesure pas la difficulté réelle. L'accumulation de crédits suggère une économie large en fin de route ; aucun prix n'a été changé.

### Temps de rendu

Médiane par image, Chromium sans processeur graphique ([rapport](verification/0.45.0/rendu.json)) :

| Scène | 0.44.2 | Désactivée | Légère | Moyenne | Élevée |
| --- | ---: | ---: | ---: | ---: | ---: |
| Autoroute, avant | 9,2 ms | 10,6 | 32,2 | 193 | 541 |
| Eaux Noires, droite | 6,0 ms | 10,8 | 25,9 | 335 | 977 |
| Convoi, arrière | 15,7 ms | 19,0 | 27,2 | 192 | 560 |

« Moyenne » et « élevée » sont faites pour un processeur graphique. Leur fluidité sur un vrai matériel n'a pas été mesurée.

## Reste ouvert

- Essai sur ordinateurs et téléphones réels : fluidité, chauffe, manette et tactile.
- Écoute humaine du mixage et essai de difficulté par des joueurs.
- Aucune nouvelle illustration n'a été générée : le service d'images n'avait plus de crédit. Plusieurs décors restent donc dessinés en formes simples.
- Seule l'Autoroute a été parcourue en entier avec les règles natives. Les fins des autres routes restent vérifiées par clôtures contrôlées.
- Le jeu reste un moteur Canvas 2D enrichi, pas un moteur 3D.

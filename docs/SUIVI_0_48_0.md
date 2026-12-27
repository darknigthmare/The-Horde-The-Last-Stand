# Suivi de développement — 0.48.0

Passe du **27 décembre 2026**, à la suite de la [0.47.0](SUIVI_0_47_0.md). Demande : ajouter les techniques de rendu de la liste ci-dessous lorsqu'elles manquent. Tout est fait en code, sans image ni bibliothèque. Sauvegarde, règles, coûts et dégâts inchangés.

![Avant et après](verification/0.48.0/avant-apres.jpg)

## Techniques demandées

| Technique | Avant | 0.48.0 |
| --- | --- | --- |
| Albédo | Absent | La lumière peinte est estimée puis retirée avant l'éclairage des corps, armes et barricades ; teinte propre aux sols |
| Instanciation GPU | Absente | Pluie, neige, éclaboussures, projections et corps de la carte d'ombre : un appel pour des centaines d'instances |
| Carte d'ombre | Silhouettes inclinées | Hauteur des corps vue depuis la lune, puis depuis le tir ou l'incendie actif ; bord flou selon la hauteur |
| Diffusion atmosphérique | Dégradé peint | Rayleigh, Mie et ozone, recalculés quand la météo change ; voile de distance sur le sol |
| Diffusion sous la surface | Chair (0.47.0) | Conservée ; neige translucide ajoutée |
| Projections de particules | Traits simples | Embruns, eau soulevée, poussière, impacts, débris et braises |
| Rayons de lumière | Lune (0.46.0) | Conservés ; sans lune dans le cadre, la lampe la plus forte en produit |
| Tone mapping filmique | ACES (0.47.0) | Conservé ; exposition adaptative bornée ajoutée, désactivée dans le noir complet |

Niveaux « Moyenne » et « Élevée ». « Légère » reçoit seulement le nouveau ciel ; « Désactivée » garde l'ancien rendu.

## Limites

- Le jeu reste dessiné en 2D : les ombres tombent sur le sol, pas sur les autres corps ni les murs. Barricades, défenseurs et objets gardent leur ombre précédente. Pas d'ombre au sol sur l'eau ni en plein ciel.
- L'albédo est une estimation tirée de l'image peinte, pas une texture d'origine.
- Aucun essai sur une vraie carte graphique, un téléphone ou avec un joueur.

## Vérification

Chromium sans processeur graphique, `file://` hors ligne sauf mention HTTP, sur les octets livrés :

| Contrôle | Résultat |
| --- | --- |
| Ombres, ciel, particules (`--part particles`) | 10/10 |
| Armes et matières ; éclairage et effets | 11/11 ; 10/10 |
| Atmosphère, bible, menaces, Autoroute complète | 46/46 |
| Combat ; démarrage ; huit routes et ancien profil | 67/67 ; 55/55 ; 61/61 |
| Progression, reprises, pilote natif | 58/58, 66/66, 11/11 |
| Commandes ; signaux ; sauvegardes ; fenêtres | 36/36 ; 54/54 ; 44/44 ; 51/51 |
| Projection, reconstruction, manifeste | Conformes |

Contrôlé à l'œil : dix-sept combinaisons de route et de vue en « Moyenne », deux en « Élevée ».

### Temps de rendu

Médiane en millisecondes par image, 0.47.0 → 0.48.0, deux mesures séparées sur la même machine **sans processeur graphique** ([rapport](verification/0.48.0/rendu.json)) :

| Scène | Désactivée | Légère | Moyenne | Élevée |
| --- | ---: | ---: | ---: | ---: |
| Autoroute, avant | 19,2 → 19,5 | 39,3 → 38,3 | 922 → 966,6 | 1595,7 → 1728,1 |
| Eaux Noires, droite | 11,5 → 11 | 30,8 → 31,7 | 776,1 → 802,3 | 1541,9 → 1587 |
| Convoi, arrière | 19,6 → 18,5 | 34,2 → 29,9 | 685,2 → 767,2 | 1333,5 → 1451,6 |

« Moyenne » coûte de 3 à 12 % de plus et « Élevée » de 3 à 9 % de plus. Ces valeurs ne prédisent pas la fluidité sur une carte graphique.

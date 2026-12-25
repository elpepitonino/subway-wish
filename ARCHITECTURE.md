# Repères techniques

## Organisation du code

`index.html` contient l’interface, le CSS, le module JavaScript du jeu et le son de collecte intégré. Recherchez les symboles ci-dessous plutôt que des numéros de ligne. La chaîne audio dans `enableAudio` est longue. Évitez de la reformater lors d’un changement sans rapport.

| Zone | Symboles à chercher | Rôle |
| --- | --- | --- |
| Cycle de partie | `newRun`, `resetWorld`, `startGame`, `gameOver` | Initialisation, nettoyage, score et record local |
| Temps et mouvement | `loop`, `update`, `speedAt`, `scoreFor` | Sous-pas physiques, distance, vitesse et affichage |
| Commandes | `moveLane`, `advanceLane`, `jump`, `roll` | Intentions du joueur, bordures et actions enchaînées |
| Hauteur | `surface`, `vertical` | Appuis, retombées, toits et transfert latéral |
| Contacts | `collide`, `impact`, `tickChase`, `showChase` | Détection, pénalité et poursuite |
| Pièces | `addCoin`, `collects`, `enableAudio`, `coinPing` | Placement, collecte et son |
| Rendu | `hero.draw`, `aimCamera`, `jpSegment`, `releaseProp` | Animation, caméra, génération et nettoyage du décor |

## Repère et simulation

Le coureur reste à proximité de Z = 0. Les objets apparaissent à Z négatif puis avancent vers lui. X correspond aux trois voies et Y à la hauteur des pieds. Les distances sont exprimées en mètres, les durées en secondes et les vitesses internes en m/s.

`loop` borne le temps écoulé par image à 0,05 s et le découpe en sous-pas. `update` traite les déplacements et les collisions. Le rendu du personnage est séparé de sa boîte de collision. Si une animation change, vérifiez visuellement la position des pieds et des obstacles.

## Ajouter une séquence

- `spawnSection` choisit une séquence de `spawnRoute` ou appelle `spawnClassic`, qui peut à son tour appeler `spawnPattern`. La valeur renvoyée détermine la distance à réserver avant la section suivante.
- Dans `routes`, chaque chiffre indique la voie libre d’une rangée. 0 signifie gauche, 1 centre et 2 droite. Par exemple, `01210` décrit un aller-retour. Limitez les changements à une voie entre deux rangées et vérifiez les raccords avec `previousLane`.
- Dans `catalogue`, une entrée décrit une voie de repli `safe` et une liste `items`. Un élément suit la forme `[type, lane, vitesseLatérale, décalageZ, hauteurDeBase]`. Les trois dernières valeurs sont facultatives. Vérifiez la zone balayée par les trains mobiles.
- Les fonctions `addLow`, `addDual`, `addHigh` et `addTrain` créent les objets et enregistrent leurs volumes de collision. Les hauteurs des obstacles de toit sont mesurées depuis le sol. Utilisez `TRAIN_H` comme base.
- Vérifiez que le temps disponible permet le changement de voie, même à la vitesse maximale. Contrôlez le passage sans pièce et les transitions vers les séquences précédentes et suivantes.

## Limites des tests

`verifier.cjs` utilise les modules intégrés de Node.js. Il extrait des portions du JavaScript de la page, puis exécute les simulations avec des objets simplifiés. Certains tests repèrent des noms de fonctions, des commentaires ou des fragments de code exacts. Si vous déplacez ou renommez du code, adaptez les points d’extraction et vérifiez les valeurs dupliquées dans les scénarios.

Les tests couvrent notamment les transitions du catalogue, les sauts, les pièces, les collisions, les bordures et certains enchaînements. Ils ne mesurent ni les performances du GPU, ni le rendu WebGL, ni la lecture audio réelle. Pour ces aspects, faites un essai dans le navigateur.

# Consignes pour travailler sur ce dépôt

Ce dépôt contient un clone local non officiel de Subway Surfers : une seule page, `index.html`, avec le design du hall d’hiver et de la baie japonaise déjà en place et un système de runner sans fin (pièces, planche, bonus, missions, multiplicateur, défis du jour, coffres, clés, boutique). Lisez [README.md](README.md) et [ARCHITECTURE.md](ARCHITECTURE.md) avant de toucher au jeu.

## Flux de travail

1. Vérifiez `git status --short --branch`. Préservez les modifications locales et limitez les changements à la demande.
2. Exécutez `node verifier.cjs` pour établir le résultat de départ. Le vérificateur lit `index.html` dans le même dossier.
3. Après chaque modification des règles, du générateur de rangées, des collisions, des bonus, des panneaux ou de l’interface, exécutez `node verifier.cjs`. Maintenez le vérificateur en accord avec les règles et corrigez toute erreur avant livraison.
4. Pour une correction de gameplay, ajoutez un cas qui reproduit le problème. Ne supprimez pas une assertion pour masquer une régression.
5. Contrôlez `git diff --check` et le contenu du diff. Ne publiez ni ne committez sans demande. Ne versionnez aucun secret, profil de navigateur ou fichier temporaire.

## Comportements à préserver sauf demande contraire

- **Course sans fin unique** : `startRun()` est le seul lancement de course (`game.cfg = {base: 15, max: 38, scale: 750}`). Il n’y a ni 1v1, ni Elo, ni rangs, ni manches, ni « Match trouvé », ni entraînement, ni Overdrive, ni 2v2, ni tournois, ni RS Pass, ni amis. Trois voies droites ; une touche tenue ne répète pas la commande.
- **Score** : `(distance + 10 × pièces) × multiplicateur × 2 (bonus ×2 actif) × 2 (boost Score ×2)`. Le multiplicateur vaut `1 + séries`, plafonné à ×30 (29 séries). Au-delà, chaque série de missions terminée donne +1 clé.
- **Missions et défis** : 3 missions par série tirées dans `MISSION_POOL`, objectifs croissants ; une mission se passe pour 100 pièces. 3 défis du jour tirés par date (`dailyFor`), chacun paie des pièces ; les trois donnent +1 clé et allongent la série de jours. Les missions de course (`run_dist`, `run_score`, `run_coins`) sont évaluées à la fin de chaque choc.
- **Coffre mystère** : table `BOX_TABLE` (pièces 100–400 ou 500–900, clés 1–2, planche, boost Fusée ou Score ×2, jackpot 100 000 pièces à 1 %). Coffre acheté : 500 pièces. À la fin d’une course, « Ouvrir le coffre » et « Sauver · N clé(s) » sont exclusifs (`run.boxUsed`) ; ouvrir le coffre termine la course.
- **Clés** : 3 au départ d’un profil neuf. Sauver une course coûte 1, 2, 4, 8, 16, 32 puis 64 clés (`continueCost`, plafond 6 continues). La reprise donne 2,2 s d’invulnérabilité et vide les obstacles des 14 m suivants.
- **Planche** : 30 s (`HOVER_DUR`), touche `B`, bouton Planche ou double-tap. Elle encaisse un choc : `P.hoverT = 0`, `P.invuln = 1.8`, `clearAhead(14)`, bannière « Planche brisée ! », la course continue. Stock par modèle (`p.stock[id]`) : Givre 150, Néon 450, Or 900 pièces. Une seule planche active à la fois, aucune pendant le jetpack.
- **Bonus** : Jetpack 5 → 25 s (+4 s/niveau, altitude `JET_Y = 4.35`, pas de collision, pièces du ciel à `JET_Y + 0.9`), Super baskets 5 → 30 s (saut ×1,42, permet le toit des trains), Aimant 5 → 30 s (fenêtre `wr = 7, wx = 3.3, wy = 4.2`, compte `magnetCoins`), Multiplicateur ×2 5 → 30 s. Six niveaux, coûts 200, 400, 800, 1 600, 3 200 pièces. Un bonus tous les 130 m environ sur la voie sûre.
- **Boosts de départ** : Fusée (+1 000 m) 400 pièces, Score ×2 500 pièces. Achetés à la Boutique, activés par `DB.boostsOn`, consommés au départ de la course suivante.
- **Fin de course** : `finishRun('crash')` compte la partie, la distance et les pièces sans doublon après une sauvegarde (`run.bankedDist`, `run.bankedCoins`, `run.counted`, `run.histed`), met à jour le record (`stats.best`), l’historique (10 entrées) et les missions, puis `renderEnd()` remplit `#endcard` (score, distance, pièces, boutons Ouvrir le coffre / Sauver / Rejouer / Menu).
- **Pause et abandon** : quitter la course via la pause revient au hall sans créditer ni pièces ni coffre. `R` relance une course.
- **Barrière basse** : sauter. Grille : rouler (ou être au-dessus de 2 m). Train : changer de voie, ou monter par la rampe et tenir sur le toit. La détection se fait au franchissement, jamais deux fois pour le même obstacle. Chaque obstacle est dessiné sur sa voie (`mesh.position.x = x`), comme les trains.
- **Carte du Japon** : la course se joue toujours sur la baie japonaise ensoleillée : pont au-dessus de la mer, ciel clair et soleil, mont Fuji, skyline, torii rouges, cerisiers, bambous, lanternes, pagodes et maisons sur îlots rocheux, pétales. Trains pastel à quatre couleurs avec un visage (phares ronds, grille-bouche), barrières rouge et blanc sur socle lavande, grilles à chevrons teal et jaune, rampes en bois à chevrons blancs, pièces en anneaux dorés, bonus en pastilles rondes. Ne pas remettre de décor de ville occidentale, de nuit sur la piste, ni de décor par mode. Le hall du menu garde son village d’hiver.
- **Style visuel (demandé)** : interface claire et arrondie en police Nunito (Pixelify Sans réservé au logo de chargement), boutons rouges, cartes crème, panneaux blancs, HUD en pastilles blanches (score, ×multiplicateur, distance, pièces, clés, planche, bonus), personnage cubique façon jeu de blocs (contour rouge en course, boule noire à pointes pour la roulade), planche ovale à texture pixel. Le menu garde la disposition du hall : boutons à gauche, carte « Partie sans fin » et bouton « JOUER » à droite, carte multiplicateur et missions en bas à gauche.
- **Comptes locaux** : sauvegarde `localStorage` sous `rsx-save-v1`. `fixProfile` doit continuer à migrer les anciennes sauvegardes (Éclats → pièces, missions et défis réparés, skin ou planche non possédés remis sur un choix valide). Le mode invité reste disponible.
- **Marque** : titre, logo de chargement, wordmark et textes disent « Subway Surfers », avec la mention « clone local non officiel » et « sans lien avec SYBO ». Visuels et code générés localement : ne copiez aucun fichier, texte long, logo ou asset du jeu d’origine.
- **Un seul canvas WebGL** (`#gl`) pour le hall et la course. Gardez le rendu léger sur mobile : géométries et matériaux réutilisés, pas de recréation à chaque image. Le hall s’adapte aux écrans étroits (caméra et personnage recadrés).

## Essais dans le navigateur

Lancez le serveur décrit dans le README, puis ouvrez la version locale. Vérifiez :

- l’écran de chargement, le dialogue de connexion (création de compte, connexion, « Explorer sans compte ») et la migration d’une ancienne sauvegarde ;
- le hall en paysage et en portrait : personnage sur sa planche, sapin, réverbère discret, carte multiplicateur et missions, boosts de départ, panneaux qui s’ouvrent et se ferment (Boutique, Missions, Défi du jour, Casier, Classement, Carrière, Soutenir, Notifications, Paramètres, Profil) ;
- une course : score, ×multiplicateur, distance, pièces et clés dans le HUD ; pièces, obstacles, rampes, trains ; saut, roulade, changement de voie ; bonus Jetpack, Super baskets, Aimant et ×2 ; planche avec `B`, le bouton ou un double-tap, puis un choc encaissé (« Planche brisée ! ») ;
- la fin de course : « Ouvrir le coffre », « Sauver · N clé(s) » (1 clé puis 2…), « Rejouer », « Menu », record battu ; puis une course avec un boost Fusée ou Score ×2 activé ;
- missions (progression, « Passer · ◎ 100 », série terminée → multiplicateur +1), défi du jour (3 défis, +1 clé), Boutique (achat de planche, de personnage, de niveau de bonus, de boost, de coffre) et Casier (équiper) ;
- pause, recommencer (`R`), Reprendre, Quitter (aucun gain), puis retour au hall ;
- un glissement souris ou tactile en jeu : changement de voie horizontal, saut vers le haut, roulade vers le bas, double-tap pour la planche ;
- les erreurs de console et l’absence de débordement de l’interface sur petit écran.

`stepGame()` dans `window.__rsx` permet de simuler des images sans attendre (utile quand l’onglet est en arrière-plan). Pour tester les règles sans jouer : `startPower('jetpack'|'sneakers'|'magnet'|'dbl')`, `act.jump()`, `hit()` (avec ou sans planche active), `crash()`, `finishRun('crash')`, `continueRun()`, `openRunBox()`, `checkMissions(profile())`. Distinguez dans votre compte rendu les simulations, les essais navigateur et les essais sur appareil réel.

## Archive fournie

`Subway Surfers.zip` ne contient qu’un lecteur Unity 3.5.6f4 (`Subway Surfers.exe`) sans dossier `_Data` : il ne peut pas se lancer. Ne cherchez pas à l’intégrer ; le système a été refait d’après les règles connues du runner.

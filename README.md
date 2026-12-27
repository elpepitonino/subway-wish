# Subway Surfers — clone local non officiel

Runner 3D sans fin à trois voies dans l’esprit de Subway Surfers, refait en une seule page web avec Three.js. Tout le code et les visuels (personnages, décor, écran de chargement pixel art, icônes) sont générés dans `index.html`. Aucun fichier du jeu d’origine n’est copié. Ce projet est un clone fan non officiel, sans lien avec SYBO, Subway Surfers ou Ranked Surfers.

L’archive fournie `Subway Surfers.zip` ne contient qu’un lecteur Unity 3.5.6f4 (`Subway Surfers.exe`) sans dossier `_Data` : elle ne peut pas se lancer. Le système de jeu a donc été refait d’après les règles connues du runner (score, multiplicateur, missions, planche, bonus, clés, coffres), avec le design déjà en place.

## Lancer le jeu

Depuis la racine du dépôt, avec Python 3 installé :

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Ouvrez [la version locale](http://127.0.0.1:8000/) dans un navigateur compatible WebGL. Sur Windows, remplacez `python` par `py` si besoin. Ctrl+C arrête le serveur.

La page charge Three.js 0.160.0 depuis jsDelivr et les polices Nunito et Pixelify Sans depuis Google Fonts. Une connexion Internet est donc nécessaire. Aucune compilation ni installation npm.

## Ce que contient la page

- **Chargement** : écran pixel art « SUBWAY SURFERS » (logo, aurore, montagnes, train, sapins) et barre de progression.
- **Comptes locaux** : « Se connecter », « Créer un compte » ou « Explorer sans compte ». Les comptes restent dans le navigateur (`localStorage`, clé `rsx-save-v1`). Sans compte, le mode invité garde sa progression dans le navigateur (profil invité local). Une ancienne sauvegarde est migrée automatiquement : Éclats → pièces, missions et défis réparés, planche équipée remise sur un modèle en stock.
- **Hall 3D d’hiver** : village enneigé sous un ciel étoilé (montagnes, lune, aurore discrète), grand sapin de Noël avec boules, guirlandes et étoile dorée, maisons de bois aux fenêtres chaleureuses et cheminées fumantes, étang gelé, réverbère à deux lanternes, panneau en bois, bonhomme de neige, cadeaux, neige. Le personnage est cubique, façon jeu de blocs : tête capsule, torse et membres en blocs, contour rouge quand il surfe. `W A S D` (ou les flèches) font tourner la caméra et approcher. Le hall garde le décor d’hiver du menu ; la course, elle, se déroule dans la baie japonaise ensoleillée.
- **Menu** : Boutique, Missions, Défi du jour, Casier, Classement, Carrière, Soutenir. Plus Notifications, Paramètres et Profil en haut. Interface en police Nunito : boutons rouges arrondis, cartes crème, boutons à étoiles, gros bouton rouge « JOUER ». En bas à gauche, une carte affiche le multiplicateur (×N) et les missions de la série (`Missions n/3`). À droite, une carte « Partie sans fin » propose deux boosts de départ (Fusée, Score ×2) et le bouton « JOUER ».
- **Course sans fin** : une seule piste, trois voies, vitesse de 15 à 38 m/s. Tu ramasses les pièces, tu évites les trains et les obstacles, tu utilises les rampes pour monter sur les toits. Un choc sans protection termine la course.
- **Score** : `(distance + 10 × pièces) × multiplicateur`. Le bonus ×2 temporaire et le boost Score ×2 de départ doublent chacun le score. Le multiplicateur part de ×1 et monte de +1 par série de missions terminée, jusqu’à ×30.
- **Missions** : trois missions par série (distance, score, pièces, sauts, roulades, bonus, pièces à l’aimant, planches). Une mission peut être passée pour 100 pièces. Les 3 missions d’une série donnent +1 de multiplicateur ; au-delà de ×30, chaque série donne +1 clé.
- **Défi du jour** : trois défis tirés chaque jour selon la date (mêmes défis toute la journée). Chacun paie des pièces ; réussir les trois donne +1 clé et allonge la série de jours.
- **Planche** : 30 s de protection. Elle s’utilise avec `B`, le bouton Planche ou un double-tap. Un choc la brise à ta place, vide les obstacles proches et te laisse 1,8 s d’invulnérabilité. Chaque modèle a son stock : Planche Givre (150 pièces), Planche Néon (450), Planche Or (900). On l’achète à la Boutique et on l’équipe au Casier.
- **Bonus en course** : Jetpack (vole au-dessus des trains, 5 s puis +4 s par niveau), Super baskets (saut ×1,42, jusqu’au toit des trains, 5 s puis +5 s par niveau), Aimant (attire les pièces des trois voies, 5 s puis +5 s par niveau), Multiplicateur ×2 (score doublé, 5 s puis +5 s par niveau). Six niveaux par bonus, coûts 200, 400, 800, 1 600 et 3 200 pièces. Un bonus apparaît tous les 130 m environ sur la voie sûre.
- **Boosts de départ** : Fusée (commence la course 1 000 m plus loin, 400 pièces) et Score ×2 (score doublé pendant toute la course, 500 pièces). Achetés à la Boutique, ils s’activent pour la course suivante et sont consommés au départ.
- **Clés et coffre** : on commence avec 3 clés. À la fin d’une course, l’écran de fin propose « Ouvrir le coffre » ou « Sauver · N clé(s) ». Sauver coûte 1 clé, puis 2, 4, 8, 16, 32 et 64 pour la même course ; la course reprend avec 2,2 s d’invulnérabilité et les obstacles proches sont retirés. Le coffre (ou l’achat d’un coffre à 500 pièces à la Boutique) donne des pièces (100 à 400, ou 500 à 900), 1 ou 2 clés, une planche, un boost, ou le jackpot de 100 000 pièces (1 %). Coffre et sauvegarde sont exclusifs : ouvrir le coffre termine la course.
- **Boutique** : personnages Nova (départ), Dash (600), Pulse (1 200), Kira (2 200), Luna (3 500), Moss (5 000) ; planches ; niveaux des bonus ; boosts ; coffre à 500 pièces.
- **Panneaux** : Casier (personnages et planches), Classement (Top Run local de démonstration avec ton meilleur score), Carrière (statistiques et 8 dernières courses), Défi du jour, Missions, Soutenir, Notifications, Paramètres (son, météo, secousse, lignes de vitesse, volume, qualité) et Profil.
- **Piste** : la carte du Japon ensoleillée : pont sur la mer, ciel clair et soleil, mont Fuji enneigé, grande ville à l’horizon, torii rouges, cerisiers en fleurs, bambous, lanternes de pierre et lanternes rouges, pagodes et maisons de bois sur des îlots rocheux, pétales qui tombent. Les trains sont pastel (quatre couleurs) avec un visage : phares ronds jaunes et grille en guise de bouche. Les barrières basses sont rouges et blanches sur socle lavande, les grilles portent des chevrons teal et jaune, les rampes sont en bois avec des chevrons blancs, les pièces sont des anneaux dorés, les bonus sont des pastilles rondes colorées.

## Commandes

| Action | Clavier | Écran tactile |
| --- | --- | --- |
| Changer de voie | ← / → ou Q / D | Glisser à gauche ou à droite |
| Sauter | ↑, Z, W ou Espace | Glisser vers le haut |
| Rouler ou retomber vite | ↓ ou S | Glisser vers le bas |
| Sortir une planche (30 s) | B | Bouton Planche ou double-tap |
| Pause | Échap ou P | Bouton ❚❚ |
| Recommencer | R | Bouton Recommencer (menu pause) |
| Rejouer après la fin | Entrée | Bouton Rejouer |

Dans le hall : `W A S D` ou les flèches tournent la caméra, Espace ou le bouton « JOUER » lance la course. En pause, « Quitter » revient au hall sans rien gagner.

## Vérifier une modification

Avec Node.js installé, exécutez à la racine :

```sh
node verifier.cjs
```

Le vérificateur lit `index.html`, contrôle la syntaxe du module, la présence des éléments et des 10 panneaux clés, l’absence de l’ancien système 1v1 / Elo / modes, les règles inscrites dans le code (score, planche, bonus, coffres, clés, missions, défis, fin de course, collisions, HUD, carte du Japon, hall d’hiver, style) et la logique pure dans `node:vm` : multiplicateur, score, durées et coûts des bonus, clés de sauvegarde, table des coffres, missions, défis du jour, rythme, générateur de rangées sur 3 600 tirages, scénarios chiffrés. Un code de sortie zéro indique que tout est passé. Complétez par les essais navigateur décrits dans [AGENTS.md](AGENTS.md).

## Limites connues

- Pas de serveur ni de multijoueur : comptes, classement, défis du jour et historique restent dans le navigateur. Le Top Run est une liste de démonstration fictive, avec ton meilleur score inséré.
- Le tirage du coffre et le jackpot sont locaux (`Math.random`) : aucun tirage certifié ni achat réel.
- Discord, Soutenir et le partage de lien n’ont pas de service en ligne derrière eux (le partage copie le lien de la page).
- Le jeu dépend de deux CDN (Three.js, Google Fonts) au chargement.
- L’archive `Subway Surfers.zip` fournie ne contient qu’un lecteur Unity sans données de jeu : elle n’est pas utilisable et n’est pas incluse dans la page.

# Subway Wish

[Jouer sur GitHub Pages](https://elpepitonino.github.io/subway-wish/) · [Guide technique](ARCHITECTURE.md) · [Instructions pour les agents](AGENTS.md)

Jeu de course 3D à trois voies dans un décor japonais. Le personnage court automatiquement. Esquivez les obstacles, sautez sur les trains ou tentez de tenir le plus longtemps possible sans ramasser de pièce.

## Lancer le jeu

Depuis la racine du dépôt, avec Python 3 installé, lancez un serveur local.

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Ouvrez [la version locale](http://127.0.0.1:8000/) dans un navigateur compatible WebGL. Sur Windows, vous pouvez remplacer `python` par `py`. Utilisez Ctrl+C pour arrêter le serveur.

La page charge Three.js 0.160.0 depuis jsDelivr. Une connexion Internet est donc nécessaire au premier chargement. Le jeu ne demande aucune compilation ni installation npm.

## Commandes

| Action | Clavier | Écran tactile |
| --- | --- | --- |
| Changer de voie | ← / → ou Q / D | Glisser à gauche ou à droite |
| Sauter | ↑, Z ou Espace | Glisser vers le haut ou toucher |
| Rouler ou redescendre en plein saut | ↓ ou S | Glisser vers le bas |

- **Barrière orange** — sautez, redescendez sur le dessus puis sautez à nouveau pour rejoindre le toit du train.
- **Traverse rayée** — sautez, roulez dessous ou utilisez le même double saut.
- **Portique à chevrons** — passez dessous en roulade.
- **Défi sans pièce** — changez de voie, sautez ou roulez sous les pièces. Une collecte déclenche un son.
- **Poursuite** — un accrochage attire le garde pendant cinq secondes. Un deuxième accrochage pendant cette période termine la partie. Un choc frontal contre un train est immédiatement fatal.

La vitesse passe de 55 à 100 km/h sur 18 km. Chaque mètre rapporte 30 points et chaque pièce 10 points. Le record est conservé dans le navigateur.

## Vérifier une modification

Avec Node.js installé, exécutez à la racine du projet la commande suivante.

```sh
node verifier.cjs
```

Un code de sortie zéro indique que les simulations ont réussi. Complétez-les par les essais navigateur décrits dans [AGENTS.md](AGENTS.md).

## Publication

GitHub Pages publie la racine de la branche `main`. Les changements envoyés sur cette branche peuvent donc modifier le jeu public. Pour vérifier une publication, consultez [GitHub Actions](https://github.com/elpepitonino/subway-wish/actions), puis ouvrez le jeu après la fin du déploiement.

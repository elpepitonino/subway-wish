# Consignes pour travailler sur Subway Wish

Ces consignes concernent tout le dépôt. Lisez [README.md](README.md) et [ARCHITECTURE.md](ARCHITECTURE.md) avant de toucher à la mécanique du jeu.

## Flux de travail

1. Vérifiez `git status --short --branch`. Préservez les modifications locales et limitez les changements à la demande.
2. Exécutez `node verifier.cjs` pour établir le résultat de départ. Le vérificateur lit le fichier HTML voisin. Travaillez dans la même copie du dépôt que celle que vous testez.
3. Après chaque modification du niveau, du générateur de parcours, des obstacles, des collisions ou des déplacements, exécutez `node verifier.cjs` depuis la racine. Maintenez le vérificateur en accord avec les règles du jeu et corrigez toute erreur avant livraison.
4. Pour une correction de gameplay, ajoutez un cas qui reproduit le problème. Vérifiez les deux directions et les vitesses de départ et de pointe. Évitez de supprimer une assertion pour masquer une régression.
5. Contrôlez `git diff --check` et le contenu du diff. Indiquez les tests exécutés et les limites de la vérification. Publiez uniquement quand la demande le prévoit. Ne versionnez aucun secret, jeton, profil de navigateur ou fichier temporaire.

## Comportements à préserver sauf demande contraire

- Trois voies droites. Le personnage peut atteindre les deux bordures. La clôture déclenche le choc et le retour. Le maintien d’une touche ne doit pas compter comme plusieurs commandes.
- Les commandes clavier et tactiles utilisent les mêmes fonctions. Préservez les enchaînements rapides, la deuxième roulade et les transferts entre toits.
- Gardez un chemin réalisable sans pièce. Aucun bonus ni bouclier. Un seul son par collecte et aucun son pour une pièce évitée.
- La vitesse dépend de la distance. Les pièces ne l’accélèrent pas. Gardez le plafond à 100 km/h.
- Préservez le décor japonais, la lisibilité des obstacles et la fluidité sur mobile. Évitez de recréer géométries et matériaux à chaque image.

## Essais complémentaires dans le navigateur

Lancez le serveur décrit dans le README. Testez le menu, une partie et le redémarrage. Vérifiez les erreurs de console, le cadrage en portrait et le suivi de caméra sur les toits. Essayez les gestes tactiles si le matériel ou l’émulation le permet.

Pour les collisions, essayez ↑ ↓ ↑ sur les deux barrières utilisables comme appui, puis ← ↓ ← ↓ et sa variante à droite sur les trains. Contrôlez un vrai choc frontal, un choc contre la clôture et la disparition du garde après cinq secondes. Vérifiez le son après le premier geste utilisateur. Distinguez les simulations, les tests navigateur et les essais sur appareil réel dans le compte rendu.

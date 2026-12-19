# ♥∞ heart × infinity

Un cœur rouge et un symbole infini blanc, dessinés en **ASCII art animé** sur toute la page du navigateur, sans rien d'autre autour.
Aucune dépendance, aucun build : trois fichiers statiques.

L'animation boucle sur 24 secondes, en quatre scènes :

| Scène    | Ce qui se passe                                                      |
|----------|----------------------------------------------------------------------|
| `spark`  | des têtes lumineuses tracent le cœur et l'infini                     |
| `fill`   | le cœur se remplit d'écarlate, comme un liquide qui monte             |
| `pulse`  | le cœur bat à 72 bpm et émet des anneaux                              |
| `finale` | explosion d'étincelles, étoiles, puis fondu et retour au début        |

Touche l'animation (ou appuie sur Espace) pour la mettre en pause.

## Structure

```
index.html   la page
style.css    le style (fond noir, plein écran)
heart.js     toute l'animation
```

## Comment ça marche

- **L'infini** est une lemniscate de Bernoulli : `x = a·cos t / (1 + sin²t)`, `y = a·sin t·cos t / (1 + sin²t)`.
- **Le cœur** suit la courbe classique `x = 16·sin³t`, `y = 13cos t − 5cos 2t − 2cos 3t − cos 4t`.
- Au démarrage, `heart.js` précalcule un **champ de distance** autour du cœur. À chaque image, chaque case
  de la grille, qui couvre tout l'écran, reçoit une luminosité selon sa distance aux courbes, au liquide,
  aux anneaux et aux particules.
- La luminosité choisit le caractère (`. : - = x ? o & 8 # H`) et sa couleur.
- **Le halo** : l'image est réduite par moitiés successives puis rajoutée par-dessus en mode `lighter`.

## Lancer en local

Ouvre simplement `index.html` dans ton navigateur.

## Mettre en ligne avec GitHub Pages

1. Crée un dépôt sur GitHub (par exemple `heart-infinity`) et envoie-y ces fichiers.
2. Dans le dépôt : **Settings → Pages → Source : Deploy from a branch**, branche `main`, dossier `/ (root)`.
3. Au bout d'une minute, le site est en ligne à `https://<ton-pseudo>.github.io/heart-infinity/`.

Ça marche aussi tel quel sur Netlify, Vercel ou Cloudflare Pages (glisser-déposer le dossier).

## Personnaliser

Tout se règle en haut de `heart.js` :

- `LOOP`, `T_FILL`, `T_PULSE`, `T_FIN`, `T_FADE` : durée et enchaînement des scènes
- `BPM` : vitesse du battement
- `CW` : finesse de la grille (plus petit = plus de caractères)
- `IA`, `IY` : taille et hauteur de l'infini
- `PAL` : couleurs (rouge, et blanc pour les étincelles)

## Licence

MIT

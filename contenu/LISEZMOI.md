# Textes du site

Les textes affichés sur le site sont dans ce dossier, au format Markdown.
Il suffit de modifier ces fichiers : les pages les chargent automatiquement.

| Fichier | Où il s'affiche |
|---|---|
| `a-propos.md` | Panneau de droite de la carte, tant qu'aucun point n'est sélectionné |
| `remerciements.md` | Fenêtre « À propos » de la carte, section « Remerciements » |
| `credits.md` | Bas du panneau « À propos », de la fenêtre « À propos » et de la page « Données et sources » |
| `production-des-donnees.md` | Page « Données et sources », section « Note sur la production des données » |
| `association.md` | Page « Association » (`association.html`) ; le titre principal (h1) est dans `association.html` |
| `mentions-legales.md` | Page « Mentions légales et données personnelles » (`mentions-legales.html`) ; le titre principal (h1) est dans la page HTML ; lien en bas de « À propos » via `credits.md` |

Les sources et la bibliographie restent dans `data/bibliographie.json`, les contributeurs dans `data/contributeurs.json`.

## Décomptes automatiques

Ces repères sont remplacés par le nombre calculé à partir de `data/data.geojson` :

- `{{nb_lavoirs}}` : lavoirs de tous types (avec fontaine, avec puits, en bordure de grève) et douets
- `{{nb_fontaines}}` : points de type `fontaine`

Tout l'inventaire est compté, y compris les points absents du site public, sauf ceux
marqués `ne_pas_compter`. Exemple : `**{{nb_lavoirs}} lavoirs** ont été inventoriés`.

## Rappel de la syntaxe

- Paragraphe : laisser une ligne vide entre deux paragraphes.
- Sous-titre : `### Mon sous-titre`
- Gras / italique : `**gras**`, `*italique*`
- Lien : `[texte du lien](https://adresse.fr)`
- Liste : une ligne par élément, commençant par `- `
- Encadré vert (avertissement) : ligne commençant par `> `
- Encadré rouge (alerte importante) : ligne commençant par `>> `
  (laisser une ligne vide entre deux encadrés, sinon ils sont fusionnés)
- Commentaire (non affiché) : `<!-- ... -->`

Les pages doivent être servies par un serveur web (Live Server, GitHub Pages…) :
en ouvrant le fichier HTML directement (`file://`), les textes ne se chargent pas.

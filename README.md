# Pharmacie maison

[![Tests](https://github.com/LeVraiStagiaire/pharmacie-maison/actions/workflows/ci.yml/badge.svg)](https://github.com/LeVraiStagiaire/pharmacie-maison/actions/workflows/ci.yml)
[![Licence MIT](https://img.shields.io/badge/licence-MIT-green.svg)](LICENSE)

Gérez l'armoire à pharmacie de la maison depuis un ordinateur ou un téléphone, sur votre réseau local.
Vos données restent chez vous : pas de compte, pas de cloud.

*Self-hosted home medicine cabinet manager for French medicines (interface in French).*

**[Voir la démo](https://levraistagiaire.github.io/pharmacie-maison/)** (lecture seule, données d’exemple).

> **Avertissement.** Cette application n'est pas un dispositif médical et ne donne aucun conseil. Elle affiche les
> textes officiels tels quels et ne calcule aucune dose. En cas de doute, demandez à votre pharmacien ou médecin.

## Fonctions

- Ajout d'une boîte en photographiant son code DataMatrix : médicament, péremption et lot préremplis.
- Composition, posologie, notice et mention « sur ordonnance ».
- Alertes de péremption (60 jours), avec un e-mail hebdomadaire facultatif.
- Boîte entamée : rappel de la finir d'abord, avec son rangement.
- Déplacement d'une boîte d'un rangement à l'autre en deux touches.
- Stock restant et liste « à racheter » (hors médicaments sur ordonnance).
- Membres du foyer, traitements en cours, rangements.
- Interface adaptée au téléphone et au PC, thèmes clair et sombre.

## Installation

Il faut [Node.js](https://nodejs.org) 24 ou plus récent.

```bash
git clone https://github.com/LeVraiStagiaire/pharmacie-maison.git
cd pharmacie-maison
npm ci
npm run download   # fichiers officiels, environ 280 Mo
npm run import
npm run build
npm start
```

Sur le même ordinateur : http://localhost:3000. Depuis un téléphone sur le même Wi-Fi :
`http://<adresse IP de l'ordinateur>:3000`. Autorisez Node.js sur les réseaux **privés** uniquement.

## Avec Docker

Sans installer Node.js. Il faut Docker avec Compose.

```bash
git clone https://github.com/LeVraiStagiaire/pharmacie-maison.git
cd pharmacie-maison
docker compose build
docker compose run --rm app npm run download   # environ 280 Mo
docker compose run --rm app npm run import
docker compose up -d
```

L'application répond sur http://localhost:3000. Pour un autre port, ajoutez `PORT=8080` au fichier `.env`.
Les réglages du même fichier (mot de passe, e-mails) sont pris en compte s'il existe.

- **Données** : elles sont dans le volume `donnees`, conservé quand le conteneur est recréé.
  `docker compose down -v` **les efface**.
- **Dossier local** : vous pouvez remplacer `donnees:/app/data` par `./data:/app/data` dans `compose.yaml`.
  Le conteneur écrit sous le propriétaire de ce dossier.
- **Sauvegarde** : `docker compose run --rm app npm run backup`, puis
  `docker compose cp app:/app/data/sauvegardes ./sauvegardes`.
- **Mise à jour** : `git pull`, puis `docker compose up -d --build`.
- **Reprendre une installation sans Docker** : arrêtez les deux applications, puis copiez votre dossier `data/`
  dans le volume. Cela remplace les données du conteneur.

  ```bash
  docker compose run --rm -v ./data:/import:ro app sh -c "cp -r /import/. data/"
  ```

## Sur l'écran d'accueil du téléphone

- **iPhone** (Safari) : bouton de partage, puis « Sur l'écran d'accueil ».
- **Android** (Chrome) : menu ⋮, puis « Ajouter à l'écran d'accueil ».

L'application a besoin du serveur de la maison : elle ne fonctionne pas hors connexion. En simple HTTP, Android
crée un raccourci et non une application installée ; il faut pour cela servir l'application en HTTPS.

## Réglages

Copiez `.env.example` en `.env` pour définir un mot de passe du foyer et l'envoi des e-mails.
Le mot de passe circule en HTTP, sans chiffrement : **n'exposez jamais l'application sur Internet**.

## Données

| Contenu | Source |
|---|---|
| Médicaments, présentations, composition, délivrance | [Base de données publique des médicaments](https://base-donnees-publique.medicaments.gouv.fr/telechargement) (ANSM, HAS, Assurance maladie) |
| Notices | [Export HTML d'Info Médicament](https://www.data.gouv.fr/datasets/rcp-et-notices-de-medicaments-en-html-info-medicament) |

Ce dépôt **ne contient aucune de ces données**, et la licence MIT ne les couvre pas. Respectez les conditions de
chaque source : citer la source et la date, ne pas altérer le contenu. La licence de l'export des notices n'est pas
précisée à ce jour.

> **Important.** La Base de données publique des médicaments devient « Info Médicament » en **janvier 2027**.
> `npm run download` cessera alors de fonctionner pour les fichiers `CIS_*`. Conservez votre dossier `data/raw/`.
> Brancher la nouvelle source [ANSM Open Data](https://www.data.gouv.fr/datasets/ansm-open-data) est la principale
> contribution attendue.

Vos saisies sont dans `data/pharmacie.db`. `npm run backup` en fait une copie dans `data/sauvegardes/`.

## Développement

```bash
npm run dev
npm test
npm run typecheck   # après un premier « npm run build »
npm run demo        # visite en lecture seule dans demo-site/
```

| Dossier | Contenu |
|---|---|
| `app/` | écrans et actions (Next.js) |
| `lib/` | logique : base SQLite, lecture GS1, import, stock |
| `scripts/` | téléchargement, import, sauvegarde |
| `tests/` | tests Vitest |

Voir [CONTRIBUTING.md](CONTRIBUTING.md) et [SECURITY.md](SECURITY.md).

## Licence

[MIT](LICENSE) pour le code.

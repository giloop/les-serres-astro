# Les Serres : site Astro + Sveltia CMS

Site du tiers-lieu Les Serres (association BVBR). Les contenus sont des fichiers Markdown et JSON dans `src/content/`, modifiables avec Sveltia CMS.

## En local

```sh
npm install
npm run dev
```

- Site : http://localhost:4321/
- CMS : http://localhost:4321/admin/index.html, puis « Travailler avec un dépôt local » (Chrome ou Edge) et choisir ce dossier.

## Publication automatique

Chaque commit sur `main`, qu'il vienne de Sveltia ou d'un `git push`, déclenche `.github/workflows/deploy.yml`. Ce workflow construit le site dans le sous-dossier `BASE_PATH` et l'envoie chez l'hébergeur (PlanetHoster) par **rsync sur SSH**. Il tourne aussi chaque nuit, pour que l'agenda passe les événements terminés dans « passés », et peut être lancé à la main depuis l'onglet **Actions**.

Seuls les fichiers modifiés sont envoyés. Les fichiers qui n'existent plus dans le site sont supprimés du dossier distant : ce dossier doit donc contenir **uniquement** le site.

### 1. Clé SSH de déploiement (une seule fois)

Créer une paire de clés réservée à GitHub, **sans phrase de passe** : appuyer deux fois sur Entrée quand la commande la demande.

```powershell
ssh-keygen -t ed25519 -C "github-deploiement-les-serres" -f $HOME\.ssh\les-serres-deploiement
```

- La **clé publique** (`les-serres-deploiement.pub`) s'ajoute chez PlanetHoster, dans le panneau N0C, rubrique des clés SSH. On peut aussi l'ajouter à la main dans `~/.ssh/authorized_keys` sur le serveur.
- La **clé privée** (`les-serres-deploiement`, sans extension) se colle en entier dans le secret `SSH_KEY`, y compris les lignes `-----BEGIN…` et `-----END…`. Ensuite, on peut la supprimer du PC.

Tester la connexion depuis le PC (le port SSH de PlanetHoster est en général 5022) :

```powershell
ssh -i $HOME\.ssh\les-serres-deploiement -p 5022 utilisateur@serveur "pwd; which rsync"
```

`pwd` affiche le dossier de départ, qui sert de base aux chemins relatifs de `DEPLOY_DIR`. `which rsync` doit afficher un chemin.

### 2. Réglages GitHub (une seule fois)

Dans le dépôt, menu **Settings > Secrets and variables > Actions** :

| Onglet | Nom | Exemple |
|---|---|---|
| Secrets | `SSH_HOST` | nom du serveur donné par PlanetHoster |
| Secrets | `SSH_USER` | identifiant SSH |
| Secrets | `SSH_KEY` | clé privée de déploiement |
| Variables | `SSH_PORT` | `5022` (22 si absent) |
| Variables | `BASE_PATH` | `/les-serres-beta` (laisser vide si le site est à la racine) |
| Variables | `DEPLOY_DIR` | dossier distant, par ex. `public_html/les-serres-beta` (relatif au dossier de départ) |

### 3. Se connecter au CMS en ligne

Ouvrir https://gueulomaton.org/les-serres-beta/admin/ puis choisir **« Se connecter avec un jeton »** (*Sign In with Token*). Le jeton se crée sur GitHub :

1. **Settings > Developer settings > Personal access tokens > Fine-grained tokens > Generate new token**.
2. **Repository access** : *Only select repositories* > `les-serres-astro`.
3. **Permissions** : *Contents* en **Read and write** (*Metadata* en lecture est ajouté automatiquement).
4. Copier le jeton et le coller dans Sveltia. Il reste mémorisé dans ce navigateur.

Chaque rédacteur a besoin d'un compte GitHub invité comme collaborateur du dépôt, et de son propre jeton. Pour un bouton « Se connecter avec GitHub » sans jeton, il faut installer le petit service d'authentification [sveltia-cms-auth](https://github.com/sveltia/sveltia-cms-auth) (Cloudflare Workers, gratuit), puis ajouter `base_url` dans `backend` de `public/admin/config.yml`.

### 4. Vérifier

Modifier un texte dans le CMS et l'enregistrer. Un commit apparaît sur `main`, l'onglet **Actions** montre la publication en cours (environ 1 à 2 minutes), puis la modification est en ligne.

## Construire à la main

```sh
npm run build -- --base /les-serres-beta
```

Envoyer ensuite le **contenu** de `dist/`, y compris les fichiers cachés `.htaccess`.

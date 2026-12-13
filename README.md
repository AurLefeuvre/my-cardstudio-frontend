<p align="center">
  <img src="public/assets/logo.png" alt="My Card Studio" width="480" />
</p>

<p align="center">
  Application Next.js pour créer, personnaliser et organiser des cartes de jeu (decks), avec génération d'images et assistance par IA.
</p>

<p align="center">
  2025 project — live at <a href="https://my-cardstudio.com/">my-cardstudio.com</a>
</p>

---

## Sommaire

- [Stack](#stack)
- [Prérequis](#prérequis)
- [Installation](#installation)
- [Variables d'environnement](#variables-denvironnement)
- [Lancer le projet en local](#lancer-le-projet-en-local)
- [Tests, lint et format](#tests-lint-et-format)
- [Structure du projet](#structure-du-projet)
- [Build de production](#build-de-production)
- [Déploiement](#déploiement)

---

## Stack

- [Next.js 15](https://nextjs.org) (App Router) + React 19 + TypeScript
- Tailwind CSS 4
- NextAuth (Google OAuth)
- Firebase Admin / Firestore + Google Cloud Storage
- Vitest + Testing Library pour les tests
- ESLint + Prettier + Husky/lint-staged
- Docker + Google Cloud Build / Cloud Run pour le déploiement

---

## Prérequis

- [Node.js](https://nodejs.org/) 20+
- npm (le projet utilise `package-lock.json`)
- Un projet Google Cloud (Firebase Admin, Google Cloud Storage, Secret Manager) si vous avez besoin des fonctionnalités backend complètes
- [gcloud CLI](https://cloud.google.com/sdk/docs/install) pour le déploiement

---

## Installation

```bash
git clone <url-du-repo>
cd my_card_studio
npm install
```

---

## Variables d'environnement

Copiez le fichier d'exemple puis remplissez les valeurs réelles :

```bash
cp .env.example .env
```

Principales variables (voir [.env.example](.env.example) pour la liste complète) :

| Variable                                                                          | Description                                                                   |
| --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`                                       | Credentials OAuth (Google Cloud Console > APIs & Services > Credentials)      |
| `NEXTAUTH_SECRET` / `NEXTAUTH_URL`                                                | Configuration NextAuth                                                        |
| `API_CARD_ASSISTANT_TOKEN` / `API_CARD_ASSISTANT_URL`                             | API de l'assistant conversationnel (génération d'idées, règles, mise en page) |
| `API_GEN_IMAGE_TOKEN` / `API_GEN_IMAGE_URL` / `API_GEN_IMAGE_CHARACTER_URL`       | API de génération d'images                                                    |
| `SECRET_FIRESTORE_USER_NAME`, `SECRET_PROJECT_ID`, `SECRET_FIREBASE_CLIENT_EMAIL` | Noms des secrets Firebase/Firestore lus via Google Secret Manager             |
| `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`            | Fallback Firebase si Secret Manager est inaccessible                          |
| `GCS_BUCKET_NAME_USER_ASSETS` / `NEXT_PUBLIC_GCS_BUCKET_NAME_USER_ASSETS`         | Bucket de stockage des assets utilisateurs                                    |

⚠️ Ne jamais commiter le fichier `.env` réel.

---

## Lancer le projet en local

```bash
npm run dev
```

Ouvrez [http://localhost:3000](http://localhost:3000).

Les API externes (`API_CARD_ASSISTANT_URL`, `API_GEN_IMAGE_URL`) peuvent pointer vers des services lancés en local (ex : [api-card-assistant](../api-card-assistant)) ou vers leurs URLs déployées.

---

## Tests, lint et format

```bash
npm run test          # Vitest en mode watch
npm run test:run      # Vitest en mode CI (une seule passe)
npm run test:ui       # Interface Vitest
npm run test:coverage # Avec couverture

npm run lint           # ESLint
npm run format         # Prettier --write
npm run format:check   # Prettier --check
```

Husky + lint-staged exécutent automatiquement ESLint et Prettier sur les fichiers modifiés avant chaque commit.

---

## Structure du projet

```
my_card_studio/
├── src/
│   ├── app/
│   │   ├── _components/     # Composants React (éditeur de carte, formulaires, popups...)
│   │   ├── _hooks/           # Hooks partagés (deck sync, génération d'image, mémoire utilisateur...)
│   │   ├── api/               # Route handlers Next.js (chat, images, decks, élements, templates...)
│   │   ├── auth/, decks/, templates/, ...  # Pages de l'App Router
│   │   └── layout.tsx, page.tsx
│   ├── lib/                   # Accès Firebase/GCS, auth, logique métier des decks/templates
│   └── tests/unit/            # Tests Vitest
├── public/
│   ├── assets/                 # Icônes, logos, images statiques
│   └── card-resources/         # Ressources graphiques pour les cartes
├── Dockerfile
├── cloudbuild.yaml
└── middleware.ts
```

---

## Build de production

```bash
npm run build
npm run start
```

---

## Déploiement

Le projet est packagé avec Docker (voir [Dockerfile](./Dockerfile), build Next.js en mode `standalone`) et déployé sur **Google Cloud Run** via un pipeline CI/CD Google Cloud Build.

### CI/CD (`cloudbuild.yaml`)

Un push déclenchant Cloud Build exécute :

1. `npm ci`
2. ESLint, Prettier (`format:check`) et les tests unitaires Vitest (`test:run`), en parallèle
3. `docker build` de l'image (`gcr.io/$PROJECT_ID/my-card-studio`, tags `$COMMIT_SHA` et `latest`) — uniquement si lint/format/tests passent
4. `docker push` des deux tags
5. Déploiement sur Cloud Run (région, ressources et service account définis directement dans [cloudbuild.yaml](./cloudbuild.yaml))

> Les secrets (`API_CARD_ASSISTANT_TOKEN`, `API_GEN_IMAGE_TOKEN`, secrets Firebase...) sont attachés au service Cloud Run directement (`--set-secrets`), pas via `cloudbuild.yaml` : Cloud Run les conserve automatiquement sur les révisions suivantes.

---

## En savoir plus sur Next.js

- [Documentation Next.js](https://nextjs.org/docs)
- [Learn Next.js](https://nextjs.org/learn)

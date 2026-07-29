# Afric'Éduc Access

Mini-module d'authentification, de badge numérique et de contrôle d'accès, développé
dans le cadre du test technique Afric'Éduc.

## Stack technique

| Couche         | Choix                                              |
| -------------- | --------------------------------------------------- |
| Backend        | NestJS 11 (TypeScript), Prisma ORM                   |
| Base de données| PostgreSQL 16                                        |
| Frontend       | React 18 + Vite 6, PWA (`vite-plugin-pwa`)           |
| Authentification| JWT (access + refresh), bcrypt, WebAuthn (`@simplewebauthn`) |
| QR Code        | `qrcode` (génération, backend), `html5-qrcode` (scan, frontend) |
| Tests          | Jest (unitaires) + Supertest (e2e)                   |

Le schéma d'architecture détaillé (diagrammes de flux, modèle de données, choix de
sécurité) se trouve dans [`docs/architecture.md`](./docs/architecture.md).

## Fonctionnalités implémentées

- [x] Connexion par email + mot de passe (hachage bcrypt)
- [x] Rôles `ADMIN` / `USER`, appliqués côté serveur sur chaque route sensible
- [x] Création / activation / désactivation des utilisateurs par l'ADMIN
- [x] Génération automatique d'un badge numérique (UUID + QR code signé) à la création
      d'un utilisateur
- [x] Vérification du badge par scan caméra **ou** saisie manuelle de son identifiant
- [x] 5 statuts de résultat : `VALID`, `EXPIRED`, `DISABLED`, `UNKNOWN`, `USER_DISABLED`
- [x] Historique complet de chaque contrôle (y compris les échecs), consultable par
      l'ADMIN (vue globale) et par chaque utilisateur (sa propre activité)
- [x] Application responsive, installable en PWA
- [x] Bonus WebAuthn/Passkey — connexion biométrique **sans email** (passkey
      "discoverable"), en plus du mode email + mot de passe. Aucune donnée biométrique
      brute stockée — voir [`docs/architecture.md`](./docs/architecture.md#bonus--authentification-biométrique-webauthn--passkey).

## Prérequis

- Node.js ≥ 20
- PostgreSQL ≥ 14 (en local ou via le `docker-compose.yml` fourni)

## Installation

### 1. Base de données

Option A — PostgreSQL déjà installé en local : créez une base `educ_bd` (utilisateur
`postgres`, mot de passe de votre choix).

Option B — via Docker :

```bash
docker compose up -d
```

Cela démarre Postgres sur `localhost:5432` avec la base `educ_bd` déjà créée
(utilisateur `postgres` / mot de passe `root`).

### 2. Backend (API)

```bash
cd apps/api
npm install
cp .env.example .env
# Éditez .env : renseignez DATABASE_URL avec vos identifiants Postgres réels
npm run prisma:migrate
npm run prisma:seed
npm run start:dev
```

L'API démarre sur `http://localhost:3001/api`.

Le script de seed crée le premier compte **ADMIN** à partir des variables
`SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` définies dans `.env` (valeurs par défaut :
`admin@africeduc.dev` / `ChangeMe123!` — **à changer avant toute mise en production**).

### 3. Frontend (PWA)

```bash
cd apps/web
npm install
npm run dev
```

L'application démarre sur `http://localhost:5173` et proxy automatiquement `/api` vers
le backend (voir `vite.config.ts`).

## Comptes de test

| Rôle  | Email                    | Mot de passe   |
| ----- | ------------------------ | -------------- |
| ADMIN | `admin@africeduc.dev`    | `ChangeMe123!` |

Créez des comptes `USER` depuis l'interface admin (`/admin/users`) une fois connecté.

## Tests automatisés

```bash
cd apps/api

npm test              # tests unitaires (guards, service de vérification, signature QR)
npm run test:e2e      # test d'intégration bout en bout contre la base réelle
```

Le test e2e couvre le scénario complet : création admin → connexion → création d'un
utilisateur (avec badge auto-généré) → connexion utilisateur → consultation du badge →
scan admin → résultat `VALID` → désactivation de l'utilisateur → re-scan → résultat
`USER_DISABLED` → blocage de la reconnexion → consultation de l'historique global.

Il crée et nettoie ses propres données (emails uniques horodatés), sans affecter le
reste de la base.

## Variables d'environnement

Voir [`apps/api/.env.example`](./apps/api/.env.example) pour la liste complète et leur
description. Points notables :

- `QR_SIGNING_SECRET` : secret HMAC utilisé pour signer le contenu du QR code. Un QR
  falsifié (badgeId modifié) est rejeté avant toute lecture en base.
- `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` : à générer aléatoirement en production
  (`openssl rand -base64 32`), jamais réutiliser les valeurs d'exemple.

## Sécurité — points clés

- Mots de passe hachés avec `bcrypt` (12 rounds), jamais stockés en clair.
- Vérification du badge et des autorisations **entièrement côté serveur** : le
  frontend n'effectue aucun calcul de statut, il affiche uniquement la réponse de
  l'API.
- Identifiant de badge : UUID v4 non séquentiel. Le QR code encode
  `"<badgeId>.<signatureHMAC>"` — falsifier le badgeId invalide la signature.
- Access token JWT courte durée (15 min) ; refresh token (7 jours) en cookie
  `httpOnly` + `sameSite=strict`, jamais accessible en JavaScript.
- `JwtAuthGuard` protège toutes les routes par défaut (opt-out explicite via
  `@Public()`), `RolesGuard` restreint les routes de gestion à `ADMIN`.
- Un `USER` ne peut consulter que ses propres ressources (badge, historique) —
  vérifié à la fois par les tests unitaires et e2e.

Détails complets dans [`docs/architecture.md`](./docs/architecture.md).

## Structure du projet

```
afrikeduc-acces/
├── apps/
│   ├── api/     # NestJS — auth, users, badges, access-control
│   └── web/     # React + Vite — PWA
├── docs/
│   ├── architecture.md   # schéma + choix de sécurité
│   └── ia-notes.md       # outils IA utilisés et vérifications effectuées
└── docker-compose.yml    # PostgreSQL local (optionnel)
```

## Vidéo de démonstration

_À ajouter : lien vers la vidéo de démonstration (5 minutes maximum)._

## Note sur l'utilisation de l'IA

Voir [`docs/ia-notes.md`](./docs/ia-notes.md).

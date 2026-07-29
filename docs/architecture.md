# Architecture — Afric'Éduc Access

## Vue d'ensemble

```mermaid
flowchart LR
    subgraph Client["Navigateur / PWA"]
        UI[React + Vite]
        SW[Service Worker]
    end

    subgraph API["API NestJS (port 3001)"]
        Auth[AuthModule]
        Users[UsersModule]
        Badges[BadgesModule]
        AC[AccessControlModule]
        Guards[JwtAuthGuard / RolesGuard]
    end

    DB[(PostgreSQL\neduc_bd)]

    UI -- "HTTPS /api/*\n(Bearer JWT + cookie refresh)" --> Auth
    UI --> Users
    UI --> Badges
    UI --> AC
    SW -. cache statique .- UI

    Auth --> Guards
    Users --> Guards
    Badges --> Guards
    AC --> Guards

    Auth -- Prisma --> DB
    Users -- Prisma --> DB
    Badges -- Prisma --> DB
    AC -- Prisma --> DB
```

## Modèle de données

```mermaid
erDiagram
    User ||--o| Badge : possède
    Badge ||--o{ AccessLog : "génère (scan)"
    User ||--o{ AccessLog : "effectue (contrôleur)"

    User {
        uuid id PK
        string email UK
        string passwordHash
        string fullName
        enum role "ADMIN | USER"
        boolean isActive
        datetime createdAt
    }

    Badge {
        uuid id PK "contenu du QR (signé)"
        uuid userId FK
        enum status "ACTIVE | DISABLED"
        datetime createdAt
        datetime expiresAt "nullable"
    }

    AccessLog {
        uuid id PK
        uuid badgeId FK "nullable si badge inconnu"
        string scannedInput
        enum result "VALID | EXPIRED | DISABLED | UNKNOWN | USER_DISABLED"
        uuid scannedByUserId FK
        datetime createdAt
    }
```

## Flux de vérification d'un badge

```mermaid
sequenceDiagram
    actor Admin
    participant UI as Frontend (Scanner)
    participant API as AccessControlController
    participant Svc as AccessControlService
    participant DB as PostgreSQL

    Admin->>UI: Scan QR ou saisie manuelle
    UI->>API: POST /api/access-control/verify { input }
    API->>Svc: verify(input, scannedByUserId)
    Svc->>Svc: Extraction + vérification signature HMAC du badgeId
    alt signature invalide ou format inconnu
        Svc-->>API: result = UNKNOWN
    else badgeId valide
        Svc->>DB: findUnique(Badge) + user
        alt badge introuvable
            Svc-->>API: result = UNKNOWN
        else utilisateur désactivé
            Svc-->>API: result = USER_DISABLED
        else badge désactivé
            Svc-->>API: result = DISABLED
        else badge expiré
            Svc-->>API: result = EXPIRED
        else
            Svc-->>API: result = VALID
        end
    end
    Svc->>DB: INSERT AccessLog (toujours, quel que soit le résultat)
    API-->>UI: { result, message, badge? }
    UI-->>Admin: Affichage du résultat
```

## Choix de sécurité clés

- **Identifiant de badge non prévisible** : UUID v4 en clé primaire, jamais un entier
  auto-incrémenté.
- **QR non exploitable côté client** : le QR encode `"<badgeId>.<signatureHMAC>"`. Le
  secret de signature (`QR_SIGNING_SECRET`) n'existe que côté serveur ; toute
  falsification du badgeId invalide la signature et le contrôle échoue en `UNKNOWN`
  avant même d'interroger la base.
- **Vérification 100% serveur** : le frontend n'a aucune logique de décision (statut,
  expiration) — il affiche uniquement ce que l'API retourne.
- **Mots de passe** : hachés avec `bcrypt` (12 rounds), jamais stockés en clair.
- **Sessions** : access token JWT courte durée (15 min) transporté en `Authorization:
  Bearer`, refresh token longue durée (7 jours) en cookie `httpOnly` + `sameSite=strict`
  — inaccessible au JavaScript, donc non exposé en cas de XSS.
- **Autorisations** : `JwtAuthGuard` global (toutes les routes protégées par défaut,
  sauf `@Public()`), `RolesGuard` + `@Roles(Role.ADMIN)` sur les routes de gestion. Un
  `USER` ne peut consulter que ses propres ressources (`/me/*`), jamais celles d'un
  tiers.
- **Historique exhaustif** : chaque tentative de vérification est journalisée, y
  compris les échecs (badge inconnu, désactivé, expiré).

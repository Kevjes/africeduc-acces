# Note sur l'utilisation de l'intelligence artificielle

## Outils utilisés

- **Claude Code (Anthropic)**, utilisé en pair-programming tout au long du
  développement : scaffolding du projet, écriture du code backend et frontend, tests
  automatisés, documentation.

## Ce qui a été généré avec assistance IA

L'intégralité du code (backend NestJS, frontend React, schéma Prisma, tests) a été
écrite avec l'assistance de Claude Code, sous supervision directe et continue. Les
décisions d'architecture et de sécurité (signature HMAC du contenu du QR, séparation
access/refresh token, stratégie de vérification côté serveur, modèle de données) ont
été prises et validées explicitement avant implémentation.

## Vérifications effectuées

Chaque brique a été vérifiée en conditions réelles avant d'être considérée terminée,
pas seulement relue :

- **Compilation stricte** : `tsc --noEmit` sans erreur sur le backend et le frontend
  (aucun `any` implicite, typage strict activé).
- **Tests automatisés exécutés** : 17 tests unitaires + 12 tests e2e, tous passés
  contre une vraie base PostgreSQL (pas de mocks pour les tests e2e), couvrant
  explicitement les 5 statuts de vérification de badge et les restrictions de rôle.
- **Test manuel bout en bout dans un navigateur réel** : connexion admin, création
  d'un utilisateur, consultation de son badge et de son QR code, scan du badge par
  saisie manuelle avec résultat `VALID`, vérification qu'un `USER` reçoit bien un 403
  sur les routes réservées à l'`ADMIN` (à la fois côté API via `curl` et côté
  interface — le menu admin est absent de la navigation d'un compte `USER`).
- **Relecture manuelle du code de sécurité** : la logique de signature/vérification du
  QR (`qr-signer.ts`) et le service de vérification de badge
  (`access-control.service.ts`) ont été relus ligne par ligne, car ce sont les points
  les plus sensibles du cahier des charges ("le QR Code ne doit pas contenir un simple
  identifiant séquentiel", "la vérification doit être effectuée côté serveur").
- **Correction d'erreurs réelles détectées en cours de route**, notamment : une
  incompatibilité de typage entre le payload JWT applicatif et le type `JwtPayload`
  natif de `@nestjs/jwt` (résolue en renommant le type applicatif), un bug de test
  où un identifiant de badge factice ne respectait pas le format UUID attendu par la
  regex de validation, et un `TypeError` non catché dans la vérification WebAuthn
  "discoverable" quand un payload malformé était envoyé (accès à
  `response.response.userHandle` sans vérifier l'existence de `response.response`) —
  corrigé et revérifié par requête `curl` avant/après (500 → 401 propre).
- **Endpoints WebAuthn testés via `curl`** (génération d'options d'enregistrement,
  d'authentification classique et "discoverable", cas d'erreur sur payload malformé)
  pour valider le contrat API avant l'intégration frontend, la vérification complète
  du geste biométrique nécessitant un authentificateur réel (Windows Hello/Touch ID)
  non disponible dans l'environnement de développement sandboxé.

## Limites assumées

Le délai de remise étant particulièrement court, certains choix ont été faits
consciemment pour rester dans le temps imparti sans sacrifier la qualité du socle
obligatoire :

- Les icônes de l'application PWA sont volontairement minimalistes (générées
  programmatiquement, pas de travail graphique).
- Aucune blacklist de refresh tokens côté serveur (une compromission de refresh token
  reste valable jusqu'à expiration, 7 jours) — un compromis documenté et défendable
  pour ce périmètre, mais qui serait à durcir en production.

# ShopFlow — Microservices (Phase 3)

Décomposition du monolithe Phase 2 en **6 services indépendants** communiquant via HTTP (sync) et Redis Pub/Sub (async). Chaque Bounded Context DDD devient un microservice autonome avec sa propre base PostgreSQL.

## Architecture

```
                         ┌──────────────────────┐
                         │   API Gateway :3000  │ ← seul point d'entrée externe
                         │  JWT + rate limiting │
                         └──────────┬───────────┘
              ┌──────────┬──────────┼──────────┬──────────────┐
              ▼          ▼          ▼          ▼              ▼
        user:3001  product:3002  order:3003  payment:3004  notif:3005
              │          │          │              │             │
              │          ▲          │              │             │
              │          │ HTTP     │              │             │
              │          └──────────┤              │             │
              │                      └──── HTTP ──▶│             │
              │                                    │             │
              └────────┬───────────────────────────┴─────────────┘
                       ▼
                  Redis Pub/Sub   (events: UserRegistered, OrderPlaced, PaymentProcessed, …)
                       │
                       ▼
                  postgres:5433   (DBs: shopflow_users | _products | _orders | _payments | _notifications)
```

## Prérequis

- Node.js >= 20
- Docker (pour Postgres + Redis)
- npm

## Installation et lancement

```bash
cp .env.example .env
npm install

# démarrer l'infra (Postgres + Redis)
docker compose up -d

# générer les 5 clients Prisma (un par service)
npm run prisma:generate:all

# appliquer les migrations pour chaque DB
npm run prisma:user -- --name init
npm run prisma:product -- --name init
npm run prisma:order -- --name init
npm run prisma:payment -- --name init
npm run prisma:notif -- --name init
```

Lancer chaque service dans **un terminal séparé** (ou via un process manager type `concurrently`/`pm2`) :

```bash
npm run start:user
npm run start:product
npm run start:order
npm run start:payment
npm run start:notification
npm run start:gateway
```

## URLs utiles

| Ressource | URL |
|---|---|
| API Gateway (unique point d'entrée externe) | http://localhost:3000 |
| Scalar agrégé | http://localhost:3000/docs |
| User Service | http://localhost:3001/api/docs |
| Product Service | http://localhost:3002/api/docs |
| Order Service | http://localhost:3003/api/docs |
| Payment Service | http://localhost:3004/api/docs |

## Endpoints exposés par la Gateway

Mêmes endpoints que le monolithe (Phase 2) — la Gateway route vers le bon service :

| Méthode | URL | → Service |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | user-service |
| GET | `/api/products`, `/api/products/:id` | product-service |
| POST | `/api/products` (ADMIN) | product-service |
| POST | `/api/orders`, GET `/api/orders/:id` | order-service |
| GET | `/api/users/:id/orders` | order-service |
| POST | `/api/payments` | payment-service |
| — | `/internal/*` | **bloqué** (404) côté externe |

## Communication inter-services

| Type | Usage | Implémentation |
|---|---|---|
| **Sync HTTP** | order → product (`getSnapshot`, `reserveStock`, `releaseStock`) | `@nestjs/axios` + adaptateur `HttpCatalogAdapter` |
| **Sync HTTP** | payment → order (`getOrder` pour vérifier montant/ownership) | `HttpOrderLookupAdapter` |
| **Async Events** | user → notif (`UserRegistered`) | Redis Pub/Sub |
| **Async Events** | order → payment/notif (`OrderPlaced`) | Redis Pub/Sub |
| **Async Events** | payment → order/notif (`PaymentProcessed`, `PaymentFailed`) | Redis Pub/Sub |
| **Async Events** | product → notif (`StockDepleted`) | Redis Pub/Sub |

**Pattern architectural** : Saga chorégraphiée (pas d'orchestrateur central, chaque service réagit aux événements via `RedisEventSubscriber`).

## Structure du monorepo

```
shopflow-microservices/
├── apps/
│   ├── api-gateway/          # :3000 - reverse proxy + JWT + rate limit
│   ├── user-service/         # :3001 - Users BC
│   ├── product-service/      # :3002 - Catalog BC
│   ├── order-service/        # :3003 - Ordering BC (HTTP ACL → product)
│   ├── payment-service/      # :3004 - Payments BC
│   └── notification-service/ # :3005 - Notifications BC (pur event consumer)
├── libs/
│   ├── shared-domain/        # Money, Address, AggregateRoot, DomainEvent
│   ├── shared-events/        # Contrats d'events + Redis Pub/Sub helpers
│   └── shared-auth/          # JwtStrategy, Guards, @CurrentUser
├── docker/
│   └── init-databases.sh     # crée les 5 DBs au démarrage de Postgres
├── docker-compose.yml        # Postgres (5 DBs) + Redis
└── MIGRATION.md              # comparatif monolithe ↔ microservices
```

Chaque service suit la **même structure DDD** que le monolithe (`domain/`, `application/`, `infrastructure/`, `interfaces/`).

## Bases de données

Une **instance Postgres unique** (port `5433`) héberge **5 bases séparées** — chaque service a sa propre base, aucune ne connait les tables des autres :

| DB | Service |
|---|---|
| `shopflow_users` | user-service |
| `shopflow_products` | product-service |
| `shopflow_orders` | order-service |
| `shopflow_payments` | payment-service |
| `shopflow_notifications` | notification-service |

Le script `docker/init-databases.sh` est exécuté automatiquement par Postgres au premier démarrage.

## Tests end-to-end via la Gateway

```bash
# Depuis la Gateway (port 3000) — même scénario que le monolithe
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"alice@test.com","password":"Secret123","street":"x","city":"y","zipCode":"0","country":"FR"}'

curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"alice@test.com","password":"Secret123"}'
# → JWT à réutiliser
```

## Variables d'environnement principales

Voir `.env.example` — toutes les URLs de services, les URLs de DBs, la config Redis, le JWT secret et le rate limiting.

## Comparatif Monolithe ↔ Microservices

Voir [MIGRATION.md](./MIGRATION.md).

## Choix techniques

| Sujet | Choix | Raison |
|---|---|---|
| Monorepo | NestJS monorepo (`apps/` + `libs/`) | Partage simple des libs, un seul `node_modules`, builds indépendants |
| Messaging | Redis Pub/Sub (via `ioredis`) | Simple, suffisant pour ce TP, remplaçable par RabbitMQ/Kafka plus tard |
| HTTP sync | `@nestjs/axios` | Retry/timeout faciles à ajouter via intercepteurs |
| Data isolation | 1 base Postgres par service | Respect strict de l'énoncé ; chaque service possède son schéma |
| Gateway | NestJS + `http-proxy-middleware` + `express-rate-limit` | Léger, testable, conforme à l'énoncé |
| Doc API | `@scalar/nestjs-api-reference` par service + doc agrégée sur gateway | Compensation de la "collection Postman" via Scalar |

## Dépendances du build

Ordre de compilation important : les libs doivent être compilées avant les apps, ce que `nest build` gère automatiquement via `nest-cli.json`.

```bash
npm run build:all  # compile toutes les apps + libs
```

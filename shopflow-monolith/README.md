# ShopFlow — Monolith (Phase 2)

Backend monolithique **NestJS + Prisma + PostgreSQL** implémentant la modélisation DDD de la [Phase 1](../docs/phase1/README.md).

La structure des dossiers reflète strictement les **5 Bounded Contexts** : chaque contexte possède ses couches `domain/`, `application/`, `infrastructure/`, `interfaces/`.

## Prérequis

- Node.js **>= 20**
- Docker (pour PostgreSQL) ou une instance Postgres locale
- npm

## Installation

```bash
cp .env.example .env
npm install
docker compose up -d
npm run prisma:generate
npm run prisma:migrate -- --name init
npm run seed
npm run start:dev
```

L'API écoute sur `http://localhost:3000`.

## Documentation API (Scalar)

| Ressource | URL |
|---|---|
| **Scalar** (UI interactive — remplace Postman) | http://localhost:3000/api/docs |
| OpenAPI JSON brut | http://localhost:3000/api/openapi-json |

La doc est auto-générée depuis `@nestjs/swagger` et servie par `@scalar/nestjs-api-reference`. Chaque DTO est décoré avec `@ApiProperty`, chaque contrôleur avec `@ApiTags` / `@ApiOperation` / `@ApiResponse`.

## Utilisateurs de démo (après `npm run seed`)

| Email | Password | Rôle |
|---|---|---|
| `admin@shopflow.test` | `admin123` | ADMIN |
| `client@shopflow.test` | `client123` | CLIENT |

## Endpoints

| Méthode | URL | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | — | Crée un user CLIENT |
| POST | `/api/auth/login` | — | Retourne un JWT (1h) |
| GET | `/api/products` | — | Liste paginée (`page`, `limit`, `category`) |
| POST | `/api/products` | ADMIN | Crée un produit |
| POST | `/api/orders` | User | Passe une commande |
| GET | `/api/orders/:id` | User (owner) ou ADMIN | Détail commande |
| POST | `/api/payments` | User | Simule un paiement |
| GET | `/api/users/:id/orders` | self ou ADMIN | Historique commandes |

## Structure des dossiers (DDD strict)

```
src/
├── contexts/
│   ├── users/
│   │   ├── domain/           # User, Email, Password, Role, UserRepository (interface)
│   │   ├── application/      # RegisterUserUseCase, LoginUserUseCase
│   │   ├── infrastructure/   # PrismaUserRepository, BcryptPasswordHasher
│   │   └── interfaces/       # AuthController, UsersController, DTOs
│   ├── catalog/              # Product, StockLevel, Sku, Category, ProductRepository
│   ├── ordering/             # Order, OrderLine, OrderStatus + ACL vers Catalog
│   ├── payments/             # Payment + simulated gateway
│   └── notifications/        # Notification + event handlers (listens to ALL BCs)
├── shared/
│   ├── domain/               # Money, Address, AggregateRoot, DomainEvent
│   ├── infrastructure/       # PrismaService, EventBus (EventEmitter2)
│   └── auth/                 # JwtStrategy, JwtAuthGuard, RolesGuard, @CurrentUser
├── app.module.ts
└── main.ts                   # Swagger + Scalar
```

### Invariants domaine implémentés

- `Money.amount` entier ≥ 0, devise ISO 3 lettres
- `Product.stock` ≥ 0, `Product.price.amount` > 0
- `Order` doit avoir ≥ 1 `OrderLine` ; transitions `PENDING → PAID → CONFIRMED` ou `→ CANCELLED`
- `Order.CONFIRMED` ne peut plus être annulé
- `Payment.status = PENDING → PROCESSED | FAILED`, `PROCESSED → REFUNDED` uniquement
- `OrderLine` fige `productName` et `unitPrice` à la création (**ACL snapshot** vs. Catalog)

### Saga chorégraphiée `PlaceOrder` → `Payment`

1. `POST /api/orders` → `PlaceOrderUseCase` (ACL Catalog pour snapshot + réservation stock) → émet `OrderPlaced`
2. `NotificationsHandler.onOrderPlaced` → queue email "order-placed"
3. `POST /api/payments` → `ProcessPaymentUseCase` (simulated gateway, 80% succès) → émet `PaymentProcessed` ou `PaymentFailed`
4. `OrderingPaymentEventsHandler.onPaymentProcessed` → `order.markAsPaid()` + `order.confirm()` → émet `OrderConfirmed`
5. `OrderingPaymentEventsHandler.onPaymentFailed` → `order.cancel()` + restore stock
6. `NotificationsHandler` écoute les events et envoie les emails appropriés (stub console)

## Tests

```bash
# E2E (nécessite docker compose up -d + base initialisée)
npm run test:e2e

# Avec couverture
npm run test:cov
```

Le test `test/e2e/shop-flow.e2e-spec.ts` couvre :

| # | Étape | Cas |
|---|---|---|
| 1 | Register client | 201 |
| 2 | Register même email | 409 |
| 3 | Register payload invalide | 422 |
| 4–5 | Login client + admin | 200 + JWT |
| 6 | Create product sans auth | 401 |
| 7 | Create product en CLIENT | 403 |
| 8 | Create product en ADMIN | 201 |
| 9 | List products | 200 + pagination |
| 10 | Place order | 201 + status PENDING |
| 11 | Place order stock insuffisant | 400 |
| 12 | GET order owner | 200 |
| 13 | GET order inconnu | 404 |
| 14 | Process payment | 200/201 ou 402 (saga retry) |
| 15 | Order → CONFIRMED (eventual consistency) | 200 |
| 16 | User order history | 200 |

> La gateway de paiement simule un échec aléatoire contrôlé par `PAYMENT_SUCCESS_RATE` dans `.env`. Mettre `1.0` pour des tests déterministes.

## Variables d'environnement (`.env`)

| Variable | Rôle | Défaut |
|---|---|---|
| `NODE_ENV` | Environnement | `development` |
| `PORT` | Port HTTP | `3000` |
| `DATABASE_URL` | URL PostgreSQL Prisma | voir `.env.example` |
| `JWT_SECRET` | Clé de signature JWT | **à changer en prod** |
| `JWT_EXPIRES_IN` | TTL JWT | `1h` |
| `PAYMENT_SUCCESS_RATE` | Taux succès passerelle simulée | `0.8` |

## Commandes utiles

```bash
npm run start:dev        # hot reload
npm run build            # build TS → dist/
npm run prisma:reset     # drop + migrate + seed
npm run lint             # ESLint + Prettier
npm run test:e2e         # tests E2E
```

## Choix techniques

| Sujet | Choix | Pourquoi |
|---|---|---|
| Framework | NestJS 10 | Modules, DI, décorateurs → traduit naturellement le DDD |
| ORM | Prisma | Type-safety excellent, migrations auto, repository bien découplé |
| Validation | class-validator + ValidationPipe | 422 sur DTO invalide (exigence énoncé) |
| Auth | JWT + Passport | Stratégie réutilisable pour la Phase 3 (gateway) |
| Events | `@nestjs/event-emitter` (in-process) | Transition facile vers Redis Pub/Sub en Phase 3 |
| Payment gateway | Simulé (`Math.random`) | Isolé derrière `PaymentGateway` port → remplaçable par Stripe plus tard |
| Doc API | Scalar via OpenAPI | Remplace Postman — UI moderne, exportable |
| Tests | Jest + supertest | Couvre la "collection Postman" avec tests automatisés |

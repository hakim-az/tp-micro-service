# ShopFlow — Modélisation Domain-Driven Design

**Projet** : ShopFlow — Plateforme e-commerce
**Phase** : 1 — Modélisation du domaine métier
**Objectif** : Produire un modèle du domaine rigoureux et partagé (Ubiquitous Language, Bounded Contexts, Agrégats) qui servira de socle à l'implémentation monolithique (Phase 2) puis à la décomposition en microservices (Phase 3).

---

## Table des matières

1. [Introduction et démarche](#1-introduction-et-démarche)
2. [Event Storming — Big Picture](#2-event-storming--big-picture)
3. [Découpage en Bounded Contexts](#3-découpage-en-bounded-contexts)
4. [Context Map](#4-context-map)
5. [Modèle du domaine par Bounded Context](#5-modèle-du-domaine-par-bounded-context)
6. [Domain Services et règles transverses](#6-domain-services-et-règles-transverses)
7. [Scénarios clés](#7-scénarios-clés)
8. [Décisions d'architecture et compromis](#8-décisions-darchitecture-et-compromis)

---

## 1. Introduction et démarche

### 1.1 Problème métier

ShopFlow est une plateforme e-commerce qui doit permettre :
- À un **Client** de s'inscrire, parcourir un catalogue, passer commande et payer.
- À un **Admin** de gérer les produits et les stocks.
- Au **Système** de réagir aux événements métier (envoi de notifications, mise à jour de statuts).

### 1.2 Pourquoi DDD ici ?

Le domaine e-commerce comporte des règles métier non triviales qui se répètent dans le code si elles ne sont pas explicitement modélisées :
- Un paiement ne peut être accepté que sur une commande en attente.
- Un stock ne peut pas descendre en dessous de zéro.
- Une commande annulée ne peut pas être payée.

Ces règles (**invariants d'agrégat**) sont encapsulées dans le modèle et garanties par le code.

### 1.3 Démarche suivie

1. **Event Storming** collaboratif pour identifier événements, commandes, acteurs.
2. **Regroupement** des événements en **Bounded Contexts** cohérents.
3. **Context Map** pour expliciter les relations entre contextes.
4. **Modélisation interne** de chaque contexte (Agrégats, Entités, Value Objects).
5. **Glossaire** (Ubiquitous Language) pour fixer le vocabulaire métier.

---

## 2. Event Storming — Big Picture

### 2.1 Acteurs

| Acteur | Rôle | Commandes déclenchées |
|---|---|---|
| **Client** | Utilisateur final qui achète des produits | `RegisterUser`, `LoginUser`, `PlaceOrder`, `ProcessPayment`, `CancelOrder` |
| **Admin** | Gère le catalogue et les stocks | `CreateProduct`, `UpdateStock`, `RefundPayment` |
| **Système** | Réagit aux événements, envoie des notifications | `SendNotification` (en réaction à des events) |

### 2.2 Commandes (intentions utilisateur)

| Commande | Acteur | Déclenche (en cas de succès) |
|---|---|---|
| `RegisterUser` | Client | `UserRegistered` |
| `LoginUser` | Client, Admin | `UserLoggedIn` |
| `CreateProduct` | Admin | `ProductCreated` |
| `UpdateStock` | Admin, Système | `StockUpdated` / `StockDepleted` |
| `PlaceOrder` | Client | `OrderPlaced` |
| `CancelOrder` | Client, Admin | `OrderCancelled` |
| `ProcessPayment` | Client | `PaymentProcessed` / `PaymentFailed` |
| `RefundPayment` | Admin | `PaymentRefunded` |
| `SendNotification` | Système | `NotificationSent` |

### 2.3 Domain Events (faits métier)

Les événements sont au passé : ils représentent **quelque chose qui s'est produit** et qui ne peut plus être annulé.

| Événement | Émis par (contexte) | Consommé par |
|---|---|---|
| `UserRegistered` | Users | Notifications (email de bienvenue) |
| `UserLoggedIn` | Users | — (logging) |
| `ProductCreated` | Catalog | — |
| `StockUpdated` | Catalog | Ordering (vérification disponibilité) |
| `StockDepleted` | Catalog | Notifications (alerte admin) |
| `OrderPlaced` | Ordering | Payments, Notifications |
| `OrderConfirmed` | Ordering | Notifications |
| `OrderCancelled` | Ordering | Payments (si refund nécessaire), Notifications |
| `PaymentProcessed` | Payments | Ordering (confirmation), Notifications |
| `PaymentFailed` | Payments | Ordering (annulation), Notifications |
| `PaymentRefunded` | Payments | Notifications |
| `NotificationSent` | Notifications | — (logging) |

### 2.4 Vue chronologique du "happy path"

```
[Client] --RegisterUser--> [UserRegistered]
                                 │
                                 └──> [NotificationSent: welcome email]

[Client] --LoginUser--> [UserLoggedIn] (obtient JWT)

[Admin] --CreateProduct--> [ProductCreated]

[Client] --PlaceOrder--> [OrderPlaced] (status: PENDING)
                              │
                              ├──> [StockUpdated] (réservation stock)
                              └──> (attend paiement)

[Client] --ProcessPayment--> [PaymentProcessed]
                                  │
                                  ├──> [OrderConfirmed] (status: PAID)
                                  └──> [NotificationSent: confirmation]
```

---

## 3. Découpage en Bounded Contexts

### 3.1 Les cinq Bounded Contexts

| # | Bounded Context | Responsabilité | Aggregate Root principal |
|---|---|---|---|
| 1 | **Users** | Identité, authentification, profils | `User` |
| 2 | **Catalog** | Produits, stocks, catégories | `Product` |
| 3 | **Ordering** | Commandes, lignes de commande, statuts | `Order` |
| 4 | **Payments** | Transactions de paiement et remboursements | `Payment` |
| 5 | **Notifications** | Envoi d'emails et SMS (simulés) | `Notification` |

### 3.2 Critères de découpage

Le découpage s'appuie sur :

- **Cohésion métier** : chaque contexte regroupe des concepts qui évoluent ensemble.
- **Langage** : le terme "User" dans `Users` (identité) n'est pas le même que dans `Ordering` (où il devient `Customer` via référence par `userId`).
- **Rythme de changement** : le catalogue évolue fréquemment (nouveaux produits), les commandes sont immuables une fois créées.
- **Équipes potentielles** : chaque contexte pourrait être pris en charge par une équipe distincte → propre à la Phase 3 (microservices).

### 3.3 Pourquoi ce découpage et pas un autre ?

- **Pourquoi séparer `Users` de `Ordering`** ? Parce qu'un utilisateur existe indépendamment d'une commande. Une commande référence un utilisateur par son ID, mais elle ne possède pas son profil.
- **Pourquoi séparer `Catalog` de `Ordering`** ? Les produits évoluent (prix, stock) mais une commande doit figer le prix au moment de l'achat. C'est un cas classique de Customer/Supplier avec Anti-Corruption Layer.
- **Pourquoi `Payments` séparé de `Ordering`** ? Un paiement a son propre cycle de vie (tentatives, échecs, remboursements). Mélanger les deux mènerait à un agrégat `Order` obèse avec trop de responsabilités.
- **Pourquoi `Notifications`** ? Pattern classique : un service réactif qui écoute des événements métier et envoie des communications. Séparé pour éviter le couplage.

---

## 4. Context Map

### 4.1 Relations entre Bounded Contexts

La Context Map indique, pour chaque paire de contextes en relation, **qui dépend de qui** et **quel pattern d'intégration** est utilisé.

| Amont (Upstream) | Aval (Downstream) | Pattern | Nature |
|---|---|---|---|
| Users | Ordering | **Customer/Supplier** | Ordering référence `userId` et appelle Users pour vérifier existence |
| Catalog | Ordering | **Customer/Supplier + ACL** | Ordering lit prix et stock via ACL (fige la représentation au moment du `PlaceOrder`) |
| Ordering | Payments | **Published Language** (event `OrderPlaced`) | Payments réagit à l'event |
| Payments | Ordering | **Published Language** (event `PaymentProcessed`) | Ordering réagit pour confirmer |
| Users | Notifications | **Published Language** (event `UserRegistered`) | Notifications envoie un email de bienvenue |
| Ordering | Notifications | **Published Language** (events de commande) | Notifications envoie les mails métier |
| Payments | Notifications | **Published Language** (events de paiement) | Notifications notifie les échecs/succès |

### 4.2 Diagramme textuel

```
         ┌───────────┐
         │   USERS   │ (upstream pour Ordering, Notifications)
         └─────┬─────┘
               │ Customer/Supplier
               ▼
         ┌───────────┐
         │ ORDERING  │◄─── Customer/Supplier + ACL ─── ┌─────────┐
         │           │                                  │ CATALOG │
         └─────┬─────┘                                  └─────────┘
               │ event: OrderPlaced
               ▼
         ┌───────────┐
         │ PAYMENTS  │────┐
         └─────┬─────┘    │ event: PaymentProcessed / PaymentFailed
               │          ▼
               │    ┌───────────┐
               └───►│ ORDERING  │ (react)
                    └───────────┘

Tous les contextes émettent des events consommés par :
         ┌─────────────────┐
         │  NOTIFICATIONS  │ (Downstream uniquement, écoute tout)
         └─────────────────┘
```

*La Context Map visuelle est disponible dans `context-map.mmd` (Mermaid) et exportable en PNG.*

### 4.3 Anti-Corruption Layer (ACL) Ordering ↔ Catalog

**Pourquoi** : Ordering doit figer le prix d'un produit au moment de la commande. Si le prix du produit change plus tard dans Catalog, la commande déjà passée ne doit pas être affectée.

**Comment** : Dans Ordering, on modélise un **Value Object** `OrderLine` qui contient `productId`, `productName` (snapshot), `unitPrice` (snapshot), `quantity`. L'ACL est le code de traduction qui, au moment de `PlaceOrder`, lit le produit dans Catalog et crée l'`OrderLine` avec les valeurs figées.

---

## 5. Modèle du domaine par Bounded Context

### 5.1 Contexte Users

**Responsabilité** : gérer l'identité, l'authentification et le profil.

**Aggregate Root** : `User`

| Élément | Type | Description |
|---|---|---|
| `User` | Entité (Aggregate Root) | Identité persistante (UUID) |
| `Email` | Value Object | Format validé, unique dans le système |
| `Password` | Value Object | Représente un hash bcrypt (jamais le clair) |
| `Role` | Value Object (enum) | `CLIENT` ou `ADMIN` |
| `Address` | Value Object | `street`, `city`, `zipCode`, `country` |

**Invariants** :
- Un `User` a exactement une `Email`, qui doit être unique dans le système.
- Un `Password` ne peut être stocké qu'en forme hachée (bcrypt, cost ≥ 10).
- Un `User` créé est par défaut de rôle `CLIENT`. Seul un `ADMIN` existant peut promouvoir un autre `User` en `ADMIN`.

**Méthodes métier** :
- `User.register(email, plainPassword, address)` → crée un User + émet `UserRegistered`
- `User.authenticate(plainPassword)` → retourne `true` si password matche
- `User.changeAddress(newAddress)` → met à jour

**Repository interface** :
```typescript
interface UserRepository {
  findById(id: UserId): Promise<User | null>;
  findByEmail(email: Email): Promise<User | null>;
  save(user: User): Promise<void>;
}
```

---

### 5.2 Contexte Catalog

**Responsabilité** : exposer le catalogue produits et gérer les stocks.

**Aggregate Root** : `Product`

| Élément | Type | Description |
|---|---|---|
| `Product` | Entité (Aggregate Root) | Produit vendable |
| `StockLevel` | Entité (enfant de Product) | Quantité disponible |
| `Sku` | Value Object | Code produit unique |
| `Money` | Value Object | `amount` (number) + `currency` (code ISO) |
| `Category` | Value Object | Nom de catégorie (ex: "electronics") |

**Invariants** :
- Un `Product` a un `Sku` unique.
- `StockLevel.quantity` doit être ≥ 0 en permanence.
- `Money.amount` doit être > 0 pour un produit publié.
- Une tentative de `decreaseStock(qty)` avec `qty > current` est rejetée (lève une exception domaine).

**Méthodes métier** :
- `Product.create(name, sku, price, category, initialStock)` → émet `ProductCreated`
- `Product.increaseStock(qty)` → émet `StockUpdated`
- `Product.decreaseStock(qty)` → émet `StockUpdated` (+ `StockDepleted` si atteint 0)
- `Product.changePrice(newPrice)` → émet `PriceChanged`

**Repository interface** :
```typescript
interface ProductRepository {
  findById(id: ProductId): Promise<Product | null>;
  findBySku(sku: Sku): Promise<Product | null>;
  findPaginated(params: { page: number; limit: number; category?: Category }): Promise<Paginated<Product>>;
  save(product: Product): Promise<void>;
}
```

---

### 5.3 Contexte Ordering

**Responsabilité** : créer, suivre et annuler des commandes.

**Aggregate Root** : `Order`

| Élément | Type | Description |
|---|---|---|
| `Order` | Entité (Aggregate Root) | Commande avec état |
| `OrderLine` | Value Object (enfant immuable) | Snapshot produit + quantité + prix |
| `OrderStatus` | Value Object (enum) | `PENDING` → `PAID` → `CONFIRMED` OU `CANCELLED` |
| `Money` | Value Object | Partagé avec Catalog |
| `ShippingAddress` | Value Object | Adresse de livraison au moment de la commande |
| `OrderId` | Value Object | UUID |

**Invariants** :
- Un `Order` contient **au moins 1 `OrderLine`**.
- Chaque `OrderLine.quantity` > 0.
- Le `totalAmount` est dérivé (calculé à partir des lignes) — il n'est jamais stocké séparément comme source de vérité.
- **Transitions d'état autorisées** :
  - `PENDING → PAID` (via event `PaymentProcessed`)
  - `PENDING → CANCELLED` (via `Client.cancelOrder` ou `PaymentFailed`)
  - `PAID → CONFIRMED` (après validation admin ou timer)
  - `PAID → CANCELLED` (rare — déclenche `RefundPayment`)
- Une commande `CONFIRMED` ne peut plus être annulée.
- Une commande `CANCELLED` est immuable.

**Méthodes métier** :
- `Order.place(userId, lines, shippingAddress)` → crée en `PENDING` + émet `OrderPlaced`
- `Order.markAsPaid(paymentId)` → transite vers `PAID` + émet `OrderConfirmed`
- `Order.cancel(reason)` → transite vers `CANCELLED` + émet `OrderCancelled`

**Repository interface** :
```typescript
interface OrderRepository {
  findById(id: OrderId): Promise<Order | null>;
  findByUserId(userId: UserId): Promise<Order[]>;
  save(order: Order): Promise<void>;
}
```

---

### 5.4 Contexte Payments

**Responsabilité** : gérer les transactions de paiement et les remboursements.

**Aggregate Root** : `Payment`

| Élément | Type | Description |
|---|---|---|
| `Payment` | Entité (Aggregate Root) | Transaction de paiement |
| `PaymentStatus` | Value Object (enum) | `PENDING` → `PROCESSED` OU `FAILED` → `REFUNDED` |
| `PaymentMethod` | Value Object (enum) | `CARD`, `PAYPAL`, `BANK_TRANSFER` |
| `Money` | Value Object | Montant |
| `TransactionId` | Value Object | ID externe simulé (provider) |

**Invariants** :
- Un `Payment` est toujours lié à exactement un `Order` (via `orderId`).
- Le montant d'un `Payment` doit être **égal** au `totalAmount` de l'`Order` référencé.
- Un `Payment` en état `FAILED` ne peut plus transiter vers `PROCESSED` — il faut créer un nouveau Payment.
- Un `REFUNDED` ne peut être obtenu qu'à partir d'un `PROCESSED`.

**Méthodes métier** :
- `Payment.process(orderId, amount, method)` → simule traitement (80% succès), émet `PaymentProcessed` ou `PaymentFailed`
- `Payment.refund()` → transite `PROCESSED → REFUNDED` + émet `PaymentRefunded`

**Simulation du provider externe** : un `PaymentGateway` (Domain Service) tire un nombre aléatoire ; si < 0.8, succès, sinon échec avec raison simulée.

**Repository interface** :
```typescript
interface PaymentRepository {
  findById(id: PaymentId): Promise<Payment | null>;
  findByOrderId(orderId: OrderId): Promise<Payment[]>;
  save(payment: Payment): Promise<void>;
}
```

---

### 5.5 Contexte Notifications

**Responsabilité** : envoyer emails/SMS simulés en réaction aux événements métier.

**Aggregate Root** : `Notification`

| Élément | Type | Description |
|---|---|---|
| `Notification` | Entité (Aggregate Root) | Message envoyé ou à envoyer |
| `Channel` | Value Object (enum) | `EMAIL`, `SMS` |
| `Recipient` | Value Object | Adresse ou numéro |
| `Template` | Value Object | Identifiant du template (`welcome`, `order-confirmed`, etc.) |
| `DeliveryStatus` | Value Object (enum) | `QUEUED` → `SENT` OU `FAILED` |

**Invariants** :
- Un `Notification` doit avoir un `Template` valide référencé par ID.
- Un `Notification` en `SENT` est immuable.

**Méthodes métier** :
- `Notification.create(channel, recipient, templateId, payload)` → émet `NotificationQueued`
- `Notification.markAsSent()` → émet `NotificationSent`

**Handlers d'événements** (dans l'application layer) :
- `UserRegistered` → envoie `welcome` email
- `OrderPlaced` → envoie `order-placed` email
- `PaymentProcessed` → envoie `payment-confirmed` email
- `PaymentFailed` → envoie `payment-failed` email
- `OrderCancelled` → envoie `order-cancelled` email

---

## 6. Domain Services et règles transverses

Certaines logiques ne se rattachent pas naturellement à un agrégat unique. Elles sont exprimées comme **Domain Services** (sans état, opérations pures).

### 6.1 `PasswordHasher` (contexte Users)
Hashe et vérifie les mots de passe avec bcrypt. Inséré dans le domaine pour que l'entité `User` ne dépende pas directement de bcrypt.

### 6.2 `PaymentGateway` (contexte Payments)
Simule un provider externe. Interface dans le domaine, implémentation dans l'infrastructure (stub aléatoire pour le TP, pourrait être Stripe en prod).

### 6.3 `OrderTotalCalculator` (contexte Ordering)
Calcule le total d'une commande à partir des lignes. C'est une logique métier (règles de TVA future, remises) qui justifie un service plutôt qu'une méthode utilitaire.

### 6.4 Règles transverses documentées
- **Idempotence** : `PlaceOrder` avec un même `idempotencyKey` ne crée pas de doublon (à implémenter via une table `processed_commands`).
- **Cohérence forte** dans un agrégat : une opération sur `Order` garantit que tous ses invariants sont respectés à la fin.
- **Cohérence éventuelle** entre agrégats : `Order` transite vers `PAID` après réception de l'event `PaymentProcessed` — il peut y avoir un délai court pendant lequel le `Payment` est `PROCESSED` mais l'`Order` encore `PENDING`.

---

## 7. Scénarios clés

### 7.1 Scénario "Passage de commande" (happy path)

```
1. Client (authentifié) → POST /api/orders avec [{productId, quantity}]
2. OrderingService.placeOrder(command) :
   a. Via ACL, lit chaque Product dans Catalog, fige prix & name
   b. Vérifie que stock.quantity >= quantity demandée (Catalog)
   c. Appelle Product.decreaseStock(qty) → émet StockUpdated
   d. Construit Order en PENDING avec OrderLines figées
   e. Persist via OrderRepository + émet OrderPlaced
3. NotificationsHandler (écoute OrderPlaced) → envoie email "commande reçue"
4. Client → POST /api/payments avec {orderId, method}
5. PaymentsService.processPayment(command) :
   a. Charge Order (via ACL vers Ordering) pour vérifier montant
   b. Appelle PaymentGateway.charge(amount, method)
   c. Si succès : Payment devient PROCESSED + émet PaymentProcessed
   d. Sinon : Payment devient FAILED + émet PaymentFailed
6. OrderingHandler (écoute PaymentProcessed) :
   a. Charge Order, appelle Order.markAsPaid(paymentId)
   b. Order transite PENDING → PAID → CONFIRMED + émet OrderConfirmed
7. NotificationsHandler (écoute OrderConfirmed) → envoie email "confirmation"
```

### 7.2 Scénario "Paiement échoué"

```
1-5. Identique au happy path jusqu'à l'échec du PaymentGateway
5d. Payment devient FAILED + émet PaymentFailed
6. OrderingHandler (écoute PaymentFailed) :
   a. Charge Order, appelle Order.cancel("payment_failed")
   b. Order transite PENDING → CANCELLED + émet OrderCancelled
   c. Restore le stock (appelle Product.increaseStock)
7. NotificationsHandler (écoute PaymentFailed ou OrderCancelled) → email d'échec
```

*Le diagramme de séquence complet est dans `sequence-place-order.mmd`.*

---

## 8. Décisions d'architecture et compromis

### 8.1 Cohérence éventuelle entre agrégats

**Décision** : les agrégats ne partagent pas de transaction. La cohérence entre `Order` et `Payment` est obtenue via événements (**Saga chorégraphiée**).

**Compromis** :
- ✅ Scalabilité : chaque contexte pourra devenir un microservice (Phase 3) sans refonte.
- ✅ Isolation : un bug dans Payments ne bloque pas Catalog.
- ⚠️ Cohérence temporaire : fenêtre de quelques ms où `Payment.status = PROCESSED` mais `Order.status = PENDING`. Acceptable pour un domaine e-commerce (l'UI peut re-fetch).
- ⚠️ Compensation : en cas d'échec partiel (ex : paiement ok mais event perdu), il faut un mécanisme de réconciliation (hors scope TP, mentionné).

### 8.2 OrderLine figée vs. Référence dynamique

**Décision** : `OrderLine` stocke un **snapshot** de nom et prix au moment de la commande.

**Compromis** :
- ✅ Immutabilité historique : une facture reste valide même si le produit change.
- ✅ Indépendance : Ordering peut fonctionner même si Catalog est down (pour consulter des commandes existantes).
- ⚠️ Duplication de données : un nom produit qui change ne se reflète pas dans les anciennes commandes (c'est voulu).

### 8.3 Agrégat `Order` ne contient pas `Payment`

**Décision** : `Payment` est un agrégat séparé, référencé par `orderId`.

**Alternative rejetée** : mettre `Payment` comme entité enfant de `Order`.

**Raison** : les paiements ont leur propre cycle (tentatives multiples, remboursements) et leur propre vocabulaire. Les mettre ensemble rendrait `Order` responsable de trop de choses.

### 8.4 Notifications en fire-and-forget

**Décision** : une notification qui échoue n'invalide pas la commande ou le paiement.

**Compromis** :
- ✅ Découplage fort.
- ⚠️ Un email manqué peut être perdu. Mitigation : persistance des `Notification.FAILED` pour retry ou investigation admin.

---

## Annexes

- **A1 — Ubiquitous Language** : voir `ubiquitous-language.md`
- **A2 — Context Map** : voir `context-map.mmd`
- **A3 — Diagrammes de classes par contexte** : voir `class-diagrams/`
- **A4 — Diagramme de séquence passage de commande** : voir `sequence-place-order.mmd`

---

**Fin du document de modélisation DDD — Phase 1.**
Prochaine étape : validation de ce document puis démarrage de la **Phase 2 — Implémentation du monolithe NestJS** sur la branche `monolith`.

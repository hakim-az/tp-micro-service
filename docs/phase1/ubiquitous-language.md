# ShopFlow — Ubiquitous Language

Glossaire officiel du projet. **Chaque terme a une définition unique** qui doit être reprise **à l'identique** dans le code (noms de classes, méthodes, endpoints) et dans la communication (issues, PR, spec).

Si un terme vous semble ambigu ou mal défini, c'est un **signal** : il faut en rediscuter en équipe avant d'écrire du code.

---

## A — Organisation par Bounded Context

| Terme | Contexte | Type | Définition |
|---|---|---|---|
| **User** | Users | Aggregate Root | Personne inscrite sur la plateforme. Possède un `Email` unique, un `Password` hashé et un `Role`. |
| **Email** | Users | Value Object | Adresse email validée (format RFC 5322). Unicité garantie dans le contexte Users. |
| **Password** | Users | Value Object | Hash bcrypt d'un mot de passe. **Le clair n'existe jamais en mémoire au-delà du endpoint d'authentification**. |
| **Role** | Users | Value Object | Rôle d'un `User`. Valeurs possibles : `CLIENT`, `ADMIN`. |
| **Address** | Users (partagé) | Value Object | `{ street, city, zipCode, country }`. Immuable. |
| **Client** | Users | Acteur | Utilisateur final, rôle `CLIENT`. Peut passer commande. |
| **Admin** | Users | Acteur | Utilisateur avec privilèges étendus, rôle `ADMIN`. Peut créer des produits et rembourser. |
| **Product** | Catalog | Aggregate Root | Article vendable. Possède un `Sku`, un `Name`, un `Price` (`Money`), une `Category` et un `StockLevel`. |
| **Sku** | Catalog | Value Object | Stock Keeping Unit — identifiant métier unique d'un produit. |
| **StockLevel** | Catalog | Entité (enfant de Product) | Quantité disponible à la vente. Ne peut être négative. |
| **Category** | Catalog | Value Object | Nom de catégorie (ex : `electronics`, `books`). |
| **Money** | Catalog/Ordering/Payments (partagé) | Value Object | `{ amount, currency }`. `amount` en plus petite unité monétaire (cents). |
| **Order** | Ordering | Aggregate Root | Commande passée par un `Client`. Contient des `OrderLine`s et un `OrderStatus`. |
| **OrderLine** | Ordering | Value Object | Ligne d'une commande : snapshot `{ productId, productName, unitPrice, quantity }` au moment du `PlaceOrder`. |
| **OrderStatus** | Ordering | Value Object (enum) | État d'une commande : `PENDING`, `PAID`, `CONFIRMED`, `CANCELLED`. |
| **ShippingAddress** | Ordering | Value Object | Adresse de livraison figée au moment de la commande. |
| **Payment** | Payments | Aggregate Root | Tentative de paiement liée à un `Order`. Possède un `PaymentStatus`, un `PaymentMethod` et un `TransactionId`. |
| **PaymentStatus** | Payments | Value Object (enum) | `PENDING`, `PROCESSED`, `FAILED`, `REFUNDED`. |
| **PaymentMethod** | Payments | Value Object (enum) | `CARD`, `PAYPAL`, `BANK_TRANSFER`. |
| **TransactionId** | Payments | Value Object | Identifiant externe simulé retourné par le `PaymentGateway`. |
| **PaymentGateway** | Payments | Domain Service | Abstraction du provider de paiement externe. Interface dans le domaine, implémentation simulée en infrastructure. |
| **Notification** | Notifications | Aggregate Root | Message à envoyer ou envoyé à un `Recipient` via un `Channel`. |
| **Channel** | Notifications | Value Object (enum) | Canal d'envoi : `EMAIL`, `SMS`. |
| **Recipient** | Notifications | Value Object | Adresse email ou numéro de téléphone destinataire. |
| **Template** | Notifications | Value Object | Identifiant de template de message (ex : `welcome`, `order-confirmed`). |
| **DeliveryStatus** | Notifications | Value Object (enum) | `QUEUED`, `SENT`, `FAILED`. |

---

## B — Événements métier (Domain Events)

Les événements sont **des faits passés**, nommés au passé, **immuables**.

| Événement | Émis par | Payload clé | Consommateurs |
|---|---|---|---|
| `UserRegistered` | Users | `userId, email, role, registeredAt` | Notifications |
| `UserLoggedIn` | Users | `userId, loggedInAt` | — |
| `ProductCreated` | Catalog | `productId, sku, name, price, category` | — |
| `StockUpdated` | Catalog | `productId, newQuantity, delta, reason` | Ordering |
| `StockDepleted` | Catalog | `productId, sku` | Notifications (alerte admin) |
| `OrderPlaced` | Ordering | `orderId, userId, lines, totalAmount, placedAt` | Payments, Notifications |
| `OrderConfirmed` | Ordering | `orderId, userId, confirmedAt` | Notifications |
| `OrderCancelled` | Ordering | `orderId, userId, reason, cancelledAt` | Payments, Notifications |
| `PaymentProcessed` | Payments | `paymentId, orderId, amount, transactionId, processedAt` | Ordering, Notifications |
| `PaymentFailed` | Payments | `paymentId, orderId, reason, failedAt` | Ordering, Notifications |
| `PaymentRefunded` | Payments | `paymentId, orderId, refundedAt` | Notifications |
| `NotificationSent` | Notifications | `notificationId, channel, recipient, sentAt` | — |

---

## C — Commandes (Commands)

Les commandes sont des **intentions**, nommées à l'impératif, **pouvant échouer**.

| Commande | Acteur | Déclenche en cas de succès | Peut échouer si… |
|---|---|---|---|
| `RegisterUser` | Client | `UserRegistered` | Email déjà utilisé, format invalide |
| `LoginUser` | Client, Admin | `UserLoggedIn` (+ retour JWT) | Email inconnu, password incorrect |
| `CreateProduct` | Admin | `ProductCreated` | Sku déjà existant, prix ≤ 0 |
| `UpdateStock` | Admin, Système | `StockUpdated`, `StockDepleted` | Quantité résultante négative |
| `PlaceOrder` | Client | `OrderPlaced` | Stock insuffisant, produit inconnu, lignes vides |
| `CancelOrder` | Client, Admin | `OrderCancelled` | Order déjà `CONFIRMED` |
| `ProcessPayment` | Client | `PaymentProcessed` ou `PaymentFailed` | Order absent, montant incorrect |
| `RefundPayment` | Admin | `PaymentRefunded` | Payment pas `PROCESSED`, déjà remboursé |

---

## D — Termes transverses

| Terme | Définition |
|---|---|
| **Bounded Context** | Frontière explicite à l'intérieur de laquelle un terme du langage a une signification unique. |
| **Aggregate** | Grappe d'entités et value objects traitée comme une unité de cohérence. Ses invariants sont toujours respectés à la fin d'une opération. |
| **Aggregate Root** | L'entité qui sert de point d'entrée à un agrégat. Les références depuis l'extérieur ne pointent que vers la racine. |
| **Value Object** | Objet identifié par ses **valeurs** (pas par une identité). Immuable. Exemple : `Money(10, "EUR")`. |
| **Domain Event** | Fait métier passé, immuable, publié pour être consommé par d'autres contextes. |
| **Repository** | Abstraction de la persistance d'un agrégat. Le domaine ne connaît pas SQL. |
| **Use Case / Application Service** | Orchestre une commande : charge l'agrégat depuis le repository, appelle sa méthode métier, sauvegarde, publie les events. |
| **Anti-Corruption Layer (ACL)** | Couche de traduction entre deux bounded contexts pour empêcher la fuite de concepts de l'un dans l'autre. |
| **Saga chorégraphiée** | Coordination d'une transaction longue (multi-contexte) via des événements, sans orchestrateur central. |
| **Idempotence** | Une même commande reçue deux fois produit le même résultat qu'une seule fois (pas de doublon). |

---

## E — Règles d'usage du langage

1. **Pas de synonymes** : on dit toujours "Order", jamais "Purchase" ou "Transaction".
2. **Pas de termes techniques** : on dit "place an order", pas "insert into orders table".
3. **Les events sont au passé** : `OrderPlaced`, pas `PlaceOrder`.
4. **Les commandes sont à l'impératif** : `PlaceOrder`, pas `OrderPlacement`.
5. **Les value objects portent le nom du concept métier** : `Money`, pas `Amount` ni `Price` (ce dernier est un usage de Money dans un contexte).
6. **Un terme = une définition** : si "User" signifie deux choses différentes dans deux contextes, on crée deux termes (`User` dans Users, `Customer` dans Ordering, par exemple — à noter qu'ici on a choisi de garder `userId` comme référence nue dans Ordering, donc pas de collision).

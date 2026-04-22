# Comparatif Monolithe ↔ Microservices — ShopFlow

Document comparatif exigé par la Phase 3 de l'énoncé. Analyse de la migration réelle faite sur ce projet (du monolithe Phase 2 vers l'architecture microservices Phase 3).

---

## 1. Vue d'ensemble

| Critère | Monolithe (Phase 2) | Microservices (Phase 3) |
|---|---|---|
| Processus | 1 Node.js | 6 Node.js (5 services métier + gateway) |
| Base de données | 1 Postgres, 1 schéma | 1 Postgres, **5 bases séparées** |
| Communication inter-contextes | In-process (`EventEmitter2`) | HTTP (sync) + Redis Pub/Sub (async) |
| Déploiement | 1 artefact | 6 artefacts indépendants |
| Scaling | Vertical (ou clonage complet) | Horizontal par service |
| Transactions | ACID via Prisma | Cohérence éventuelle (Saga) |
| Temps démarrage | ~3s | ~3s × 6 = ~18s (ou parallèle) |
| Complexité infra | Postgres | Postgres + Redis + orchestration |

---

## 2. Ce qui a changé dans le code

### 2.1 Ce qui N'A PAS changé — notre investissement DDD paie

Le travail de modélisation Phase 1 et l'architecture en couches du monolithe ont permis de **réutiliser ~80% du code du domaine** tel quel :

- **Entities / Aggregates / Value Objects** : `User`, `Product`, `Order`, `OrderLine`, `Payment`, `Money`, `Address`, `Email`… sont identiques entre monolithe et microservices.
- **Interfaces Repository** : inchangées — seules les implémentations Prisma diffèrent (base cible différente).
- **Invariants métier** : transitions d'`OrderStatus`, règles de stock, contrainte montant `Payment == Order.total`, etc. — tout est préservé.
- **Use cases / Application Services** : même signature, mêmes règles. Le use case `PlaceOrderUseCase` a la même logique dans les deux cas.

### 2.2 Ce qui A changé

| Zone | Monolithe | Microservices | Pourquoi |
|---|---|---|---|
| **ACL Ordering → Catalog** | `CatalogAclAdapter` lit Prisma directement | `HttpCatalogAdapter` appelle `/internal/stock/*` | Les contextes vivent dans des processus différents |
| **Lookup Payments → Ordering** | Injection directe de `OrderRepository` | `HttpOrderLookupAdapter` sur `/internal/orders/:id` | idem |
| **EventBus** | `EventEmitter2` (in-process) | `RedisEventBus` (pub) + `RedisEventSubscriber` (sub) | Les listeners sont dans d'autres services |
| **Notifications** | Handler injecté dans le process unique | Service dédié (pur subscriber) | Sépare totalement le cycle de vie |
| **Gateway** | N/A (un seul port) | `api-gateway` avec JWT + rate limit + proxy | Point d'entrée unique imposé par l'énoncé |
| **Contrats d'events** | Classes TypeScript directes | Interfaces `*Payload` sérialisables JSON (lib `shared-events`) | Circulent sur le réseau, doivent être stables |

### 2.3 Le port `ProductCatalogPort` était la bonne décision

Dans le monolithe, on avait déjà extrait un **port** `ProductCatalogPort` avec un adaptateur Prisma. La migration vers les microservices a été triviale pour ce point :

```typescript
// Monolithe
{ provide: PRODUCT_CATALOG_PORT, useClass: CatalogAclAdapter }     // Prisma direct
// Microservices
{ provide: PRODUCT_CATALOG_PORT, useClass: HttpCatalogAdapter }    // HTTP
```

**Le use case `PlaceOrderUseCase` n'a pas été modifié d'une seule ligne.** C'est la démonstration directe de la valeur des principes DDD/Hexagonal.

---

## 3. Cohérence des données distribuées

### 3.1 Problème

Dans le monolithe, l'enchaînement `PlaceOrder → réserver stock → persister Order → émettre OrderPlaced` se fait in-process : pas de risque d'inconsistance.

Dans les microservices, chaque étape peut échouer **indépendamment** :
- Le stock peut être réservé dans `product-service` mais `order-service` peut crasher avant de persister l'Order.
- Un event publié sur Redis peut être perdu si le consommateur est down (Pub/Sub sans persistance).

### 3.2 Choix fait dans ce projet : Saga chorégraphiée + compensation

**Pattern** : aucun orchestrateur. Chaque service réagit aux events des autres et effectue sa propre compensation si besoin.

**Flow nominal** :
1. `order-service` réserve le stock via HTTP sync (fort-couplage) puis persiste Order en `PENDING`, puis publie `OrderPlaced`.
2. `payment-service` traite le paiement (appelé explicitement par le client) puis publie `PaymentProcessed`.
3. `order-service` écoute `PaymentProcessed` → `Order.markAsPaid()` → `Order.CONFIRMED`.

**Compensation sur échec paiement** :
1. `payment-service` publie `PaymentFailed`.
2. `order-service` écoute → `Order.cancel()` → appelle `product-service` pour **release stock**.
3. `notification-service` écoute tout → envoie mails appropriés.

### 3.3 Compromis documentés

| Avantage | Inconvénient |
|---|---|
| Pas de SPOF d'orchestrateur | Fenêtre de cohérence temporaire (ordre `PENDING` avec paiement `PROCESSED` pendant ~ms) |
| Services couplés lâches, déploiement indépendant | Perte d'event = état incohérent durable (mitigation : retry / outbox pattern hors scope TP) |
| Scalabilité par service | Trace distribuée obligatoire pour debug (`correlationId` à propager — TODO en prod) |
| Failure isolation (un service down n'arrête pas les autres) | Tests E2E plus complexes (Docker Compose) |

### 3.4 Alternatives écartées

- **Saga orchestrée** avec un service coordinateur : plus robuste mais ajoute un SPOF et complexifie l'architecture pour peu de gain à cette échelle.
- **2PC (two-phase commit)** : abandonné dès les années 2000 pour les systèmes distribués — pénalités de perf et verrous, peu adapté à la disponibilité.
- **Event sourcing** : surpuissant pour un TP, aurait exigé de repenser tous les repositories.

---

## 4. Impacts opérationnels

| Aspect | Monolithe | Microservices |
|---|---|---|
| **Logs** | 1 flux | 6 flux (centralisation via `docker logs` / agrégateur en prod) |
| **Trace d'un bug** | stacktrace complète | multi-service — correlationId nécessaire |
| **Tests unitaires** | Jest classique | idem |
| **Tests E2E** | 1 app à démarrer | `docker compose up` + 6 services + Redis |
| **Migrations DB** | 1 `prisma migrate` | 5 migrations (1 par service) |
| **Modif de schéma** | Ajout champ → 1 migration | Impact potentiel sur tous les consommateurs d'events — gérer versioning |
| **CI/CD** | 1 pipeline | 6 pipelines (ou matrix) |

---

## 5. Quand choisir quoi ? (généralisation hors TP)

### Monolithe (ou modular monolith) recommandé si :
- Équipe < 10 devs
- Domaine peu mûr (les frontières bougent encore)
- Pas de contrainte de scaling asymétrique
- Budget ops limité

### Microservices recommandés si :
- Équipes multiples avec domaines clairs
- Besoins de scaling par service (ex : catalogue 100× plus sollicité que checkout)
- Résilience forte exigée (isolation des pannes)
- Technologies polyglottes justifiées (ex : ML en Python, web en Node)

Pour ShopFlow dans un contexte réel, **le modular monolith de Phase 2 serait probablement suffisant** à moins d'une croissance très forte. La Phase 3 est un exercice pédagogique qui démontre que **la qualité de la modélisation DDD rend la migration possible sans refonte**.

---

## 6. Métriques observées sur ce projet

| Métrique | Monolithe | Microservices |
|---|---|---|
| Lignes de code (src) | ~1 600 LOC | ~2 100 LOC |
| Fichiers | ~88 | ~120 |
| Temps de build (npm install inclus) | ~30s | ~45s (cache partagé) |
| Temps de boot froid | ~3s | ~18s (démarrage séquentiel) |
| Empreinte mémoire au repos | ~90 Mo | ~90 Mo × 6 = ~540 Mo |
| Ports exposés | 1 (3000) | 6 (3000–3005) + 5433 (pg) + 6379 (redis) |

---

## 7. Conclusion

La migration Phase 2 → Phase 3 a été **principalement de l'infrastructure** (ajout Redis, découpage Docker, HTTP clients) **et très peu du domaine** (entités, VOs, invariants inchangés). Cela valide :

1. **L'intérêt du DDD** : modéliser correctement les Bounded Contexts permet une décomposition indolore.
2. **L'intérêt de l'architecture hexagonale** : les ports (`ProductCatalogPort`, `PaymentGateway`) ont rendu le swap d'adaptateur trivial.
3. **Le coût réel des microservices** : 6× l'infra, complexité saga, cohérence éventuelle — à justifier par un besoin fonctionnel ou organisationnel.

> Ne pas démarrer en microservices "par défaut". Démarrer en **modular monolith bien modélisé**, et découper uniquement quand les frontières des contextes commencent à créer des frictions réelles (équipes, scaling, disponibilité).

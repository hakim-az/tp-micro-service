# Phase 1 — Livrables Modélisation DDD

Ce dossier contient **tous les livrables de la Phase 1** du projet ShopFlow : modélisation Domain-Driven Design, sans aucun code d'implémentation.

## Contenu

| Fichier | Description |
|---|---|
| [ddd-modeling.md](./ddd-modeling.md) | **Document principal** (~15 pages) : event storming, bounded contexts, agrégats, invariants, compromis |
| [ubiquitous-language.md](./ubiquitous-language.md) | Glossaire officiel — vocabulaire métier à utiliser dans le code |
| [context-map.mmd](./context-map.mmd) | Context Map (Mermaid) |
| [context-map.puml](./context-map.puml) | Context Map (PlantUML, alternative) |
| [class-diagrams/users.mmd](./class-diagrams/users.mmd) | Classes du contexte Users |
| [class-diagrams/catalog.mmd](./class-diagrams/catalog.mmd) | Classes du contexte Catalog |
| [class-diagrams/ordering.mmd](./class-diagrams/ordering.mmd) | Classes du contexte Ordering |
| [class-diagrams/payments.mmd](./class-diagrams/payments.mmd) | Classes du contexte Payments |
| [class-diagrams/notifications.mmd](./class-diagrams/notifications.mmd) | Classes du contexte Notifications |
| [sequence-place-order.mmd](./sequence-place-order.mmd) | Diagramme de séquence — passage de commande (happy path + échec) |

---

## Rendu des diagrammes

### Option 1 — Visualisation rapide (recommandée pour relecture)

Tous les fichiers `.mmd` (Mermaid) s'affichent automatiquement sur **GitHub**, **GitLab** et dans **VS Code** avec l'extension *Markdown Preview Mermaid Support*.

### Option 2 — Export PNG / PDF pour rendu papier

**Avec mermaid-cli** (Node 18+) :
```bash
npm install -g @mermaid-js/mermaid-cli
mmdc -i context-map.mmd -o context-map.png -w 2000
mmdc -i sequence-place-order.mmd -o sequence-place-order.png -w 2400
for f in class-diagrams/*.mmd; do
  mmdc -i "$f" -o "${f%.mmd}.png" -w 1600
done
```

**Avec PlantUML** (pour `context-map.puml`) :
```bash
# Nécessite Java + plantuml.jar (https://plantuml.com/download)
java -jar plantuml.jar context-map.puml  # génère context-map.png
```

**Sans installation** : copier-coller les fichiers `.mmd` dans https://mermaid.live et exporter en PNG/SVG.

### Option 3 — Génération du PDF final

Pour produire le document PDF des 10–15 pages attendu par l'énoncé :

```bash
# Avec Pandoc (recommandé) :
pandoc ddd-modeling.md -o ShopFlow-DDD-Phase1.pdf \
  --toc --pdf-engine=xelatex \
  -V geometry:margin=2cm -V mainfont="DejaVu Serif"
```

Le PDF inclura automatiquement la table des matières. Les diagrammes doivent être préalablement exportés en PNG puis référencés dans le markdown si souhaité.

---

## Checklist de validation Phase 1

- [x] Event Storming : événements, commandes, acteurs identifiés
- [x] 5 Bounded Contexts délimités et justifiés
- [x] Context Map avec relations Upstream/Downstream et ACL explicite
- [x] 5 diagrammes de classes (un par contexte) — agrégats, VOs, repositories
- [x] Diagramme de séquence du scénario principal (PlaceOrder)
- [x] Glossaire Ubiquitous Language complet
- [x] Invariants d'agrégats documentés
- [x] Compromis d'architecture explicités (cohérence éventuelle, snapshots, etc.)

## Prochaines phases

- **Phase 2** — Implémentation monolithique NestJS sur branche `monolith` (structure DDD strictement calquée sur ce modèle)
- **Phase 3** — Décomposition en microservices sur branche `microservices`
- **Phase 4** — Tests E2E (Jest + supertest) et documentation API (Scalar)

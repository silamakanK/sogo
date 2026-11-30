# Sogo

Application de commande et de gestion de stock pour une boucherie qui vend **au sac** (5, 10 ou 20 kg) à des restaurants et à des particuliers, plus des agneaux et moutons entiers sur commande.

- **Clients** (restaurants, particuliers) : catalogue, panier, livraison ou retrait, suivi de commande en direct, chat avec le boucher.
- **Boucher** (seul, interface très simple) : commandes du jour, stock et arrivages, tournée de livraison, encaissements hebdomadaires des restaurants, catalogue et prix.

> État : **sprint 4**. Espace client (catalogue, panier, commandes et statuts en direct, solde de la semaine, chat) et espace boucher (Aujourd'hui, commandes, stock et arrivages, tournée, argent, produits et prix, clients, messages, alertes en direct).

![Écran de connexion](docs/screenshots/connexion.png)

## Lancer le projet

Prérequis : Docker et Docker Compose. Rien d'autre à installer (ni Ruby, ni Node).

```bash
cp .env.example .env      # puis remplacez JWT_SECRET (openssl rand -hex 64)
docker compose up --build
docker compose exec api bin/rails db:seed   # première fois : comptes et données de démo
```

| Service | URL |
| --- | --- |
| Application React | http://localhost:5173 |
| API Rails | http://localhost:3000 (`/up` pour la santé) |
| PostgreSQL | `localhost:5433` (user `sogo` / mot de passe `sogo`) |

## Comptes de démo

Mot de passe pour tous : `sogo1234` (seeds de développement uniquement).

| Rôle | Nom | Téléphone |
| --- | --- | --- |
| Boucher | Moussa Diallo | 06 00 00 00 00 |
| Restaurant | Le Petit Zinc | 06 11 11 11 11 |
| Restaurant | Chez Fatou | 06 22 22 22 22 |
| Restaurant | La Grillade d'Or | 06 33 33 33 33 |
| Particulier | Awa Traoré | 06 44 44 44 44 |
| Particulier | Karim Benali | 06 55 55 55 55 |

La connexion accepte le téléphone (avec ou sans espaces) ou l'e-mail.

## Architecture

```
            ┌──────────────────────┐
 navigateur │  web  (React + Vite) │  :5173
            └──────────┬───────────┘
                       │ REST JSON /api/v1  (JWT Bearer)
                       │ WebSocket /cable   (Action Cable, sprint 4)
            ┌──────────▼───────────┐        ┌───────────────────┐
            │  api  (Rails 8 API)  │───────►│ sidekiq (jobs,    │
            └───┬──────────────┬───┘ enqueue│ cron hebdo)       │
                │              │            └─────────┬─────────┘
         ┌──────▼─────┐  ┌─────▼─────┐                │
         │ PostgreSQL │  │   Redis   │◄───────────────┘
         └────────────┘  └───────────┘
```

```
sogo/
  api/                 Rails 8.1 (mode API), Ruby 3.3
    app/models/        User, Product, BagFormat, Order, OrderItem, StockMovement,
                       Settlement, Conversation, Message
    app/services/      logique métier (Auth::Login, Auth::Signup, JsonWebToken…)
    app/policies/      Pundit
    app/serializers/   Alba
    spec/              RSpec, FactoryBot, Shoulda Matchers
  web/                 React 19 + TypeScript (Vite), Tailwind 4, TanStack Query,
                       React Router, React Hook Form + Zod
  docker-compose.yml   api, web, db, redis, sidekiq
  .github/workflows/   CI : RuboCop, Brakeman, RSpec, ESLint, tsc, Vitest, build
```

### Choix techniques

- **Auth** : `has_secure_password` + `jwt` (HS256, 30 jours par défaut, `JWT_TTL_HOURS`). Un compte désactivé perd l'accès immédiatement, même avec un jeton valide. L'inscription publique crée toujours un **client**. Le compte boucher vient des seeds.
- **Montants** en centimes (`integer`), formatés en euros côté front (`formatCents`).
- **Intégrité en base** : contraintes `CHECK` (stock ≥ 0, poids ∈ {5, 10, 20}, adresse obligatoire en livraison, enums), index uniques (téléphone, e-mail, format par produit, solde par semaine).
- **`Order.sale_type`** (`stock` / `on_order`) : une commande suit l'un des deux cycles de statuts. Une commande ne mélange donc pas sacs et bêtes entières.
- **Statut `cancelled`** ajouté aux deux cycles, pour l'annulation qui remet les sacs en stock.

## API

| Méthode | Route | Rôle |
| --- | --- | --- |
| POST | `/api/v1/auth/signup`, `/api/v1/auth/login` | Public |
| GET | `/api/v1/auth/me` | Connecté |
| GET | `/api/v1/products` | Connecté (disponibilité, jamais le stock exact) |
| GET, POST | `/api/v1/orders` | Client (ses commandes uniquement) |
| GET | `/api/v1/orders/:id` | Client propriétaire |
| POST | `/api/v1/orders/:id/reorder` | Client propriétaire |
| GET | `/api/v1/butcher/today` | Boucher : à préparer, à livrer, à encaisser, alertes de stock |
| GET | `/api/v1/butcher/orders?view=a_preparer\|pretes\|terminees` | Boucher (client, téléphone, actions possibles) |
| PATCH | `/api/v1/butcher/orders/:id/transition` | Boucher (`event` : validate, refuse, order_from_supplier, receive, mark_ready, deliver, pick_up, cancel) |
| GET | `/api/v1/butcher/products` | Boucher (stock exact, seuils) |
| POST | `/api/v1/butcher/stock_movements` | Boucher : `kind: arrival` + `items`, ou `kind: adjustment` + `bag_format_id` + `counted` |
| GET | `/api/v1/butcher/delivery_route` | Boucher : livraisons du jour numérotées + lien Google Maps |
| GET | `/api/v1/butcher/settlements` · PATCH `/api/v1/butcher/settlements/:id/pay` | Boucher : soldes restaurants, « Encaissé » |
| POST, PATCH | `/api/v1/butcher/products` | Boucher : prix par format, seuil d'alerte, produits sur commande, masquer |
| PATCH | `/api/v1/butcher/bag_formats/:id` | Boucher : prix ou seuil d'un format |
| GET, POST, PATCH | `/api/v1/butcher/customers` | Boucher : recherche, création, désactivation des clients |
| GET | `/api/v1/me/balance` | Restaurant : solde de la semaine et relevé |
| GET, POST | `/api/v1/conversations` | Client : son fil avec le boucher · boucher : tous les fils, ouvrir un fil |
| GET, POST | `/api/v1/conversations/:id/messages` | Participants (la lecture marque les messages comme lus) |
| WS | `/cable?token=<JWT>` → `ButcherChannel` | Boucher : `new_order`, `order_updated`, `stock_alert`, `new_message`, `settlement_reminder` |
| WS | `OrdersChannel` | Client : `order_updated` (statut en direct), `new_message` |
| WS | `ConversationChannel` (`conversation_id`) | Participants : messages du chat en direct |

Un panier qui mélange des sacs et une bête entière crée **deux commandes**, une par cycle de statuts. La réponse contient donc toujours une liste `orders`.

### Cycle d'une commande

- Sacs : `pending` → `validated` (stock décrémenté sous verrou) ou `refused` → `ready` → `delivered` / `picked_up`
- Bêtes entières : `requested` → `ordered_from_supplier` → `received` → `ready` → `delivered` / `picked_up`
- `cancelled` est possible avant la remise. Annuler une commande validée ou prête remet les sacs en stock.
- À la remise, un particulier est marqué payé (espèces). Pour un restaurant, le montant s'ajoute à son solde de la semaine.

La logique est dans `Orders::Create`, `Orders::Transition`, `Orders::Reorder`, `Settlements::AddOrder`, `Stock::AddArrival`, `Stock::Adjust` et `Butcher::Today`.

### Alertes de stock

Quand une validation ou une correction fait passer un format **sous** son seuil, `StockAlertJob` est mis en file Sidekiq après le commit. Le job pousse l'alerte sur `ButcherChannel`, et l'écran du boucher affiche un bandeau rouge et se rafraîchit. L'alerte n'est envoyée qu'au franchissement du seuil, pas à chaque vente suivante. L'écran Aujourd'hui liste en permanence les formats sous le seuil.

### Tâche hebdomadaire

`SettlementReminderJob` tourne le **samedi à 8 h (Europe/Paris)** via sidekiq-cron (`api/config/schedule.yml`). Il rappelle au boucher le total à encaisser auprès des restaurants. Un restaurant livré après « Encaissé » repart sur le solde de la semaine suivante.

## Tests et qualité

```bash
# API
docker compose exec api bundle exec rspec
docker compose exec api bundle exec rubocop
docker compose exec api bundle exec brakeman -q

# Front (dans le conteneur ou en local avec Node 20)
docker compose exec web npm test
docker compose exec web npm run lint
docker compose exec web npm run typecheck
```

## Feuille de route

| Sprint | Objectif | État |
| --- | --- | --- |
| 1 | Socle : Docker, auth JWT, modèles, seeds, CI | fait |
| 2 | Catalogue, panier, commandes, machine à états, Pundit | fait |
| 3 | Espace boucher : Aujourd'hui, transitions, stock, alertes | fait |
| 4 | Tournée, soldes restaurants, chat et statuts en direct, produits et clients | fait |
| 5 | Assistant vocal et WhatsApp (V2) | à venir |
| 6 | Factures PDF, stats, PWA, tests de bout en bout | à venir |

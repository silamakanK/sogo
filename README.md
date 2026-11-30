# Sogo

Application de commande et de gestion de stock pour une boucherie qui vend **au sac** (5, 10 ou 20 kg) à des restaurants et à des particuliers, plus des agneaux et moutons entiers sur commande.

- **Clients** (restaurants, particuliers) : catalogue, panier, livraison ou retrait, suivi de commande en direct, chat avec le boucher.
- **Boucher** (seul, interface très simple) : commandes du jour, stock et arrivages, tournée de livraison, encaissements hebdomadaires des restaurants, catalogue et prix.

> État : **sprint 1 (socle)**. Authentification, modèle de données, seeds et CI. Le catalogue et les commandes arrivent au sprint 2.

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
| 2 | Catalogue, panier, commandes, machine à états, Pundit | à venir |
| 3 | Espace boucher : Aujourd'hui, transitions, stock, alertes | à venir |
| 4 | Tournée, soldes restaurants, chat et statuts en direct | à venir |
| 5 | Assistant vocal et WhatsApp (V2) | à venir |
| 6 | Factures PDF, stats, PWA, tests de bout en bout | à venir |

# Sogo

Application de commande et de gestion de stock pour une boucherie qui vend **au sac** (5, 10 ou 20 kg) à des restaurants et à des particuliers, plus des agneaux et moutons entiers sur commande.

- **Clients** (restaurants, particuliers) : catalogue, panier, livraison ou retrait, suivi de commande en direct, chat avec le boucher.
- **Boucher** (seul, interface très simple) : commandes du jour, stock et arrivages, tournée de livraison, encaissements hebdomadaires des restaurants, catalogue et prix.

> État : **sprint 6 (finitions)**. Factures PDF et relevés hebdomadaires, statistiques du boucher, application installable (PWA), tests de bout en bout, en plus de l'assistant vocal, de WhatsApp et des espaces client et boucher.

| Connexion | Catalogue | Panier | Mes commandes |
| --- | --- | --- | --- |
| <img src="docs/screenshots/connexion.png" width="200" alt="Écran de connexion"> | <img src="docs/screenshots/catalogue.png" width="200" alt="Catalogue avec les formats de sac"> | <img src="docs/screenshots/panier.png" width="200" alt="Panier, livraison ou retrait"> | <img src="docs/screenshots/commandes.png" width="200" alt="Commandes en cours et solde de la semaine"> |

| Boucher : Aujourd'hui | Commandes | Stock | Tournée |
| --- | --- | --- | --- |
| <img src="docs/screenshots/boucher-aujourdhui.png" width="200" alt="Tuiles à préparer, à livrer, à encaisser"> | <img src="docs/screenshots/boucher-commandes.png" width="200" alt="Commandes à préparer avec les actions"> | <img src="docs/screenshots/boucher-stock.png" width="200" alt="Stock par format"> | <img src="docs/screenshots/boucher-tournee.png" width="200" alt="Tournée du jour"> |

| Argent | Statistiques | Ventes et clients |
| --- | --- | --- |
| <img src="docs/screenshots/boucher-argent.png" width="200" alt="Soldes des restaurants"> | <img src="docs/screenshots/boucher-stats.png" width="200" alt="Chiffre d'affaires et indicateurs"> | <img src="docs/screenshots/boucher-stats-graphique.png" width="200" alt="Ventes par jour et part des restaurants"> |

Les captures sont prises automatiquement sur les données de démo : `cd web && npm run screenshots`.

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
| GET | `/api/v1/orders/:id/invoice` | Client propriétaire ou boucher : facture PDF d'une commande livrée ou retirée |
| GET | `/api/v1/settlements/:id/statement` | Restaurant concerné ou boucher : relevé hebdomadaire PDF |
| GET | `/api/v1/butcher/stats?period=week\|month\|year` | Boucher : chiffre d'affaires, commandes, sacs, meilleurs produits et clients |
| POST | `/api/v1/conversations/:id/order_proposals` · `/api/v1/order_proposals/:id/answer` | Boucher : proposer une commande dans le chat · client : `confirm` / `decline`, boucher : `withdraw` |
| PATCH | `/api/v1/me/password` | Connecté : changer son mot de passe (déconnecte les autres appareils) |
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
| POST | `/api/v1/butcher/customers/:id/reset_password` | Boucher : nouveau mot de passe pour un client qui l'a oublié (répondu une seule fois) |
| GET | `/api/v1/shop` | Public : coordonnées de la boutique (pages légales, « Mot de passe oublié ? ») |
| GET | `/api/v1/me/balance` | Restaurant : solde de la semaine et relevé |
| GET, POST | `/api/v1/conversations` | Client : son fil avec le boucher · boucher : tous les fils, ouvrir un fil |
| GET, POST | `/api/v1/conversations/:id/messages` | Participants (la lecture marque les messages comme lus) |
| POST | `/api/v1/butcher/voice_commands` · `/:id/confirm` · `/:id/cancel` | Boucher : assistant vocal |
| PATCH | `/api/v1/me` | Connecté : nom, téléphone, e-mail, adresse, `whatsapp_opt_in` |
| POST | `/api/v1/auth/google` · `/api/v1/auth/google/signup` | Public : connexion Google, puis fin d'inscription (téléphone, type de compte) |
| GET, POST | `/webhooks/whatsapp` | Meta (vérification + messages entrants signés) |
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

### Assistant vocal « Parler à Sogo »

`POST /api/v1/butcher/voice_commands` (fichier `audio` ou champ `text`) puis `POST .../:id/confirm` ou `.../:id/cancel`.

1. **Écoute et interprétation en un seul appel** : Google Gemini (`GEMINI_API_KEY`, modèle `gemini-3.5-flash-lite` par défaut, modifiable avec `GEMINI_MODEL` ; si Google retire ou sature ce modèle, Sogo essaie automatiquement `gemini-flash-lite-latest` puis `gemini-flash-latest`) reçoit l'enregistrement, ou la phrase tapée, avec l'état de la boutique (catalogue, commandes en cours, soldes). Il renvoie ce qu'il a entendu et **une liste d'actions** en JSON (une par demande de la phrase, 10 au plus : « j'ai reçu 5 sacs de côtes de 10 kg et 3 sacs de haché de 5 kg »), contrainte par un schéma : `add_stock`, `set_stock`, `update_price`, `order_transition`, `pay_settlement` ou `unknown`. La clé est gratuite sur [Google AI Studio](https://aistudio.google.com/apikey), dans la limite de l'offre gratuite. Quand le quota est atteint, Sogo répond « occupé, réessayez ».
2. **Sans micro** : le boucher peut écrire sa demande.
3. **Validation** : `Voice::Plan` et `Voice::Action` vérifient chaque demande en base (deux arrivages du même format sont additionnés, deux demandes contradictoires sur le même produit sont refusées, une partie ambiguë fait poser une question), puis rédige la phrase de confirmation (« Ajouter 10 sacs de Côtes d'agneau 10 kg au stock (3 → 13) »).
4. **Confirmation** : rien n'est exécuté avant que le boucher touche « Confirmer » (« Tout confirmer » pour plusieurs demandes). Les arrivages d'une même phrase forment un seul mouvement de stock, tout ou rien ; si une autre demande échoue ensuite, Sogo dit ce qui a été fait et ce qui ne l'a pas été. Les vérifications sont refaites à ce moment-là, puis l'action passe par les services habituels (stock, prix, transitions, encaissement). Chaque demande est tracée dans `voice_commands`.

### WhatsApp (Cloud API de Meta)

- **Opt-in obligatoire** : case à l'inscription, interrupteur dans « Mon compte » (client et boucher). Tant que les clés ne sont pas configurées, l'interrupteur est grisé avec « Pas encore activé » (route `GET /api/v1/features`).
- **Client** : un message quand sa commande est validée, refusée, commandée au fournisseur, prête ou annulée.
- **Boucher** : nouvelles commandes et alertes de stock.
- **Webhook** `GET/POST /webhooks/whatsapp` (signature `X-Hub-Signature-256` vérifiée) : un message WhatsApp d'un client connu arrive dans son fil de discussion Sogo.
- Les envois passent par `WhatsappNotificationJob` (Sidekiq, 5 tentatives).

Modèles à faire approuver dans Meta Business Manager (langue `fr`, catégorie « Utilitaire ») :

| Nom | Texte |
| --- | --- |
| `sogo_statut_commande` | Bonjour {{1}}, votre commande n° {{2}} est {{3}}. |
| `sogo_nouvelle_commande` | Nouvelle commande n° {{1}} de {{2}} ({{3}}). |
| `sogo_alerte_stock` | Alerte stock : {{1}}. |

Sans clés (`.env`), l'application fonctionne normalement : le bouton vocal indique qu'il n'est pas configuré et aucun message WhatsApp ne part.

### Tâche hebdomadaire

`SettlementReminderJob` tourne le **samedi à 8 h (Europe/Paris)** via sidekiq-cron (`api/config/schedule.yml`). Il rappelle au boucher le total à encaisser auprès des restaurants. Un restaurant livré après « Encaissé » repart sur le solde de la semaine suivante.

### Factures et relevés

- **Facture** : chaque commande livrée ou retirée reçoit un **numéro continu par année** (`2026-000042`), attribué dans la même transaction que la remise (compteur `invoice_sequences` verrouillé, sans trou ni doublon). Le client la télécharge dans « Mes commandes », le boucher dans « Commandes → Terminées ».
- **Relevé hebdomadaire** : la liste des commandes d'un restaurant sur une semaine, avec les numéros de facture et le total. Le restaurant le télécharge depuis son solde, le boucher depuis « Argent ».
- Générés par Prawn (`Invoices::OrderPdf`, `Invoices::StatementPdf`). Les prix sont TTC, avec le détail HT et TVA (5,5 % par défaut sur la viande). Les mentions obligatoires entre professionnels (escompte, pénalités de retard, indemnité de 40 €) sont ajoutées pour les restaurants.
- Coordonnées de la boutique à renseigner pour des factures conformes :

| Variable | Exemple |
| --- | --- |
| `SHOP_NAME` | `Boucherie Diallo` |
| `SHOP_ADDRESS` | `12 rue de Belleville, 75020 Paris` |
| `SHOP_PHONE` | `01 23 45 67 89` |
| `SHOP_SIRET` | `123 456 789 00012` (obligatoire sur une facture) |
| `SHOP_VAT_NUMBER` | Numéro de TVA intracommunautaire, si la boutique en a un |
| `VAT_RATE` | `5.5` par défaut. `0` pour une micro-entreprise en franchise de TVA : la facture porte alors « TVA non applicable, article 293 B du CGI ». |

### Statistiques

« Argent → Statistiques » : chiffre d'affaires de la semaine, du mois ou de l'année comparé à la période précédente, nombre de commandes, panier moyen, sacs vendus, bêtes entières, ventes par jour (ou par mois), part des restaurants et des particuliers, meilleurs produits et meilleurs clients. Seules les commandes livrées ou retirées comptent. Logique dans `Butcher::Stats`.

### Connexion avec Google

Bouton « Continuer avec Google » sur les pages de connexion et d'inscription (Google Identity Services). L'API vérifie le jeton Google (signature, émetteur, application, expiration, e-mail vérifié) :

- **compte connu**, ou même adresse e-mail qu'un compte existant : connexion directe, le compte Google est relié ;
- **nouvelle personne** : une page « Encore une étape » demande le téléphone et le type de compte (restaurant ou particulier), que Google ne fournit pas.

Pour l'activer :

1. Dans [Google Cloud Console](https://console.cloud.google.com/apis/credentials), créer un **ID client OAuth** de type « Application Web ».
2. **Origines JavaScript autorisées** : `http://localhost:5173` et l'adresse Vercel (`https://sogo-gules.vercel.app`). Aucune URI de redirection n'est nécessaire.
3. Mettre l'ID client dans `GOOGLE_CLIENT_ID` (API, sur Render) **et** `VITE_GOOGLE_CLIENT_ID` (front, sur Vercel, puis redéployer). Sans ces variables, le bouton n'apparaît pas.

### Messages

- **Clavier sur téléphone** : l'écran de discussion se cale sur la partie visible au-dessus du clavier (`visualViewport`, `interactive-widget=resizes-content`). L'en-tête, les derniers messages et la zone de saisie restent visibles ensemble, et le fil descend tout seul au dernier message.
- **Messages vocaux** : quand le champ est vide, le bouton micro remplace « Envoyer ». On touche pour enregistrer (3 minutes au plus), puis la corbeille pour annuler ou la flèche pour envoyer. L'audio est stocké en base dans `voice_clips` (le disque de Render est effacé à chaque déploiement) et chargé seulement quand on appuie sur lecture (`GET /api/v1/conversations/:id/messages/:id/audio`, réservé aux deux participants).

### Commande créée par le boucher (dans le chat)

Pendant une discussion, le boucher touche le bouton commande à gauche du champ de saisie, choisit les sacs ou les bêtes, livraison ou retrait et le créneau, puis envoie. Une carte « Commande créée par le boucher » apparaît en direct chez le client, qui touche **Confirmer** (ou Refuser). La vraie commande est alors créée par `Orders::Create`, aux prix du jour et avec les mêmes vérifications qu'une commande passée depuis le catalogue ; la carte affiche « Confirmée · commande n° … » des deux côtés. Tant que le client n'a pas répondu, le boucher peut retirer sa proposition (`OrderProposals::Create`, `OrderProposals::Answer`).

### Compte du boucher

« Mon compte » (menu, ou initiales en haut à droite) : ses informations (nom, téléphone de connexion, e-mail), **Ma boutique** (nom, adresse, téléphone, SIRET, n° de TVA, TVA 5,5 % ou franchise) imprimée sur les factures et les relevés, WhatsApp, installation de l'application, mot de passe et déconnexion. Les champs de la boutique laissés vides reprennent les variables `SHOP_*`.

### Navigation

- **Barre du haut** aux couleurs du logo : menu, messages avec le nombre de non lus, initiales du compte.
- **Menu latéral** : toutes les pages (boucher : Aujourd'hui, Commandes, Stock, Arrivage, Tournée, Argent, Statistiques, Produits, Clients, Messages), le compte et « Se déconnecter » (une touche).
- **Barre du bas** : une icône par onglet, la page en cours sur fond rosé.
- **Tablette et PC** : les listes passent en grille (2 ou 3 colonnes), les fenêtres s'ouvrent au centre de l'écran ; à partir de 1024 px, le menu reste ouvert à gauche et la barre du bas disparaît.

### Mot de passe oublié

Il n'y a pas d'envoi d'e-mail ni de SMS. Sur la page de connexion, « Mot de passe oublié ? » affiche le numéro de la boutique. Le boucher ouvre la fiche du client (Clients), touche **Mot de passe oublié** puis confirme : un mot de passe de 8 caractères faciles à lire s'affiche une seule fois, avec **Envoyer par SMS** (depuis le téléphone du boucher) et **Copier**. Les autres appareils du client sont déconnectés ; il peut ensuite le changer dans « Mon compte ».

### Pages légales

`/mentions-legales`, `/confidentialite` et `/conditions-de-vente`, accessibles sans connexion, liées en bas des pages de connexion et de « Mon compte » ; l'inscription rappelle qu'on accepte les conditions de vente et la politique de confidentialité. Elles reprennent les coordonnées de « Ma boutique » (nom, adresse, téléphone, SIRET). Ce sont des modèles : à relire avec le boucher (ou son comptable), et à compléter avec le **médiateur de la consommation** auquel il adhère.

### Limites de requêtes

Comptées par personne connectée (par adresse IP avant connexion), dans Redis en production. Au-delà, l'API répond 429 avec un message en français.

| Action | Limite |
| --- | --- |
| Connexion (téléphone ou Google) | 20 / 5 min |
| Création de compte | 5 / heure |
| Changement de mot de passe | 10 / 15 min |
| Nouveau mot de passe donné par le boucher | 20 / 15 min |
| Messages du chat | 30 / min |
| Commandes (et « Recommander ») | 20 / 10 min |
| Assistant vocal (appels Gemini) | 10 / min et 300 / jour |

### Suivi des erreurs (Sentry)

Désactivé tant que les clés ne sont pas mises. Pour l'activer :

1. Créer un compte gratuit sur [sentry.io](https://sentry.io), puis deux projets : **Rails** (API) et **React** (front).
2. Render : `SENTRY_DSN` = la DSN du projet Rails. Vercel : `VITE_SENTRY_DSN` = la DSN du projet React, puis redéployer le front.

Sentry reçoit l'erreur, la page ou la route et l'identifiant de l'utilisateur, **jamais** son nom, son téléphone, son adresse ni le contenu des formulaires. Côté front, en cas de plantage, un écran « Oups, un souci est survenu » propose de recharger au lieu d'une page blanche.

### Application installable (PWA)

Sogo s'installe sur l'écran d'accueil du téléphone (`vite-plugin-pwa`) :

- **Android, Chrome, Edge** : bouton « Installer l'application sur ce téléphone » dans « Mon compte » et en bas de l'écran Aujourd'hui du boucher.
- **iPhone** : Safari n'a pas de bouton d'installation, l'application affiche la marche à suivre (Partager, puis « Sur l'écran d'accueil »).
- Le service worker garde en cache l'application (écrans, images, polices), **jamais les données** de l'API. Quand une nouvelle version est en ligne, un bandeau propose « Mettre à jour » au lieu de recharger la page en pleine commande.

## Mise en ligne (Vercel + Render + Neon)

| Élément | Hébergeur | Fichier |
|---|---|---|
| Application React | Vercel | `web/vercel.json` |
| API Rails, temps réel et Sidekiq | Render (Web Service Docker) | `render.yaml`, `api/Dockerfile.production`, `api/bin/start` |
| Redis | Render Key Value | `render.yaml` |
| PostgreSQL | Neon | — |

Tout fonctionne avec les offres gratuites, avec deux limites :
- **Sidekiq tourne dans le processus de l'API** (`SIDEKIQ_EMBEDDED=true`), car un service séparé est payant chez Render.
- **L'API gratuite s'endort après environ 15 minutes sans visite.** La première requête met alors à peu près une minute, et le rappel du samedi ne part pas si l'API dort. Pour une vraie utilisation, passe le service en offre payante : il suffit de changer `plan: free`, aucune modification de code n'est nécessaire.

### 1. Pousser le code sur GitHub

Render et Vercel déploient depuis la branche `main`.

### 2. Créer la base PostgreSQL sur Neon

1. Sur https://neon.tech, crée un projet dans la région **Europe (Frankfurt)**.
2. Copie la chaîne de connexion. Elle ressemble à `postgresql://user:motdepasse@ep-xxx.eu-central-1.aws.neon.tech/neondb?sslmode=require`.

### 3. Créer l'API sur Render

1. Sur https://render.com, ouvre **New → Blueprint** et choisis le dépôt. Render lit `render.yaml` et crée `sogo-api` et `sogo-redis`.
2. Render demande les valeurs marquées `sync: false` :

| Variable | Valeur |
|---|---|
| `DATABASE_URL` | La chaîne de connexion Neon |
| `CORS_ORIGINS` | L'adresse Vercel, par exemple `https://sogo.vercel.app`. Tu peux la remplir après l'étape 4. |
| `BUTCHER_NAME`, `BUTCHER_PHONE`, `BUTCHER_PASSWORD` | Le compte du boucher, créé au premier démarrage s'il n'existe pas encore. Choisis un vrai mot de passe. |
| `SHOP_NAME`, `SHOP_ADDRESS`, `SHOP_PHONE`, `SHOP_SIRET` | Les coordonnées imprimées sur les factures (voir « Factures et relevés ») |
| `GOOGLE_CLIENT_ID` | Facultatif : connexion avec Google (voir plus haut) |
| `GEMINI_API_KEY` | Facultatif : l'assistant vocal |
| `WHATSAPP_*` | Facultatif : les notifications WhatsApp |

`SECRET_KEY_BASE` et `JWT_SECRET` sont générés par Render. À chaque démarrage, `bin/start` applique les migrations (`db:prepare`), crée le compte boucher si besoin, puis lance Puma. Les données de démo ne sont **jamais** chargées en production.

3. Note l'adresse de l'API, par exemple `https://sogo-api.onrender.com`, et vérifie que `https://sogo-api.onrender.com/up` affiche une page verte.

### 4. Créer le front sur Vercel

1. Sur https://vercel.com, ouvre **Add New → Project** et importe le dépôt.
2. Dans **Root Directory**, choisis `web`. Le framework Vite est détecté.
3. Dans **Environment Variables**, mets `VITE_API_URL` = l'adresse de l'API Render, sans `/` final. Facultatif : `VITE_GOOGLE_CLIENT_ID` pour la connexion Google.
4. Clique sur **Deploy**. Si l'adresse Vercel n'est pas celle mise dans `CORS_ORIGINS`, corrige-la sur Render. Le service redémarre tout seul.

`VITE_API_URL` est intégrée au moment du build. Si elle change, redéploie le front.

### 5. Après la mise en ligne

- Connecte-toi avec le compte boucher, puis crée les produits, les formats et les clients depuis l'application.
- WhatsApp : dans Meta, l'URL du webhook est `https://sogo-api.onrender.com/webhooks/whatsapp`, et le jeton de vérification est la valeur de `WHATSAPP_VERIFY_TOKEN`.
- Les déploiements suivants sont automatiques à chaque push sur `main`. Render ne reconstruit l'API que si `api/` a changé.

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

### Tests de bout en bout (Playwright)

```bash
cd web
npm run e2e          # parcours complets dans un vrai navigateur
npm run screenshots  # met à jour les captures du README (docs/screenshots)
```

Ils tournent sur une **pile séparée** : une API sur le port 3100 (service `api-e2e`, profil Docker Compose `e2e`) avec sa propre base `sogo_e2e`, remise aux données de démo avant chaque lancement (`sogo:e2e_reset`, qui refuse toute autre base), et le front sur le port 5174. Tes données de développement ne sont jamais touchées. En local, Playwright utilise le Chrome installé. Pour arrêter la pile de test : `docker compose stop api-e2e`.

Scénarios couverts : un particulier commande, le boucher valide et le client voit le statut changer en direct, puis la commande est retirée et la facture téléchargée ; le boucher refuse une commande en deux touches ; un restaurant télécharge son relevé et le boucher consulte ses statistiques.

## Feuille de route

| Sprint | Objectif | État |
| --- | --- | --- |
| 1 | Socle : Docker, auth JWT, modèles, seeds, CI | fait |
| 2 | Catalogue, panier, commandes, machine à états, Pundit | fait |
| 3 | Espace boucher : Aujourd'hui, transitions, stock, alertes | fait |
| 4 | Tournée, soldes restaurants, chat et statuts en direct, produits et clients | fait |
| 5 | Assistant vocal et WhatsApp (V2) | fait (clés à configurer) |
| 6 | Factures PDF, stats, PWA, tests de bout en bout | fait |

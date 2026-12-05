# Hypothèses d'API pour le backend Django

Document destiné à Destin. **Tout ce qui suit est une proposition** : aucun endpoint n'existe encore. Les applications fonctionnent sur des données simulées qui respectent ces contrats. Si l'API retenue diffère, seul l'adaptateur `data/api` de chaque application sera ajusté.

Référence des types : `apps/mobile/domain/types`. Référence des contrats : `apps/mobile/data/contracts/index.ts`. L'application web suivra les mêmes contrats.

## Conventions

| Sujet | Proposition |
| --- | --- |
| Base | `/api/v1/`, REST, JSON en snake_case |
| Authentification | OTP SMS (clients, partenaires), e-mail et mot de passe (administration), JWT accès et rafraîchissement |
| Pagination | `{ count, next, previous, results }`, paramètres `page`, `page_size` |
| Erreurs | `{ code, message, field_errors }`. Codes : `validation_error`, `unauthorized`, `forbidden`, `not_found`, `conflict`, `rate_limited` |
| Idempotence | En-tête `Idempotency-Key` sur les créations et changements de statut |
| Montants | Entiers en francs congolais, objet `{ amount, currency: "CDF" }` |
| Dates | ISO 8601 en UTC |
| Fichiers | `multipart/form-data` |
| Temps réel | WebSocket (Django Channels) pour positions, demandes, statuts, messages |

## Opérations attendues par contrat

### AuthService

| Méthode | Proposition |
| --- | --- |
| `requestOtp(phone)` | `POST /auth/otp/request` |
| `verifyOtp(phone, code)` | `POST /auth/otp/verify` retourne `{ user, access, refresh }` |
| `adminLogin(email, password)` | `POST /auth/admin/login` |
| `getSession()` | `GET /me` |
| `logout()` | `POST /auth/logout` |

### CatalogService

| Méthode | Proposition |
| --- | --- |
| `listStorefronts(query)` | `GET /storefronts?city=&district=&sector=&search=&page=` |
| `getStorefront(slug)` | `GET /storefronts/{slug}` |
| `listProducts(query)` | `GET /products?partner=&city=&sector=&status=&search=&ordering=` |
| `getProduct(id)` | `GET /products/{id}` |
| `createProduct(partnerId, draft)` | `POST /partners/me/products` |
| `updateProduct(id, patch)` | `PATCH /partners/me/products/{id}` |
| `withdrawProduct(id)` | `POST /partners/me/products/{id}/withdraw` (bouton Retirer) |
| `publishProduct(id)` | `POST /partners/me/products/{id}/publish` |
| `setStock(id, stock)` | `PATCH /partners/me/products/{id}` avec `stock` |

### OrdersService

Une commande (`Order`) regroupe une part par commerce (`PartnerOrder`) et au plus une livraison (`Delivery`) à plusieurs arrêts.

| Méthode | Proposition |
| --- | --- |
| `estimate(lines)` | `POST /orders/estimate` : frais calculés par le serveur |
| `create(input)` | `POST /orders` (Idempotency-Key) |
| `createParcel(input)` | `POST /parcels` (Idempotency-Key) |
| `listMine(query)` | `GET /orders?status=active|past` |
| `get(id)` | `GET /orders/{id}` : le PIN n'est renvoyé qu'au client |
| `cancel(id)` | `POST /orders/{id}/cancel` |
| `listForPartner(partnerId, query)` | `GET /partners/me/orders?status=` |
| `acceptPartnerOrder(id, { readyInMinutes })` | `POST /partner-orders/{id}/accept` |
| `rejectPartnerOrder(id, reason)` | `POST /partner-orders/{id}/reject` |
| `startPreparation(id)` | `POST /partner-orders/{id}/start` |
| `markReady(id)` | `POST /partner-orders/{id}/ready` |
| `listAvailableDeliveries(cityId)` | `GET /deliveries/available?city=` |
| `listCourierDeliveries(courierId)` | `GET /partners/me/deliveries` |
| `acceptDelivery(id, courierId)` | `POST /deliveries/{id}/accept` |
| `confirmPickup(id)` | `POST /deliveries/{id}/pickup` |
| `completeDelivery(id, { pin, proofPhotoUrl })` | `POST /deliveries/{id}/complete` (multipart pour la photo) |

Statuts et transitions : `apps/mobile/domain/status/index.ts`.

### PaymentsService

| Méthode | Proposition |
| --- | --- |
| `payOrder(orderId, { phoneNumber })` | `POST /payments` (Idempotency-Key). La confirmation de l'opérateur arrive par webhook côté serveur. Le frontend interroge `GET /payments/{id}` ou reçoit un événement temps réel. |
| `get(id)` | `GET /payments/{id}` |
| `listMine()` | `GET /payments` |

### PartnersService et NotificationsService

| Méthode | Proposition |
| --- | --- |
| `get(id)` | `GET /partners/{id}` |
| `list(query)` | `GET /admin/partners?status=&city=&search=` |
| `setAvailability(id, value)` | `POST /partners/me/availability` |
| `setPaused(id, value)` | `POST /partners/me/pause` |
| `listMine()` | `GET /notifications` |
| `markRead(id)`, `markAllRead()` | `POST /notifications/{id}/read`, `POST /notifications/read-all` |

### PartnerSpaceService (conditions)

| Méthode | Proposition |
| --- | --- |
| `acceptTerms(channel)` | `POST /partners/me/terms-acceptances` avec `{ channel }` (`mobile` ou `web`). Le serveur enregistre l'acceptation des versions en vigueur (conditions communes et conditions de chaque activité du partenaire) avec la date et le canal. |
| Version due ou non | Calculée côté frontend par `termsNeedAcceptance(acceptances, versions)`. Le serveur pourra exposer un champ `terms_acceptance_required` sur `GET /partners/me`. |

## Domaines à spécifier ensemble (Epic 1 et suivants)

- Inscription partenaire : création du dossier, activités, justificatifs KYC, récapitulatif financier, acceptation des conditions (version et date), soumission, décision de l'administration.
- Transport : estimation, demande, attribution, positions, fin de course.
- Prestations : créneaux, réservations, devis.
- Avis, messagerie, réclamations, statistiques, journal d'audit.

## Règles qui doivent rester côté serveur

Calcul des frais, tarifs et commissions. Génération et vérification du PIN. Transitions de statut. Contrôle des permissions. Confirmation des paiements. Le frontend n'en fait qu'une simulation en mode démonstration.

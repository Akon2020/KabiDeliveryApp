# Décisions et points ouverts

Registre des décisions produit et techniques. Une décision validée ne change qu'avec l'accord du porteur du projet.

## Décisions validées

| Date | Sujet | Décision |
| --- | --- | --- |
| 2026-12-04 | Backend | Django, développé par Destin. Aucun code backend dans ce dépôt. |
| 2026-12-04 | Données | Données fictives dans les deux applications pour la phase actuelle. |
| 2026-12-04 | Branches | `develop` pour le développement courant, `main` pour les versions stables. |
| 2026-12-04 | Dépôt | Un seul dépôt contenant les deux applications. |
| 2026-12-05 | Indépendance | Aucun paquet partagé. Le mobile et le web sont codés de manière indépendante, chacun avec son domaine, sa couche de données et ses dépendances. Les types, statuts, libellés, validations et règles simulées restent identiques entre les deux, et toute modification est reportée dans l'autre application dans le même lot de travail. |
| 2026-12-04 | Version mobile | L'archive reçue est la dernière version. Les fonctionnalités de la roadmap absentes ou inachevées sont à développer. |
| 2026-12-04 | Partenaires | Toutes les catégories. Coursiers indépendants et agents. Motos et tricycles sous les conditions des taxis. |
| 2026-12-04 | Panier | Panier multi-vendeurs dans la phase actuelle. |
| 2026-12-04 | Web | Le client peut commander sur le site web. |
| 2026-12-04 | Pharmacies | Visibles, mention "Bientôt disponible", inscription possible, commande désactivée. |
| 2026-12-04 | Administration | Rôles : Super admin, Opérations, Conformité KYC, Finance, Support. |
| 2026-12-04 | Démonstration | Pas de serveur de démonstration partagé. Rien côté backend sans demande de Destin. |
| 2026-12-04 | Identité | Couleurs et icônes tirées des deux logos officiels. |
| 2026-12-04 | Conditions | Le "Code d'utilisation" est le document des Conditions de partenariat. Champs vides affichés "À compléter". |
| 2026-12-04 | Epic 1 | Les règles serveur (profils, authentification, KYC) viennent de Destin. |
| 2026-12-05 | Acceptation | Un partenaire accepte ou refuse sa part de commande en entier. Pas d'acceptation article par article. |
| 2026-12-05 | Transport web | Les courses (moto, taxi, tricycle, bus) se commandent aussi sur le site web. |
| 2026-12-05 | Langues | Français seul au lancement. Anglais, lingala et kiswahili affichés "Bientôt disponible". |
| 2026-12-05 | Thème | Thème clair, sombre ou système, sur mobile et sur le web. |
| 2026-12-05 | Police | Poppins. |
| 2026-12-05 | Historique et exports | Journal d'activité daté à la seconde (heure de Kinshasa), export PDF de l'activité, reçu et facture exportables en PDF pour chaque opération, relevés mensuels PDF pour les partenaires. |

## Points ouverts

| Sujet | Proposition appliquée par défaut | Qui tranche |
| --- | --- | --- |
| Refus d'un des commerces d'un panier multi-vendeurs | Part du commerce retirée, montant recalculé, remboursement de la différence, ou de tout si tous refusent | Porteur du projet |
| Collecte multi-vendeurs | Un coursier, une livraison à plusieurs arrêts | Porteur du projet |
| Frais de livraison réels | Valeurs de démonstration (2 000 FC, 1 500 FC au-delà de 15 000 FC, 1 000 FC par arrêt supplémentaire) | Porteur du projet, puis Destin |
| Champs vides des Conditions (délais, préavis, contacts, exploitant) | Affichés "À compléter" | Conseiller juridique |
| Génération des PDF (reçus, factures, relevés, exports) | Générés sur l'appareil à partir des données simulées, en attendant un service serveur | Destin |
| Mentions légales des reçus et factures (RCCM, siège, taxes) | Affichées "À compléter" | Porteur du projet |
| Sessions, OTP, vérification KYC côté serveur | Contrats proposés dans `api-hypotheses.md` | Destin |
| Ré-acceptation des conditions (B.6) | Bandeau dans l'espace partenaire. Une acceptation est due si aucune n'existe ou si une version publiée est plus récente que la dernière acceptation (`termsNeedAcceptance`, identique dans les deux applications) | Porteur du projet |
| Organisation du site web | Une application Next.js : site public, espace client (`/compte`), espace Partenaire (`/partenaire`), administration (`/admin`), une garde par espace. Clients et partenaires par téléphone et OTP, équipe par e-mail et mot de passe | Porteur du projet |
| Panier du site web | Conservé dans le navigateur (`localStorage`, clé `kabi_cart_v1`, comme sur le mobile), envoyé seulement à la commande | Porteur du projet, puis Destin |

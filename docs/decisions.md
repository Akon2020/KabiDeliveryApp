# Décisions et points ouverts

Registre des décisions produit et techniques. Une décision validée ne change qu'avec l'accord du porteur du projet.

## Décisions validées

| Date | Sujet | Décision |
| --- | --- | --- |
| 2026-12-04 | Backend | Django, développé par Destin. Aucun code backend dans ce dépôt. |
| 2026-12-04 | Données | Données fictives dans les deux applications pour la phase actuelle. |
| 2026-12-04 | Branches | `develop` pour le développement courant, `main` pour les versions stables. |
| 2026-12-04 | Dépôt | Un seul dépôt contenant les deux applications. |
| 2026-12-05 | Indépendance | Aucun paquet partagé. Le mobile et le web sont codés de manière indépendante, chacun avec son domaine, sa couche de données et ses dépendances. La cohérence entre les deux suit la référence de `CLAUDE.md` (section D.5). |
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

## Points ouverts

| Sujet | Proposition appliquée par défaut | Qui tranche |
| --- | --- | --- |
| Refus partiel d'un panier multi-vendeurs | Articles du commerce retirés, montant recalculé, remboursement si tout est refusé | Porteur du projet |
| Collecte multi-vendeurs | Un coursier, une livraison à plusieurs arrêts | Porteur du projet |
| Frais de livraison réels | Valeurs de démonstration (2 000 FC, 1 500 FC au-delà de 15 000 FC, 1 000 FC par arrêt supplémentaire) | Porteur du projet, puis Destin |
| Commande de transport sur le web | Mobile uniquement | Porteur du projet |
| Langue anglaise dans l'application mobile | Français seul | Porteur du projet |
| Champs vides des Conditions (délais, préavis, contacts, exploitant) | Affichés "À compléter" | Conseiller juridique |
| Sessions, OTP, vérification KYC côté serveur | Contrats proposés dans `api-hypotheses.md` | Destin |
| Police de caractères | Poppins | Porteur du projet |

# Inventaire des écrans

Maquettes de référence : canevas Design "Kabi Delivery, interfaces web et mobile" (lien transmis par le porteur du projet).
Chaque écran du code doit correspondre à une maquette de cette liste. Les données affichées sont fictives.

## Application mobile

### Écrans principaux

- `Main` : Accueil client
- `Commerce` : Fiche commerce
- `Panier` : Panier multi-vendeurs
- `Suivi` : Suivi de livraison
- `Course` : Demander une course
- `Partenaire-mobile` : Partenaire : demandes

### Démarrage, connexion et sécurité

- `Splash` : Écran de démarrage
- `Onboarding` : Présentation
- `Profil-choix` : Choix du profil
- `Login` : Connexion
- `Otp` : Code de vérification
- `Inscription` : Création du compte
- `Permissions` : Autorisations
- `Deverrouillage` : Déverrouillage biométrique

### Achats, paiement et historique

- `Recherche` : Recherche
- `Produit` : Fiche produit
- `Paiement-attente` : Paiement en attente
- `Paiement-echec` : Paiement refusé
- `Confirmation` : Commande confirmée
- `Historique` : Historique
- `Detail-commande` : Détail et reçu
- `Avis` : Noter la commande

### Colis, trajets, services et messages

- `Colis` : Envoyer un colis
- `Course-recherche` : Recherche de conducteur
- `Course-suivi` : Course en cours
- `Course-fin` : Fin de course et note
- `Prestataire` : Réserver un prestataire
- `Chat` : Messagerie
- `Notifications` : Notifications

### Compte et paramètres

- `Compte` : Mon compte
- `Profil-edition` : Informations personnelles
- `Paiements` : Moyens de paiement
- `Adresses` : Adresses de livraison
- `Adresse-ajout` : Nouvelle adresse
- `Securite` : Sécurité et biométrie
- `Notifications-reglages` : Réglages des notifications
- `Apparence` : Thème, langue, texte
- `Aide` : Aide et support

### Partenaire : inscription et activité

- `Partenaire-activite` : Inscription 1/4 : activité
- `Partenaire-identite` : Inscription 2/4 : informations
- `Partenaire-kyc` : Inscription 3/4 : justificatifs
- `Partenaire-conditions` : Inscription 4/4 : conditions
- `Partenaire-dossier` : Suivi du dossier
- `Partenaire-catalogue` : Catalogue et stock
- `Partenaire-gains` : Gains et relevés

### Coursier et conducteur

- `Coursier-missions` : Missions disponibles
- `Coursier-mission` : Mission multi-arrêts
- `Coursier-validation` : Remise et code
- `Conducteur-demande` : Nouvelle course
- `Conducteur-course` : Course conducteur

### États vides et erreurs

- `Panier-vide` : Panier vide
- `Hors-connexion` : Hors connexion
- `Commande-refusee` : Commande refusée

### Activité, reçus, factures et exports PDF

- `Activite` : Mon activité datée
- `Export` : Exporter en PDF
- `Export-pret` : Export prêt
- `Recu` : Reçu de paiement
- `Facture` : Facture
- `Releve-partenaire` : Relevé partenaire

### Thème sombre

- `Main-sombre` : Accueil, sombre
- `Historique-sombre` : Historique, sombre
- `Suivi-sombre` : Suivi, sombre
- `Compte-sombre` : Compte, sombre
- `Detail-commande-sombre` : Détail, sombre
- `Activite-sombre` : Activité, sombre
- `Apparence-sombre` : Apparence, sombre

## Web : site et espace client

### Site public

- `Web-Accueil` : Accueil
- `Web-Marche` : Commerces
- `Web-Vitrine` : Vitrine
- `Web-Produit` : Produit
- `Web-Panier` : Panier et paiement
- `Web-Paiement` : Paiement en attente
- `Web-Confirmation` : Confirmation
- `Web-Course` : Demander une course
- `Web-Colis` : Envoyer un colis
- `Web-Services` : Prestataires
- `Web-Reservation` : Réservation
- `Web-Devenir-partenaire` : Devenir partenaire
- `Web-Aide` : Aide
- `Web-Conditions` : Conditions
- `Web-Connexion` : Connexion
- `Web-Otp` : Code de vérification
- `Web-Inscription` : Inscription
- `Web-Erreur` : Page introuvable

### Espace client

- `Web-Client-accueil` : Tableau de bord
- `Web-Commandes` : Commandes et trajets
- `Web-Suivi` : Suivi en direct
- `Web-Commande-detail` : Détail de commande
- `Web-Activite` : Activité et exports PDF
- `Web-Recu` : Reçu et facture
- `Web-Messages` : Messages
- `Web-Notifications` : Notifications
- `Web-Adresses` : Adresses
- `Web-Paiements` : Moyens de paiement
- `Web-Profil` : Profil et sécurité
- `Web-Preferences` : Préférences

## Web : espace partenaire

### Inscription partenaire

- `Web-Partenaire-inscription` : Étape 1 : activité
- `Web-Partenaire-documents` : Étape 3 : justificatifs
- `Web-Partenaire-conditions` : Étape 4 : conditions
- `Web-Partenaire-dossier` : Suivi du dossier

### Espace partenaire

- `Web-Partenaire` : Tableau de bord
- `Web-P-commandes` : Commandes
- `Web-P-commande` : Détail de commande
- `Web-P-catalogue` : Catalogue et stock
- `Web-P-produit` : Fiche produit
- `Web-P-vitrine` : Vitrine en ligne
- `Web-P-promotions` : Promotions
- `Web-P-reservations` : Réservations
- `Web-P-vehicules` : Véhicules et conducteurs
- `Web-P-gains` : Paiements et relevés
- `Web-P-releve` : Relevé PDF
- `Web-P-avis` : Avis clients
- `Web-P-documents` : Documents et conditions
- `Web-P-parametres` : Paramètres

## Web : back-office

### Accès et pilotage

- `Web-Admin-connexion` : Connexion équipe
- `Web-Admin` : Vue d'ensemble
- `Web-A-dispatch` : Dispatch en direct
- `Web-A-rapports` : Rapports et exports

### Opérations

- `Web-A-commandes` : Commandes
- `Web-A-commande` : Détail de commande
- `Web-A-courses` : Courses
- `Web-A-coursiers` : Coursiers et conducteurs

### Partenaires

- `Web-A-kyc` : Dossiers KYC
- `Web-A-kyc-dossier` : Examen d'un dossier
- `Web-A-partenaires` : Partenaires
- `Web-A-partenaire` : Fiche partenaire
- `Web-A-moderation` : Avis et contenus

### Clients et support

- `Web-A-clients` : Clients
- `Web-A-client` : Fiche client
- `Web-A-reclamations` : Réclamations
- `Web-A-ticket` : Traitement
- `Web-A-campagnes` : Campagnes

### Finance

- `Web-A-transactions` : Transactions
- `Web-A-remboursements` : Remboursements
- `Web-A-versements` : Versements

### Plateforme

- `Web-A-tarifs` : Tarifs et commissions
- `Web-A-zones` : Villes et zones
- `Web-A-activites` : Activités
- `Web-A-conditions` : Conditions
- `Web-A-equipe` : Équipe et rôles
- `Web-A-audit` : Journal d'audit
- `Web-A-parametres` : Paramètres

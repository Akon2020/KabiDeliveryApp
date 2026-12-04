# Kabi Delivery

Plateforme multiservice de proximité pour la République démocratique du Congo : transport à la demande, livraison de colis, marché virtuel et prestations de services.

Ce dépôt contient les deux applications frontend et leurs paquets partagés. Le backend Django est développé séparément.

| Dossier | Contenu |
| --- | --- |
| `apps/mobile` | Application mobile Expo (React Native) |
| `apps/web` | Application web Next.js (à venir) |
| `packages/core` | Domaine partagé : types, statuts, conditions de partenariat, permissions, validations, villes, charte |
| `packages/data` | Couche de données : contrats de services, données fictives, simulateur, client HTTP |
| `assets/brand` | Logos officiels et icônes |
| `docs` | Décisions et hypothèses d'API |

## Prérequis

- Node.js 22.12 ou plus récent
- npm 10

## Démarrage

```bash
npm install
npm run mobile
```

## Vérifications

```bash
npm run check          # lint, types et tests
npm run format:check
```

## Données de démonstration

Les deux applications fonctionnent avec des données fictives tant qu'aucun backend n'est connecté. Les comptes de démonstration et leur code OTP sont décrits dans `CLAUDE.md`, section G.9.

## Branches

- `develop` : développement courant
- `main` : versions stables

Les conventions de travail complètes sont dans `CLAUDE.md`.

# Kabi Delivery

Plateforme multiservice de proximité pour la République démocratique du Congo : transport à la demande, livraison de colis, marché virtuel et prestations de services.

Ce dépôt contient deux applications frontend **indépendantes**. Chacune a ses propres dépendances, son propre code métier et ses propres données de démonstration. Aucune n'importe de code de l'autre. Le backend Django est développé séparément.

| Dossier | Contenu |
| --- | --- |
| `apps/mobile` | Application mobile Expo (React Native) |
| `apps/web` | Application web Next.js (à venir) |
| `assets/brand` | Logos officiels et icônes, copiés dans chaque application |
| `docs` | Décisions et hypothèses d'API |

## Application mobile

Prérequis : Node.js 22.12 ou plus récent.

```bash
cd apps/mobile
npm install
npm start
```

Vérifications :

```bash
npm run check          # lint, types et tests
npm run format:check
```

## Données de démonstration

Les applications fonctionnent avec des données fictives tant qu'aucun backend n'est connecté. Les comptes de démonstration et leur code OTP sont décrits dans `CLAUDE.md`, section G.9.

## Branches

- `develop` : développement courant
- `main` : versions stables

Les conventions de travail complètes sont dans `CLAUDE.md`.

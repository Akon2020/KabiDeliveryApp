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

Les applications fonctionnent avec des données fictives tant qu'aucun backend n'est connecté. Comptes de démonstration (code OTP `1234`) :

| Profil | Identifiant |
| --- | --- |
| Client Kinshasa | +243 81 000 0001 |
| Client Bukavu | +243 81 000 0003 |
| Coursier Kinshasa | +243 81 000 0002 |
| Restaurant Kinshasa | +243 81 000 0101 |
| Administration | `superadmin@demo.kabi`, `operations@demo.kabi`, `kyc@demo.kabi`, `finance@demo.kabi`, `support@demo.kabi` |

Les identifiants ne s'affichent qu'en mode démonstration. Un numéro mobile money finissant par `0000` simule un refus de l'opérateur.

## Branches

- `develop` : développement courant
- `main` : versions stables

Les décisions et points ouverts sont suivis dans `docs/decisions.md`, les hypothèses d'API dans `docs/api-hypotheses.md`.

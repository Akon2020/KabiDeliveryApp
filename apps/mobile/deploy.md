# Déploiement Kabi Delivery sur Google Play Store

Guide étape par étape, depuis le code actuel jusqu'à la publication.

---

## Phase 1 — Prérequis (une fois pour toutes)

### 1.1 Compte développeur Google Play
- Aller sur https://play.google.com/console
- Créer un compte développeur (**25 USD à vie**, paiement unique)
- Validation peut prendre 1–3 jours

### 1.2 Compte Expo + EAS
```bash
npx expo login
# Crée un compte sur https://expo.dev si pas déjà fait
```

### 1.3 EAS CLI
```bash
npm install -g eas-cli
eas whoami   # vérifie que tu es connecté
```

### 1.4 Politique de confidentialité hébergée
**Bloquant Play Store.** Crée une page publique accessible à `https://kabi.app/privacy` (ou n'importe quelle URL stable). Outils gratuits : https://app-privacy-policy-generator.firebaseapp.com/ ou GitHub Pages.

---

## Phase 2 — Préparer le projet localement

### 2.1 Installer les nouvelles dépendances
```bash
cd D:/Projects/KabiDeliveryApp
npm install
```

### 2.2 Régénérer le code natif Android
**Obligatoire** après les changements de plugins/permissions :
```bash
npx expo prebuild --clean --platform android
```

Cela recrée le dossier `android/` avec :
- les nouvelles permissions (location, notifications, image-picker)
- les icônes adaptatives mises à jour
- sans `react-native-maps` (grâce à `react-native.config.js`)

### 2.3 Vérifier que tout est sain
```bash
npx expo-doctor              # doit afficher 18/18 checks passed
npx tsc --noEmit             # 0 erreur
npx expo lint                # 0 erreur (warnings tolérés)
```

### 2.4 Tester en release localement sur ton téléphone
**Critique** — c'est l'étape qui révèle 90 % des crashs APK :
```bash
npx expo run:android --variant release --device
```
Test minimal à effectuer :
- Splash → Onboarding → Login → OTP → GPS (Autoriser ET Plus tard) → Home
- Créer une commande → suivre son statut
- Logout → Register → OTP
- Profil → tous les sous-écrans (adresses, paramètres, aide, etc.)

---

## Phase 3 — Configurer EAS Build

### 3.1 Initialiser EAS (si pas déjà fait)
```bash
eas build:configure
```

Cela crée `eas.json` à la racine. Le projet en a déjà un — vérifie qu'il contient un profil `production` :

### 3.2 Vérifier / mettre à jour `eas.json`
```bash
cat eas.json
```

Doit ressembler à :
```json
{
  "cli": { "version": ">= 5.0.0" },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal"
    },
    "preview": {
      "distribution": "internal",
      "android": { "buildType": "apk" }
    },
    "production": {
      "android": {
        "buildType": "app-bundle",
        "autoIncrement": true
      }
    }
  },
  "submit": {
    "production": {}
  }
}
```

Si nécessaire, édite-le pour avoir exactement ces blocs.

### 3.3 Lier le projet à un Project ID EAS
Le `extra.eas.projectId` est déjà dans `app.json` (`11268ea1-be13-4455-8604-562763abcda2`). Vérifie qu'il appartient bien à ton compte :
```bash
eas project:info
```

---

## Phase 4 — Premier build de production

### 4.1 Bumper la version
À chaque nouveau build envoyé au Play Store, incrémente :
- `expo.version` dans `app.json` (ex. `1.0.0` → `1.0.1`) — visible utilisateur
- `expo.android.versionCode` dans `app.json` (ex. `1` → `2`) — interne, doit être unique et croissant

Pour le premier build, garde `1.0.0` et `versionCode: 1`.

### 4.2 Lancer le build AAB (Android App Bundle = format requis par Play Store)
```bash
eas build --platform android --profile production
```

EAS te demandera :
- **Generate a new Android Keystore?** → **Yes** (la première fois). EAS gère la clé pour toi.
- Build sur les serveurs Expo (~10-20 min)
- À la fin, tu obtiens un fichier `.aab` téléchargeable depuis https://expo.dev/accounts/.../projects/KabiDeliveryApp/builds

### 4.3 Tester l'AAB avant de soumettre
Tu ne peux pas installer un `.aab` directement. Deux options :

**Option A — Build APK de preview pour test** (recommandé) :
```bash
eas build --platform android --profile preview
```
Récupère le `.apk` du lien EAS, installe-le sur ton téléphone via adb ou download direct.

**Option B — Internal Testing track sur Play Console** (voir Phase 5).

---

## Phase 5 — Créer la fiche Play Store

### 5.1 Créer l'app sur Play Console
1. https://play.google.com/console → **Créer une application**
2. Nom : **Kabi Delivery**
3. Langue par défaut : **Français (RDC)**
4. Type : **Application**
5. Gratuite ou payante : **Gratuite**
6. Accepter les déclarations

### 5.2 Configurer la fiche du Play Store ("Store listing")
À remplir dans **Croissance → Présence sur Play Store → Fiche du Play Store** :

| Champ | Limite | Suggestion |
|---|---|---|
| Nom de l'application | 30 car. | Kabi Delivery |
| Description courte | 80 car. | Livraison rapide à Kinshasa : restaurants, courses, pharmacie, colis. |
| Description complète | 4000 car. | Texte marketing détaillé |
| Icône | 512×512 PNG | `assets/images/icon.png` (1024×1024 → réduis) |
| Image de fonctionnalité | 1024×500 PNG | À créer (bannière promo) |
| Captures téléphone | min 2, max 8 | 1080×1920 — splash, accueil, commande, profil… |
| Catégorie | — | **Alimentation et boisson** ou **Style de vie** |

### 5.3 Configurer l'accès à l'app ("App access")
Dans **Politique > Accès à l'application** :
- Indiquer que des identifiants de test sont nécessaires
- Fournir : `+243810000001` / OTP `1234` (client) et `+243810000002` / OTP `5678` (livreur)

### 5.4 Classification du contenu
**Politique > Classification du contenu** → questionnaire → tous "Non" pour une app de livraison.

### 5.5 Public cible
**Politique > Public cible** → 18+ ou 13+ selon ton choix.

### 5.6 Sécurité des données (le plus long)
**Politique > Sécurité des données** → questionnaire obligatoire :
- **Données collectées** : nom, téléphone, photo, localisation approximative et précise, adresses postales
- **Partagées avec des tiers** : Non (tant que tu es sur mocks)
- **Chiffrées en transit** : Oui (HTTPS partout dans le code)
- **Suppression possible** : Oui — bouton à ajouter (cf todo.md P0/P1)

### 5.7 Politique de confidentialité
**Politique > Fiche du Play Store** → champ "URL de la politique de confidentialité" → coller l'URL hébergée (Phase 1.4).

---

## Phase 6 — Premier upload : Internal Testing

C'est obligatoire — tu ne peux pas publier en Production directement.

### 6.1 Créer une release "Internal testing"
1. **Tests → Tests internes → Créer une release**
2. **Importer un AAB** → uploader le `.aab` téléchargé depuis EAS
3. Notes de version : `Version initiale 1.0.0 — MVP avec données de démonstration.`
4. **Examiner la release → Lancer le déploiement**

### 6.2 Ajouter des testeurs internes
- **Tests internes → Testeurs → Créer une liste**
- Ajouter ton email + 2–3 amis
- Copier le lien d'opt-in et l'envoyer aux testeurs (ils doivent l'accepter et installer via le Play Store)

### 6.3 Tester pendant 24–72 h
- Vérifier que l'app s'installe, se lance, ne crash pas
- Tester tous les flows critiques
- Vérifier dans **Statistiques > Crashs et ANR** s'il y a des plantages

---

## Phase 7 — Promotion vers Production

### 7.1 Closed testing (optionnel mais recommandé)
Si tu veux une phase intermédiaire avec ~100 testeurs externes :
**Tests fermés → Créer une release → Promouvoir depuis tests internes**

### 7.2 Production
1. **Production → Créer une release**
2. **Promouvoir la release** depuis Internal/Closed testing (réutilise l'AAB)
3. Notes de version (visible utilisateurs) : `Première version publique de Kabi Delivery.`
4. **Examiner la release → Lancer le déploiement en production**

### 7.3 Review Google (24 h à 7 jours)
Google va vérifier :
- Crash au démarrage ✓
- Conformité aux permissions déclarées ✓
- Politique de confidentialité accessible ✓
- Pas de contenu inapproprié

Tu peux suivre le statut dans **Production > Aperçu**.

---

## Phase 8 — Mises à jour suivantes

Pour chaque nouvelle version :

```bash
# 1. Bumper version dans app.json
#    "version": "1.0.1"
#    "versionCode": 2

# 2. Rebuild
eas build --platform android --profile production

# 3a. Upload manuel sur Play Console : Production > Créer une release > Importer AAB
# OU
# 3b. Upload automatique via EAS Submit (nécessite configuration initiale) :
eas submit --platform android --latest
```

### 8.1 Configurer EAS Submit (recommandé, à faire une fois)
```bash
eas submit --platform android
```
EAS te guidera pour :
- Créer un compte de service Google (fichier `.json` à télécharger depuis Google Cloud Console)
- Configurer le track de release par défaut (`internal`, `production`, etc.)

Une fois configuré, `eas submit --platform android --latest` publie automatiquement le dernier build sans passer par l'UI.

---

## Récapitulatif des commandes essentielles

```bash
# Première fois — préparation
npm install -g eas-cli
eas login
npm install
npx expo prebuild --clean --platform android

# Vérifications
npx expo-doctor
npx tsc --noEmit
npx expo lint
npx expo run:android --variant release --device

# Premier build de production
eas build --platform android --profile production

# Upload manuel : Play Console > Tests internes > Importer AAB

# Mises à jour suivantes
# (après avoir bumpé version + versionCode dans app.json)
eas build --platform android --profile production
eas submit --platform android --latest
```

---

## Pièges courants

| Problème | Cause | Solution |
|---|---|---|
| `INSTALL_FAILED_VERSION_DOWNGRADE` | versionCode inférieur ou égal au précédent | Incrémenter `android.versionCode` |
| Rejet "Privacy policy not found" | URL inaccessible ou 404 | Hoster une vraie page HTML |
| Rejet "App crashes on launch" | Module natif manquant ou mal configuré | Test obligatoire en release local avant submit |
| Rejet "Permissions not declared" | Permission utilisée sans `infoPlist`/permission string | Tout déclarer dans `app.json` (déjà fait pour location, notifications, image-picker) |
| EAS Build échoue Gradle | Cache corrompu | `npx expo prebuild --clean` puis rebuild |
| Pas de notification au testeur | Lien d'opt-in non accepté | Le testeur doit cliquer sur le lien d'invitation **et** installer via le Play Store (pas un APK side-loaded) |

---

## Délais réalistes

| Étape | Durée |
|---|---|
| Compte Google Play (1ère validation) | 1–3 jours |
| Build EAS production | 10–25 min |
| Internal testing review | Immédiat |
| Premier review Production Google | 1–7 jours |
| Reviews suivants (updates) | Quelques heures à 2 jours |

**Total premier lancement** : compter ~1 semaine après que tout soit prêt côté code.

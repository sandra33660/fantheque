# Fanthèque

Ta bibliothèque de fanfictions : suivi de lecture, souvenirs 📍, statistiques et
« Retrouve-fic » (recherche par souvenirs). Design « Élégance épurée ».

**Stack :** React (Vite) · Supabase (base de données + comptes) · Capacitor pour
la publication sur le Play Store (étape ultérieure).

---

## 1 · Lancer l'appli en local

```bash
npm install
npm run dev
```

Ouvre l'adresse affichée (http://localhost:5173). Sans configuration Supabase,
l'appli démarre en **mode démo** avec des données d'exemple : tu peux tout
essayer, mais rien n'est sauvegardé.

## 2 · Connecter Supabase (sauvegarde réelle + comptes)

1. Crée un compte sur [supabase.com](https://supabase.com) puis **New project**
   (choisis un mot de passe de base de données et une région en Europe).
2. Une fois le projet créé, ouvre **SQL Editor** → **New query**, colle tout le
   contenu de [`supabase/schema.sql`](supabase/schema.sql) et clique **Run**.
   Cela crée les tables (`fics`, `moments`, `lectures`) avec la sécurité
   Row Level Security : chaque compte ne voit que ses propres données.
   Exécute ensuite la [migration](supabase/migrations/20261222_fantheque_reliability.sql) avant de lancer l'application.
3. Vérifie que la connexion par email est active : **Authentication →
   Sign In / Up → Email** (c'est le cas par défaut).
4. Récupère tes clés : **Project Settings → API** → copie *Project URL* et
   *anon public key*.
5. À la racine du projet :

   ```bash
   cp .env.example .env
   ```

   puis remplis `.env` avec tes deux valeurs.
6. Relance `npm run dev`. L'écran de connexion apparaît : crée ton compte
   (un email de confirmation est envoyé), connecte-toi, et c'est parti !

## 3 · Mettre en ligne et installer sur ton téléphone

L'appli est publiée automatiquement sur **GitHub Pages** à chaque modification
(workflow `.github/workflows/pages.yml`) : **https://sandra33660.github.io/fantheque/**

1. Activer une fois : **Settings → Pages → Source : GitHub Actions** (fait).
2. La version en ligne est branchée sur le projet Supabase **fantheque** (Paris) :
   ses infos publiques sont dans `.env.production`.
3. Dans Supabase, **Authentication → URL Configuration → Site URL** :
   mets l'adresse ci-dessus, pour que le lien de confirmation par email ramène à l'appli.

**Installer sur Android (Samsung…)** : ouvre l'adresse dans Chrome → menu ⋮ →
« Ajouter à l'écran d'accueil ». Sur **Samsung Internet** : menu ≡ → « Ajouter la
page à » → « Écran d'accueil ». **iPhone** : Safari → Partager → « Sur l'écran
d'accueil ».

## 4 · Publier sur le Play Store (plus tard, avec Capacitor)

Quand l'appli te conviendra :

```bash
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap init Fantheque com.sandra.fantheque --web-dir dist
npm run build
npx cap add android
npx cap open android   # ouvre Android Studio pour générer l'APK / AAB
```

Il faudra un compte développeur Google Play (25 $ une fois) pour publier.
Le même code pourra aussi être empaqueté pour l'App Store avec
`@capacitor/ios`.

## Structure du projet

```
src/
  lib/
    supabase.js     ← client Supabase (lit le .env)
    api.js          ← accès aux données (+ mode démo intégré)
    theme.js        ← palette « Élégance épurée » et typographies
  components/
    ui.jsx          ← composants partagés (Trait, Tag, Étoiles, champs…)
  screens/
    Connexion.jsx   ← inscription / connexion par email
    Bibliotheque.jsx
    Ajouter.jsx
    FicheFic.jsx    ← progression, note, notes privées, souvenirs 📍
    Stats.jsx       ← chapitres du mois, série de jours, ships, plateformes
    Retrouve.jsx    ← recherche dans tes souvenirs et notes
    Profil.jsx      ← export JSON, déconnexion
  App.jsx           ← navigation par onglets + session
supabase/
  schema.sql        ← script de création de la base
public/
  manifest.webmanifest, sw.js, icons/  ← installation sur téléphone + hors ligne
maquette/
  maquette-elegance.jsx  ← la maquette d'origine, pour référence
```


## Version en développement : fiabilité et import

**Migration obligatoire avant tout déploiement** : sur un projet Supabase de
test, puis sur le projet réel après sauvegarde de la base, exécuter
[la migration 20261222](supabase/migrations/20261222_fantheque_reliability.sql).
Elle ajoute le champ de suivi, les fonctions transactionnelles de lecture
et restauration et renforce les contrôles d'appartenance. Aucune migration
n'est lancée automatiquement par GitHub Pages.

- Profil → export JSON versionné avec fiches, souvenirs et journal, sans
  identifiant de compte. Restauration avec aperçu, fusion non destructive :
  les versions différentes restent des copies indépendantes. Les anciens
  exports par tableau sont importés sans modifier leur progression.
- Retrouve-fic : recherche locale par mots (accents/coquilles légères),
  classée par pertinence dans toute la bibliothèque et les souvenirs.
- Installer la PWA via Chrome Android pour envoyer une URL de fic depuis
  le menu Partager lorsque le navigateur prend en charge Web Share Target ;
  sinon, coller l'URL dans l'écran d'ajout.
- Importer AO3 à partir de liens ou du HTML de favoris enregistré par
  l'utilisateur. Aucun robot ni accès automatique à son compte. Les liens
  seuls donnent une fiche provisoire (titre modifiable), le HTML peut
  fournir résumé/auteur/chapitres/tags si présents.
- JSON Mortelbook v1 importable comme fic (métadonnées et nombre de chapitres).
- Cocher « Suivre les nouveaux chapitres » ouvre une liste dédiée dans la
  bibliothèque. La vérification est manuelle via les liens : aucune
  notification automatique ni récupération distante n'est annoncée.
- Tests : npm test (Node 20+) ; CI compile les branches et vérifie la migration
  sur PostgreSQL éphémère avec rôles de test, sans publier. Pages
  ne se publie que depuis la branche principale.

Le service worker conserve seulement le code de l'application, jamais les
données privées de Supabase. Une connexion reste nécessaire pour consulter
ou modifier la bibliothèque réelle. Les tests de migration, authentification,
partage Android et restauration doivent être effectués sur un projet de test
avant mise en production.

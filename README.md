# Stride — Tableau de bord running

**Stride** est un tableau de bord sportif **multilingue (français, anglais, espagnol)** conçu pour suivre votre semaine de course à pied à partir de **Garmin Connect**.  
Sans clé Garmin configurée, l’application démarre automatiquement en **mode démo** avec des données réalistes et déterministes.

---

## Fonctionnalités

- **Interface en 3 langues** : français, anglais et espagnol (réglable dans **Réglages** ou via le sélecteur compact de la barre supérieure). Tous les textes, dates, formats de nombres et données de démo sont traduits ; le choix est mémorisé dans le navigateur.
- **Tableau de bord multi-périodes** : bascule **Semaine / Mois / Année** avec navigation dans le temps.
  - Vue **semaine** : distance parcourue, progression vers l’objectif hebdomadaire, comparaison avec la semaine précédente, rythme des 7 jours, tendance sur 8 semaines et zones cardiaques.
  - Vue **mois** : distance, temps, allure et FC du mois avec comparaison au mois précédent, rythme jour par jour, progression vers l’objectif mensuel, répartition par type de séance et zones cardiaques.
  - Vue **année** : bilan annuel complet (distance, temps, allure, FC), rythme mois par mois, progression vers l’objectif annuel, types de séance et zones cardiaques.
- **Records personnels (`/records`)** : meilleures performances sur **1 km, 5 km, 10 km, semi-marathon et marathon**, extraites du meilleur segment continu de chaque sortie, avec **classement mondial estimé** (« Top X % »), niveau (Élite, Très avancé, Avancé, Confirmé, Intermédiaire, Loisir, Débutant), jauge de position, palier suivant à viser et méthodologie détaillée. Les distances non encore courues affichent leur progression à débloquer.
- **Mes sorties** : liste complète avec recherche, filtres par type de séance (*Endurance*, *Fractionné*, *Tempo*, *Sortie longue*, *Récupération*, *Trail*), tri et bascule **Liste / Cartes**.
- **Fiche détaillée par sortie** :
  - métriques clés (distance, durée, allure moyenne, FC moy./max, dénivelé, calories, cadence, charge d’entraînement),
  - carte interactive **Leaflet** (fond sombre Esri Dark Gray Canvas, tracé coloré selon l’allure, marqueurs départ/arrivée, recentrage et plein écran),
  - courbes interactives **FC / Allure / Altitude / Cadence**,
  - splits par kilomètre,
  - temps passé par zone cardiaque (Z1–Z5),
  - dynamique de course, météo, notes, effort perçu, favoris et export **GPX**.
- **Calendrier mensuel** : vue mois par mois des sorties effectuées et des séances planifiées, panneau de détail du jour et lien vers le tableau de bord de la semaine.
- **Réglages & aide** : langue de l’interface, édition de l’objectif hebdomadaire, prénom/profil, export des préférences en JSON, réinitialisation, guide de connexion Garmin (Personal API) et FAQ.
- **Mode démo / Garmin automatique** : indicateur clair de la source active et bascule de secours automatique en cas d’erreur ou d’absence de données.

---

## Démarrage rapide

### Prérequis

- **Node.js 20+** (recommandé : 22 ou 24)
- **npm**

### Installation et lancement

```bash
npm install
npm run dev
```

Deux serveurs démarrent en parallèle :

- **Interface web (Vite)** : http://localhost:5173
- **API locale (Express)** : http://localhost:8787

Aucune clé n’est requise pour découvrir Stride : le mode démo s’active automatiquement.

---

## Connexion à Garmin (facultatif)

Stride utilise la **Garmin Connect Personal API** avec une **simple clé API personnelle** — aucun compte développeur partenaire n’est nécessaire. La clé est lue **uniquement par le serveur Express** (`server/`) et n’est jamais exposée au navigateur.

### 1. Générer votre clé API personnelle

1. Connectez-vous à **Garmin Connect** sur le web.
2. Ouvrez **Profil et compte → Réglages → Clé API personnelle** (Personal API Key).
3. Générez une clé et **copiez-la immédiatement** : elle n’est affichée qu’une seule fois. Une clé valide **commence par `GCDC_`** et contient lettres, chiffres, points et tirets (sans espaces ni guillemets dans `.env`).
4. Choisissez sa durée de validité (30, 90, 180 ou 365 jours) ; à l’expiration, générez une nouvelle clé.

> **Erreur 401 au jeton ?** Si `POST …/personal-api-key/token` répond `401`, la clé est refusée par Garmin : vérifiez qu’elle correspond bien au format `GCDC_…` (et non à un autre jeton), qu’elle n’est pas expirée ou révoquée, puis générez une nouvelle clé. Certains comptes rencontrent aussi un problème temporaire côté Garmin (voir les forums développeurs Garmin). Stride affiche désormais l’erreur dans l’interface (bouton Synchroniser + page Réglages) au lieu de basculer silencieusement en démo.

### 2. Configurer le serveur

```bash
cp .env.example .env
```

Renseignez ensuite dans `.env` :

```bash
GARMIN_PERSONAL_API_KEY=votre_cle_personnelle
```

Relancez `npm run dev` (ou `npm start` en production). Le serveur échange la clé contre un **jeton Bearer valable 24 h**, le garde en cache mémoire et le renouvelle automatiquement (y compris en cas de réponse `401`). Aucun jeton n’est stocké sur disque ni envoyé au navigateur.

> **Option héritée** : si vous êtes partenaire du Garmin Connect Developer Program, les quatre identifiants OAuth 1.0a de la **Garmin Health API** (`GARMIN_CLIENT_ID`, `GARMIN_CLIENT_SECRET`, `GARMIN_ACCESS_TOKEN`, `GARMIN_ACCESS_TOKEN_SECRET`) restent pris en charge lorsque aucune clé personnelle n’est définie. En cas de double configuration, la clé personnelle est prioritaire.

### Variables d’environnement

| Variable | Obligatoire | Défaut | Description |
| --- | :---: | --- | --- |
| `GARMIN_PERSONAL_API_KEY` | Oui* | — | Clé API personnelle Garmin Connect (alias accepté : `GARMIN_API_KEY`) |
| `GARMIN_CLIENT_ID` | Non | — | Consumer key OAuth 1.0a (Garmin Health API héritée) |
| `GARMIN_CLIENT_SECRET` | Non | — | Consumer secret OAuth 1.0a |
| `GARMIN_ACCESS_TOKEN` | Non | — | Access token OAuth 1.0a de l’utilisateur |
| `GARMIN_ACCESS_TOKEN_SECRET` | Non | — | Access token secret OAuth 1.0a |
| `GARMIN_PERSONAL_API_BASE_URL` | Non | `https://personal.connectapi.garmin.com` | URL de base de la Personal API |
| `GARMIN_API_BASE_URL` | Non | `https://apis.garmin.com` | URL de base de l’API Garmin Health (héritée) |
| `GARMIN_MAX_HR` | Non | `190` | FC max de référence pour les zones cardiaques (120–230) |
| `GARMIN_DAYS` | Non | `90` | Nombre de jours d’historique récupérés (1–365) |
| `GARMIN_MAX_ACTIVITIES` | Non | `80` | Nombre max de sorties renvoyées (1–300) |
| `GARMIN_DETAIL_LIMIT` | Non | `40` | Nombre max de sorties récentes enrichies (résumé détaillé + fichier FIT d’origine) |
| `GARMIN_DEMO` | Non | — | Mettre à `1` ou `true` pour forcer le mode démo |
| `API_PORT` | Non | `8787` | Port d’écoute du serveur Express |

*\* Requis uniquement pour activer le mode Garmin réel (ou les quatre clés OAuth 1.0a en alternative). Si aucune clé n’est présente, Stride bascule automatiquement sur les données de démo.*

### Ce qui est récupéré depuis la Personal API

- **Liste des activités** : `GET /activitylist-service/activities/search/activities` (pagination par 100, filtrée sur les activités de course, sur la fenêtre `GARMIN_DAYS`).
- **Détails des sorties récentes** : `GET /activity-service/activity/{id}` pour le résumé détaillé (durée, FC, cadence, température, etc.), puis `GET /download-service/files/activity/{id}` pour télécharger l’archive ZIP contenant le fichier FIT d’origine. Stride extrait et analyse ce fichier FIT côté serveur (sans dépendance externe) pour obtenir les streams (FC, allure, altitude, cadence), le tracé GPS et les splits kilométriques. Limité aux `GARMIN_DETAIL_LIMIT` sorties les plus récentes, avec 4 requêtes en parallèle ; en cas d’échec, la sortie reste disponible avec ses données de résumé.
- **Zones cardiaques** : `hrTimeInZone_1..5` du résumé, sinon reconstruites depuis les streams.
- Les champs absents de la Personal API (matériel, météo détaillée, readiness) restent vides et sont masqués dans l’interface. Les splits sont reconstruits depuis les streams ; sans streams, la fiche affiche les métriques de résumé.

### Limites connues

- La Personal API Garmin est une API personnelle : les données disponibles dépendent du compte et des services activés par Garmin. Le tracé GPS et le détail des tours peuvent être partiels ou absents selon les activités.
- Les activités Garmin sont mises en cache **5 minutes en mémoire** côté serveur ; les jetons Bearer personnels sont valables **24 h** et renouvelés automatiquement.
- Les préférences utilisateur (langue, objectif, prénom, favoris, vue des sorties) sont stockées localement dans le navigateur (`localStorage`).
- Les classements mondiaux des records sont des **estimations indicatives** calculées à partir de repères de performance de coureurs amateurs (tous âges et genres confondus) ; ils ne constituent pas un classement officiel.

---

## Scripts disponibles

| Commande | Description |
| --- | --- |
| `npm run dev` | Lance l’API Express et le serveur de dev Vite en parallèle |
| `npm run build` | Vérifie les types TypeScript puis compile le frontend dans `dist/` |
| `npm run typecheck` | Vérifie les types TypeScript sans émettre de fichiers |
| `npm test` | Exécute la suite de tests **Vitest** (données démo, stats hebdo/mensuelles/annuelles, records & percentiles mondiaux, formatage, i18n, adaptateur Garmin Personal API / Health API) |
| `npm start` | Lance le serveur Express en production (sert aussi `dist/`) |

---

## Stack technique

- **Frontend** : React 19, TypeScript, Vite, React Router 7, Recharts, Leaflet, lucide-react, date-fns, i18n interne (FR/EN/ES sans dépendance)
- **Backend** : Express 5, dotenv, clé API personnelle Garmin Connect + jeton Bearer 24 h, signature OAuth 1.0a HMAC-SHA1 pour l’API Health héritée (`server/garmin.mjs`)
- **Tests** : Vitest

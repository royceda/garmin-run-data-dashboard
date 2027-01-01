import type { MessageBundle } from './index';

const bundle: MessageBundle = {
  en: {
    // Page header
    Réglages: 'Settings',
    'Centre de contrôle': 'Control center',
    'Réglages &': 'Settings &',
    'connexion Garmin.': 'Garmin connection.',
    'Un seul endroit pour comprendre d’où viennent vos données, ajuster votre objectif et personnaliser Stride. Rien de compliqué.':
      'One place to understand where your data comes from, adjust your goal and personalise Stride. Nothing complicated.',
    'Retour au tableau de bord': 'Back to dashboard',

    // Connection card
    'État de la connexion Garmin': 'Garmin connection status',
    'Garmin connecté': 'Garmin connected',
    'Mode démonstration': 'Demo mode',
    'Vos activités proviennent de Garmin Connect (clé API personnelle).':
      'Your activities come from Garmin Connect (personal API key).',
    'Vos activités proviennent de Garmin Health API.': 'Your activities come from the Garmin Health API.',
    'Stride fonctionne avec des données de démonstration réalistes.': 'Stride is running on realistic demo data.',
    'Source active': 'Active source',
    'Garmin Connect (clé API personnelle)': 'Garmin Connect (personal API key)',
    'Garmin Health API': 'Garmin Health API',
    'Générateur de démo local': 'Local demo generator',
    '{count} sortie|{count} sorties': '{count} run|{count} runs',
    Raison: 'Reason',
    'Dernière synchronisation': 'Last sync',
    '{date} à {time}': '{date} at {time}',
    'Serveur API local': 'Local API server',
    'Vérification…': 'Checking…',
    'Joignable (/api/status)': 'Reachable (/api/status)',
    Injoignable: 'Unreachable',
    'Message du serveur': 'Server message',
    'Synchronisation…': 'Syncing…',
    'Synchroniser maintenant': 'Sync now',
    'Lancez « npm run dev » pour démarrer le serveur API et activer Garmin.':
      'Run “npm run dev” to start the API server and enable Garmin.',
    'Les secrets restent côté serveur, jamais dans le navigateur.':
      'Secrets stay server-side, never in the browser.',

    // Data mode reasons
    'Chargement en cours': 'Loading',
    'Connecté à Garmin Health API (OAuth 1.0a)': 'Connected to Garmin Health API (OAuth 1.0a)',
    'Connecté à Garmin Connect (clé API personnelle)': 'Connected to Garmin Connect (personal API key)',
    'Aucune clé Garmin configurée': 'No Garmin key configured',
    'Mode démo activé manuellement': 'Demo mode enabled manually',
    'Aucune activité Garmin renvoyée sur la période': 'No Garmin activity returned for this period',
    'La synchronisation Garmin a échoué': 'Garmin sync failed',
    'Clé API refusée par Garmin (401)': 'API key rejected by Garmin (401)',
    'Garmin a refusé la clé API personnelle (HTTP 401). Elle est peut-être expirée, révoquée, mal copiée ou Garmin rencontre un problème temporaire : générez une nouvelle clé dans Garmin Connect → Réglages → Personal API Key, remplacez-la dans .env puis relancez le serveur.':
      'Garmin rejected the personal API key (HTTP 401). It may be expired, revoked, copied incorrectly, or Garmin is having a temporary issue: generate a new key in Garmin Connect → Settings → Personal API Key, replace it in .env, then restart the server.',
    'La clé détectée ne ressemble pas à une clé API personnelle Garmin (format attendu : elle commence par GCDC_ et ne contient ni espaces ni guillemets). Copiez-la depuis Garmin Connect → Réglages → Personal API Key.':
      'The detected key does not look like a Garmin personal API key (expected format: it starts with GCDC_ and contains no spaces or quotes). Copy it from Garmin Connect → Settings → Personal API Key.',
    'Serveur API local injoignable': 'Local API server unreachable',
    'Clés refusées par le serveur': 'Keys rejected by the server',

    // Env status
    'Clés attendues dans .env': 'Keys expected in .env',
    'Détectée par le serveur': 'Detected by the server',
    'Clé API personnelle Garmin Connect (recommandée, affichée une seule fois à la création).':
      'Garmin Connect personal API key (recommended, shown only once when created).',
    'Alias accepté pour GARMIN_PERSONAL_API_KEY.': 'Accepted alias for GARMIN_PERSONAL_API_KEY.',
    'Consumer key de votre application Garmin Connect Developer Program.':
      'Consumer key of your Garmin Connect Developer Program app.',
    'Consumer secret associé à la clé ci-dessus.': 'Consumer secret associated with the key above.',
    'Token OAuth 1.0a de l’utilisateur Garmin (obtenu via le flux d’autorisation).':
      'Garmin user OAuth 1.0a token (obtained through the authorisation flow).',
    'Secret du token utilisateur, conservé uniquement côté serveur.': 'User token secret, kept server-side only.',
    'Clé API personnelle détectée. Vous pouvez forcer le mode démo ci-dessous à tout moment.':
      'Personal API key detected. You can force demo mode below at any time.',
    'Les quatre clés OAuth 1.0a sont détectées. Vous pouvez forcer le mode démo ci-dessous à tout moment.':
      'All four OAuth 1.0a keys detected. You can force demo mode below at any time.',
    'Clés Garmin détectées. Vous pouvez forcer le mode démo ci-dessous à tout moment.':
      'Garmin keys detected. You can force demo mode below at any time.',
    'Tant qu’aucune clé n’est détectée, le mode démo prend le relais sans rien casser.':
      'Until a key is detected, demo mode takes over without breaking anything.',
    'Forcer le mode démo': 'Force demo mode',
    'Utile pour présenter Stride ou tester l’interface sans consommer l’API Garmin, même avec des clés valides.':
      'Useful for demoing Stride or testing the interface without using the Garmin API, even with valid keys.',

    // Weekly goal editor
    'Objectif hebdomadaire': 'Weekly goal',
    'Choisissez un cap réaliste : il sert de repère sur le tableau de bord et le graphique de charge.':
      'Pick a realistic target: it is used as a marker on the dashboard and the training load chart.',
    'Diminuer l’objectif de 5 kilomètres': 'Decrease goal by 5 kilometres',
    'Objectif hebdomadaire en kilomètres': 'Weekly goal in kilometres',
    'km / semaine': 'km / week',
    'Augmenter l’objectif de 5 kilomètres': 'Increase goal by 5 kilometres',
    'Curseur de l’objectif hebdomadaire': 'Weekly goal slider',
    'Objectifs rapides': 'Quick goals',
    Annuler: 'Cancel',
    'Enregistrer l’objectif': 'Save goal',
    'Objectif enregistré': 'Goal saved',
    'Objectif hebdomadaire enregistré : {draft} km': 'Weekly goal saved: {draft} km',

    // Profile editor
    'Votre profil': 'Your profile',
    'Le prénom affiché dans l’accueil, la barre latérale et les messages.':
      'The first name shown on the home page, sidebar and messages.',
    'Prénom ou pseudo': 'First name or nickname',
    'Ex. Alex': 'e.g. Alex',
    Enregistrer: 'Save',
    'Le prénom ne peut pas être vide.': 'First name cannot be empty.',
    '40 caractères maximum. Cette information reste sur cet appareil.':
      '40 characters max. This information stays on this device.',
    'Bonjour {name} ! Votre prénom est enregistré.': 'Hello {name}! Your first name is saved.',

    // Language card
    'Langue de l’interface': 'Interface language',
    'Choisissez la langue des textes, des dates et des unités affichés dans Stride.':
      'Choose the language for texts, dates and units shown in Stride.',

    // Data & preferences
    'Données et préférences': 'Data and preferences',
    'Vos données & préférences': 'Your data & preferences',
    'Exportez vos sorties ou repartez d’une base propre, sans toucher au fichier .env.':
      'Export your runs or start from a clean slate without touching the .env file.',
    'Sorties chargées': 'Runs loaded',
    'Cette semaine': 'This week',
    'Objectif restant': 'Remaining goal',
    'Exporter les sorties en JSON': 'Export runs as JSON',
    'Un fichier lisible contenant le profil, l’objectif et toutes les activités chargées.':
      'A readable file containing the profile, goal and all loaded activities.',
    Exporter: 'Export',
    'Réafficher le message de bienvenue': 'Show welcome message again',
    'Le bandeau d’accueil a été masqué sur le tableau de bord.': 'The welcome banner has been hidden on the dashboard.',
    'Le bandeau d’accueil est déjà visible sur le tableau de bord.':
      'The welcome banner is already visible on the dashboard.',
    Réafficher: 'Show again',
    'Réinitialiser les préférences': 'Reset preferences',
    'Objectif, prénom, favoris, mode démo forcé et tutoriel reviennent aux valeurs par défaut.':
      'Goal, first name, favourites, forced demo mode and tutorial return to their default values.',
    Confirmer: 'Confirm',
    Réinitialiser: 'Reset',

    // Toasts
    'Exemple de fichier .env copié dans le presse-papiers.': '.env example copied to the clipboard.',
    'Copie impossible dans ce navigateur : sélectionnez le texte manuellement.':
      'Copy failed in this browser: select the text manually.',
    '{count} sortie exportée en JSON.|{count} sorties exportées en JSON.':
      '{count} run exported to JSON.|{count} runs exported to JSON.',
    'Préférences réinitialisées : objectif, profil, favoris et tutoriel.':
      'Preferences reset: goal, profile, favourites and tutorial.',
    'Le message de bienvenue réapparaîtra sur le tableau de bord.':
      'The welcome message will appear again on the dashboard.',
    'Mode démo forcé : les données de test seront utilisées même si Garmin est configuré.':
      'Demo mode forced: test data will be used even if Garmin is configured.',
    'Mode démo désactivé : Stride utilise Garmin dès que les clés sont actives.':
      'Demo mode disabled: Stride uses Garmin as soon as keys are active.',

    // Garmin guide
    'Guide de connexion Garmin': 'Garmin connection guide',
    'Brancher votre compte Garmin': 'Connect your Garmin account',
    'Une clé API personnelle, un fichier .env, et vos vraies sorties remplacent la démo.':
      'One personal API key, one .env file, and your real runs replace the demo.',
    'Créer une clé API personnelle dans Garmin Connect': 'Create a personal API key in Garmin Connect',
    'Connectez-vous à Garmin Connect sur le web, ouvrez Profile & Account / Settings (Paramètres) puis Personal API Key. Générez une clé — elle n’est affichée qu’une seule fois — avec une durée de validité de 30, 90, 180 ou 365 jours.':
      'Sign in to Garmin Connect on the web, open Profile & Account / Settings, then Personal API Key. Generate a key — it is shown only once — valid for 30, 90, 180 or 365 days.',
    'Renseigner la clé dans le fichier .env': 'Add the key to the .env file',
    'Copiez .env.example en .env à la racine du projet et collez votre clé dans GARMIN_PERSONAL_API_KEY (l’alias GARMIN_API_KEY est aussi accepté). Cette valeur reste sur votre ordinateur et n’est jamais envoyée au navigateur.':
      'Copy .env.example to .env at the project root and paste your key into GARMIN_PERSONAL_API_KEY (the GARMIN_API_KEY alias is also accepted). This value stays on your computer and is never sent to the browser.',
    'Relancer le serveur puis synchroniser': 'Restart the server then sync',
    'Redémarrez « npm run dev » (ou « npm start » après « npm run build »). Le serveur échange la clé contre un jeton Bearer valable 24 h, mis en cache en mémoire et renouvelé automatiquement. Le bandeau passe en « Garmin connecté » et le bouton Synchroniser interroge l’API.':
      'Restart “npm run dev” (or “npm start” after “npm run build”). The server exchanges the key for a 24-hour Bearer token, cached in memory and refreshed automatically. The banner switches to “Garmin connected” and the Sync button queries the API.',
    'Anticiper l’expiration': 'Plan for expiry',
    'La clé personnelle expire au bout de 30, 90, 180 ou 365 jours selon la durée choisie à sa création. En cas de clé ou de jeton expirés, générez une nouvelle clé dans Garmin Connect puis remplacez-la dans .env avant de redémarrer le serveur. Sans données ou en cas d’erreur, le mode démo reprend automatiquement.':
      'The personal key expires after 30, 90, 180 or 365 days depending on the validity chosen when creating it. If the key or token has expired, generate a new key in Garmin Connect, replace it in .env and restart the server. Without data or on error, demo mode resumes automatically.',

    // .env snippet
    '# Fichier .env à la racine du projet': '# .env file at the project root',
    '# Recommandé : clé API personnelle Garmin Connect': '# Recommended: Garmin Connect personal API key',
    'GARMIN_PERSONAL_API_KEY=votre_cle_api_personnelle': 'GARMIN_PERSONAL_API_KEY=your_personal_api_key',
    '# Options utiles': '# Useful options',
    'GARMIN_DAYS=90          # fenêtre analysée (1 à 365 jours)':
      'GARMIN_DAYS=90          # analysed window (1 to 365 days)',
    'GARMIN_MAX_HR=190       # FC max pour le calcul des zones': 'GARMIN_MAX_HR=190       # max HR for zone calculation',
    'GARMIN_MAX_ACTIVITIES=80 # nombre maximal de sorties récupérées':
      'GARMIN_MAX_ACTIVITIES=80 # maximum number of runs fetched',
    'GARMIN_DETAIL_LIMIT=40  # nombre maximal de sorties avec détails':
      'GARMIN_DETAIL_LIMIT=40  # maximum number of runs with details',
    '# GARMIN_DEMO=1         # force le mode démo même avec une clé':
      '# GARMIN_DEMO=1         # force demo mode even with a key',
    '# API_PORT=8787         # port du serveur Express': '# API_PORT=8787         # Express server port',
    '# Alternative héritée : OAuth 1.0a (Garmin Health API)':
      '# Legacy alternative: OAuth 1.0a (Garmin Health API)',
    '# GARMIN_CLIENT_ID=votre_consumer_key': '# GARMIN_CLIENT_ID=your_consumer_key',
    '# GARMIN_CLIENT_SECRET=votre_consumer_secret': '# GARMIN_CLIENT_SECRET=your_consumer_secret',
    '# GARMIN_ACCESS_TOKEN=votre_access_token': '# GARMIN_ACCESS_TOKEN=your_access_token',
    '# GARMIN_ACCESS_TOKEN_SECRET=votre_access_token_secret':
      '# GARMIN_ACCESS_TOKEN_SECRET=your_access_token_secret',
    Copié: 'Copied',
    Copier: 'Copy',
    'À savoir :': 'Good to know:',
    'L’accès aux données dépend de la disponibilité de la Garmin Connect Personal API. Le tracé GPS et les splits peuvent être partiels ; Garmin n’expose ni le matériel, ni le VO2 max, ni les records personnels via l’API. Sans clé valide, Stride reste pleinement utilisable en mode démo.':
      'Data access depends on Garmin Connect Personal API availability. GPS route and splits may be partial; Garmin does not expose gear, VO2 max or personal records through the API. Without a valid key, Stride remains fully usable in demo mode.',

    // Legacy OAuth section
    'Alternative héritée : Garmin Health API (OAuth 1.0a)': 'Legacy alternative: Garmin Health API (OAuth 1.0a)',
    'Optionnelle et réservée aux partenaires approuvés du Garmin Connect Developer Program, cette méthode n’est utilisée que si aucune clé API personnelle n’est définie. Si les deux sont présentes, la clé personnelle prime. Renseignez les quatre variables suivantes dans .env :':
      'Optional and reserved for approved Garmin Connect Developer Program partners, this method is only used when no personal API key is set. If both are present, the personal key wins. Fill in the following four variables in .env:',
    'Le flux OAuth 1.0a exige une application approuvée et un jeton utilisateur obtenu via le flux d’autorisation Garmin.':
      'The OAuth 1.0a flow requires an approved application and a user token obtained through Garmin’s authorisation flow.',

    // Server details
    'Ce que fait le serveur Express': 'What the Express server does',
    'Le serveur échange la clé personnelle contre un jeton Bearer valable 24 h, mis en cache en mémoire et renouvelé automatiquement, puis interroge la liste et les détails d’activités de la Garmin Connect Personal API. En mode hérité, il signe chaque requête en OAuth 1.0a (HMAC-SHA1) et appelle les endpoints':
      'The server exchanges the personal key for a 24-hour Bearer token, cached in memory and refreshed automatically, then queries the Garmin Connect Personal API activity list and details. In legacy mode, it signs every request with OAuth 1.0a (HMAC-SHA1) and calls the endpoints',
    et: 'and',
    'Les activités sont normalisées pour l’interface puis mises en cache cinq minutes. Routes exposées au navigateur :':
      'Activities are normalised for the interface and cached for five minutes. Browser-facing routes:',
    ' ; aucun secret n’y figure.': '; no secret appears there.',

    // Environment variables list
    'Variables d’environnement disponibles': 'Available environment variables',
    ' — clé API personnelle Garmin Connect (recommandée ; alias : GARMIN_API_KEY).':
      ' — Garmin Connect personal API key (recommended; alias: GARMIN_API_KEY).',
    ' — consumer key OAuth 1.0a de l’application Garmin (alternative héritée).':
      ' — OAuth 1.0a consumer key of the Garmin app (legacy alternative).',
    ' — consumer secret OAuth 1.0a associé.': ' — associated OAuth 1.0a consumer secret.',
    ' — access token OAuth 1.0a de l’utilisateur Garmin.': ' — Garmin user OAuth 1.0a access token.',
    ' — secret de l’access token OAuth 1.0a.': ' — OAuth 1.0a access token secret.',
    ' — force le mode démo côté serveur.': ' — forces demo mode server-side.',
    ' — profondeur de l’historique récupéré (1 à 365 jours).': ' — how far back history is fetched (1 to 365 days).',
    ' — FC max de référence pour les zones cardiaques.': ' — reference max HR for heart-rate zones.',
    ' — nombre maximal de sorties récupérées (80 par défaut).':
      ' — maximum number of runs fetched (80 by default).',
    ' — nombre maximal de sorties avec détails complets (40 par défaut).':
      ' — maximum number of runs with full details (40 by default).',
    ' — base de la Garmin Connect Personal API (par défaut https://personal.connectapi.garmin.com).':
      ' — Garmin Connect Personal API base URL (default https://personal.connectapi.garmin.com).',
    ' — base de la Garmin Health API héritée (par défaut https://apis.garmin.com).':
      ' — legacy Garmin Health API base URL (default https://apis.garmin.com).',
    ' — port du serveur Express.': ' — Express server port.',

    // FAQ
    'Questions fréquentes': 'Frequently asked questions',
    'Les réponses aux petites hésitations du quotidien.': 'Answers to everyday little questions.',
    'Pourquoi mes sorties Garmin n’apparaissent-elles pas ?': 'Why are my Garmin runs not showing up?',
    'Stride interroge la Garmin Connect Personal API sur la fenêtre définie par GARMIN_DAYS (90 jours par défaut). Si la clé personnelle a expiré ou été révoquée, si l’accès à l’API est indisponible ou si aucune course n’a été enregistrée sur la période, l’application bascule sur les données de démo. Les messages détaillés s’affichent dans la carte « Connexion Garmin » ci-dessus.':
      'Stride queries the Garmin Connect Personal API over the window set by GARMIN_DAYS (90 days by default). If the personal key has expired or been revoked, if API access is unavailable or if no run was recorded in the period, the app switches to demo data. Detailed messages appear in the “Garmin connection” card above.',
    'Quelles données Garmin sont disponibles ?': 'Which Garmin data is available?',
    'Stride récupère les activités de course, leurs résumés et, selon la disponibilité de l’API, les détails utiles (fréquence cardiaque, allure, dénivelé, tracé GPS, splits). L’accès aux données dépend de la disponibilité de la Garmin Connect Personal API : le tracé GPS et les splits peuvent être partiels, et Garmin n’expose ni le matériel, ni le VO2 max, ni les records personnels via cette API.':
      'Stride fetches running activities, their summaries and, depending on API availability, useful details (heart rate, pace, elevation, GPS route, splits). Data access depends on Garmin Connect Personal API availability: GPS route and splits may be partial, and Garmin does not expose gear, VO2 max or personal records through this API.',
    'Où sont stockées mes données et mes préférences ?': 'Where are my data and preferences stored?',
    'Les clés Garmin restent dans le fichier .env, lu uniquement par le serveur Express. Le navigateur ne stocke que des préférences locales (objectif hebdomadaire, prénom, favoris, vue des sorties) et jamais aucun secret. Les activités Garmin sont mises en cache cinq minutes en mémoire côté serveur.':
      'Garmin keys stay in the .env file, read only by the Express server. The browser only stores local preferences (weekly goal, first name, favourites, runs view) and never any secret. Garmin activities are cached for five minutes in server memory.',
    'Le mode démo est-il réaliste ?': 'Is demo mode realistic?',
    'Oui : 12 semaines de sorties sont générées de façon déterministe autour de la date du jour, avec traces GPS parisiennes, profils d’allure, zones cardiaques, splits, météo et notes. Vous pouvez ainsi tester toutes les vues sans aucune clé.':
      'Yes: 12 weeks of runs are generated deterministically around today’s date, with Paris GPS tracks, pace profiles, heart-rate zones, splits, weather and notes. You can test every view without any key.',
    'Comment sont calculées les zones cardiaques ?': 'How are heart-rate zones calculated?',
    'Les zones suivent un modèle simple en pourcentage de la FC max de référence (GARMIN_MAX_HR, 190 bpm par défaut) : 50–60 %, 60–70 %, 70–80 %, 80–90 % puis 90–100 %. Pour un cardio plus précis, ajustez GARMIN_MAX_HR à votre valeur réelle.':
      'Zones follow a simple model based on a percentage of the reference max HR (GARMIN_MAX_HR, 190 bpm by default): 50–60%, 60–70%, 70–80%, 80–90% then 90–100%. For more accurate heart-rate zones, adjust GARMIN_MAX_HR to your real value.',

    // Goal preview
    'Aperçu de l’objectif': 'Goal preview',
    'Aperçu de la semaine en cours': 'Current week preview',
    'Objectif hebdomadaire déjà validé.': 'Weekly goal already achieved.',
    'Encore {km} km pour atteindre {goal} km.': '{km} km left to reach {goal} km.',
    'Première sortie : lancez la semaine vers {goal} km.': 'First run: get the week going towards {goal} km.',
    'Semaine du {start} · {runs} · {km} km parcourus.':
      'Week of {start} · {runs} · {km} km run.',
    'Les jours de repos comptent aussi : la régularité revient vite.':
      'Rest days count too: consistency comes back quickly.',
    'Ouvrir le tableau de bord': 'Open the dashboard',
  },
  es: {
    // Page header
    Réglages: 'Ajustes',
    'Centre de contrôle': 'Centro de control',
    'Réglages &': 'Ajustes y',
    'connexion Garmin.': 'conexión con Garmin.',
    'Un seul endroit pour comprendre d’où viennent vos données, ajuster votre objectif et personnaliser Stride. Rien de compliqué.':
      'Un solo lugar para entender de dónde vienen tus datos, ajustar tu objetivo y personalizar Stride. Sin complicaciones.',
    'Retour au tableau de bord': 'Volver al panel',

    // Connection card
    'État de la connexion Garmin': 'Estado de la conexión con Garmin',
    'Garmin connecté': 'Garmin conectado',
    'Mode démonstration': 'Modo demostración',
    'Vos activités proviennent de Garmin Connect (clé API personnelle).':
      'Tus actividades provienen de Garmin Connect (clave API personal).',
    'Vos activités proviennent de Garmin Health API.': 'Tus actividades provienen de Garmin Health API.',
    'Stride fonctionne avec des données de démonstration réalistes.': 'Stride funciona con datos de demostración realistas.',
    'Source active': 'Fuente activa',
    'Garmin Connect (clé API personnelle)': 'Garmin Connect (clave API personal)',
    'Garmin Health API': 'Garmin Health API',
    'Générateur de démo local': 'Generador de demo local',
    '{count} sortie|{count} sorties': '{count} salida|{count} salidas',
    Raison: 'Motivo',
    'Dernière synchronisation': 'Última sincronización',
    '{date} à {time}': '{date} a las {time}',
    'Serveur API local': 'Servidor API local',
    'Vérification…': 'Comprobando…',
    'Joignable (/api/status)': 'Accesible (/api/status)',
    Injoignable: 'Inaccesible',
    'Message du serveur': 'Mensaje del servidor',
    'Synchronisation…': 'Sincronizando…',
    'Synchroniser maintenant': 'Sincronizar ahora',
    'Lancez « npm run dev » pour démarrer le serveur API et activer Garmin.':
      'Ejecuta «npm run dev» para iniciar el servidor API y activar Garmin.',
    'Les secrets restent côté serveur, jamais dans le navigateur.':
      'Los secretos se quedan en el servidor, nunca en el navegador.',

    // Data mode reasons
    'Chargement en cours': 'Cargando',
    'Connecté à Garmin Health API (OAuth 1.0a)': 'Conectado a Garmin Health API (OAuth 1.0a)',
    'Connecté à Garmin Connect (clé API personnelle)': 'Conectado a Garmin Connect (clave API personal)',
    'Aucune clé Garmin configurée': 'Ninguna clave de Garmin configurada',
    'Mode démo activé manuellement': 'Modo demo activado manualmente',
    'Aucune activité Garmin renvoyée sur la période': 'Ninguna actividad de Garmin devuelta en el periodo',
    'La synchronisation Garmin a échoué': 'La sincronización con Garmin ha fallado',
    'Clé API refusée par Garmin (401)': 'Clave API rechazada por Garmin (401)',
    'Garmin a refusé la clé API personnelle (HTTP 401). Elle est peut-être expirée, révoquée, mal copiée ou Garmin rencontre un problème temporaire : générez une nouvelle clé dans Garmin Connect → Réglages → Personal API Key, remplacez-la dans .env puis relancez le serveur.':
      'Garmin ha rechazado la clave API personal (HTTP 401). Puede estar caducada, revocada, mal copiada o Garmin sufre un problema temporal: genera una nueva clave en Garmin Connect → Ajustes → Personal API Key, sustitúyela en .env y reinicia el servidor.',
    'La clé détectée ne ressemble pas à une clé API personnelle Garmin (format attendu : elle commence par GCDC_ et ne contient ni espaces ni guillemets). Copiez-la depuis Garmin Connect → Réglages → Personal API Key.':
      'La clave detectada no parece una clave API personal de Garmin (formato esperado: empieza por GCDC_ y no contiene espacios ni comillas). Cópiala desde Garmin Connect → Ajustes → Personal API Key.',
    'Serveur API local injoignable': 'Servidor API local inaccesible',
    'Clés refusées par le serveur': 'Claves rechazadas por el servidor',

    // Env status
    'Clés attendues dans .env': 'Claves esperadas en .env',
    'Détectée par le serveur': 'Detectada por el servidor',
    'Clé API personnelle Garmin Connect (recommandée, affichée une seule fois à la création).':
      'Clave API personal de Garmin Connect (recomendada, se muestra una sola vez al crearla).',
    'Alias accepté pour GARMIN_PERSONAL_API_KEY.': 'Alias aceptado para GARMIN_PERSONAL_API_KEY.',
    'Consumer key de votre application Garmin Connect Developer Program.':
      'Consumer key de tu aplicación de Garmin Connect Developer Program.',
    'Consumer secret associé à la clé ci-dessus.': 'Consumer secret asociado a la clave anterior.',
    'Token OAuth 1.0a de l’utilisateur Garmin (obtenu via le flux d’autorisation).':
      'Token OAuth 1.0a del usuario de Garmin (obtenido mediante el flujo de autorización).',
    'Secret du token utilisateur, conservé uniquement côté serveur.': 'Secreto del token de usuario, guardado solo en el servidor.',
    'Clé API personnelle détectée. Vous pouvez forcer le mode démo ci-dessous à tout moment.':
      'Clave API personal detectada. Puedes forzar el modo demo abajo en cualquier momento.',
    'Les quatre clés OAuth 1.0a sont détectées. Vous pouvez forcer le mode démo ci-dessous à tout moment.':
      'Las cuatro claves OAuth 1.0a están detectadas. Puedes forzar el modo demo abajo en cualquier momento.',
    'Clés Garmin détectées. Vous pouvez forcer le mode démo ci-dessous à tout moment.':
      'Claves de Garmin detectadas. Puedes forzar el modo demo abajo en cualquier momento.',
    'Tant qu’aucune clé n’est détectée, le mode démo prend le relais sans rien casser.':
      'Mientras no se detecte ninguna clave, el modo demo toma el relevo sin romper nada.',
    'Forcer le mode démo': 'Forzar el modo demo',
    'Utile pour présenter Stride ou tester l’interface sans consommer l’API Garmin, même avec des clés valides.':
      'Útil para presentar Stride o probar la interfaz sin consumir la API de Garmin, incluso con claves válidas.',

    // Weekly goal editor
    'Objectif hebdomadaire': 'Objetivo semanal',
    'Choisissez un cap réaliste : il sert de repère sur le tableau de bord et le graphique de charge.':
      'Elige un objetivo realista: sirve de referencia en el panel y en el gráfico de carga.',
    'Diminuer l’objectif de 5 kilomètres': 'Reducir el objetivo en 5 kilómetros',
    'Objectif hebdomadaire en kilomètres': 'Objetivo semanal en kilómetros',
    'km / semaine': 'km / semana',
    'Augmenter l’objectif de 5 kilomètres': 'Aumentar el objetivo en 5 kilómetros',
    'Curseur de l’objectif hebdomadaire': 'Deslizador del objetivo semanal',
    'Objectifs rapides': 'Objetivos rápidos',
    Annuler: 'Cancelar',
    'Enregistrer l’objectif': 'Guardar objetivo',
    'Objectif enregistré': 'Objetivo guardado',
    'Objectif hebdomadaire enregistré : {draft} km': 'Objetivo semanal guardado: {draft} km',

    // Profile editor
    'Votre profil': 'Tu perfil',
    'Le prénom affiché dans l’accueil, la barre latérale et les messages.':
      'El nombre que se muestra en el inicio, la barra lateral y los mensajes.',
    'Prénom ou pseudo': 'Nombre o apodo',
    'Ex. Alex': 'Ej. Alex',
    Enregistrer: 'Guardar',
    'Le prénom ne peut pas être vide.': 'El nombre no puede estar vacío.',
    '40 caractères maximum. Cette information reste sur cet appareil.':
      'Máximo 40 caracteres. Esta información se queda en este dispositivo.',
    'Bonjour {name} ! Votre prénom est enregistré.': '¡Hola, {name}! Tu nombre está guardado.',

    // Language card
    'Langue de l’interface': 'Idioma de la interfaz',
    'Choisissez la langue des textes, des dates et des unités affichés dans Stride.':
      'Elige el idioma de los textos, fechas y unidades que se muestran en Stride.',

    // Data & preferences
    'Données et préférences': 'Datos y preferencias',
    'Vos données & préférences': 'Tus datos y preferencias',
    'Exportez vos sorties ou repartez d’une base propre, sans toucher au fichier .env.':
      'Exporta tus salidas o empieza de cero sin tocar el archivo .env.',
    'Sorties chargées': 'Salidas cargadas',
    'Cette semaine': 'Esta semana',
    'Objectif restant': 'Objetivo restante',
    'Exporter les sorties en JSON': 'Exportar salidas a JSON',
    'Un fichier lisible contenant le profil, l’objectif et toutes les activités chargées.':
      'Un archivo legible con el perfil, el objetivo y todas las actividades cargadas.',
    Exporter: 'Exportar',
    'Réafficher le message de bienvenue': 'Mostrar de nuevo el mensaje de bienvenida',
    'Le bandeau d’accueil a été masqué sur le tableau de bord.': 'El banner de bienvenida se ha ocultado en el panel.',
    'Le bandeau d’accueil est déjà visible sur le tableau de bord.':
      'El banner de bienvenida ya está visible en el panel.',
    Réafficher: 'Mostrar de nuevo',
    'Réinitialiser les préférences': 'Restablecer preferencias',
    'Objectif, prénom, favoris, mode démo forcé et tutoriel reviennent aux valeurs par défaut.':
      'Objetivo, nombre, favoritos, modo demo forzado y tutorial vuelven a sus valores predeterminados.',
    Confirmer: 'Confirmar',
    Réinitialiser: 'Restablecer',

    // Toasts
    'Exemple de fichier .env copié dans le presse-papiers.': 'Ejemplo de archivo .env copiado al portapapeles.',
    'Copie impossible dans ce navigateur : sélectionnez le texte manuellement.':
      'No se pudo copiar en este navegador: selecciona el texto manualmente.',
    '{count} sortie exportée en JSON.|{count} sorties exportées en JSON.':
      '{count} salida exportada a JSON.|{count} salidas exportadas a JSON.',
    'Préférences réinitialisées : objectif, profil, favoris et tutoriel.':
      'Preferencias restablecidas: objetivo, perfil, favoritos y tutorial.',
    'Le message de bienvenue réapparaîtra sur le tableau de bord.':
      'El mensaje de bienvenida volverá a aparecer en el panel.',
    'Mode démo forcé : les données de test seront utilisées même si Garmin est configuré.':
      'Modo demo forzado: se usarán datos de prueba aunque Garmin esté configurado.',
    'Mode démo désactivé : Stride utilise Garmin dès que les clés sont actives.':
      'Modo demo desactivado: Stride usa Garmin en cuanto las claves están activas.',

    // Garmin guide
    'Guide de connexion Garmin': 'Guía de conexión con Garmin',
    'Brancher votre compte Garmin': 'Conecta tu cuenta de Garmin',
    'Une clé API personnelle, un fichier .env, et vos vraies sorties remplacent la démo.':
      'Una clave API personal, un archivo .env y tus salidas reales sustituyen a la demo.',
    'Créer une clé API personnelle dans Garmin Connect': 'Crear una clave API personal en Garmin Connect',
    'Connectez-vous à Garmin Connect sur le web, ouvrez Profile & Account / Settings (Paramètres) puis Personal API Key. Générez une clé — elle n’est affichée qu’une seule fois — avec une durée de validité de 30, 90, 180 ou 365 jours.':
      'Inicia sesión en Garmin Connect web, abre Profile & Account / Settings (Configuración) y luego Personal API Key. Genera una clave —solo se muestra una vez— con una validez de 30, 90, 180 o 365 días.',
    'Renseigner la clé dans le fichier .env': 'Añadir la clave al archivo .env',
    'Copiez .env.example en .env à la racine du projet et collez votre clé dans GARMIN_PERSONAL_API_KEY (l’alias GARMIN_API_KEY est aussi accepté). Cette valeur reste sur votre ordinateur et n’est jamais envoyée au navigateur.':
      'Copia .env.example a .env en la raíz del proyecto y pega tu clave en GARMIN_PERSONAL_API_KEY (también se acepta el alias GARMIN_API_KEY). Este valor se queda en tu ordenador y nunca se envía al navegador.',
    'Relancer le serveur puis synchroniser': 'Reiniciar el servidor y sincronizar',
    'Redémarrez « npm run dev » (ou « npm start » après « npm run build »). Le serveur échange la clé contre un jeton Bearer valable 24 h, mis en cache en mémoire et renouvelé automatiquement. Le bandeau passe en « Garmin connecté » et le bouton Synchroniser interroge l’API.':
      'Reinicia «npm run dev» (o «npm start» tras «npm run build»). El servidor canjea la clave por un token Bearer válido 24 h, almacenado en caché en memoria y renovado automáticamente. El banner pasa a «Garmin conectado» y el botón Sincronizar consulta la API.',
    'Anticiper l’expiration': 'Anticipar la caducidad',
    'La clé personnelle expire au bout de 30, 90, 180 ou 365 jours selon la durée choisie à sa création. En cas de clé ou de jeton expirés, générez une nouvelle clé dans Garmin Connect puis remplacez-la dans .env avant de redémarrer le serveur. Sans données ou en cas d’erreur, le mode démo reprend automatiquement.':
      'La clave personal caduca a los 30, 90, 180 o 365 días según la validez elegida al crearla. Si la clave o el token han caducado, genera una nueva clave en Garmin Connect, sustitúyela en .env y reinicia el servidor. Sin datos o en caso de error, el modo demo se reanuda automáticamente.',

    // .env snippet
    '# Fichier .env à la racine du projet': '# Archivo .env en la raíz del proyecto',
    '# Recommandé : clé API personnelle Garmin Connect': '# Recomendado: clave API personal de Garmin Connect',
    'GARMIN_PERSONAL_API_KEY=votre_cle_api_personnelle': 'GARMIN_PERSONAL_API_KEY=tu_clave_api_personal',
    '# Options utiles': '# Opciones útiles',
    'GARMIN_DAYS=90          # fenêtre analysée (1 à 365 jours)':
      'GARMIN_DAYS=90          # ventana analizada (1 a 365 días)',
    'GARMIN_MAX_HR=190       # FC max pour le calcul des zones': 'GARMIN_MAX_HR=190       # FC máx para calcular las zonas',
    'GARMIN_MAX_ACTIVITIES=80 # nombre maximal de sorties récupérées':
      'GARMIN_MAX_ACTIVITIES=80 # número máximo de salidas recuperadas',
    'GARMIN_DETAIL_LIMIT=40  # nombre maximal de sorties avec détails':
      'GARMIN_DETAIL_LIMIT=40  # número máximo de salidas con detalles',
    '# GARMIN_DEMO=1         # force le mode démo même avec une clé':
      '# GARMIN_DEMO=1         # fuerza el modo demo incluso con una clave',
    '# API_PORT=8787         # port du serveur Express': '# API_PORT=8787         # puerto del servidor Express',
    '# Alternative héritée : OAuth 1.0a (Garmin Health API)':
      '# Alternativa heredada: OAuth 1.0a (Garmin Health API)',
    '# GARMIN_CLIENT_ID=votre_consumer_key': '# GARMIN_CLIENT_ID=tu_consumer_key',
    '# GARMIN_CLIENT_SECRET=votre_consumer_secret': '# GARMIN_CLIENT_SECRET=tu_consumer_secret',
    '# GARMIN_ACCESS_TOKEN=votre_access_token': '# GARMIN_ACCESS_TOKEN=tu_access_token',
    '# GARMIN_ACCESS_TOKEN_SECRET=votre_access_token_secret':
      '# GARMIN_ACCESS_TOKEN_SECRET=tu_access_token_secret',
    Copié: 'Copiado',
    Copier: 'Copiar',
    'À savoir :': 'Para tener en cuenta:',
    'L’accès aux données dépend de la disponibilité de la Garmin Connect Personal API. Le tracé GPS et les splits peuvent être partiels ; Garmin n’expose ni le matériel, ni le VO2 max, ni les records personnels via l’API. Sans clé valide, Stride reste pleinement utilisable en mode démo.':
      'El acceso a los datos depende de la disponibilidad de Garmin Connect Personal API. El trazado GPS y los parciales pueden ser parciales; Garmin no expone material, VO2 máx ni récords personales a través de la API. Sin una clave válida, Stride sigue siendo totalmente utilizable en modo demo.',

    // Legacy OAuth section
    'Alternative héritée : Garmin Health API (OAuth 1.0a)': 'Alternativa heredada: Garmin Health API (OAuth 1.0a)',
    'Optionnelle et réservée aux partenaires approuvés du Garmin Connect Developer Program, cette méthode n’est utilisée que si aucune clé API personnelle n’est définie. Si les deux sont présentes, la clé personnelle prime. Renseignez les quatre variables suivantes dans .env :':
      'Opcional y reservada a socios aprobados de Garmin Connect Developer Program, este método solo se usa si no hay ninguna clave API personal definida. Si ambas están presentes, prevalece la clave personal. Rellena las cuatro variables siguientes en .env:',
    'Le flux OAuth 1.0a exige une application approuvée et un jeton utilisateur obtenu via le flux d’autorisation Garmin.':
      'El flujo OAuth 1.0a requiere una aplicación aprobada y un token de usuario obtenido mediante el flujo de autorización de Garmin.',

    // Server details
    'Ce que fait le serveur Express': 'Qué hace el servidor Express',
    'Le serveur échange la clé personnelle contre un jeton Bearer valable 24 h, mis en cache en mémoire et renouvelé automatiquement, puis interroge la liste et les détails d’activités de la Garmin Connect Personal API. En mode hérité, il signe chaque requête en OAuth 1.0a (HMAC-SHA1) et appelle les endpoints':
      'El servidor canjea la clave personal por un token Bearer válido 24 h, almacenado en caché en memoria y renovado automáticamente, y luego consulta la lista y los detalles de actividades de Garmin Connect Personal API. En modo heredado, firma cada petición con OAuth 1.0a (HMAC-SHA1) y llama a los endpoints',
    et: 'y',
    'Les activités sont normalisées pour l’interface puis mises en cache cinq minutes. Routes exposées au navigateur :':
      'Las actividades se normalizan para la interfaz y se guardan en caché cinco minutos. Rutas expuestas al navegador:',
    ' ; aucun secret n’y figure.': '; ningún secreto aparece ahí.',

    // Environment variables list
    'Variables d’environnement disponibles': 'Variables de entorno disponibles',
    ' — clé API personnelle Garmin Connect (recommandée ; alias : GARMIN_API_KEY).':
      ' — clave API personal de Garmin Connect (recomendada; alias: GARMIN_API_KEY).',
    ' — consumer key OAuth 1.0a de l’application Garmin (alternative héritée).':
      ' — consumer key OAuth 1.0a de la aplicación de Garmin (alternativa heredada).',
    ' — consumer secret OAuth 1.0a associé.': ' — consumer secret OAuth 1.0a asociado.',
    ' — access token OAuth 1.0a de l’utilisateur Garmin.': ' — access token OAuth 1.0a del usuario de Garmin.',
    ' — secret de l’access token OAuth 1.0a.': ' — secreto del access token OAuth 1.0a.',
    ' — force le mode démo côté serveur.': ' — fuerza el modo demo en el servidor.',
    ' — profondeur de l’historique récupéré (1 à 365 jours).': ' — profundidad del historial recuperado (1 a 365 días).',
    ' — FC max de référence pour les zones cardiaques.': ' — FC máx de referencia para las zonas cardíacas.',
    ' — nombre maximal de sorties récupérées (80 par défaut).':
      ' — número máximo de salidas recuperadas (80 por defecto).',
    ' — nombre maximal de sorties avec détails complets (40 par défaut).':
      ' — número máximo de salidas con detalles completos (40 por defecto).',
    ' — base de la Garmin Connect Personal API (par défaut https://personal.connectapi.garmin.com).':
      ' — base de Garmin Connect Personal API (por defecto https://personal.connectapi.garmin.com).',
    ' — base de la Garmin Health API héritée (par défaut https://apis.garmin.com).':
      ' — base de la Garmin Health API heredada (por defecto https://apis.garmin.com).',
    ' — port du serveur Express.': ' — puerto del servidor Express.',

    // FAQ
    'Questions fréquentes': 'Preguntas frecuentes',
    'Les réponses aux petites hésitations du quotidien.': 'Respuestas a las pequeñas dudas del día a día.',
    'Pourquoi mes sorties Garmin n’apparaissent-elles pas ?': '¿Por qué no aparecen mis salidas de Garmin?',
    'Stride interroge la Garmin Connect Personal API sur la fenêtre définie par GARMIN_DAYS (90 jours par défaut). Si la clé personnelle a expiré ou été révoquée, si l’accès à l’API est indisponible ou si aucune course n’a été enregistrée sur la période, l’application bascule sur les données de démo. Les messages détaillés s’affichent dans la carte « Connexion Garmin » ci-dessus.':
      'Stride consulta Garmin Connect Personal API en la ventana definida por GARMIN_DAYS (90 días por defecto). Si la clave personal ha caducado o se ha revocado, si el acceso a la API no está disponible o no se ha registrado ninguna carrera en el periodo, la aplicación pasa a los datos de demo. Los mensajes detallados aparecen en la tarjeta «Conexión Garmin» de arriba.',
    'Quelles données Garmin sont disponibles ?': '¿Qué datos de Garmin están disponibles?',
    'Stride récupère les activités de course, leurs résumés et, selon la disponibilité de l’API, les détails utiles (fréquence cardiaque, allure, dénivelé, tracé GPS, splits). L’accès aux données dépend de la disponibilité de la Garmin Connect Personal API : le tracé GPS et les splits peuvent être partiels, et Garmin n’expose ni le matériel, ni le VO2 max, ni les records personnels via cette API.':
      'Stride recupera las actividades de carrera, sus resúmenes y, según la disponibilidad de la API, los detalles útiles (frecuencia cardíaca, ritmo, desnivel, trazado GPS, parciales). El acceso a los datos depende de la disponibilidad de Garmin Connect Personal API: el trazado GPS y los parciales pueden ser parciales, y Garmin no expone material, VO2 máx ni récords personales a través de esta API.',
    'Où sont stockées mes données et mes préférences ?': '¿Dónde se guardan mis datos y preferencias?',
    'Les clés Garmin restent dans le fichier .env, lu uniquement par le serveur Express. Le navigateur ne stocke que des préférences locales (objectif hebdomadaire, prénom, favoris, vue des sorties) et jamais aucun secret. Les activités Garmin sont mises en cache cinq minutes en mémoire côté serveur.':
      'Las claves de Garmin se quedan en el archivo .env, que solo lee el servidor Express. El navegador solo guarda preferencias locales (objetivo semanal, nombre, favoritos, vista de salidas) y nunca ningún secreto. Las actividades de Garmin se guardan en caché cinco minutos en la memoria del servidor.',
    'Le mode démo est-il réaliste ?': '¿Es realista el modo demo?',
    'Oui : 12 semaines de sorties sont générées de façon déterministe autour de la date du jour, avec traces GPS parisiennes, profils d’allure, zones cardiaques, splits, météo et notes. Vous pouvez ainsi tester toutes les vues sans aucune clé.':
      'Sí: se generan 12 semanas de salidas de forma determinista alrededor de la fecha actual, con trazados GPS parisinos, perfiles de ritmo, zonas cardíacas, parciales, meteorología y notas. Así puedes probar todas las vistas sin ninguna clave.',
    'Comment sont calculées les zones cardiaques ?': '¿Cómo se calculan las zonas cardíacas?',
    'Les zones suivent un modèle simple en pourcentage de la FC max de référence (GARMIN_MAX_HR, 190 bpm par défaut) : 50–60 %, 60–70 %, 70–80 %, 80–90 % puis 90–100 %. Pour un cardio plus précis, ajustez GARMIN_MAX_HR à votre valeur réelle.':
      'Las zonas siguen un modelo simple basado en el porcentaje de la FC máx de referencia (GARMIN_MAX_HR, 190 bpm por defecto): 50–60 %, 60–70 %, 70–80 %, 80–90 % y 90–100 %. Para un pulso más preciso, ajusta GARMIN_MAX_HR a tu valor real.',

    // Goal preview
    'Aperçu de l’objectif': 'Vista previa del objetivo',
    'Aperçu de la semaine en cours': 'Vista previa de la semana actual',
    'Objectif hebdomadaire déjà validé.': 'Objetivo semanal ya conseguido.',
    'Encore {km} km pour atteindre {goal} km.': 'Faltan {km} km para llegar a {goal} km.',
    'Première sortie : lancez la semaine vers {goal} km.': 'Primera salida: arranca la semana hacia los {goal} km.',
    'Semaine du {start} · {runs} · {km} km parcourus.':
      'Semana del {start} · {runs} · {km} km recorridos.',
    'Les jours de repos comptent aussi : la régularité revient vite.':
      'Los días de descanso también cuentan: la regularidad vuelve pronto.',
    'Ouvrir le tableau de bord': 'Abrir el panel',
  },
};

export default bundle;

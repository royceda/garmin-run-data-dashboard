import type { MessageBundle } from './index';

const bundle: MessageBundle = {
  en: {
    // Navigation / topbar
    'Tableau de bord': 'Dashboard',
    'Mes sorties': 'My runs',
    'Analyse de sortie': 'Run analysis',
    Calendrier: 'Calendar',
    'Records personnels': 'Personal records',
    Réglages: 'Settings',
    Records: 'Records',
    Stride: 'Stride',
    Garmin: 'Garmin',
    Démo: 'Demo',
    'Ouvrir le menu': 'Open menu',
    'Stride — accueil': 'Stride — home',
    'Fil d’Ariane': 'Breadcrumb',
    'Garmin connecté': 'Garmin connected',
    'Mode démonstration': 'Demo mode',
    'Mode démo': 'Demo mode',
    '{mode} — gérer la connexion': '{mode} — manage connection',
    'Données de démo': 'Demo data',
    'Dernière synchronisation': 'Last sync',
    'Maj {time}': 'Updated {time}',
    'Synchroniser les activités': 'Sync activities',
    'Synchro…': 'Syncing…',
    Synchroniser: 'Sync',
    'Ouvrir l’aide et le guide de démarrage': 'Open help and getting started guide',

    // Sidebar
    'Navigation principale': 'Main navigation',
    'Stride — retour au tableau de bord': 'Stride — back to dashboard',
    'Fermer le menu': 'Close menu',
    Sections: 'Sections',
    'Espace coureur': 'Runner space',
    'Votre espace': 'Your space',
    'Aide & démarrage': 'Help & getting started',
    'Synchro {time}': 'Sync {time}',
    'Données de test réalistes': 'Realistic test data',
    'Gérer la connexion Garmin': 'Manage Garmin connection',
    'Coureur · {mode}': 'Runner · {mode}',

    // Help modal
    'Guide de démarrage': 'Getting started guide',
    'Stride en 3 étapes': 'Stride in 3 steps',
    'Configurer Garmin': 'Set up Garmin',
    'C’est parti': 'Let’s go',
    'Choisissez votre période': 'Choose your period',
    'Basculez entre les vues Semaine, Mois et Année du tableau de bord, puis naviguez avec les flèches autour de la date. Le graphique de charge résume les deux derniers mois.':
      'Switch between the dashboard’s Week, Month and Year views, then navigate around the date with the arrows. The load chart summarises the last two months.',
    'Ouvrez une sortie': 'Open a run',
    'Cliquez sur une carte, une ligne de la liste ou un jour du calendrier : vous y trouverez la FC, l’allure, le parcours, les splits et les zones cardiaques.':
      'Click a card, a list row or a calendar day: you’ll find heart rate, pace, route, splits and heart-rate zones.',
    'Changez de point de vue': 'Change your view',
    'Le Tableau de bord synthétise (semaine, mois ou année), Mes sorties liste tout, le Calendrier montre le mois et Records affiche vos meilleures performances avec votre classement mondial estimé.':
      'The Dashboard summarises (week, month or year), My runs lists everything, the Calendar shows the month and Records displays your best performances with your estimated world ranking.',
    'Vous découvrez Stride ?': 'New to Stride?',
    'Sans clé API, l’application utilise des données de démonstration réalistes. Pour vos vraies sorties, créez une clé API personnelle dans Garmin Connect (Paramètres → Personal API Key), puis, dans le fichier':
      'Without an API key, the app uses realistic demo data. For your real runs, create a personal API key in Garmin Connect (Settings → Personal API Key), then, in the',
    'renseignez la variable': 'enter the variable',
    'L’API Garmin Health (OAuth 1.0a) reste prise en charge en option. Tout est expliqué dans':
      'The Garmin Health API (OAuth 1.0a) is still supported as an option. Everything is explained in',
    'Astuce : l’objectif hebdomadaire se modifie depuis le tableau de bord.':
      'Tip: you can change the weekly goal from the dashboard.',

    // Goal modal
    'Objectif hebdomadaire mis à jour : {km} km': 'Weekly goal updated: {km} km',
    'Cap sur la semaine': 'Focus on the week',
    'Quel est votre objectif ?': 'What is your goal?',
    'Choisissez une distance hebdomadaire réaliste. Stride suit votre progression et vous indique ce qu’il reste à parcourir.':
      'Pick a realistic weekly distance. Stride tracks your progress and shows how far you have left to run.',
    'Diminuer l’objectif de 5 kilomètres': 'Decrease goal by 5 kilometres',
    'Augmenter l’objectif de 5 kilomètres': 'Increase goal by 5 kilometres',
    'Objectif hebdomadaire en kilomètres': 'Weekly goal in kilometres',
    'km / semaine': 'km / week',
    'Curseur de l’objectif hebdomadaire': 'Weekly goal slider',
    'Objectifs rapides': 'Quick goals',
    'À titre de repère, courir 40 km par semaine correspond à 4 sorties de 8 à 12 km.':
      'As a guide, running 40 km a week equals 4 runs of 8 to 12 km.',
    Annuler: 'Cancel',
    'Enregistrer l’objectif': 'Save goal',

    // Toast
    'Masquer la notification': 'Dismiss notification',

    // App loader
    'On prépare votre foulée…': 'Preparing your stride…',

    // Error boundary
    Oups: 'Oops',
    'Un virage a été manqué.': 'A turn was missed.',
    'Une erreur inattendue a interrompu l’affichage du tableau de bord. Vos données locales ne sont pas affectées.':
      'An unexpected error interrupted the dashboard. Your local data is unaffected.',
    'Recharger Stride': 'Reload Stride',

    // 404 page
    'Page introuvable': 'Page not found',
    'Hors trajectoire': 'Off track',
    'Ce kilomètre n’existe pas.': 'That kilometre doesn’t exist.',
    'La page que vous cherchez a été déplacée, ou l’adresse contient une faute de frappe. Pas de panique : votre entraînement, lui, est bien là.':
      'The page you are looking for has moved, or the address contains a typo. Don’t worry: your training is still here.',
    'Retour au tableau de bord': 'Back to dashboard',
    'Voir mes sorties': 'View my runs',
    'Ouvrir le calendrier': 'Open calendar',

    // Run items
    Distance: 'Distance',
    Allure: 'Pace',
    'FC moy.': 'Avg HR',
    Dénivelé: 'Elevation',
    Détails: 'Details',
    'Sortie précédente': 'Previous run',
    'Sortie suivante': 'Next run',
    km: 'km',
    '/km': '/km',
    bpm: 'bpm',
    '{elevation} m D+': '{elevation} m gain',

    // Goal ring
    '{value} kilomètres sur {goal} parcourus, {percent} % de l’objectif':
      '{value} kilometres out of {goal} covered, {percent}% of the goal',
    'de l’objectif': 'of the goal',

    // Modal
    Fermer: 'Close',

    // Brand
    'Running lab': 'Running lab',
  },
  es: {
    // Navigation / topbar
    'Tableau de bord': 'Panel',
    'Mes sorties': 'Mis salidas',
    'Analyse de sortie': 'Análisis de salida',
    Calendrier: 'Calendario',
    'Records personnels': 'Récords personales',
    Réglages: 'Ajustes',
    Records: 'Récords',
    Stride: 'Stride',
    Garmin: 'Garmin',
    Démo: 'Demo',
    'Ouvrir le menu': 'Abrir el menú',
    'Stride — accueil': 'Stride — inicio',
    'Fil d’Ariane': 'Ruta de navegación',
    'Garmin connecté': 'Garmin conectado',
    'Mode démonstration': 'Modo demostración',
    'Mode démo': 'Modo demo',
    '{mode} — gérer la connexion': '{mode} — gestionar la conexión',
    'Données de démo': 'Datos de demo',
    'Dernière synchronisation': 'Última sincronización',
    'Maj {time}': 'Act. {time}',
    'Synchroniser les activités': 'Sincronizar actividades',
    'Synchro…': 'Sincronizando…',
    Synchroniser: 'Sincronizar',
    'Ouvrir l’aide et le guide de démarrage': 'Abrir la ayuda y la guía de inicio',

    // Sidebar
    'Navigation principale': 'Navegación principal',
    'Stride — retour au tableau de bord': 'Stride — volver al panel',
    'Fermer le menu': 'Cerrar el menú',
    Sections: 'Secciones',
    'Espace coureur': 'Espacio del corredor',
    'Votre espace': 'Tu espacio',
    'Aide & démarrage': 'Ayuda y primeros pasos',
    'Synchro {time}': 'Sincronización {time}',
    'Données de test réalistes': 'Datos de prueba realistas',
    'Gérer la connexion Garmin': 'Gestionar la conexión con Garmin',
    'Coureur · {mode}': 'Corredor · {mode}',

    // Help modal
    'Guide de démarrage': 'Guía de inicio',
    'Stride en 3 étapes': 'Stride en 3 pasos',
    'Configurer Garmin': 'Configurar Garmin',
    'C’est parti': 'Vamos',
    'Choisissez votre période': 'Elige tu período',
    'Basculez entre les vues Semaine, Mois et Année du tableau de bord, puis naviguez avec les flèches autour de la date. Le graphique de charge résume les deux derniers mois.':
      'Cambia entre las vistas Semana, Mes y Año del panel y navega con las flechas alrededor de la fecha. El gráfico de carga resume los dos últimos meses.',
    'Ouvrez une sortie': 'Abre una salida',
    'Cliquez sur une carte, une ligne de la liste ou un jour du calendrier : vous y trouverez la FC, l’allure, le parcours, les splits et les zones cardiaques.':
      'Haz clic en una tarjeta, una fila de la lista o un día del calendario: encontrarás la FC, el ritmo, el recorrido, los parciales y las zonas cardiacas.',
    'Changez de point de vue': 'Cambia de punto de vista',
    'Le Tableau de bord synthétise (semaine, mois ou année), Mes sorties liste tout, le Calendrier montre le mois et Records affiche vos meilleures performances avec votre classement mondial estimé.':
      'El Panel resume (semana, mes o año), Mis salidas lo lista todo, el Calendario muestra el mes y Récords muestra tus mejores marcas con tu clasificación mundial estimada.',
    'Vous découvrez Stride ?': '¿Descubres Stride?',
    'Sans clé API, l’application utilise des données de démonstration réalistes. Pour vos vraies sorties, créez une clé API personnelle dans Garmin Connect (Paramètres → Personal API Key), puis, dans le fichier':
      'Sin clave API, la aplicación usa datos de demostración realistas. Para tus salidas reales, crea una clave API personal en Garmin Connect (Ajustes → Personal API Key) y, en el archivo',
    'renseignez la variable': 'introduce la variable',
    'L’API Garmin Health (OAuth 1.0a) reste prise en charge en option. Tout est expliqué dans':
      'La API Garmin Health (OAuth 1.0a) sigue siendo compatible como opción. Todo está explicado en',
    'Astuce : l’objectif hebdomadaire se modifie depuis le tableau de bord.':
      'Consejo: el objetivo semanal se modifica desde el panel.',

    // Goal modal
    'Objectif hebdomadaire mis à jour : {km} km': 'Objetivo semanal actualizado: {km} km',
    'Cap sur la semaine': 'Rumbo a la semana',
    'Quel est votre objectif ?': '¿Cuál es tu objetivo?',
    'Choisissez une distance hebdomadaire réaliste. Stride suit votre progression et vous indique ce qu’il reste à parcourir.':
      'Elige una distancia semanal realista. Stride sigue tu progreso y te indica lo que falta por recorrer.',
    'Diminuer l’objectif de 5 kilomètres': 'Reducir el objetivo en 5 kilómetros',
    'Augmenter l’objectif de 5 kilomètres': 'Aumentar el objetivo en 5 kilómetros',
    'Objectif hebdomadaire en kilomètres': 'Objetivo semanal en kilómetros',
    'km / semaine': 'km / semana',
    'Curseur de l’objectif hebdomadaire': 'Control deslizante del objetivo semanal',
    'Objectifs rapides': 'Objetivos rápidos',
    'À titre de repère, courir 40 km par semaine correspond à 4 sorties de 8 à 12 km.':
      'Como referencia, correr 40 km por semana equivale a 4 salidas de 8 a 12 km.',
    Annuler: 'Cancelar',
    'Enregistrer l’objectif': 'Guardar objetivo',

    // Toast
    'Masquer la notification': 'Ocultar la notificación',

    // App loader
    'On prépare votre foulée…': 'Preparando tu zancada…',

    // Error boundary
    Oups: 'Vaya',
    'Un virage a été manqué.': 'Se ha pasado un giro.',
    'Une erreur inattendue a interrompu l’affichage du tableau de bord. Vos données locales ne sont pas affectées.':
      'Un error inesperado interrumpió la visualización del panel. Tus datos locales no se han visto afectados.',
    'Recharger Stride': 'Recargar Stride',

    // 404 page
    'Page introuvable': 'Página no encontrada',
    'Hors trajectoire': 'Fuera de ruta',
    'Ce kilomètre n’existe pas.': 'Ese kilómetro no existe.',
    'La page que vous cherchez a été déplacée, ou l’adresse contient une faute de frappe. Pas de panique : votre entraînement, lui, est bien là.':
      'La página que buscas se ha movido o la dirección tiene una errata. No te preocupes: tu entrenamiento sigue aquí.',
    'Retour au tableau de bord': 'Volver al panel',
    'Voir mes sorties': 'Ver mis salidas',
    'Ouvrir le calendrier': 'Abrir el calendario',

    // Run items
    Distance: 'Distancia',
    Allure: 'Ritmo',
    'FC moy.': 'FC med.',
    Dénivelé: 'Desnivel',
    Détails: 'Detalles',
    'Sortie précédente': 'Salida anterior',
    'Sortie suivante': 'Salida siguiente',
    km: 'km',
    '/km': '/km',
    bpm: 'bpm',
    '{elevation} m D+': '{elevation} m D+',

    // Goal ring
    '{value} kilomètres sur {goal} parcourus, {percent} % de l’objectif':
      '{value} kilómetros de {goal} recorridos, {percent} % del objetivo',
    'de l’objectif': 'del objetivo',

    // Modal
    Fermer: 'Cerrar',

    // Brand
    'Running lab': 'Running lab',
  },
};

export default bundle;

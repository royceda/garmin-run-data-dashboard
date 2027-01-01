import type { MessageBundle } from './index';

const bundle: MessageBundle = {
  en: {
    // Run types
    Endurance: 'Endurance',
    'Allure facile, construction du socle aérobie.': 'Easy pace, building the aerobic base.',
    Fractionné: 'Intervals',
    'Répétitions rapides pour développer la vitesse.': 'Fast repeats to build speed.',
    Tempo: 'Tempo',
    'Effort soutenu au seuil lactique.': 'Sustained effort at lactate threshold.',
    Récupération: 'Recovery',
    'Footing très souple pour récupérer.': 'Very gentle jog to recover.',
    'Sortie longue': 'Long run',
    'Le rendez-vous endurance de la semaine.': 'The weekly endurance session.',
    Trail: 'Trail',
    'Du dénivelé, des sentiers et de l’aventure.': 'Elevation, trails and adventure.',

    // Heart-rate zones
    Aérobie: 'Aerobic',
    Seuil: 'Threshold',
    'VO2 max': 'VO2 max',
    '50–60 % FC max': '50–60% max HR',
    '60–70 % FC max': '60–70% max HR',
    '70–80 % FC max': '70–80% max HR',
    '80–90 % FC max': '80–90% max HR',
    '90–100 % FC max': '90–100% max HR',

    // World tiers
    Élite: 'Elite',
    'Très avancé': 'Highly advanced',
    Avancé: 'Advanced',
    Confirmé: 'Accomplished',
    Intermédiaire: 'Intermediate',
    Loisir: 'Recreational',
    Débutant: 'Beginner',
    'Niveau international / national': 'International / national level',
    'Top 5 % des coureurs': 'Top 5% of runners',
    'Très solide allure régulière': 'Very solid, steady pacing',
    'Au-dessus de la moyenne mondiale': 'Above the global average',
    'Dans le cœur du peloton': 'In the heart of the pack',
    'Belle régularité d’endurance': 'Great endurance consistency',
    'En pleine progression': 'Making great progress',

    // Record distances
    '1 km': '1 km',
    '5 km': '5 km',
    '10 km': '10 km',
    'Semi-marathon': 'Half marathon',
    Marathon: 'Marathon',
    '21,1 km': '21.1 km',
    '42,2 km': '42.2 km',
    'Vitesse pure et capacité anaérobie': 'Pure speed and anaerobic capacity',
    'Référence rapide d’endurance intense': 'Fast benchmark for intense endurance',
    'Le classique du seuil et de la régularité': 'The classic threshold and consistency test',
    'Équilibre entre allure soutenue et fond': 'Balance of sustained pace and stamina',
    'L’épreuve reine de l’endurance': 'The ultimate endurance event',

    // Weather
    'Ciel dégagé': 'Clear sky',
    Éclaircies: 'Sunny spells',
    Couvert: 'Overcast',
    'Pluie fine': 'Light rain',
    Venteux: 'Windy',

    // Dates
    "Aujourd'hui": 'Today',
    Hier: 'Yesterday',
    Demain: 'Tomorrow',

    // Misc shared
    Coureur: 'Runner',
    'Stride — Tableau de bord running': 'Stride — Running dashboard',
    '{description} Allure cible : {pace} /km.': '{description} Target pace: {pace} /km.',

    // Demo titles
    'Endurance matinale': 'Morning endurance',
    'Réveil en douceur': 'Gentle wake-up',
    'Footing du lundi': 'Monday jog',
    'Endurance tranquille': 'Easy endurance',
    'Sortie aérobie': 'Aerobic run',
    'Fractionné au parc': 'Park intervals',
    'Séance VMA 30/30': '30/30 speed session',
    'Répétitions à bloc': 'All-out repeats',
    'Fractionné sur piste': 'Track intervals',
    'Séance vitesse': 'Speed session',
    'Tempo sur les quais': 'Riverside tempo',
    'Allure seuil': 'Threshold pace',
    'Tempo progressif': 'Progressive tempo',
    'Seuil au parc': 'Park threshold run',
    'Sortie tempo': 'Tempo run',
    'Récupération active': 'Active recovery',
    'Footing léger': 'Easy jog',
    Décrassage: 'Shake-out run',
    'Récup en douceur': 'Gentle recovery',
    'Footing de récupération': 'Recovery jog',
    'Sortie longue du dimanche': 'Sunday long run',
    'Long run matinal': 'Morning long run',
    'Sortie longue progressive': 'Progressive long run',
    'Endurance fondamentale': 'Base endurance',
    'Grande boucle': 'Big loop',
    'Trail des reliefs': 'Hilly trail',
    'Sortie nature': 'Trail outing',
    'Trail vallonné': 'Rolling trail',
    'Exploration forestière': 'Forest exploration',
    'Boucle sauvage': 'Wild loop',

    // Demo notes
    'Jambes légères après la séance de mercredi. Allure très souple, je me suis fait plaisir.':
      'Light legs after Wednesday’s session. Very easy pace, I really enjoyed it.',
    'Séance de récupération sans forcer. La respiration est facile et la foulée relâchée.':
      'Recovery session without pushing. Breathing came easily and my stride felt relaxed.',
    'Petit footing pour évacuer les courbatures. Objectif : rester dans le vert.':
      'Short jog to flush out the aches. Goal: stay in the green.',
    'Bonne sensation, allure régulière et respiration facile. Le cardio est resté très stable.':
      'Felt good, steady pace and easy breathing. Heart rate stayed very stable.',
    'Footing matinal sous une lumière parfaite. J’ai laissé les jambes tourner sans regarder la montre.':
      'Morning jog in perfect light. Let my legs cruise without looking at the watch.',
    'Séance facile maîtrisée du début à la fin. Un bon socle pour la suite du plan.':
      'Easy session controlled from start to finish. A solid base for the rest of the plan.',
    'Séance exigeante mais les répétitions sont passées à l’allure cible. Fin de séance difficile.':
      'Demanding session but the repeats hit target pace. Tough finish.',
    'Chaque fraction a été tenue. Le retour au calme a permis de faire redescendre le cardio.':
      'Every rep was held. The cool-down brought my heart rate back down.',
    'Gros travail de vitesse aujourd’hui. Les sensations étaient bonnes malgré une fin de séance dans le rouge.':
      'Big speed workout today. Felt good despite a finish deep in the red.',
    'Allure seuil tenue sur toute la portion tempo. Un peu de marge sur la fin.':
      'Held threshold pace through the whole tempo block. A little margin left at the end.',
    'Séance tempo propre, avec une belle régularité. Le cardio monte vite mais reste sous contrôle.':
      'Clean tempo session with great consistency. Heart rate rose quickly but stayed under control.',
    'Tempo progressif terminé fort. Les jambes répondaient bien dans les derniers kilomètres.':
      'Progressive tempo finished strong. Legs responded well in the final kilometres.',
    'Sortie longue bouclée sans difficulté. Le ravitaillement et la gestion de l’allure étaient bons.':
      'Long run completed without trouble. Fueling and pacing were on point.',
    'Belle endurance aujourd’hui. Le finish un peu plus rapide montre que la forme est là.':
      'Great endurance today. The slightly faster finish shows the fitness is there.',
    'Longue sortie régulière, avec une météo idéale. Les jambes ont bien encaissé la durée.':
      'Steady long run in ideal weather. Legs handled the distance well.',
    'Du dénivelé, de beaux sentiers et une vue magnifique. Les montées piquent mais quel plaisir.':
      'Elevation, beautiful trails and stunning views. The climbs sting, but what a joy.',
    'Sortie nature très exigeante. La gestion de l’effort dans les côtes était la clé.':
      'Very demanding trail outing. Managing effort on the climbs was key.',
    'Boucle sauvage avec du relief. J’ai marché dans les pentes les plus raides pour préserver le cardio.':
      'Wild loop with plenty of climbing. I hiked the steepest parts to protect my heart rate.',

    // Data loading / mode messages
    'Chargement des données…': 'Loading data…',
    'Activités synchronisées depuis Garmin Connect.': 'Activities synced from Garmin Connect.',
    'Données synchronisées depuis Garmin Connect.': 'Data synced from Garmin Connect.',
    'Garmin Connect': 'Garmin Connect',
    'Activités synchronisées depuis Garmin Health API.': 'Activities synced from the Garmin Health API.',
    'Aucune activité Garmin sur la période : les données de démonstration sont affichées.':
      'No Garmin activities in this period: showing demo data.',
    'La synchronisation Garmin a échoué : les données de démonstration prennent le relais.':
      'Garmin sync failed: falling back to demo data.',
    'Clé API refusée par Garmin (401) : vérifiez ou régénérez votre clé API personnelle dans Garmin Connect.':
      'API key rejected by Garmin (401): check or regenerate your Personal API key in Garmin Connect.',
    'Clé API refusée par Garmin (401) : vérifiez ou régénérez votre clé dans Garmin Connect.':
      'API key rejected by Garmin (401): check or regenerate your key in Garmin Connect.',
    'Clé API personnelle refusée par Garmin (401). Vérifiez ou régénérez votre clé dans Garmin Connect.':
      'Personal API key rejected by Garmin (401). Check or regenerate your key in Garmin Connect.',
    'Clé API refusée par Garmin (401). Vérifiez ou régénérez votre clé API personnelle dans Garmin Connect.':
      'API key rejected by Garmin (401). Check or regenerate your Personal API key in Garmin Connect.',
    'La synchronisation Garmin a échoué : les données de démonstration sont affichées.':
      'Garmin sync failed: demo data is being shown.',
    'Mode démo activé manuellement : données de test réalistes.':
      'Demo mode enabled manually: realistic test data.',
    'Serveur API injoignable : Stride utilise les données de démonstration.':
      'API server unreachable: Stride is using demo data.',
    'Mode démo forcé côté serveur : données de test réalistes.':
      'Demo mode forced by the server: realistic test data.',
    'Aucune clé Garmin détectée : découverte avec des données de démo.':
      'No Garmin key detected: explore with demo data.',
    'Activités Garmin synchronisées': 'Garmin activities synced',
    'Données de démonstration actualisées': 'Demo data refreshed',
    'Requête {url} échouée ({status})': 'Request to {url} failed ({status})',
    'Réponse /api/status invalide': 'Invalid /api/status response',
    'Réponse /api/activities invalide': 'Invalid /api/activities response',

    // Server-provided status messages (fallback when shown in UI)
    'Garmin Connect Personal API connectée par clé API. Les activités sont synchronisées à la demande.':
      'Garmin Connect Personal API connected with an API key. Activities sync on demand.',
    'Garmin Health API connectée (OAuth 1.0a). Les activités sont synchronisées à la demande.':
      'Garmin Health API connected (OAuth 1.0a). Activities sync on demand.',
    'Mode démo forcé via GARMIN_DEMO.': 'Demo mode forced via GARMIN_DEMO.',
    'Clés Garmin présentes mais mode direct inactif.': 'Garmin keys present but live mode is inactive.',
    'Aucune clé Garmin détectée : Stride utilise les données de démonstration.':
      'No Garmin key detected: Stride is using demo data.',
  },
  es: {
    // Run types
    Endurance: 'Resistencia',
    'Allure facile, construction du socle aérobie.': 'Ritmo fácil, construcción de la base aeróbica.',
    Fractionné: 'Series',
    'Répétitions rapides pour développer la vitesse.': 'Repeticiones rápidas para desarrollar la velocidad.',
    Tempo: 'Tempo',
    'Effort soutenu au seuil lactique.': 'Esfuerzo sostenido en el umbral láctico.',
    Récupération: 'Recuperación',
    'Footing très souple pour récupérer.': 'Trote muy suave para recuperarse.',
    'Sortie longue': 'Tirada larga',
    'Le rendez-vous endurance de la semaine.': 'La cita de resistencia de la semana.',
    Trail: 'Trail',
    'Du dénivelé, des sentiers et de l’aventure.': 'Desnivel, senderos y aventura.',

    // Heart-rate zones
    Aérobie: 'Aeróbica',
    Seuil: 'Umbral',
    'VO2 max': 'VO2 máx',
    '50–60 % FC max': '50–60 % FC máx',
    '60–70 % FC max': '60–70 % FC máx',
    '70–80 % FC max': '70–80 % FC máx',
    '80–90 % FC max': '80–90 % FC máx',
    '90–100 % FC max': '90–100 % FC máx',

    // World tiers
    Élite: 'Élite',
    'Très avancé': 'Muy avanzado',
    Avancé: 'Avanzado',
    Confirmé: 'Consolidado',
    Intermédiaire: 'Intermedio',
    Loisir: 'Aficionado',
    Débutant: 'Principiante',
    'Niveau international / national': 'Nivel internacional / nacional',
    'Top 5 % des coureurs': 'Top 5 % de corredores',
    'Très solide allure régulière': 'Ritmo muy sólido y regular',
    'Au-dessus de la moyenne mondiale': 'Por encima de la media mundial',
    'Dans le cœur du peloton': 'En pleno pelotón',
    'Belle régularité d’endurance': 'Gran regularidad de resistencia',
    'En pleine progression': 'En plena progresión',

    // Record distances
    '1 km': '1 km',
    '5 km': '5 km',
    '10 km': '10 km',
    'Semi-marathon': 'Media maratón',
    Marathon: 'Maratón',
    '21,1 km': '21,1 km',
    '42,2 km': '42,2 km',
    'Vitesse pure et capacité anaérobie': 'Velocidad pura y capacidad anaeróbica',
    'Référence rapide d’endurance intense': 'Referencia rápida de resistencia intensa',
    'Le classique du seuil et de la régularité': 'El clásico del umbral y la regularidad',
    'Équilibre entre allure soutenue et fond': 'Equilibrio entre ritmo sostenido y fondo',
    'L’épreuve reine de l’endurance': 'La prueba reina de la resistencia',

    // Weather
    'Ciel dégagé': 'Cielo despejado',
    Éclaircies: 'Claros',
    Couvert: 'Cubierto',
    'Pluie fine': 'Llovizna',
    Venteux: 'Ventoso',

    // Dates
    "Aujourd'hui": 'Hoy',
    Hier: 'Ayer',
    Demain: 'Mañana',

    // Misc shared
    Coureur: 'Corredor',
    'Stride — Tableau de bord running': 'Stride — Panel de running',
    '{description} Allure cible : {pace} /km.': '{description} Ritmo objetivo: {pace} /km.',

    // Demo titles
    'Endurance matinale': 'Resistencia matinal',
    'Réveil en douceur': 'Despertar suave',
    'Footing du lundi': 'Trote del lunes',
    'Endurance tranquille': 'Resistencia tranquila',
    'Sortie aérobie': 'Salida aeróbica',
    'Fractionné au parc': 'Series en el parque',
    'Séance VMA 30/30': 'Sesión VMA 30/30',
    'Répétitions à bloc': 'Repeticiones a tope',
    'Fractionné sur piste': 'Series en pista',
    'Séance vitesse': 'Sesión de velocidad',
    'Tempo sur les quais': 'Tempo en el muelle',
    'Allure seuil': 'Ritmo umbral',
    'Tempo progressif': 'Tempo progresivo',
    'Seuil au parc': 'Umbral en el parque',
    'Sortie tempo': 'Salida tempo',
    'Récupération active': 'Recuperación activa',
    'Footing léger': 'Trote suave',
    Décrassage: 'Descarga',
    'Récup en douceur': 'Recuperación suave',
    'Footing de récupération': 'Trote de recuperación',
    'Sortie longue du dimanche': 'Tirada larga del domingo',
    'Long run matinal': 'Tirada larga matinal',
    'Sortie longue progressive': 'Tirada larga progresiva',
    'Endurance fondamentale': 'Resistencia fundamental',
    'Grande boucle': 'Gran circuito',
    'Trail des reliefs': 'Trail de desniveles',
    'Sortie nature': 'Salida a la naturaleza',
    'Trail vallonné': 'Trail con colinas',
    'Exploration forestière': 'Exploración forestal',
    'Boucle sauvage': 'Circuito salvaje',

    // Demo notes
    'Jambes légères après la séance de mercredi. Allure très souple, je me suis fait plaisir.':
      'Piernas ligeras tras la sesión del miércoles. Ritmo muy suave, disfruté mucho.',
    'Séance de récupération sans forcer. La respiration est facile et la foulée relâchée.':
      'Sesión de recuperación sin forzar. La respiración es fácil y la zancada está relajada.',
    'Petit footing pour évacuer les courbatures. Objectif : rester dans le vert.':
      'Trote corto para soltar las agujetas. Objetivo: mantenerse en verde.',
    'Bonne sensation, allure régulière et respiration facile. Le cardio est resté très stable.':
      'Buenas sensaciones, ritmo regular y respiración fácil. El pulso se mantuvo muy estable.',
    'Footing matinal sous une lumière parfaite. J’ai laissé les jambes tourner sans regarder la montre.':
      'Trote matinal con una luz perfecta. Dejé que las piernas giraran sin mirar el reloj.',
    'Séance facile maîtrisée du début à la fin. Un bon socle pour la suite du plan.':
      'Sesión fácil controlada de principio a fin. Una buena base para el resto del plan.',
    'Séance exigeante mais les répétitions sont passées à l’allure cible. Fin de séance difficile.':
      'Sesión exigente, pero las repeticiones salieron al ritmo objetivo. Final duro.',
    'Chaque fraction a été tenue. Le retour au calme a permis de faire redescendre le cardio.':
      'Se aguantó cada serie. La vuelta a la calma permitió bajar el pulso.',
    'Gros travail de vitesse aujourd’hui. Les sensations étaient bonnes malgré une fin de séance dans le rouge.':
      'Gran trabajo de velocidad hoy. Buenas sensaciones pese a un final en rojo.',
    'Allure seuil tenue sur toute la portion tempo. Un peu de marge sur la fin.':
      'Ritmo umbral sostenido en todo el bloque tempo. Algo de margen al final.',
    'Séance tempo propre, avec une belle régularité. Le cardio monte vite mais reste sous contrôle.':
      'Sesión tempo limpia y muy regular. El pulso sube rápido pero sigue bajo control.',
    'Tempo progressif terminé fort. Les jambes répondaient bien dans les derniers kilomètres.':
      'Tempo progresivo terminado con fuerza. Las piernas respondían en los últimos kilómetros.',
    'Sortie longue bouclée sans difficulté. Le ravitaillement et la gestion de l’allure étaient bons.':
      'Tirada larga completada sin problemas. La hidratación y la gestión del ritmo fueron buenas.',
    'Belle endurance aujourd’hui. Le finish un peu plus rapide montre que la forma est là.':
      'Gran resistencia hoy. El final algo más rápido demuestra que la forma está ahí.',
    'Longue sortie régulière, avec une météo idéale. Les jambes ont bien encaissé la durée.':
      'Tirada larga regular con un tiempo ideal. Las piernas asimilaron bien la duración.',
    'Du dénivelé, de beaux sentiers et une vue magnifique. Les montées piquent mais quel plaisir.':
      'Desnivel, senderos preciosos y vistas magníficas. Las subidas duelen, pero qué gozada.',
    'Sortie nature très exigeante. La gestion de l’effort dans les côtes était la clé.':
      'Salida a la naturaleza muy exigente. Gestionar el esfuerzo en las cuestas fue clave.',
    'Boucle sauvage avec du relief. J’ai marché dans les pentes les plus raides pour préserver le cardio.':
      'Circuito salvaje con desnivel. Caminé en las rampas más duras para cuidar el pulso.',

    // Data loading / mode messages
    'Chargement des données…': 'Cargando datos…',
    'Activités synchronisées depuis Garmin Connect.': 'Actividades sincronizadas desde Garmin Connect.',
    'Données synchronisées depuis Garmin Connect.': 'Datos sincronizados desde Garmin Connect.',
    'Garmin Connect': 'Garmin Connect',
    'Activités synchronisées depuis Garmin Health API.': 'Actividades sincronizadas desde Garmin Health API.',
    'Aucune activité Garmin sur la période : les données de démonstration sont affichées.':
      'No hay actividades de Garmin en este periodo: se muestran datos de demostración.',
    'La synchronisation Garmin a échoué : les données de démonstration prennent le relais.':
      'La sincronización con Garmin ha fallado: se usan datos de demostración.',
    'Clé API refusée par Garmin (401) : vérifiez ou régénérez votre clé API personnelle dans Garmin Connect.':
      'Garmin ha rechazado la clave API (401): comprueba o regenera tu clave API personal en Garmin Connect.',
    'Clé API refusée par Garmin (401) : vérifiez ou régénérez votre clé dans Garmin Connect.':
      'Garmin ha rechazado la clave API (401): comprueba o regenera tu clave en Garmin Connect.',
    'Clé API personnelle refusée par Garmin (401). Vérifiez ou régénérez votre clé dans Garmin Connect.':
      'Garmin ha rechazado la clave API personal (401). Comprueba o regenera tu clave en Garmin Connect.',
    'Clé API refusée par Garmin (401). Vérifiez ou régénérez votre clé API personnelle dans Garmin Connect.':
      'Garmin ha rechazado la clave API (401). Comprueba o regenera tu clave API personal en Garmin Connect.',
    'La synchronisation Garmin a échoué : les données de démonstration sont affichées.':
      'La sincronización con Garmin ha fallado: se muestran datos de demostración.',
    'Mode démo activé manuellement : données de test réalistes.':
      'Modo demo activado manualmente: datos de prueba realistas.',
    'Serveur API injoignable : Stride utilise les données de démonstration.':
      'Servidor API inaccesible: Stride usa datos de demostración.',
    'Mode démo forcé côté serveur : données de test réalistes.':
      'Modo demo forzado en el servidor: datos de prueba realistas.',
    'Aucune clé Garmin détectée : découverte avec des données de démo.':
      'No se ha detectado ninguna clave de Garmin: explora con datos de demostración.',
    'Activités Garmin synchronisées': 'Actividades de Garmin sincronizadas',
    'Données de démonstration actualisées': 'Datos de demostración actualizados',
    'Requête {url} échouée ({status})': 'La solicitud a {url} ha fallado ({status})',
    'Réponse /api/status invalide': 'Respuesta /api/status no válida',
    'Réponse /api/activities invalide': 'Respuesta /api/activities no válida',

    // Server-provided status messages
    'Garmin Connect Personal API connectée par clé API. Les activités sont synchronisées à la demande.':
      'Garmin Connect Personal API conectada mediante clave API. Las actividades se sincronizan a demanda.',
    'Garmin Health API connectée (OAuth 1.0a). Les activités sont synchronisées à la demande.':
      'Garmin Health API conectada (OAuth 1.0a). Las actividades se sincronizan a demanda.',
    'Mode démo forcé via GARMIN_DEMO.': 'Modo demo forzado mediante GARMIN_DEMO.',
    'Clés Garmin présentes mais mode direct inactif.': 'Claves de Garmin presentes pero modo directo inactivo.',
    'Aucune clé Garmin détectée : Stride utilise les données de démonstration.':
      'No se ha detectado ninguna clave de Garmin: Stride usa datos de demostración.',
  },
};

export default bundle;

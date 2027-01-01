import type { MessageBundle } from './index';

const bundle: MessageBundle = {
  en: {
    // Page title & period switcher
    'Tableau de bord': 'Dashboard',
    Semaine: 'Week',
    Mois: 'Month',
    Année: 'Year',

    // Greetings & deltas
    'Bonne nuit': 'Good night',
    Bonjour: 'Good morning',
    'Bon après-midi': 'Good afternoon',
    Bonsoir: 'Good evening',
    stable: 'stable',
    'vs même jour, sem. dernière': 'vs same day, last week',
    'vs sem. dernière': 'vs last week',
    'vs même jour': 'vs same day',
    'vs même jour, mois précédent': 'vs same day, previous month',
    'vs mois précédent': 'vs previous month',
    'vs même date, année précédente': 'vs same date, previous year',
    'vs année précédente': 'vs previous year',
    'vs même date': 'vs same date',

    // Week goal messages & insight
    'Aucune sortie enregistrée sur cette semaine. Le prochain footing lancera la dynamique.':
      'No runs recorded this week. The next easy jog will get things going again.',
    'Objectif atteint, belle semaine ! Pensez à récupérer avant la prochaine sortie.':
      'Goal reached, great week! Remember to recover before your next run.',
    'Plus que {km} km pour valider votre objectif.': 'Only {km} km left to hit your goal.',
    'Il manquait {km} km pour atteindre l’objectif.': 'You were {km} km short of the goal.',
    'Semaine au repos. Reprenez en douceur avec 20 à 30 minutes de footing facile, sans regarder l’allure.':
      'Rest week. Ease back in with a 20–30 minute easy jog, without watching your pace.',
    'Objectif validé ! La régularité paie : gardez une séance souple et soignez le sommeil avant de remettre ça.':
      'Goal achieved! Consistency pays off: keep one easy session and get good sleep before going again.',
    'Votre sortie longue est le pilier de la semaine. Hydratez-vous régulièrement et étirez mollets et ischio-jambiers.':
      'Your long run is the pillar of the week. Drink regularly and stretch your calves and hamstrings.',
    'Belle alternance entre endurance et intensité. Laissez au moins 48 heures entre deux séances exigeantes.':
      'Great mix of endurance and intensity. Leave at least 48 hours between two demanding sessions.',
    'Semaine bien équilibrée. Terminez chaque footing par quelques lignes droites pour entretenir la foulée.':
      'Well-balanced week. Finish each easy jog with a few strides to keep your stride sharp.',

    // Month & year goal messages
    'Aucune sortie enregistrée sur ce mois.': 'No runs recorded this month.',
    'Aucune sortie enregistrée sur cette année.': 'No runs recorded this year.',
    'Objectif mensuel atteint, belle régularité !': 'Monthly goal reached, great consistency!',
    'Objectif annuel atteint, belle régularité !': 'Yearly goal reached, great consistency!',
    'Plus que {km} km pour valider votre objectif mensuel.':
      'Only {km} km left to hit your monthly goal.',
    'Plus que {km} km pour valider votre objectif annuel.':
      'Only {km} km left to hit your yearly goal.',
    'Il manquait {km} km pour atteindre l’objectif mensuel.':
      'You were {km} km short of the monthly goal.',
    'Il manquait {km} km pour atteindre l’objectif annuel.':
      'You were {km} km short of the yearly goal.',

    // Period insights
    'Aucune sortie sur ce mois. Un footing facile de 25 minutes suffit à relancer la dynamique.':
      'No runs this month. A 25-minute easy jog is enough to get things going again.',
    'Aucune sortie sur cette année. Chaque semaine compte : commencez par deux footings faciles.':
      'No runs this year. Every week counts: start with two easy jogs.',
    'Objectif mensuel validé ! La régularité paie : gardez une semaine sur quatre plus légère pour bien récupérer.':
      'Monthly goal achieved! Consistency pays off: keep one week in four lighter to recover properly.',
    'Objectif annuel atteint ! Une année de constance remarquable : pensez à programmer une semaine de récupération.':
      'Yearly goal reached! A remarkable year of consistency: plan a recovery week.',
    'La sortie longue a porté votre période. Hydratez-vous régulièrement et soignez les étirements.':
      'The long run carried your period. Drink regularly and take care of your stretching.',
    'Belle alternance entre endurance et intensité. Laissez 48 heures entre deux séances exigeantes.':
      'Great mix of endurance and intensity. Leave 48 hours between two demanding sessions.',
    'Mois bien équilibré. Terminez chaque footing par quelques lignes droites pour entretenir la foulée.':
      'Well-balanced month. Finish each easy jog with a few strides to keep your stride sharp.',
    'Année solide et régulière. Variez parcours et allures pour continuer à progresser sans vous blesser.':
      'A solid, consistent year. Vary routes and paces to keep improving without getting injured.',

    // Period dataset labels
    'Objectif du mois': 'Monthly goal',
    'Objectif de l’année': 'Yearly goal',
    'Rythme du mois': 'Monthly rhythm',
    'Rythme de l’année': 'Yearly rhythm',
    'Distance parcourue chaque jour de {month}': 'Distance covered each day in {month}',
    'Distance parcourue chaque mois de {year}': 'Distance covered each month in {year}',
    'Temps passé par zone · {period}': 'Time spent per zone · {period}',
    'Distance par type de séance · {period}': 'Distance by session type · {period}',
    'Les sorties du mois': 'Runs of the month',
    'Les sorties de l’année': 'Runs of the year',
    'Toutes les sorties': 'All runs',

    // Header
    'Votre semaine,': 'Your week,',
    'en mouvement.': 'in motion.',
    'Votre mois,': 'Your month,',
    'en perspective.': 'in perspective.',
    'Votre année,': 'Your year,',
    'en chiffres.': 'in numbers.',
    'Kilomètres, allure, cardio : tout ce qui fait avancer votre semaine de running.':
      'Kilometres, pace, cardio: everything that moves your running week forward.',
    'Retour sur la semaine du {range} : chiffres, charge et sensations.':
      'Looking back at the week of {range}: numbers, load and how it felt.',
    'Kilomètres, régularité et intensité : le bilan complet du mois en cours.':
      'Kilometres, consistency and intensity: the full report for the current month.',
    'Retour sur {month} : volume, allure et zones cardiaques.':
      'Looking back at {month}: volume, pace and heart-rate zones.',
    'Bilan annuel : distance, régularité, intensité et records personnels.':
      'Yearly report: distance, consistency, intensity and personal records.',
    'Bilan de l’année {year} : volume, allure, zones et temps forts.':
      'Report for {year}: volume, pace, zones and highlights.',

    // Period navigation
    'Choisir la période affichée': 'Choose the displayed period',
    'Naviguer entre les semaines': 'Navigate between weeks',
    'Semaine précédente': 'Previous week',
    'Semaine {number}': 'Week {number}',
    'En cours': 'Current',
    'Semaine suivante': 'Next week',
    'Revenir à cette semaine': 'Back to this week',
    'Naviguer entre les mois': 'Navigate between months',
    'Mois précédent': 'Previous month',
    'Mois suivant': 'Next month',
    'Revenir à ce mois': 'Back to this month',
    'Naviguer entre les années': 'Navigate between years',
    'Année précédente': 'Previous year',
    'Année suivante': 'Next year',
    'Revenir à cette année': 'Back to this year',

    // Onboarding
    'Bienvenue dans Stride, {name}.': 'Welcome to Stride, {name}.',
    'Cliquez sur une sortie pour découvrir FC, allure et parcours. Le menu de gauche donne accès à la liste, au calendrier, aux records et aux réglages.':
      'Click a run to see heart rate, pace and route. The left menu gives access to the list, calendar, records and settings.',
    'Revoir le guide': 'View the guide again',
    'Masquer le message de bienvenue': 'Hide the welcome message',

    // Week hero & goal card
    'Résumé de la semaine': 'Weekly summary',
    'Distance parcourue': 'Distance covered',
    '{count} sortie|{count} sorties': '{count} run|{count} runs',
    'Progression de l’objectif': 'Goal progress',
    '{percent} %': '{percent}%',
    'Progression vers l’objectif hebdomadaire': 'Progress towards the weekly goal',
    'Objectif validé': 'Goal achieved',
    '{km} km restants': '{km} km remaining',
    'Rythme de la semaine': 'Weekly rhythm',
    Parcouru: 'Completed',
    Prévu: 'Planned',
    'Objectif hebdomadaire': 'Weekly goal',
    'Objectif hebdo': 'Weekly goal',
    'Cap sur {km} km': 'Aiming for {km} km',
    'Modifier l’objectif hebdomadaire': 'Edit the weekly goal',
    'Modifier l’objectif': 'Edit the goal',
    '{km} km': '{km} km',
    'sur {km} km': 'of {km} km',
    'Prochaine séance · {date} à {time}': 'Next session · {date} at {time}',

    // KPIs
    'Indicateurs clés de la semaine': 'Key weekly indicators',
    Distance: 'Distance',
    'Temps de course': 'Running time',
    'Allure moyenne': 'Average pace',
    'FC moyenne': 'Average HR',

    // Week charts
    'Analyses sur plusieurs semaines': 'Multi-week analysis',
    'Vue d’ensemble': 'Overview',
    'Charge d’entraînement': 'Training load',
    'Distance hebdomadaire et FC moyenne · cliquez sur une barre pour ouvrir la semaine':
      'Weekly distance and average HR · click a bar to open the week',
    'Distance (km)': 'Distance (km)',
    'FC moyenne (bpm)': 'Average HR (bpm)',
    Intensité: 'Intensity',
    'Zones cardiaques': 'Heart-rate zones',
    'Temps passé par zone · semaine {week}': 'Time spent per zone · week {week}',

    // Week bottom
    'Sorties de la semaine et analyse': 'Weekly runs and analysis',
    'À revoir': 'Review',
    'Les sorties de la semaine': 'Runs of the week',
    'Aucune sortie cette semaine': 'No runs this week',
    'Choisissez une autre semaine avec les flèches ci-dessus, ou explorez toutes vos sorties pour retrouver vos parcours.':
      'Pick another week with the arrows above, or browse all your runs to find your routes.',
    'Voir toutes les sorties': 'View all runs',
    'Le mot du coach': 'Coach’s note',
    'Votre lecture de la semaine': 'Your week in review',
    'Sortie la plus longue': 'Longest run',
    'Meilleure allure moyenne': 'Best average pace',
    'Dénivelé cumulé': 'Total elevation gain',
    '{gain} m D+ sur la semaine': '{gain} m elevation gain this week',
    'Revoir la sortie clé': 'Review the key run',
    'Mes records': 'My records',
    'Données synchronisées depuis Garmin Health API.': 'Data synced from the Garmin Health API.',
    'Données de démonstration générées localement — aucune clé Garmin requise.':
      'Demo data generated locally — no Garmin key required.',
    'Semaine du {range} · {month}': 'Week of {range} · {month}',

    // Period views
    'Résumé de la période : {range}': 'Period summary: {range}',
    'Progression vers l’objectif mensuel': 'Progress towards the monthly goal',
    'Progression vers l’objectif annuel': 'Progress towards the yearly goal',
    'Objectif calculé à partir de votre objectif hebdomadaire':
      'Goal calculated from your weekly goal',
    'Indicateurs clés de la période': 'Key period indicators',
    'Analyses de la période': 'Period analysis',
    Répartition: 'Breakdown',
    'Types de séance': 'Session types',
    '{count} sortie · {percent} %|{count} sorties · {percent} %':
      '{count} run · {percent}%|{count} runs · {percent}%',
    'Aucune sortie sur la période': 'No runs in this period',
    'Sorties de la période et analyse': 'Period runs and analysis',
    'Voir les {count} sorties de la période': 'View all {count} runs in this period',
    'Naviguez vers une autre période ou explorez toutes vos sorties.':
      'Navigate to another period or browse all your runs.',
    'Votre lecture du mois': 'Your month in review',
    'Votre lecture de l’année': 'Your year in review',
    '{gain} m D+ sur le mois': '{gain} m elevation gain this month',
    '{gain} m D+ sur l’année': '{gain} m elevation gain this year',
    'Records & classement mondial': 'Records & world ranking',
    'Mois de {range}': 'Month of {range}',
    'Année {range}': 'Year {range}',

    // Charts
    'Prévu · {type}': 'Planned · {type}',
    'Pas de séance prévue': 'No session planned',
    'Jour de repos': 'Rest day',
    'Distance parcourue chaque jour de la semaine sélectionnée':
      'Distance covered each day of the selected week',
    'Cliquez pour afficher cette semaine': 'Click to show this week',
    'Évolution de la distance hebdomadaire et de la fréquence cardiaque moyenne sur huit semaines':
      'Weekly distance and average heart rate trend over eight weeks',
    'S{week}': 'W{week}',
    'Objectif {km} km': 'Goal {km} km',
    Temps: 'Time',
    'Part du temps': 'Share of time',
    'Aucune donnée cardiaque sur cette semaine.': 'No heart-rate data this week.',
    'Les zones apparaîtront dès qu’une sortie aura été enregistrée.':
      'Zones will appear as soon as a run has been recorded.',
    'en zone': 'in zone',
    'Répartition du temps par zone cardiaque': 'Time distribution by heart-rate zone',
    '{short} · {percent} %': '{short} · {percent}%',
    Repos: 'Rest',
    'Distance parcourue par période': 'Distance covered by period',
  },
  es: {
    // Page title & period switcher
    'Tableau de bord': 'Panel',
    Semaine: 'Semana',
    Mois: 'Mes',
    Année: 'Año',

    // Greetings & deltas
    'Bonne nuit': 'Buenas noches',
    Bonjour: 'Buenos días',
    'Bon après-midi': 'Buenas tardes',
    Bonsoir: 'Buenas noches',
    stable: 'estable',
    'vs même jour, sem. dernière': 'vs mismo día, sem. pasada',
    'vs sem. dernière': 'vs sem. pasada',
    'vs même jour': 'vs mismo día',
    'vs même jour, mois précédent': 'vs mismo día, mes anterior',
    'vs mois précédent': 'vs mes anterior',
    'vs même date, année précédente': 'vs misma fecha, año anterior',
    'vs année précédente': 'vs año anterior',
    'vs même date': 'vs misma fecha',

    // Week goal messages & insight
    'Aucune sortie enregistrée sur cette semaine. Le prochain footing lancera la dynamique.':
      'Ninguna salida registrada esta semana. El próximo trote fácil pondrá en marcha la dinámica.',
    'Objectif atteint, belle semaine ! Pensez à récupérer avant la prochaine sortie.':
      '¡Objetivo cumplido, gran semana! Recuerda recuperarte antes de la próxima salida.',
    'Plus que {km} km pour valider votre objectif.': 'Solo faltan {km} km para validar tu objetivo.',
    'Il manquait {km} km pour atteindre l’objectif.': 'Faltaron {km} km para alcanzar el objetivo.',
    'Semaine au repos. Reprenez en douceur avec 20 à 30 minutes de footing facile, sans regarder l’allure.':
      'Semana de descanso. Retoma suavemente con 20 a 30 minutos de trote fácil, sin mirar el ritmo.',
    'Objectif validé ! La régularité paie : gardez une séance souple et soignez le sommeil avant de remettre ça.':
      '¡Objetivo cumplido! La regularidad da sus frutos: mantén una sesión suave y cuida el sueño antes de volver a darlo todo.',
    'Votre sortie longue est le pilier de la semaine. Hydratez-vous régulièrement et étirez mollets et ischio-jambiers.':
      'Tu tirada larga es el pilar de la semana. Hidrátate con regularidad y estira gemelos e isquiotibiales.',
    'Belle alternance entre endurance et intensité. Laissez au moins 48 heures entre deux séances exigeantes.':
      'Buena alternancia entre resistencia e intensidad. Deja al menos 48 horas entre dos sesiones exigentes.',
    'Semaine bien équilibrée. Terminez chaque footing par quelques lignes droites pour entretenir la foulée.':
      'Semana bien equilibrada. Termina cada trote fácil con unas rectas para cuidar la zancada.',

    // Month & year goal messages
    'Aucune sortie enregistrée sur ce mois.': 'Ninguna salida registrada este mes.',
    'Aucune sortie enregistrée sur cette année.': 'Ninguna salida registrada este año.',
    'Objectif mensuel atteint, belle régularité !': '¡Objetivo mensual cumplido, gran regularidad!',
    'Objectif annuel atteint, belle régularité !': '¡Objetivo anual cumplido, gran regularidad!',
    'Plus que {km} km pour valider votre objectif mensuel.':
      'Solo faltan {km} km para validar tu objetivo mensual.',
    'Plus que {km} km pour valider votre objectif annuel.':
      'Solo faltan {km} km para validar tu objetivo anual.',
    'Il manquait {km} km pour atteindre l’objectif mensuel.':
      'Faltaron {km} km para alcanzar el objetivo mensual.',
    'Il manquait {km} km pour atteindre l’objectif annuel.':
      'Faltaron {km} km para alcanzar el objetivo anual.',

    // Period insights
    'Aucune sortie sur ce mois. Un footing facile de 25 minutes suffit à relancer la dynamique.':
      'Ninguna salida este mes. Un trote fácil de 25 minutos basta para reactivar la dinámica.',
    'Aucune sortie sur cette année. Chaque semaine compte : commencez par deux footings faciles.':
      'Ninguna salida este año. Cada semana cuenta: empieza con dos trotes fáciles.',
    'Objectif mensuel validé ! La régularité paie : gardez une semaine sur quatre plus légère pour bien récupérer.':
      '¡Objetivo mensual cumplido! La regularidad da sus frutos: manten una de cada cuatro semanas más ligera para recuperarte bien.',
    'Objectif annuel atteint ! Une année de constance remarquable : pensez à programmer une semaine de récupération.':
      '¡Objetivo anual alcanzado! Un año de constancia admirable: programa una semana de recuperación.',
    'La sortie longue a porté votre période. Hydratez-vous régulièrement et soignez les étirements.':
      'La tirada larga ha sostenido tu periodo. Hidrátate con regularidad y cuida los estiramientos.',
    'Belle alternance entre endurance et intensité. Laissez 48 heures entre deux séances exigeantes.':
      'Buena alternancia entre resistencia e intensidad. Deja 48 horas entre dos sesiones exigentes.',
    'Mois bien équilibré. Terminez chaque footing par quelques lignes droites pour entretenir la foulée.':
      'Mes bien equilibrado. Termina cada trote fácil con unas rectas para cuidar la zancada.',
    'Année solide et régulière. Variez parcours et allures pour continuer à progresser sans vous blesser.':
      'Año sólido y regular. Varía recorridos y ritmos para seguir progresando sin lesionarte.',

    // Period dataset labels
    'Objectif du mois': 'Objetivo del mes',
    'Objectif de l’année': 'Objetivo del año',
    'Rythme du mois': 'Ritmo del mes',
    'Rythme de l’année': 'Ritmo del año',
    'Distance parcourue chaque jour de {month}': 'Distancia recorrida cada día de {month}',
    'Distance parcourue chaque mois de {year}': 'Distancia recorrida cada mes de {year}',
    'Temps passé par zone · {period}': 'Tiempo por zona · {period}',
    'Distance par type de séance · {period}': 'Distancia por tipo de sesión · {period}',
    'Les sorties du mois': 'Salidas del mes',
    'Les sorties de l’année': 'Salidas del año',
    'Toutes les sorties': 'Todas las salidas',

    // Header
    'Votre semaine,': 'Tu semana,',
    'en mouvement.': 'en movimiento.',
    'Votre mois,': 'Tu mes,',
    'en perspective.': 'en perspectiva.',
    'Votre année,': 'Tu año,',
    'en chiffres.': 'en cifras.',
    'Kilomètres, allure, cardio : tout ce qui fait avancer votre semaine de running.':
      'Kilómetros, ritmo, cardio: todo lo que impulsa tu semana de running.',
    'Retour sur la semaine du {range} : chiffres, charge et sensations.':
      'Repaso a la semana del {range}: cifras, carga y sensaciones.',
    'Kilomètres, régularité et intensité : le bilan complet du mois en cours.':
      'Kilómetros, regularidad e intensidad: el balance completo del mes en curso.',
    'Retour sur {month} : volume, allure et zones cardiaques.':
      'Repaso a {month}: volumen, ritmo y zonas cardiacas.',
    'Bilan annuel : distance, régularité, intensité et records personnels.':
      'Balance anual: distancia, regularidad, intensidad y récords personales.',
    'Bilan de l’année {year} : volume, allure, zones et temps forts.':
      'Balance de {year}: volumen, ritmo, zonas y momentos destacados.',

    // Period navigation
    'Choisir la période affichée': 'Elegir el periodo mostrado',
    'Naviguer entre les semaines': 'Navegar entre semanas',
    'Semaine précédente': 'Semana anterior',
    'Semaine {number}': 'Semana {number}',
    'En cours': 'En curso',
    'Semaine suivante': 'Semana siguiente',
    'Revenir à cette semaine': 'Volver a esta semana',
    'Naviguer entre les mois': 'Navegar entre meses',
    'Mois précédent': 'Mes anterior',
    'Mois suivant': 'Mes siguiente',
    'Revenir à ce mois': 'Volver a este mes',
    'Naviguer entre les années': 'Navegar entre años',
    'Année précédente': 'Año anterior',
    'Année suivante': 'Año siguiente',
    'Revenir à cette année': 'Volver a este año',

    // Onboarding
    'Bienvenue dans Stride, {name}.': 'Bienvenido a Stride, {name}.',
    'Cliquez sur une sortie pour découvrir FC, allure et parcours. Le menu de gauche donne accès à la liste, au calendrier, aux records et aux réglages.':
      'Haz clic en una salida para descubrir FC, ritmo y recorrido. El menú de la izquierda da acceso a la lista, el calendario, los récords y los ajustes.',
    'Revoir le guide': 'Ver la guía de nuevo',
    'Masquer le message de bienvenue': 'Ocultar el mensaje de bienvenida',

    // Week hero & goal card
    'Résumé de la semaine': 'Resumen de la semana',
    'Distance parcourue': 'Distancia recorrida',
    '{count} sortie|{count} sorties': '{count} salida|{count} salidas',
    'Progression de l’objectif': 'Progreso del objetivo',
    '{percent} %': '{percent} %',
    'Progression vers l’objectif hebdomadaire': 'Progreso hacia el objetivo semanal',
    'Objectif validé': 'Objetivo cumplido',
    '{km} km restants': '{km} km restantes',
    'Rythme de la semaine': 'Ritmo de la semana',
    Parcouru: 'Recorrido',
    Prévu: 'Previsto',
    'Objectif hebdomadaire': 'Objetivo semanal',
    'Objectif hebdo': 'Objetivo semanal',
    'Cap sur {km} km': 'Rumbo a {km} km',
    'Modifier l’objectif hebdomadaire': 'Modificar el objetivo semanal',
    'Modifier l’objectif': 'Modificar el objetivo',
    '{km} km': '{km} km',
    'sur {km} km': 'de {km} km',
    'Prochaine séance · {date} à {time}': 'Próxima sesión · {date} a las {time}',

    // KPIs
    'Indicateurs clés de la semaine': 'Indicadores clave de la semana',
    Distance: 'Distancia',
    'Temps de course': 'Tiempo de carrera',
    'Allure moyenne': 'Ritmo medio',
    'FC moyenne': 'FC media',

    // Week charts
    'Analyses sur plusieurs semaines': 'Análisis de varias semanas',
    'Vue d’ensemble': 'Vista general',
    'Charge d’entraînement': 'Carga de entrenamiento',
    'Distance hebdomadaire et FC moyenne · cliquez sur une barre pour ouvrir la semaine':
      'Distancia semanal y FC media · haz clic en una barra para abrir la semana',
    'Distance (km)': 'Distancia (km)',
    'FC moyenne (bpm)': 'FC media (bpm)',
    Intensité: 'Intensidad',
    'Zones cardiaques': 'Zonas cardiacas',
    'Temps passé par zone · semaine {week}': 'Tiempo por zona · semana {week}',

    // Week bottom
    'Sorties de la semaine et analyse': 'Salidas de la semana y análisis',
    'À revoir': 'Para revisar',
    'Les sorties de la semaine': 'Salidas de la semana',
    'Aucune sortie cette semaine': 'Ninguna salida esta semana',
    'Choisissez une autre semaine avec les flèches ci-dessus, ou explorez toutes vos sorties pour retrouver vos parcours.':
      'Elige otra semana con las flechas de arriba o explora todas tus salidas para reencontrar tus recorridos.',
    'Voir toutes les sorties': 'Ver todas las salidas',
    'Le mot du coach': 'La nota del coach',
    'Votre lecture de la semaine': 'Tu lectura de la semana',
    'Sortie la plus longue': 'Salida más larga',
    'Meilleure allure moyenne': 'Mejor ritmo medio',
    'Dénivelé cumulé': 'Desnivel acumulado',
    '{gain} m D+ sur la semaine': '{gain} m D+ esta semana',
    'Revoir la sortie clé': 'Revisar la salida clave',
    'Mes records': 'Mis récords',
    'Données synchronisées depuis Garmin Health API.': 'Datos sincronizados desde Garmin Health API.',
    'Données de démonstration générées localement — aucune clé Garmin requise.':
      'Datos de demostración generados localmente — no se requiere clave de Garmin.',
    'Semaine du {range} · {month}': 'Semana del {range} · {month}',

    // Period views
    'Résumé de la période : {range}': 'Resumen del periodo: {range}',
    'Progression vers l’objectif mensuel': 'Progreso hacia el objetivo mensual',
    'Progression vers l’objectif annuel': 'Progreso hacia el objetivo anual',
    'Objectif calculé à partir de votre objectif hebdomadaire':
      'Objetivo calculado a partir de tu objetivo semanal',
    'Indicateurs clés de la période': 'Indicadores clave del periodo',
    'Analyses de la période': 'Análisis del periodo',
    Répartition: 'Reparto',
    'Types de séance': 'Tipos de sesión',
    '{count} sortie · {percent} %|{count} sorties · {percent} %':
      '{count} salida · {percent} %|{count} salidas · {percent} %',
    'Aucune sortie sur la période': 'Ninguna salida en el periodo',
    'Sorties de la période et analyse': 'Salidas del periodo y análisis',
    'Voir les {count} sorties de la période': 'Ver las {count} salidas del periodo',
    'Naviguez vers une autre période ou explorez toutes vos sorties.':
      'Navega a otro periodo o explora todas tus salidas.',
    'Votre lecture du mois': 'Tu lectura del mes',
    'Votre lecture de l’année': 'Tu lectura del año',
    '{gain} m D+ sur le mois': '{gain} m D+ este mes',
    '{gain} m D+ sur l’année': '{gain} m D+ este año',
    'Records & classement mondial': 'Récords y clasificación mundial',
    'Mois de {range}': 'Mes de {range}',
    'Année {range}': 'Año {range}',

    // Charts
    'Prévu · {type}': 'Previsto · {type}',
    'Pas de séance prévue': 'Ninguna sesión prevista',
    'Jour de repos': 'Día de descanso',
    'Distance parcourue chaque jour de la semaine sélectionnée':
      'Distancia recorrida cada día de la semana seleccionada',
    'Cliquez pour afficher cette semaine': 'Haz clic para mostrar esta semana',
    'Évolution de la distance hebdomadaire et de la fréquence cardiaque moyenne sur huit semaines':
      'Evolución de la distancia semanal y la frecuencia cardiaca media durante ocho semanas',
    'S{week}': 'S{week}',
    'Objectif {km} km': 'Objetivo {km} km',
    Temps: 'Tiempo',
    'Part du temps': 'Parte del tiempo',
    'Aucune donnée cardiaque sur cette semaine.': 'No hay datos cardiacos esta semana.',
    'Les zones apparaîtront dès qu’une sortie aura été enregistrée.':
      'Las zonas aparecerán en cuanto se registre una salida.',
    'en zone': 'en zona',
    'Répartition du temps par zone cardiaque': 'Reparto del tiempo por zona cardiaca',
    '{short} · {percent} %': '{short} · {percent} %',
    Repos: 'Descanso',
    'Distance parcourue par période': 'Distancia recorrida por periodo',
  },
};

export default bundle;

import type { MessageBundle } from './index';

const bundle: MessageBundle = {
  en: {
    // Page header
    'Records personnels': 'Personal records',
    'Palmarès · {name}': 'Achievements · {name}',
    'Vos records,': 'Your records,',
    'face au monde.': 'against the world.',
    'Vos meilleures performances sur les distances de référence, avec une estimation de votre niveau parmi les coureurs du monde entier.':
      'Your best performances on benchmark distances, with an estimate of your level among runners worldwide.',
    'Toutes mes sorties': 'All my runs',

    // Summary
    'Meilleur classement mondial': 'Best global ranking',
    Top: 'Top',
    'sur': 'over',
    'Voir la sortie': 'View run',
    'Distances validées': 'Distances achieved',
    'Top {percent}': 'Top {percent}',
    'Classement moyen sur vos records': 'Average ranking across your records',
    'Plus longue distance courue': 'Longest distance run',
    'Aucun record pour l’instant': 'No records yet',
    'Enregistrez une première sortie d’au moins 1 km pour débloquer vos records personnels et votre classement mondial estimé.':
      'Record a first run of at least 1 km to unlock your personal records and your estimated global ranking.',

    // Record cards
    'Record {distance} : pas encore réalisé': 'Record {distance}: not achieved yet',
    'Pas encore de record sur cette distance': 'No record on this distance yet',
    'Distance la plus longue courue :': 'Longest distance run:',
    'Encore {km} km pour débloquer ce record.': 'Still {km} km to unlock this record.',
    'Lancez-vous sur cette distance pour établir votre premier temps.':
      'Take on this distance to set your first time.',
    '{percent} % de la distance': '{percent}% of the distance',
    '{km} km parcourus': '{km} km covered',
    'Objectif {km} km': 'Goal {km} km',
    'Record {distance} : {time}, top {percent} mondial':
      'Record {distance}: {time}, top {percent} worldwide',
    'segment dans une sortie de {km} km': 'segment within a {km} km run',
    'sortie de {km} km': 'a {km} km run',

    // World ranking
    'Classement mondial estimé': 'Estimated global ranking',
    'Position estimée : top {percent} des coureurs mondiaux':
      'Estimated position: top {percent} of runners worldwide',
    'Vous courez plus vite que': 'You run faster than',
    'des coureurs mondiaux.': 'of runners worldwide.',
    'Pour entrer dans le': 'To reach the',
    'top {percent}': 'top {percent}',
    ' : viser': ': aim for',
    '({gain} à gagner).': '({gain} to gain).',
    'Niveau élite mondial atteint sur cette distance.':
      'World elite level reached on this distance.',

    // Method section
    'Records personnels par distance': 'Personal records by distance',
    'Méthodologie des classements mondiaux': 'Global ranking methodology',
    'Méthodologie': 'Methodology',
    'Comment lire votre classement mondial ?': 'How to read your global ranking?',
    'Calcul des records': 'Record calculation',
    'Pour chaque distance de référence, Stride recherche votre meilleur segment continu dans toutes vos sorties. Un 10 km peut donc être extrait d’une sortie plus longue : le temps affiché correspond alors au segment le plus rapide de la sortie.':
      'For each benchmark distance, Stride looks for your best continuous segment across all your runs. A 10 km can therefore be extracted from a longer run: the time shown then corresponds to the fastest segment of that run.',
    'Estimation du niveau mondial': 'Global level estimate',
    'Le « Top X % » est estimé à partir de repères de performance établis sur la population des coureurs amateurs (tous âges et genres confondus). « Top 12 % » signifie que votre temps est plus rapide que 88 % des coureurs de référence.':
      'The “Top X%” is estimated from performance benchmarks established for the population of recreational runners (all ages and genders combined). “Top 12%” means that your time is faster than 88% of reference runners.',
    'Prochains paliers': 'Next milestones',
    'Chaque record affiche le temps à viser pour atteindre le palier supérieur (top 60 %, 35 %, 15 %, 5 % puis 1 %). Ce sont des estimations indicatives, pas un classement officiel.':
      'Each record shows the target time to reach the next milestone (top 60%, 35%, 15%, 5% then 1%). These are indicative estimates, not an official ranking.',
    'Niveaux mondiaux': 'World levels',
    '≤ {percent}': '≤ {percent}',
  },
  es: {
    // Page header
    'Records personnels': 'Récords personales',
    'Palmarès · {name}': 'Palmarés · {name}',
    'Vos records,': 'Tus récords,',
    'face au monde.': 'ante el mundo.',
    'Vos meilleures performances sur les distances de référence, avec une estimation de votre niveau parmi les coureurs du monde entier.':
      'Tus mejores marcas en las distancias de referencia, con una estimación de tu nivel entre los corredores de todo el mundo.',
    'Toutes mes sorties': 'Todas mis salidas',

    // Summary
    'Meilleur classement mondial': 'Mejor clasificación mundial',
    Top: 'Top',
    'sur': 'en',
    'Voir la sortie': 'Ver la salida',
    'Distances validées': 'Distancias validadas',
    'Top {percent}': 'Top {percent}',
    'Classement moyen sur vos records': 'Clasificación media de tus récords',
    'Plus longue distance courue': 'Distancia más larga recorrida',
    'Aucun record pour l’instant': 'Aún no hay récords',
    'Enregistrez une première sortie d’au moins 1 km pour débloquer vos records personnels et votre classement mondial estimé.':
      'Registra una primera salida de al menos 1 km para desbloquear tus récords personales y tu clasificación mundial estimada.',

    // Record cards
    'Record {distance} : pas encore réalisé': 'Récord {distance}: aún no logrado',
    'Pas encore de record sur cette distance': 'Aún no hay récord en esta distancia',
    'Distance la plus longue courue :': 'Distancia más larga recorrida:',
    'Encore {km} km pour débloquer ce record.':
      'Aún faltan {km} km para desbloquear este récord.',
    'Lancez-vous sur cette distance pour établir votre premier temps.':
      'Anímate con esta distancia para establecer tu primer tiempo.',
    '{percent} % de la distance': '{percent} % de la distancia',
    '{km} km parcourus': '{km} km recorridos',
    'Objectif {km} km': 'Objetivo {km} km',
    'Record {distance} : {time}, top {percent} mondial':
      'Récord {distance}: {time}, top {percent} mundial',
    'segment dans une sortie de {km} km': 'segmento dentro de una salida de {km} km',
    'sortie de {km} km': 'salida de {km} km',

    // World ranking
    'Classement mondial estimé': 'Clasificación mundial estimada',
    'Position estimée : top {percent} des coureurs mondiaux':
      'Posición estimada: top {percent} de los corredores del mundo',
    'Vous courez plus vite que': 'Corres más rápido que',
    'des coureurs mondiaux.': 'de los corredores del mundo.',
    'Pour entrer dans le': 'Para entrar en el',
    'top {percent}': 'top {percent}',
    ' : viser': ': apunta a',
    '({gain} à gagner).': '({gain} por ganar).',
    'Niveau élite mondial atteint sur cette distance.':
      'Nivel élite mundial alcanzado en esta distancia.',

    // Method section
    'Records personnels par distance': 'Récords personales por distancia',
    'Méthodologie des classements mondiaux': 'Metodología de las clasificaciones mundiales',
    'Méthodologie': 'Metodología',
    'Comment lire votre classement mondial ?': '¿Cómo leer tu clasificación mundial?',
    'Calcul des records': 'Cálculo de los récords',
    'Pour chaque distance de référence, Stride recherche votre meilleur segment continu dans toutes vos sorties. Un 10 km peut donc être extrait d’une sortie plus longue : le temps affiché correspond alors au segment le plus rapide de la sortie.':
      'Para cada distancia de referencia, Stride busca tu mejor segmento continuo en todas tus salidas. Un 10 km puede extraerse de una salida más larga: el tiempo mostrado corresponde entonces al segmento más rápido de la salida.',
    'Estimation du niveau mondial': 'Estimación del nivel mundial',
    'Le « Top X % » est estimé à partir de repères de performance établis sur la population des coureurs amateurs (tous âges et genres confondus). « Top 12 % » signifie que votre temps est plus rapide que 88 % des coureurs de référence.':
      'El «Top X %» se estima a partir de referencias de rendimiento establecidas sobre la población de corredores aficionados (todas las edades y géneros combinados). «Top 12 %» significa que tu tiempo es más rápido que el 88 % de los corredores de referencia.',
    'Prochains paliers': 'Próximos hitos',
    'Chaque record affiche le temps à viser pour atteindre le palier supérieur (top 60 %, 35 %, 15 %, 5 % puis 1 %). Ce sont des estimations indicatives, pas un classement officiel.':
      'Cada récord muestra el tiempo a conseguir para alcanzar el siguiente hito (top 60 %, 35 %, 15 %, 5 % y luego 1 %). Son estimaciones indicativas, no una clasificación oficial.',
    'Niveaux mondiaux': 'Niveles mundiales',
    '≤ {percent}': '≤ {percent}',
  },
};

export default bundle;

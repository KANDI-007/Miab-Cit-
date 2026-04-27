/**
 * Quiz par thèmes — chaque thème a son propre lot de questions (QCM, une bonne réponse).
 * Données culturelles / générales vérifiées pour le jeu.
 */

/** @typedef {{ id: number, category: string, question: string, options: string[], correctIndex: number }} QuizQuestion */

/**
 * @typedef {{
 *   id: string;
 *   name: string;
 *   emoji: string;
 *   description: string;
 *   accent: string;
 *   questions: QuizQuestion[];
 * }} QuizTheme
 */

/** @type {QuizTheme[]} */
export const QUIZ_THEMES = [
  {
    id: 'togo-ucao',
    name: 'Togo & UCAO',
    emoji: '🇹🇬',
    description: 'Histoire, géographie, culture et université',
    accent: '#962128',
    questions: [
      {
        id: 101,
        category: 'Histoire',
        question: "Quelle ville était la capitale historique du Togo avant Lomé (jusqu'en 1897) ?",
        options: ['Aného', 'Atakpamé', 'Sokodé', 'Kpalimé'],
        correctIndex: 0,
      },
      {
        id: 102,
        category: 'Géographie',
        question: "Quel océan borde le Togo ?",
        options: ['Atlantique', 'Indien', 'Pacifique', 'Méditerranée'],
        correctIndex: 0,
      },
      {
        id: 103,
        category: 'Sport',
        question: "Comment s'appelle le principal stade omnisports de Lomé ?",
        options: ['Stade de Kégué', 'Stade du 28 Septembre', 'Stade Municipal', 'Stade de la Paix'],
        correctIndex: 0,
      },
      {
        id: 104,
        category: 'Histoire',
        question: "En quelle année le Togo a-t-il accédé à l'indépendance vis-à-vis de la France ?",
        options: ['1958', '1960', '1962', '1965'],
        correctIndex: 1,
      },
      {
        id: 105,
        category: 'Langues',
        question: "Quelles langues nationales sont reconnues au Togo aux côtés du français ?",
        options: ['Ewe et Kabyè', 'Anglais et arabe', 'Swahili et bambara', 'Wolof et peul'],
        correctIndex: 0,
      },
      {
        id: 106,
        category: 'UCAO',
        question: "Que signifie l'acronyme UCAO ?",
        options: [
          "Université Catholique de l'Afrique de l'Ouest",
          "Union des Campus d'Afrique Occidentale",
          "Université Centrale des Arts de l'Ouest",
          "Union Catholique des Académies Ouest-africaines",
        ],
        correctIndex: 0,
      },
      {
        id: 107,
        category: 'Géographie',
        question: "Quel pays ne partage pas de frontière avec le Togo ?",
        options: ['Bénin', 'Burkina Faso', 'Ghana', 'Nigeria'],
        correctIndex: 3,
      },
      {
        id: 108,
        category: 'Histoire',
        question: "Quel roi de la côte des Esclaves a signé un traité de protectorat avec l'Allemagne en 1884 ?",
        options: ['Mlapa III (Togoville)', 'Béhanzin', 'Samory Touré', 'Lat-Dior'],
        correctIndex: 0,
      },
      {
        id: 109,
        category: 'Gastronomie',
        question: "Quel plat togolais associe souvent une pâte (maïs ou manioc) à une sauce ?",
        options: ['Couscous royal', 'Akoumé (akumé) avec sauce', 'Paella', 'Sushi'],
        correctIndex: 1,
      },
      {
        id: 110,
        category: 'Nature',
        question: "Le lac Togo, proche de la côte, est surtout connu pour être voisin de quelle ancienne capitale ?",
        options: ['Aného', 'Dapaong', 'Mango', 'Tsévié'],
        correctIndex: 0,
      },
    ],
  },
  {
    id: 'afrique-ouest',
    name: 'Afrique de l’Ouest',
    emoji: '🌍',
    description: 'Capitales, CEDEAO, monnaies et institutions',
    accent: '#2d6a4f',
    questions: [
      {
        id: 201,
        category: 'Capitales',
        question: "Quelle est la capitale du Sénégal ?",
        options: ['Dakar', 'Thiès', 'Saint-Louis', 'Ziguinchor'],
        correctIndex: 0,
      },
      {
        id: 202,
        category: 'Capitales',
        question: "Quelle est la capitale du Burkina Faso ?",
        options: ['Bobo-Dioulasso', 'Ouagadougou', 'Koudougou', 'Banfora'],
        correctIndex: 1,
      },
      {
        id: 203,
        category: 'Organisations',
        question: "En français, comment appelle-t-on la CEDEAO (organisation régionale) ?",
        options: [
          "Communauté économique des États de l'Afrique de l'Ouest",
          "Confédération des États d'Afrique orientale",
          "Commission européenne pour le développement africain",
          "Centre d'études des eaux ouest-africaines",
        ],
        correctIndex: 0,
      },
      {
        id: 204,
        category: 'Monnaie',
        question: "Quel groupe de pays d'Afrique de l'Ouest partage le franc CFA (UEMOA, XOF) ?",
        options: [
          'Sénégal, Côte d’Ivoire, Bénin, Mali…',
          'Nigeria, Ghana, Liberia',
          'Maroc, Algérie, Tunisie',
          'Kenya, Tanzanie, Ouganda',
        ],
        correctIndex: 0,
      },
      {
        id: 205,
        category: 'Géographie',
        question: "Quel fleuve majeur se jette dans le golfe de Guinée près du Nigeria ?",
        options: ['Le Niger', 'Le Nil', 'Le Congo', 'Le Zambèze'],
        correctIndex: 0,
      },
      {
        id: 206,
        category: 'Histoire',
        question: "Quel empire a dominé une grande partie de l’actuel Mali au Moyen Âge ?",
        options: ['Empire du Mali', 'Empire aztèque', 'Empire romain', 'Empire ottoman'],
        correctIndex: 0,
      },
      {
        id: 207,
        category: 'Capitales',
        question: "Quelle est la capitale de la Côte d’Ivoire ?",
        options: ['Abidjan', 'Yamoussoukro', 'Bouaké', 'San-Pédro'],
        correctIndex: 1,
      },
      {
        id: 208,
        category: 'Culture',
        question: "Les griots en Afrique de l’Ouest sont surtout associés à quelle fonction ?",
        options: [
          'Garder la mémoire orale (histoire, poésie, musique)',
          'Construire les routes',
          'Pêcher en haute mer',
          'Fabriquer des smartphones',
        ],
        correctIndex: 0,
      },
    ],
  },
  {
    id: 'sciences-tech',
    name: 'Sciences & Tech',
    emoji: '🔬',
    description: 'Astronomie, biologie, informatique et découvertes',
    accent: '#4361ee',
    questions: [
      {
        id: 301,
        category: 'Physique',
        question: "À quelle vitesse approximative la lumière se déplace-t-elle dans le vide ?",
        options: ['≈ 300 000 km/s', '≈ 340 m/s', '≈ 1 500 m/s', '≈ 30 km/h'],
        correctIndex: 0,
      },
      {
        id: 302,
        category: 'Biologie',
        question: "Quel organelle est souvent appelé la « centrale énergétique » de la cellule ?",
        options: ['Mitochondrie', 'Noyau', 'Ribosome', 'Chloroplaste'],
        correctIndex: 0,
      },
      {
        id: 303,
        category: 'Chimie',
        question: "Quel est le symbole chimique de l’or ?",
        options: ['Au', 'Ag', 'Fe', 'Go'],
        correctIndex: 0,
      },
      {
        id: 304,
        category: 'Informatique',
        question: "Que signifie « HTML » ?",
        options: [
          'HyperText Markup Language',
          'High Transfer Memory Link',
          'Home Tool Management Line',
          'HyperText Modern Library',
        ],
        correctIndex: 0,
      },
      {
        id: 305,
        category: 'Astronomie',
        question: "Quelle planète est surnommée la « planète rouge » ?",
        options: ['Mars', 'Vénus', 'Jupiter', 'Saturne'],
        correctIndex: 0,
      },
      {
        id: 306,
        category: 'Maths',
        question: "Combien vaut π (pi) approximativement ?",
        options: ['3,14', '2,71', '1,62', '9,81'],
        correctIndex: 0,
      },
      {
        id: 307,
        category: 'Santé',
        question: "Quel gaz les plantes libèrent principalement pendant la photosynthèse ?",
        options: ['Oxygène (O₂)', 'Dioxyde de carbone (CO₂)', 'Azote (N₂)', 'Hélium (He)'],
        correctIndex: 0,
      },
      {
        id: 308,
        category: 'Tech',
        question: "Qui est considéré comme l’un des fondateurs de Microsoft avec Paul Allen ?",
        options: ['Bill Gates', 'Steve Jobs', 'Mark Zuckerberg', 'Tim Berners-Lee'],
        correctIndex: 0,
      },
    ],
  },
  {
    id: 'culture-arts',
    name: 'Culture & Arts',
    emoji: '🎭',
    description: 'Littérature, musique, cinéma et patrimoine',
    accent: '#9d4edd',
    questions: [
      {
        id: 401,
        category: 'Littérature',
        question: "Qui a écrit « Les Misérables » ?",
        options: ['Victor Hugo', 'Molière', 'Albert Camus', 'Émile Zola'],
        correctIndex: 0,
      },
      {
        id: 402,
        category: 'Musique',
        question: "Combien de touches a généralement un piano moderne à queue (clavier complet) ?",
        options: ['88', '66', '104', '72'],
        correctIndex: 0,
      },
      {
        id: 403,
        category: 'Cinéma',
        question: "Quel film a remporté le premier Oscar du meilleur film en 1929 (cérémonie 1927–1928) ?",
        options: ['Wings', 'Citizen Kane', 'Metropolis', 'Le Cuirassé Potemkine'],
        correctIndex: 0,
      },
      {
        id: 404,
        category: 'Peinture',
        question: "Qui a peint la « Joconde » ?",
        options: ['Léonard de Vinci', 'Picasso', 'Van Gogh', 'Monet'],
        correctIndex: 0,
      },
      {
        id: 405,
        category: 'Théâtre',
        question: "Dans quelle langue écrivait principalement William Shakespeare ?",
        options: ['Anglais', 'Latin', 'Français', 'Allemand'],
        correctIndex: 0,
      },
      {
        id: 406,
        category: 'Patrimoine',
        question: "Quel musée parisien est l’un des sites les plus visités au monde ?",
        options: ['Le Louvre', 'Le musée d’Orsay', 'Le Centre Pompidou', 'Le musée Rodin'],
        correctIndex: 0,
      },
      {
        id: 407,
        category: 'Danse',
        question: "Le ballet classique trouve une grande partie de son vocabulaire technique en…",
        options: ['Français', 'Russe', 'Italien', 'Japonais'],
        correctIndex: 0,
      },
      {
        id: 408,
        category: 'Cinéma',
        question: "Comment appelle-t-on le réalisateur considéré comme le maître du suspense dans les années 1950–60 ?",
        options: ['Alfred Hitchcock', 'Steven Spielberg', 'Martin Scorsese', 'James Cameron'],
        correctIndex: 0,
      },
    ],
  },
  {
    id: 'sport',
    name: 'Sport',
    emoji: '⚽',
    description: 'Football, JO, records et règles',
    accent: '#f77f00',
    questions: [
      {
        id: 501,
        category: 'Football',
        question: "Combien de joueurs une équipe aligne-t-elle sur le terrain au football (hors remplaçants) ?",
        options: ['11', '9', '7', '13'],
        correctIndex: 0,
      },
      {
        id: 502,
        category: 'JO',
        question: "À quelle fréquence se déroulent les Jeux olympiques d’été (en principe) ?",
        options: ['Tous les 4 ans', 'Tous les 2 ans', 'Chaque année', 'Tous les 6 ans'],
        correctIndex: 0,
      },
      {
        id: 503,
        category: 'Football',
        question: "Quel pays a remporté la Coupe du monde FIFA 2022 ?",
        options: ['Argentine', 'France', 'Brésil', 'Allemagne'],
        correctIndex: 0,
      },
      {
        id: 504,
        category: 'Athlétisme',
        question: "Quelle est la distance d’un marathon officiel ?",
        options: ['42,195 km', '40 km', '50 km', '21,1 km'],
        correctIndex: 0,
      },
      {
        id: 505,
        category: 'Basket',
        question: "Combien de points vaut un panier réussi au-delà de la ligne des 3 points au basket ?",
        options: ['3', '2', '1', '4'],
        correctIndex: 0,
      },
      {
        id: 506,
        category: 'Tennis',
        question: "Combien de sets un homme doit-il gagner en général pour remporter un match en Grand Chelem ?",
        options: ['3 sets sur 5', '2 sets sur 3', '4 sets sur 7', '1 set'],
        correctIndex: 0,
      },
      {
        id: 507,
        category: 'Rugby',
        question: "Combien de joueurs compte une équipe sur le terrain au rugby à XV ?",
        options: ['15', '11', '13', '7'],
        correctIndex: 0,
      },
      {
        id: 508,
        category: 'Natation',
        question: "Quelle nage est exécutée en position ventrale avec un mouvement alterné des bras ?",
        options: ['Crawl (nage libre)', 'Brasse', 'Dos crawlé', 'Papillon'],
        correctIndex: 0,
      },
    ],
  },
  {
    id: 'logique-culture',
    name: 'Logique & curiosités',
    emoji: '🧩',
    description: 'Réflexion et culture générale',
    accent: '#e63946',
    questions: [
      {
        id: 601,
        category: 'Logique',
        question: "Si tous les A sont B et que C est un A, alors C est…",
        options: ['Nécessairement un B', 'Jamais un B', 'Toujours un C uniquement', 'Impossible à dire'],
        correctIndex: 0,
      },
      {
        id: 602,
        category: 'Géographie',
        question: "Quel est le plus grand pays du monde en superficie ?",
        options: ['Russie', 'Canada', 'Chine', 'États-Unis'],
        correctIndex: 0,
      },
      {
        id: 603,
        category: 'Histoire',
        question: "En quelle année a eu lieu la prise de la Bastille, symbole de la Révolution française ?",
        options: ['1789', '1799', '1815', '1848'],
        correctIndex: 0,
      },
      {
        id: 604,
        category: 'Nature',
        question: "Quel mammifère marin est le plus grand animal connu ?",
        options: ['Baleine bleue', 'Orque', 'Requin baleine', 'Cachalot'],
        correctIndex: 0,
      },
      {
        id: 605,
        category: 'Langues',
        question: "Quelle est la langue la plus parlée au monde (nombre total de locuteurs natifs + secondes) ?",
        options: ['Anglais', 'Mandarin', 'Espagnol', 'Français'],
        correctIndex: 0,
      },
      {
        id: 606,
        category: 'Espace',
        question: "Qui fut le premier homme à marcher sur la Lune (mission Apollo 11) ?",
        options: ['Neil Armstrong', 'Buzz Aldrin', 'Youri Gagarine', 'Alan Shepard'],
        correctIndex: 0,
      },
      {
        id: 607,
        category: 'Musique classique',
        question: "Qui a composé les « Quatre Saisons » ?",
        options: ['Antonio Vivaldi', 'Mozart', 'Beethoven', 'Bach'],
        correctIndex: 0,
      },
      {
        id: 608,
        category: 'Économie',
        question: "Quelle institution émet l’euro en zone euro ?",
        options: ['La Banque centrale européenne (BCE)', 'Le FMI', 'La Banque mondiale', 'L’OTAN'],
        correctIndex: 0,
      },
    ],
  },
];

/**
 * @param {string} id
 * @returns {QuizTheme}
 */
export function getQuizThemeById(id) {
  return QUIZ_THEMES.find((t) => t.id === id) || QUIZ_THEMES[0];
}

/** @deprecated Utiliser QUIZ_THEMES (conserve pour imports anciens) */
export const QUIZ_QUESTIONS = QUIZ_THEMES[0].questions;

export const QUIZ_XP_PER_QUESTION = 50;
export const QUIZ_TIME_PER_QUESTION_SEC = 30;

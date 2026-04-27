/**
 * Données de démo pour le module Étude : instituts, parcours (Licence 1/2/3), cours et exercices.
 * Consultables et téléchargeables dans l'app quand l'API n'est pas disponible.
 */

export const DEMO_INSTITUTIONS = [
  { id: 'inst-ucao', name: 'UCAO - UUT', code: 'UCAO' },
];

export const DEMO_PARCOURS = [
  { id: 'L1', label: 'Licence 1', order: 1 },
  { id: 'L2', label: 'Licence 2', order: 2 },
  { id: 'L3', label: 'Licence 3', order: 3 },
];

export const DEMO_FILIERES = [
  { id: 'f-dgi', code: 'DGI', name: 'Droit, Gestion, Informatique', institutionId: 'inst-ucao', color: '#2D4696', icon: 'bi-code-slash' },
  { id: 'f-iseg', code: 'ISEG', name: 'Économie & Gestion', institutionId: 'inst-ucao', color: '#962128', icon: 'bi-journal-text' },
  { id: 'f-issj', code: 'ISSJ', name: 'Sciences sociales et journalisme', institutionId: 'inst-ucao', color: '#8e8e93', icon: 'bi-bank' },
];

function resource(id, name, type, content) {
  return { id, name, type, content };
}

export const DEMO_COURSES = [
  // DGI - Licence 1
  {
    id: 'c-dgi-l1-intro',
    name: 'Introduction à la programmation',
    code: 'DGI-L1-101',
    filiereId: 'f-dgi',
    level: 'L1',
    resources: [
      resource('r1', 'Cours 1 - Variables et types', 'cours', '1. Variables et types\n\nUne variable permet de stocker une valeur en mémoire.\nEn JavaScript : let x = 10;\nTypes de base : nombre, chaîne, booléen, tableau, objet.\n\n2. Opérateurs\n\nArithmétiques : +, -, *, /\nComparaison : ===, !==, <, >\nLogiques : &&, ||, !'),
      resource('r2', 'Exercice 1 - Calculs', 'exercice', 'Exercice : Écrire un programme qui demande deux nombres et affiche leur somme, différence, produit et quotient.\n\nCorrection type :\nlet a = Number(prompt("a?"));\nlet b = Number(prompt("b?"));\nconsole.log("Somme:", a+b);\nconsole.log("Différence:", a-b);\nconsole.log("Produit:", a*b);\nconsole.log("Quotient:", b!==0 ? a/b : "indéfini");'),
    ],
  },
  {
    id: 'c-dgi-l1-droit',
    name: 'Introduction au droit',
    code: 'DGI-L1-102',
    filiereId: 'f-dgi',
    level: 'L1',
    resources: [
      resource('r3', 'Cours - Les sources du droit', 'cours', 'Les sources du droit : Constitution, lois, règlements, jurisprudence, doctrine.\nHiérarchie des normes (Kelsen).\nDroit objectif vs droits subjectifs.'),
      resource('r4', 'TD - Cas pratique', 'exercice', 'Cas pratique : Un étudiant reçoit une amende pour stationnement. Quelles voies de recours ?\nIndices : délai, autorité compétente, hiérarchie des normes.'),
    ],
  },
  // DGI - Licence 2
  {
    id: 'c-dgi-l2-algo',
    name: 'Algorithmique et structures de données',
    code: 'DGI-L2-201',
    filiereId: 'f-dgi',
    level: 'L2',
    resources: [
      resource('r5', 'Cours - Listes et arbres', 'cours', 'Listes chaînées : nœud (valeur, suivant).\nArbres binaires : nœud (valeur, gauche, droit).\nParcours : préordre, inordre, postordre.\nComplexité : O(n), O(log n).'),
      resource('r6', 'Exercices - Arbres', 'exercice', 'Ex 1 : Écrire une fonction qui calcule la hauteur d\'un arbre binaire.\nEx 2 : Parcours inordre itératif avec une pile.\nEx 3 : Vérifier si un arbre est un BST.'),
    ],
  },
  // DGI - Licence 3
  {
    id: 'c-dgi-l3-bdd',
    name: 'Bases de données',
    code: 'DGI-L3-301',
    filiereId: 'f-dgi',
    level: 'L3',
    resources: [
      resource('r7', 'Cours - SQL et normalisation', 'cours', 'SQL : SELECT, JOIN, WHERE, GROUP BY, HAVING.\nFormes normales (1NF, 2NF, 3NF).\nClés primaires et étrangères. Intégrité référentielle.'),
      resource('r8', 'TP - Requêtes SQL', 'exercice', 'Schéma : Etudiants(id, nom, parcours), Notes(id_etudiant, id_cours, note).\n1. Moyenne par cours.\n2. Étudiants ayant une note < 10.\n3. Top 5 par parcours.'),
    ],
  },
  // ISEG - Licence 1
  {
    id: 'c-iseg-l1-micro',
    name: 'Microéconomie',
    code: 'ISEG-L1-101',
    filiereId: 'f-iseg',
    level: 'L1',
    resources: [
      resource('r9', 'Cours - Offre et demande', 'cours', 'Courbes d\'offre et de demande. Équilibre de marché.\nÉlasticité-prix, élasticité-revenu.\nSurplus du consommateur et du producteur.'),
      resource('r10', 'Exercices - Élasticité', 'exercice', 'Q1 : Prix passe de 10 à 12, quantité de 100 à 80. Élasticité ?\nQ2 : Interprétation élasticité > 1.\nQ3 : Calcul surplus après taxe.'),
    ],
  },
  // ISEG - Licence 2
  {
    id: 'c-iseg-l2-compta',
    name: 'Comptabilité générale',
    code: 'ISEG-L2-201',
    filiereId: 'f-iseg',
    level: 'L2',
    resources: [
      resource('r11', 'Cours - Bilan et compte de résultat', 'cours', 'Bilan : Actif / Passif. Compte de résultat : Produits / Charges.\nPartie double. Grand livre, balance.\nAmortissements et provisions.'),
      resource('r12', 'Exercice - Écritures', 'exercice', 'Passer les écritures : achat marchandises 5000, vente 8000, salaire 2000, remboursement emprunt 1000. Puis établir la balance.'),
    ],
  },
  // ISSJ - Licence 1
  {
    id: 'c-issj-l1-socio',
    name: 'Introduction à la sociologie',
    code: 'ISSJ-L1-101',
    filiereId: 'f-issj',
    level: 'L1',
    resources: [
      resource('r13', 'Cours - Courants et méthodes', 'cours', 'Courants : Durkheim, Weber, Bourdieu.\nMéthodes : enquête, entretien, observation.\nConcepts : fait social, habitus, capital.'),
      resource('r14', 'Sujet de dissertation', 'exercice', 'Sujet : « La sociologie est-elle une science ? »\nPlan détaillé attendu en 3 parties avec exemples.'),
    ],
  },
  // ISSJ - Licence 3
  {
    id: 'c-issj-l3-media',
    name: 'Médias et société',
    code: 'ISSJ-L3-301',
    filiereId: 'f-issj',
    level: 'L3',
    resources: [
      resource('r15', 'Cours - Réseaux sociaux et opinion', 'cours', 'Rôle des médias dans la formation de l\'opinion. Biais de confirmation. Bulles filtrantes.\nÉthique du journalisme. Fact-checking.'),
      resource('r16', 'Dossier à rendre', 'exercice', 'Analyse d\'une campagne médiatique (choix libre) : acteurs, messages, réception. 5 pages, sources citées.'),
    ],
  },
];

export function getDemoFilieres() {
  return DEMO_FILIERES.map((f) => ({ ...f }));
}

export function getDemoCourses(filiereId, level) {
  return DEMO_COURSES.filter(
    (c) => (filiereId == null || c.filiereId === filiereId) && (!level || c.level === level)
  ).map((c) => ({
    ...c,
    resources: (c.resources || []).map((r) => ({ ...r })),
  }));
}

export function getDemoCourseById(courseId) {
  const c = DEMO_COURSES.find((x) => x.id === courseId);
  if (!c) return null;
  return {
    ...c,
    resources: (c.resources || []).map((r) => ({ ...r })),
  };
}

export function getDemoRecent(limit = 5) {
  return DEMO_COURSES.slice(0, limit).map((c) => ({
    id: c.id,
    name: c.name,
    code: c.code,
    lastAccessedAt: new Date(Date.now() - Math.random() * 7 * 24 * 3600000).toISOString(),
  }));
}

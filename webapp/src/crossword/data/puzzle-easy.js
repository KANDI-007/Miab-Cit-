/**
 * Puzzle Mots Croisés — Facile (11×11)
 * Grille : # = case noire, lettres = solution. Numérotation automatique par gridParser.
 */
export default {
  id: 'crossword-easy',
  title: 'Puzzle #1 — Facile',
  difficulty: 'easy',
  size: 11,
  grid: [
    ['#', 'C', 'H', 'A', 'T', '#', '#', 'R', 'U', 'E', '#'],
    ['#', 'O', '#', 'L', '#', '#', 'S', 'O', 'L', '#', '#'],
    ['#', 'U', '#', 'A', '#', 'M', 'A', 'I', 'S', '#', '#'],
    ['#', 'R', '#', 'R', '#', '#', '#', 'E', '#', '#', 'P'],
    ['#', 'S', 'E', 'L', '#', '#', 'P', 'A', 'I', 'X', 'A'],
    ['#', '#', '#', '#', '#', '#', 'I', '#', '#', '#', 'I'],
    ['T', 'E', 'L', 'E', '#', 'N', 'O', 'R', 'D', '#', 'N'],
    ['O', '#', '#', '#', '#', '#', '#', '#', '#', '#', '#'],
    ['I', 'D', 'E', 'E', '#', 'M', 'E', 'R', '#', '#', '#'],
    ['L', '#', '#', '#', '#', 'I', '#', '#', '#', '#', '#'],
    ['E', 'T', 'E', '#', '#', 'L', 'E', '#', '#', '#', '#'],
  ],
  clues: {
    across: {
      1: 'Animal domestique à moustaches',
      5: 'Voie en ville',
      8: 'Étoile du jour',
      9: 'Céréale en épis',
      11: 'Pronom (nous)',
      12: 'Absence de conflit',
      14: 'Appareil pour communiquer',
      15: 'Point cardinal opposé au sud',
      17: 'Pensée, concept',
      18: 'Mer ou océan',
      19: 'Être (conjugué)',
      20: 'Article défini masculin',
    },
    down: {
      1: 'Félin (court)',
      2: 'Pronom personnel',
      3: 'Article défini féminin',
      4: 'Préposition',
      5: 'Liquide transparent',
      6: 'Demeure, pièce',
      7: 'Unité de temps',
      10: 'Direction',
      11: 'Soleil',
      13: 'Pronom',
      16: 'Petit grain',
      17: 'Idée',
    },
  },
};

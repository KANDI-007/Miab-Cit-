/**
 * Dé 1-6 : tirage aléatoire (logique pure).
 */
export function roll() {
  return Math.floor(Math.random() * 6) + 1;
}

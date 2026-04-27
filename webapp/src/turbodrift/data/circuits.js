/**
 * Circuits / thèmes visuels pour Turbo Drift (couleurs + décors).
 * La physique (largeur route, voies) reste identique.
 */

export const DEFAULT_CIRCUIT_ID = 'campagne';

/** @typedef {{
 *   id: string;
 *   name: string;
 *   emoji: string;
 *   blurb: string;
 *   skyTop: string;
 *   skyBottom: string;
 *   stars: boolean;
 *   grassLeft: [string, string];
 *   grassRight: [string, string];
 *   roadsideGlow: [string, string];
 *   roadEdge: string;
 *   roadEdgeGlow: string;
 *   roadAsphalt: [string, string, string];
 *   shoulderDash: string;
 *   laneDash: string;
 *   playerCar: [string, string];
 *   tree: { trunk: string; foliage: string[]; highlight?: string };
 *   house: { wall: string; roof: string; window: string; door: string; trim: string };
 *   comboBg: string;
 * }} CircuitTheme */

/** @type {CircuitTheme[]} */
export const CIRCUITS = [
  {
    id: 'neon',
    name: 'Arcade Sky',
    emoji: '🏖️',
    blurb: 'Ciel clair, néons doux',
    skyTop: '#7ec8ff',
    skyBottom: '#e3f2fd',
    stars: false,
    grassLeft: ['#43a047', '#66bb6a'],
    grassRight: ['#43a047', '#66bb6a'],
    roadsideGlow: ['rgba(255,255,255,0)', 'rgba(0,150,200,0.12)'],
    roadEdge: 'rgba(0, 150, 200, 0.65)',
    roadEdgeGlow: '#26c6da',
    roadAsphalt: ['#5d6d7e', '#788896', '#5d6d7e'],
    shoulderDash: 'rgba(255,255,255,0.45)',
    laneDash: 'rgba(255,255,255,0.75)',
    playerCar: ['#00bcd4', '#00838f'],
    tree: { trunk: '#5d4037', foliage: ['#2e7d32', '#43a047', '#66bb6a'], highlight: 'rgba(255,255,255,0.2)' },
    house: { wall: '#eceff1', roof: '#78909c', window: '#4fc3f7', door: '#455a64', trim: '#00bcd4' },
    comboBg: 'rgba(0, 188, 212, 0.9)',
  },
  {
    id: 'campagne',
    name: 'Campagne',
    emoji: '🌳',
    blurb: 'Ciel bleu, champs verts',
    skyTop: '#87ceeb',
    skyBottom: '#b8e0f5',
    stars: false,
    grassLeft: ['#2d6a30', '#3d8c42'],
    grassRight: ['#2d6a30', '#3d8c42'],
    roadsideGlow: ['rgba(255,255,255,0)', 'rgba(255,255,255,0.18)'],
    roadEdge: 'rgba(255,255,255,0.55)',
    roadEdgeGlow: '#ffffff',
    roadAsphalt: ['#4a5058', '#5c636b', '#4a5058'],
    shoulderDash: 'rgba(255,255,255,0.2)',
    laneDash: 'rgba(255,255,255,0.45)',
    playerCar: ['#1e88e5', '#0d47a1'],
    tree: { trunk: '#5d4037', foliage: ['#1b5e20', '#2e7d32', '#43a047'], highlight: 'rgba(255,255,200,0.25)' },
    house: { wall: '#ffe0b2', roof: '#bf360c', window: '#81d4fa', door: '#5d4037', trim: '#8d6e63' },
    comboBg: 'rgba(25,118,210,0.9)',
  },
  {
    id: 'cote',
    name: 'Côte',
    emoji: '🌅',
    blurb: 'Coucher de soleil, palmiers',
    skyTop: '#ff6b6b',
    skyBottom: '#ffd93d',
    stars: false,
    grassLeft: ['#c4a35a', '#d4b56a'],
    grassRight: ['#c4a35a', '#d4b56a'],
    roadsideGlow: ['rgba(255,200,100,0)', 'rgba(255,255,255,0.2)'],
    roadEdge: 'rgba(255,255,255,0.5)',
    roadEdgeGlow: '#fff8e1',
    roadAsphalt: ['#4a4e56', '#5a5e68', '#4a4e56'],
    shoulderDash: 'rgba(255,255,255,0.22)',
    laneDash: 'rgba(255,255,255,0.4)',
    playerCar: ['#ff7043', '#d84315'],
    tree: { trunk: '#6d4c41', foliage: ['#33691e', '#558b2f', '#7cb342'], highlight: 'rgba(255,220,100,0.2)' },
    house: { wall: '#eceff1', roof: '#ff8a65', window: '#4fc3f7', door: '#5d4037', trim: '#ffb74d' },
    comboBg: 'rgba(255,112,67,0.92)',
  },
  {
    id: 'montagne',
    name: 'Montagne',
    emoji: '🏔️',
    blurb: 'Ciel lavande, forêts claires',
    skyTop: '#b39ddb',
    skyBottom: '#e8e0f5',
    stars: false,
    grassLeft: ['#558b2f', '#7cb342'],
    grassRight: ['#558b2f', '#7cb342'],
    roadsideGlow: ['rgba(255,255,255,0)', 'rgba(149,117,205,0.18)'],
    roadEdge: 'rgba(126,87,194,0.65)',
    roadEdgeGlow: '#9575cd',
    roadAsphalt: ['#5c6070', '#6d7280', '#5c6070'],
    shoulderDash: 'rgba(255,255,255,0.35)',
    laneDash: 'rgba(255,255,255,0.65)',
    playerCar: ['#ab47bc', '#6a1b9a'],
    tree: { trunk: '#3e2723', foliage: ['#0d2818', '#1b4332', '#2d6a4f'], highlight: 'rgba(180,255,200,0.08)' },
    house: { wall: '#d7ccc8', roof: '#5d4037', window: '#ffe082', door: '#4e342e', trim: '#8d6e63' },
    comboBg: 'rgba(191,90,242,0.88)',
  },
];

export function getCircuitById(id) {
  return CIRCUITS.find((c) => c.id === id) || CIRCUITS[0];
}

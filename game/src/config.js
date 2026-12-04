// Senja Voyager — configuration: the fiction, the numbers and the palette.
// Every name, planet and resource here is invented for this game.

export const GAME_TITLE = 'SENJA VOYAGER';
export const SHIP_NAME = 'Kancil-1';
export const HOME_NAME = 'Stasiun Senja';
export const SYSTEM_NAME = 'Gugus Senja';

export const WORLD = {
  width: 6400,
  height: 4200,
  seed: 20261204,
  missionSeconds: 360,
  startFuel: 100,
  maxFuel: 100,
  maxHull: 100,
  thrust: 240,
  turnSpeed: 3.4,
  drag: 0.35,
  maxSpeed: 420,
  brake: 200,
  scanRange: 190,
  scanSeconds: 2.6,
  dockRange: 170,
  pickupRange: 46,
  asteroidDamage: 12,
};

// Planets of the Senja cluster. charted + relic are per-planet goals;
// `resource` is what a finished scan reports to the discovery log.
export const PLANETS = [
  { id: 'arunika', name: 'Arunika', x: 1250, y: 780, r: 92, color: '#e8632c', dark: '#7a2c10', kind: 'lava', resource: 'Logam Arunika', blurb: 'lautan lava yang mendingin jadi logam langka' },
  { id: 'tirta', name: 'Tirta', x: 2350, y: 560, r: 112, color: '#2f8fe8', dark: '#123f6e', kind: 'ocean', resource: 'Air Tirta', blurb: 'samudra biru tanpa daratan' },
  { id: 'kala', name: 'Kala', x: 3550, y: 880, r: 72, color: '#8a8f99', dark: '#3c4048', kind: 'rock', resource: 'Kristal Kala', blurb: 'bebatuan gelap yang menyimpan kristal' },
  { id: 'wening', name: 'Wening', x: 4750, y: 640, r: 96, color: '#bfe8f2', dark: '#5d8b9c', kind: 'ice', resource: 'Es Wening', blurb: 'padang es yang memantulkan cahaya bintang' },
  { id: 'rembulan', name: 'Rembulan', x: 5450, y: 1900, r: 62, color: '#d8cfae', dark: '#8a7f57', kind: 'moon', resource: 'Debu Rembulan', blurb: 'bulan kecil berdebu keemasan' },
  { id: 'puspa', name: 'Puspa', x: 4300, y: 3150, r: 106, color: '#4caf62', dark: '#1e5230', kind: 'jungle', resource: 'Biji Puspa', blurb: 'hutan raksasa yang tumbuh tanpa matahari' },
  { id: 'senja-prime', name: 'Senja Prime', x: 1750, y: 3250, r: 152, color: '#c98a4b', dark: '#6e4423', kind: 'gas', resource: 'Gas Senja', blurb: 'raksasa gas berpita jingga' },
];

export const RELIC_NAMES = [
  'Relik Arunika', 'Relik Tirta', 'Relik Kala',
  'Relik Wening', 'Relik Rembulan', 'Relik Puspa',
];

// Floating pickups scattered through the cluster.
export const POD_TYPES = {
  fuel: { label: 'Sel Bahan Bakar', color: '#ffb020', points: 10 },
  crystal: { label: 'Kristal Senja', color: '#7ee7ff', points: 25 },
  metal: { label: 'Logam Arunika', color: '#ff9a5c', points: 25 },
};

export const PALETTE = {
  space: '#070b1a',
  panel: 'rgba(8, 16, 36, 0.82)',
  panelEdge: '#2c4a7a',
  text: '#e8f1ff',
  dim: '#9db4d6',
  accent: '#ffd166',
  good: '#5ee6a0',
  bad: '#ff6b6b',
  fuel: '#ffb020',
  hull: '#5ee6a0',
  scan: '#7ee7ff',
};

export const CONTROLS_TEXT = [
  'W / ↑ — dorong mesin    A D / ← → — putar kapal',
  'S / ↓ — rem    Spasi — rem darurat',
  'Klik planet — autopilot ke sana    E — pindai saat dekat',
  'B — suar darurat (tukar 1 relik jadi bahan bakar)',
  'P — jeda    R — mulai lagi',
];

export const MISSION_BRIEF =
  'Petakan 7 planet Gugus Senja, kumpulkan 6 relik kuno, ' +
  'lalu kembali dan berlabuh di Stasiun Senja sebelum waktu habis.';

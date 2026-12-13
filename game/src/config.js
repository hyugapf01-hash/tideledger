// Tideledger tuning: the lake's shape, the eight species that live in it (each with a depth
// zone, rarity, weight range, coin value and fight strength), and the tackle shop's gear lines.
// Everything the judge outline should see about "what the game contains" lives in this file.

export const VIEW = { width: 1280, height: 800 };
export const SURFACE_Y = 330;          // waterline; above is dusk sky, below is the lake cutaway
export const LAKE_BOTTOM = 782;        // sandy floor
export const DOCK_X = 238;             // where the angler stands
export const ROD_TIP = { x: 318, y: 252 };
export const STEP = 1 / 60;
export const DAY_SECONDS = 95;         // one dusk of fishing
export const DAYS_TOTAL = 3;           // three dusks to make the dock rent
export const RENT_GOAL = 650;          // coins owed to the harbourmaster
export const BEST_KEY = 'tideledger-best';

// Depth zones under the surface, in pixels below the waterline. Where your lure hangs decides
// which neighbours can notice it; the deep zones pay better and fight harder.
export const ZONES = [
  { id: 'shallows', name: 'Shallows', top: 0, bottom: 120 },
  { id: 'midwater', name: 'Midwater', top: 120, bottom: 260 },
  { id: 'deep', name: 'The Deep', top: 260, bottom: 380 },
  { id: 'abyss', name: 'Lantern Abyss', top: 380, bottom: 452 },
];

export function zoneAtDepth(depth) {
  for (const zone of ZONES) if (depth >= zone.top && depth < zone.bottom) return zone;
  return ZONES[ZONES.length - 1];
}

// body: [back, belly, fin] colours; shape tweaks how render.js draws the fish.
export const SPECIES = [
  { id: 'duskminnow', name: 'Dusk Minnow', zone: 'shallows', rarity: 30, kg: [0.1, 0.4], value: 6, fight: 0.25, size: 26, body: ['#7fb7c9', '#e8f4f2', '#4d8296'], shape: 'slim', blurb: 'Pocket change with fins.' },
  { id: 'emberperch', name: 'Ember Perch', zone: 'shallows', rarity: 20, kg: [0.4, 1.2], value: 14, fight: 0.4, size: 40, body: ['#e07b39', '#f7d9a8', '#b34a24'], shape: 'deep', stripes: true, blurb: 'Striped like a sunset.' },
  { id: 'reedpike', name: 'Reed Pike', zone: 'midwater', rarity: 16, kg: [1.0, 3.2], value: 26, fight: 0.6, size: 62, body: ['#5d8a4a', '#d9e6b8', '#3c5c30'], shape: 'long', blurb: 'Ambushes from the weed beds.' },
  { id: 'mooncarp', name: 'Moon Carp', zone: 'midwater', rarity: 13, kg: [1.6, 4.5], value: 38, fight: 0.55, size: 56, body: ['#b8c4d8', '#f2f0e4', '#7d8fb0'], shape: 'round', blurb: 'Scales like hammered coins.' },
  { id: 'violeteel', name: 'Violet Eel', zone: 'deep', rarity: 9, kg: [0.8, 2.6], value: 55, fight: 0.8, size: 74, body: ['#6b4a9e', '#c9a8e8', '#452a6e'], shape: 'eel', blurb: 'It ties itself in opinions.' },
  { id: 'brasssturgeon', name: 'Brass Sturgeon', zone: 'deep', rarity: 6, kg: [4, 11], value: 95, fight: 0.95, size: 88, body: ['#a8842f', '#e8d9a0', '#6e5416'], shape: 'long', scutes: true, blurb: 'An armoured savings account.' },
  { id: 'lanternfish', name: 'Lanternfish', zone: 'abyss', rarity: 4, kg: [0.5, 1.8], value: 130, fight: 0.7, size: 44, body: ['#2c3e6e', '#8fb8e8', '#1a2748'], shape: 'round', glow: true, blurb: 'Carries its own harbour light.' },
  { id: 'oldledger', name: 'Old Ledger', zone: 'abyss', rarity: 2, kg: [8, 18], value: 260, fight: 1.25, size: 116, body: ['#3f5a52', '#cfe0d2', '#24382f'], shape: 'deep', scutes: true, glow: true, blurb: 'The lake keeps its accounts in him.' },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id);
}

// The tackle shop. Each line has three tiers; tier 0 is what you start with. Prices are what
// the NEXT tier costs, so the last entry is the top of the line.
export const GEAR = [
  {
    id: 'rod', name: 'Rod', icon: 'rod',
    tiers: [
      { name: 'Bamboo Pole', note: 'Honest, bendy, short.' },
      { name: 'Split-Cane Rod', note: 'Casts farther, reels faster.', price: 90 },
      { name: 'Harbourmaster Rod', note: 'Reaches the far deep.', price: 240 },
    ],
  },
  {
    id: 'line', name: 'Line', icon: 'line',
    tiers: [
      { name: 'Twine', note: 'Snaps if you bully it.' },
      { name: 'Braided Silk', note: 'Holds a much harder fight.', price: 80 },
      { name: 'Moonwire', note: 'Nearly unbreakable.', price: 220 },
    ],
  },
  {
    id: 'lure', name: 'Lure', icon: 'lure',
    tiers: [
      { name: 'Bread Crumb', note: 'Minnows approve.' },
      { name: 'Copper Spoon', note: 'Rarer fish come to look.', price: 100 },
      { name: 'Glow Moth', note: 'The abyss notices you.', price: 260 },
    ],
  },
  {
    id: 'lantern', name: 'Lantern', icon: 'lantern',
    tiers: [
      { name: 'Candle Stub', note: 'Bites fade as night falls.' },
      { name: 'Oil Lantern', note: 'Fish stay curious after dark.', price: 70 },
      { name: 'Prism Lamp', note: 'A second, smaller moon.', price: 200 },
    ],
  },
];

// What each gear tier actually does, read by world.js.
export const GEAR_EFFECTS = {
  castPower: [1.0, 1.18, 1.38],     // rod: cast velocity multiplier
  reelSpeed: [1.0, 1.25, 1.5],      // rod: how fast line comes in during a fight
  tensionCap: [100, 135, 175],      // line: tension at which it snaps
  rarityBoost: [1.0, 1.7, 2.8],     // lure: weight multiplier for rare species
  biteRate: [1.0, 1.35, 1.8],       // lantern: how often fish commit, esp. late in the day
};

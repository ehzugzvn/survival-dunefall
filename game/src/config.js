// config.js — tuning for Dunefall: a desert-oasis survival game.
// Every number the other modules use lives here so the balance can be
// read and changed in one place.
export const CONFIG = {
  canvasWidth: 1280,
  canvasHeight: 800,
  worldWidth: 2600,
  worldHeight: 1900,

  // Rhythm: a long scorching day, a shorter dangerous night.
  dayLength: 150, // seconds of daylight
  nightLength: 90, // seconds of night
  get cycleLength() { return this.dayLength + this.nightLength; },

  playerSpeed: 235,
  playerRadius: 26,

  // Meters drain per second; heat multiplies thirst drain at noon.
  hungerDrain: 0.55,
  thirstDrain: 0.9,
  thirstHeatExtra: 1.7,
  starveDamage: 2.2, // hp per second while hunger or thirst is empty
  nightHungerExtra: 0.25,

  // Shelter: standing near a shade tent slows the desert's drain.
  tentShelterRadius: 190,
  tentDrainFactor: 0.45,

  // Gathering: swing time, then the yield.
  gatherTime: 0.65,
  gatherRange: 95,

  // Combat.
  attackRange: 110,
  attackRangeSpear: 165,
  attackDamage: 1,
  attackDamageSpear: 2,
  attackCooldown: 0.45,

  // Creatures.
  viperHp: 6,
  viperSpeed: 95,
  viperDamage: 12,
  viperAggroRange: 520,
  viperBiteRange: 64,
  scorpionHp: 3,
  scorpionSpeed: 130,
  scorpionDamage: 7,
  scorpionAggroRange: 430,
  scorpionBiteRange: 52,

  // Food and drink.
  datesHunger: 26,
  cactusHunger: 16,
  cactusThirst: 10,
  waterThirst: 42,
  bandageHeal: 30,

  // The sun still drips water while the sun is up.
  stillWaterPerSecond: 0.12,
  wellCapacity: 5, // drinks a full well holds

  // World dressing.
  oasisX: 1300,
  oasisY: 950,
  oasisRadius: 230,
};

// The six crafts of the C panel. cost is paid from the player's inventory;
// place is where a built structure appears, beside Zara.
export const RECIPES = [
  {
    id: 'tent', name: 'Shade Tent', icon: '⛺',
    cost: { fiber: 6, sandstone: 4 },
    place: 'tent',
    blurb: 'Shelter — slows heat and thirst drain',
  },
  {
    id: 'well', name: 'Oasis Well', icon: '🪣',
    cost: { sandstone: 8, fiber: 4 },
    place: 'well',
    blurb: 'Stores water — E beside it to drink',
  },
  {
    id: 'still', name: 'Sun Still', icon: '☀',
    cost: { sandstone: 4, fiber: 2 },
    place: 'still',
    blurb: 'Drips water in daylight',
  },
  {
    id: 'spear', name: 'Dune Spear', icon: '🗡',
    cost: { bone: 3, fiber: 2 },
    place: null,
    blurb: 'Longer reach, harder hits',
  },
  {
    id: 'torch', name: 'Reed Torch', icon: '🔥',
    cost: { fiber: 3 },
    place: null,
    blurb: 'Light — scorpions keep back',
  },
  {
    id: 'bandage', name: 'Fiber Bandage', icon: '✚',
    cost: { fiber: 3 },
    place: null,
    blurb: 'Heals 30 health',
  },
];

// Resource kinds: what they look like, what they give, where they grow.
export const RESOURCE_KINDS = {
  dates: { label: 'Dates', color: '#8a4b1f', gather: 'dates', yield: 2 },
  cactus: { label: 'Cactus Fruit', color: '#3f9e4d', gather: 'cactus', yield: 2 },
  sandstone: { label: 'Sandstone', color: '#b99c6b', gather: 'sandstone', yield: 2 },
  bone: { label: 'Bone', color: '#efe6cf', gather: 'bone', yield: 2 },
  fiber: { label: 'Palm Fiber', color: '#7fae5a', gather: 'fiber', yield: 2 },
  water: { label: 'Water', color: '#2fb3c9', gather: 'water', yield: 1 },
};

export const HOTBAR = [
  { key: '1', id: 'dates', label: 'Dates', icon: '🌴' },
  { key: '2', id: 'cactus', label: 'Cactus', icon: '🌵' },
  { key: '3', id: 'water', label: 'Drink', icon: '💧' },
  { key: '4', id: 'torch', label: 'Torch', icon: '🔥' },
  { key: '5', id: 'bandage', label: 'Bandage', icon: '✚' },
];

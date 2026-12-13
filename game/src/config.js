// config.js — numbers, spots, species and gear for LANTERN TIDE.
// One job: every tunable value lives here, so balance changes never
// touch the simulation or the renderer.
export const CFG = {
  width: 1280,
  height: 800,
  waterY: 300,            // top edge of the water
  pierEndX: 330,          // where the angler stands
  pierY: 296,
  dayStartMin: 17 * 60 + 40,   // 17:40
  dayEndMin: 21 * 60,          // 21:00, lanterns only
  dayQuota: 12,                // catches that end the day early
  catchClockMin: 14,           // minutes each catch advances
  biteWindowMs: 1400,          // time to hook after a bite
  lineSnapTension: 92,         // tension above this strains the line
  snapGraceMs: 900,            // ms above snap tension before it breaks
};

// Five spots. Each spot weights which species bite and how far the
// cast can reach; deeper spots hold bigger fish but need better gear.
export const SPOTS = [
  { id: 'pier',   name: 'Old Pier',     depth: 1, castBonus: 0,  desc: 'Calm water, lantern posts' },
  { id: 'rocks',  name: 'Rock Point',   depth: 2, castBonus: 12, desc: 'Kerapu hide in the stones' },
  { id: 'lagoon', name: 'Lagoon',       depth: 2, castBonus: 8,  desc: 'Warm shallows, fast bites' },
  { id: 'channel',name: 'Deep Channel', depth: 3, castBonus: 22, desc: 'Strong current, big fish' },
  { id: 'mangrove',name: 'Mangrove',    depth: 3, castBonus: 18, desc: 'Tangled roots, rare fish' },
];

// Eight original species. weightKg is [min, max]; value is coins per kg.
export const SPECIES = [
  { id: 'sardine',  name: 'Sardine Flash',  minDepth: 1, kg: [0.2, 0.6],  value: 6,  fight: 0.5, color: '#c8d8e0', fin: '#8fb0c0', spots: ['pier', 'lagoon'] },
  { id: 'mackerel', name: 'Sunset Mackerel',minDepth: 1, kg: [0.5, 1.4],  value: 8,  fight: 0.8, color: '#7fb0d8', fin: '#3f7fb0', spots: ['pier', 'lagoon', 'rocks'] },
  { id: 'grouper',  name: 'Kerapu Batu',    minDepth: 2, kg: [1.2, 4.5],  value: 12, fight: 1.4, color: '#a8845a', fin: '#6f5230', spots: ['rocks', 'channel'] },
  { id: 'snapper',  name: 'Kakap Senja',    minDepth: 2, kg: [1.0, 3.8],  value: 14, fight: 1.6, color: '#d86a5a', fin: '#a83a2c', spots: ['lagoon', 'rocks', 'mangrove'] },
  { id: 'tuna',     name: 'Tuna Kilat',     minDepth: 3, kg: [3.0, 9.0],  value: 18, fight: 2.4, color: '#5a7fa8', fin: '#2c4a6f', spots: ['channel'] },
  { id: 'eel',      name: 'Belut Listrik',  minDepth: 3, kg: [0.8, 2.2],  value: 30, fight: 2.0, color: '#e8d84a', fin: '#b0a020', spots: ['mangrove', 'channel'], rare: true },
  { id: 'catfish',  name: 'Lele Raksasa',   minDepth: 2, kg: [2.0, 7.5],  value: 10, fight: 1.9, color: '#6f6a7f', fin: '#4a4560', spots: ['mangrove', 'lagoon'] },
  { id: 'koi',      name: 'Koi Emas',       minDepth: 3, kg: [0.6, 1.8],  value: 60, fight: 2.8, color: '#f0b840', fin: '#d89020', spots: ['lagoon'], legendary: true },
];

// Gear. Rods change cast distance and max line strength; baits change
// which species are attracted and how fast they bite.
export const RODS = [
  { id: 'bamboo', name: 'Bamboo Rod',  cost: 0,   power: 1.0, strength: 1.0, desc: 'The rod you started with' },
  { id: 'fiberglass', name: 'Fiberglass Rod', cost: 120, power: 1.25, strength: 1.4, desc: 'Longer casts, stronger line' },
  { id: 'carbon', name: 'Carbon Lantern Rod', cost: 320, power: 1.5, strength: 2.0, desc: 'Built for the deep channel' },
];
export const BAITS = [
  { id: 'bread',  name: 'Bread Crumb', cost: 0,  biteSpeed: 1.0, attract: 0,   desc: 'Simple, works anywhere' },
  { id: 'shrimp', name: 'Fresh Shrimp', cost: 40, biteSpeed: 1.5, attract: 1,  desc: 'Bites come faster' },
  { id: 'glow',   name: 'Glow Worm',   cost: 90, biteSpeed: 1.3, attract: 2,  desc: 'Lures the rare ones at night' },
];

export function spotById(id) { return SPOTS.find((s) => s.id === id) || SPOTS[0]; }
export function speciesById(id) { return SPECIES.find((s) => s.id === id); }
export function rodById(id) { return RODS.find((r) => r.id === id) || RODS[0]; }
export function baitById(id) { return BAITS.find((b) => b.id === id) || BAITS[0]; }

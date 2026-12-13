// shop.js — the catch log, the shop and the end-of-day screen.
// The log is the proof of "what the day was worth": every catch with
// species, weight and coins, plus the running total.
import { RODS, BAITS, rodById, baitById } from './config.js';

export function newDayState() {
  return {
    day: 1,
    clock: 17 * 60 + 40,   // minutes since midnight
    coins: 0,
    catches: 0,
    log: [],               // {species, weight, coins, time}
    ownedRods: ['bamboo'],
    ownedBaits: ['bread'],
    rod: 'bamboo',
    bait: 'bread',
    spot: 'pier',
    bestCatch: null,       // {species, weight, coins}
  };
}

export function fmtClock(min) {
  const h = Math.floor(min / 60);
  const m = Math.floor(min % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function recordCatch(state, result) {
  const entry = {
    species: result.species.name,
    id: result.species.id,
    weight: result.weight,
    coins: result.coins,
    time: fmtClock(state.clock),
    rare: !!result.species.rare,
    legendary: !!result.species.legendary,
  };
  state.log.unshift(entry);
  state.coins += result.coins;
  state.catches += 1;
  state.clock += 14;
  if (!state.bestCatch || result.weight > state.bestCatch.weight) {
    state.bestCatch = entry;
  }
  return entry;
}

export function dayOver(state) {
  return state.catches >= 12 || state.clock >= 21 * 60;
}

export function dayWorth(state) {
  return state.log.reduce((s, e) => s + e.coins, 0);
}

// Buy an item (rod or bait). Returns true if the purchase went through.
export function buy(state, kind, id) {
  const item = kind === 'rod' ? RODS.find((r) => r.id === id) : BAITS.find((b) => b.id === id);
  if (!item || state.coins < item.cost) return false;
  if (kind === 'rod') {
    if (state.ownedRods.includes(id)) { state.rod = id; return true; }
    state.coins -= item.cost;
    state.ownedRods.push(id);
    state.rod = id;
  } else {
    if (state.ownedBaits.includes(id)) { state.bait = id; return true; }
    state.coins -= item.cost;
    state.ownedBaits.push(id);
    state.bait = id;
  }
  return true;
}

export function nextDay(state) {
  state.day += 1;
  state.clock = 17 * 60 + 40;
  state.catches = 0;
  state.log = [];
  state.bestCatch = null;
}

export function shopItems(state) {
  return {
    rods: RODS.map((r) => ({ ...r, owned: state.ownedRods.includes(r.id), equipped: state.rod === r.id })),
    baits: BAITS.map((b) => ({ ...b, owned: state.ownedBaits.includes(b.id), equipped: state.bait === b.id })),
  };
}

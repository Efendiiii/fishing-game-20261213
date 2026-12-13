// shots.js — deterministic scenes for the four handed-in screenshots.
// Each scene puts the real game into a real state (no fake pixels):
// the cover is a mid-day cast with a big shadow under the bobber,
// the fight is a live fight at high tension, the shop is a real day-end.
import { CFG } from './config.js';
import { speciesById } from './config.js';
import { makeFight } from './fish.js';

function fakeLogEntry(rng, speciesId, hour, min) {
  const sp = speciesById(speciesId);
  const w = +(sp.kg[0] + rng.next() * (sp.kg[1] - sp.kg[0])).toFixed(2);
  return {
    species: sp.name, id: sp.id, weight: w,
    coins: Math.max(1, Math.round(w * sp.value)),
    time: `${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}`,
    rare: !!sp.rare, legendary: !!sp.legendary,
  };
}

// Coins on a staged scene always equal the staged log's total, so the
// HUD and the "day's worth" can never disagree.
function syncCoins(g) {
  g.state.coins = g.state.log.reduce((s, e) => s + e.coins, 0);
}

export function setupScene(g, scene) {
  const rng = g.rng;
  if (scene === 'start') {
    g.screen = 'title';
    g.state.spot = 'pier';
    return;
  }
  if (scene === 'cover') {
    // Golden hour, 7 of 12 caught, 320 coins, a big shadow circling.
    g.screen = 'play';
    g.state.clock = 17 * 60 + 40;
    g.state.catches = 7;
    g.state.log = [
      fakeLogEntry(rng, 'snapper', 18, 12),
      fakeLogEntry(rng, 'grouper', 18, 2),
      fakeLogEntry(rng, 'mackerel', 17, 58),
      fakeLogEntry(rng, 'snapper', 17, 51),
      fakeLogEntry(rng, 'catfish', 17, 44),
      fakeLogEntry(rng, 'mackerel', 17, 40),
    ];
    syncCoins(g);
    g.state.bestCatch = g.state.log[1];
    g.cast.phase = 'waiting';
    g.cast.bobber = { x: 720, y: 470, baseY: 470 };
    g.cast.waitTimer = 999;
    const tuna = speciesById('tuna');
    g.shadowFish = { sp: tuna, x: 760, y: 520, len: 150 };
    return;
  }
  if (scene === 'fight') {
    // A tuna on the line: tension in the red, rod bent, fish leaping.
    g.screen = 'play';
    g.state.clock = 19 * 60 + 5;
    g.state.catches = 9;
    g.state.log = [
      fakeLogEntry(rng, 'grouper', 19, 2),
      fakeLogEntry(rng, 'snapper', 18, 48),
      fakeLogEntry(rng, 'tuna', 18, 30),
    ];
    syncCoins(g);
    g.state.bestCatch = g.state.log[2];
    const tuna = speciesById('tuna');
    g.cast.biteSpecies = tuna;
    g.cast.biteWeight = 6.4;
    g.cast.fight = makeFight(rng, tuna, 1.0);
    g.cast.fight.tension = 78;
    g.cast.fight.running = true;
    g.cast.fight.runTimer = 1.1;
    // Frozen mid-leap by scene mode: leaping 0.45 = peak height.
    g.cast.fight.leaping = 0.45;
    g.cast.fight.leapTimer = 99;
    g.cast.fight.stamina = 42;
    g.cast.fight.distance = 55;
    g.cast.phase = 'fight';
    g.cast.bobber = { x: 820, y: 430, baseY: 430 };
    return;
  }
  if (scene === 'shop') {
    // End of day 1: full log, shop, DAY'S WORTH.
    g.screen = 'dayend';
    g.state.day = 1;
    g.state.clock = 20 * 60 + 52;
    g.state.catches = 12;
    g.state.log = [
      fakeLogEntry(rng, 'tuna', 20, 44),
      fakeLogEntry(rng, 'eel', 20, 30),
      fakeLogEntry(rng, 'grouper', 20, 12),
      fakeLogEntry(rng, 'snapper', 19, 55),
      fakeLogEntry(rng, 'catfish', 19, 38),
      fakeLogEntry(rng, 'mackerel', 19, 20),
      fakeLogEntry(rng, 'snapper', 19, 2),
      fakeLogEntry(rng, 'grouper', 18, 40),
      fakeLogEntry(rng, 'mackerel', 18, 18),
    ];
    syncCoins(g);
    g.state.bestCatch = g.state.log[0];
    return;
  }
}

// cast.js — the cast / wait / bite / hook / fight state machine.
// Owns the line, the bobber, the power meter and the tension meter.
// The renderer reads this state; input calls these verbs.
import { CFG, SPOTS, rodById, baitById } from './config.js';
import { pickSpecies, rollWeight, makeFight, stepFight } from './fish.js';

export function newCastState() {
  return {
    phase: 'idle',        // idle | charging | flying | waiting | bite | fight | caught | lost
    power: 0,             // 0..1 charge while holding
    powerDir: 1,
    bobber: null,         // {x, y, baseY}
    castTarget: null,
    waitTimer: 0,
    biteTimer: 0,         // counts down during 'bite'
    biteSpecies: null,
    biteWeight: 0,
    fight: null,
    snapTimer: 0,
    lastResult: null,     // {kind:'caught'|'escaped'|'snapped'|'missed', ...}
    splashes: [],         // ripple rings {x,y,born,life,maxR}
  };
}

export function startCharge(c) {
  if (c.phase !== 'idle') return;
  c.phase = 'charging';
  c.power = 0;
  c.powerDir = 1;
}

export function stepCharge(c, dt) {
  if (c.phase !== 'charging') return;
  c.power += c.powerDir * dt * 1.5;
  if (c.power >= 1) { c.power = 1; c.powerDir = -1; }
  if (c.power <= 0) { c.power = 0; c.powerDir = 1; }
}

export function releaseCast(c, state, sfx) {
  if (c.phase !== 'charging') return;
  const rod = rodById(state.state.rod);
  const spot = SPOTS.find((s) => s.id === state.state.spot);
  const dist = 120 + c.power * 420 * rod.power + (spot ? spot.castBonus : 0);
  const x = Math.min(1180, CFG.pierEndX + 60 + dist);
  c.castTarget = { x, y: CFG.waterY + 60 + state.rng.range(0, 90) };
  c.phase = 'flying';
  c.flyT = 0;
  c.flyFrom = { x: CFG.pierEndX + 40, y: CFG.pierY - 70 };
  if (sfx) sfx('cast');
}

export function stepCast(c, state, dt, time, sfx) {
  if (c.phase === 'flying') {
    c.flyT += dt * 1.6;
    if (c.flyT >= 1) {
      c.phase = 'waiting';
      c.bobber = { x: c.castTarget.x, y: c.castTarget.y, baseY: c.castTarget.y };
      const bait = baitById(state.state.bait);
      c.waitTimer = state.rng.range(2.2, 6.5) / bait.biteSpeed;
      c.splashes.push({ x: c.bobber.x, y: c.bobber.y, born: time, life: 1.2, maxR: 46 });
      if (sfx) sfx('splash');
    }
    return;
  }
  if (c.phase === 'waiting') {
    c.waitTimer -= dt;
    if (c.bobber) c.bobber.y = c.bobber.baseY + Math.sin(time * 2.2) * 3;
    if (c.waitTimer <= 0) {
      const t01 = (state.state.clock - CFG.dayStartMin) / (CFG.dayEndMin - CFG.dayStartMin);
      c.biteSpecies = pickSpecies(state.rng, state.state.spot, t01, state.state.bait);
      c.biteWeight = rollWeight(state.rng, c.biteSpecies);
      c.phase = 'bite';
      c.biteTimer = CFG.biteWindowMs / 1000;
      if (c.bobber) c.bobber.y = c.bobber.baseY + 10; // bobber sinks
      c.splashes.push({ x: c.bobber.x, y: c.bobber.y, born: time, life: 1.0, maxR: 60 });
      if (sfx) sfx('bite');
    }
    return;
  }
  if (c.phase === 'bite') {
    c.biteTimer -= dt;
    if (c.biteTimer <= 0) {
      c.lastResult = { kind: 'missed', text: 'Too slow — it took the bait and left.' };
      c.phase = 'lost';
      c.biteSpecies = null;
    }
    return;
  }
  if (c.phase === 'fight' && c.fight) {
    const res = stepFight(c.fight, dt, state.reeling, state.rng);
    if (c.fight.tension > CFG.lineSnapTension) {
      c.snapTimer += dt;
      if (c.snapTimer * 1000 > CFG.snapGraceMs) {
        c.lastResult = { kind: 'snapped', text: 'The line snapped! Too much tension.' };
        c.phase = 'lost';
        c.fight = null;
        if (sfx) sfx('snap');
        return;
      }
    } else {
      c.snapTimer = 0;
    }
    if (res === 'caught') {
      const sp = c.fight.species;
      const coins = Math.max(1, Math.round(c.biteWeight * sp.value));
      c.lastResult = { kind: 'caught', species: sp, weight: c.biteWeight, coins };
      c.phase = 'caught';
      c.fight = null;
      if (sfx) sfx('catch');
    } else if (res === 'escaped') {
      c.lastResult = { kind: 'escaped', text: 'It ran too far and got away.' };
      c.phase = 'lost';
      c.fight = null;
    }
  }
}

export function tryHook(c, state, sfx) {
  if (c.phase === 'bite' && c.biteSpecies) {
    const rod = rodById(state.state.rod);
    c.fight = makeFight(state.rng, c.biteSpecies, rod.strength);
    c.phase = 'fight';
    c.snapTimer = 0;
    if (sfx) sfx('hook');
    return true;
  }
  return false;
}

export function resetLine(c) {
  c.phase = 'idle';
  c.power = 0;
  c.bobber = null;
  c.castTarget = null;
  c.biteSpecies = null;
  c.fight = null;
  c.lastResult = null;
}

// Bobber position for the renderer (arcs while flying).
export function bobberPos(c) {
  if (c.phase === 'flying' && c.flyFrom && c.castTarget) {
    const t = Math.min(1, c.flyT);
    const x = c.flyFrom.x + (c.castTarget.x - c.flyFrom.x) * t;
    const y = c.flyFrom.y + (c.castTarget.y - c.flyFrom.y) * t - Math.sin(t * Math.PI) * 130;
    return { x, y };
  }
  if (c.bobber) return { x: c.bobber.x, y: c.bobber.y };
  return null;
}

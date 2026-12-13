// fish.js — species shapes, underwater shadows, leaps and the
// pull behaviour that makes each species fight differently.
import { SPECIES, speciesById } from './config.js';

// Pick a species for a bite at this spot, at this time of day.
// Night (t01 > 0.6) favours rare species when a glow bait is on.
export function pickSpecies(rng, spotId, t01, baitId) {
  const pool = SPECIES.filter((s) => s.spots.includes(spotId));
  const weighted = [];
  for (const s of pool) {
    let w = 1;
    if (s.rare && t01 > 0.6) w += 2;
    if (s.rare && baitId === 'glow') w += 3;
    if (s.legendary) w = t01 > 0.7 && baitId === 'glow' ? 0.6 : 0.12;
    if (s.id === 'tuna' && spotId !== 'channel') w = 0;
    weighted.push([s, w]);
  }
  let total = 0;
  for (const [, w] of weighted) total += w;
  let roll = rng.next() * total;
  for (const [s, w] of weighted) { roll -= w; if (roll <= 0) return s; }
  return weighted[0][0];
}

export function rollWeight(rng, sp) {
  return +(sp.kg[0] + rng.next() * (sp.kg[1] - sp.kg[0])).toFixed(2);
}

// A fish's pull pattern during the fight: runs (fish surges away,
// tension spikes if you reel) and rests (safe to reel hard).
// fight strength scales run frequency and pull speed.
export function makeFight(rng, sp, rodStrength) {
  return {
    species: sp,
    stamina: 100,
    distance: 60 + rng.range(0, 40),   // 0 = at the pier, 100 = gone
    tension: 20,
    runTimer: 0,
    running: false,
    runLeft: 0,
    leapTimer: rng.range(2.5, 5),
    leaping: 0,
    // per-species pull: stronger fish run longer and harder.
    runPower: sp.fight / rodStrength,
  };
}

// Advance the fight one tick (dt seconds). reeling is true while the
// player holds the reel. Returns 'fighting' | 'caught' | 'escaped' | 'snapped'.
export function stepFight(f, dt, reeling, rng) {
  f.runTimer -= dt;
  if (f.runTimer <= 0) {
    f.running = !f.running;
    f.runTimer = f.running ? rng.range(0.7, 1.6) : rng.range(0.9, 2.2);
  }
  f.leapTimer -= dt;
  if (f.leapTimer <= 0 && f.stamina < 85) {
    f.leaping = 0.9; // seconds of air time
    f.leapTimer = rng.range(3, 6);
  }
  if (f.leaping > 0) f.leaping -= dt;

  // Tension: reeling while the fish runs drives it up fast; reeling
  // on a resting fish is safe; slack lets it fall.
  if (reeling) {
    f.tension += (f.running ? 34 : 9) * f.runPower * dt;
    if (!f.running) { f.distance -= 14 * dt; f.stamina -= 16 * dt; }
    else { f.distance += 6 * f.runPower * dt; f.stamina -= 4 * dt; }
  } else {
    f.tension -= 26 * dt;
    if (f.running) f.distance += 7 * f.runPower * dt;
    f.stamina -= 1.5 * dt;
  }
  f.tension = Math.max(0, Math.min(100, f.tension));
  f.distance = Math.max(0, Math.min(120, f.distance));

  if (f.distance >= 120) return 'escaped';
  if (f.stamina <= 0 || f.distance <= 0) return 'caught';
  return 'fighting';
}

// Draw one fish body at (x, y), length L, facing right, mid-swim.
// Procedural per species: body colour, fin colour, tail shape.
export function drawFish(ctx, sp, x, y, len, t, flip) {
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  const wig = Math.sin(t * 6) * 0.08;
  ctx.rotate(wig * 0.4);
  // Tail.
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.lineTo(-len * 0.62, -len * 0.16);
  ctx.lineTo(-len * 0.62, len * 0.16);
  ctx.closePath();
  ctx.fill();
  // Body.
  ctx.fillStyle = sp.color;
  ctx.beginPath();
  ctx.ellipse(0, 0, len * 0.45, len * 0.17, 0, 0, Math.PI * 2);
  ctx.fill();
  // Back stripe.
  ctx.fillStyle = sp.fin;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.ellipse(0, -len * 0.07, len * 0.36, len * 0.07, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(-len * 0.08, -len * 0.13);
  ctx.lineTo(len * 0.08, -len * 0.26);
  ctx.lineTo(len * 0.18, -len * 0.12);
  ctx.closePath();
  ctx.fill();
  // Eye.
  ctx.fillStyle = '#101018';
  ctx.beginPath();
  ctx.arc(len * 0.3, -len * 0.03, len * 0.035, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(len * 0.31, -len * 0.045, len * 0.012, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Dark fish-shaped shadow gliding under the water — the tell that
// something big is down there.
export function drawShadow(ctx, sp, x, y, len, t, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#06121f';
  ctx.beginPath();
  ctx.ellipse(x, y, len * 0.5, len * 0.16, Math.sin(t * 0.8) * 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - len * 0.45, y);
  ctx.lineTo(x - len * 0.68, y - len * 0.12);
  ctx.lineTo(x - len * 0.68, y + len * 0.12);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

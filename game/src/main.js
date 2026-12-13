// main.js — boot, loop, input verbs and the self-test autopilot.
// LANTERN TIDE: one day of fishing on the old pier, dusk to lantern-light.
import { CFG, SPOTS, RODS, BAITS } from './config.js';
import { makeRng } from './random.js';
import { drawGame } from './render.js';
import { bindInput } from './input.js';
import { makeAudio } from './audio.js';
import { newCastState, startCharge, stepCharge, releaseCast, stepCast, tryHook, resetLine } from './cast.js';
import { newDayState, recordCatch, dayOver, buy, nextDay } from './shop.js';
import { setupScene } from './shots.js';
import { speciesById } from './config.js';

const params = new URLSearchParams(location.search);
const seed = parseInt(params.get('seed') || '7', 10);
const scene = params.get('scene');
const selftest = params.get('selftest') === '1';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const audio = makeAudio();

const game = {
  rng: makeRng(seed),
  state: newDayState(),
  cast: newCastState(),
  screen: 'title',
  time: 0,
  mouse: { x: 640, y: 400 },
  reeling: false,
  paused: false,
  toast: null,
  shadowFish: null,
  sfx(name) { audio.play(name); },
};

function showToast(text, good, life) {
  game.toast = { text, good: !!good, life: life || 2.2 };
}

function startDay() {
  game.screen = 'play';
  resetLine(game.cast);
  game.shadowFish = null;
}

// --- input verbs (called by input.js) ---
game.onPress = (p) => {
  game.mouse = p;
  if (game.screen === 'title') {
    // Spot cards.
    for (let i = 0; i < SPOTS.length; i++) {
      const x = 190 + i * 182;
      if (p.x >= x && p.x <= x + 168 && p.y >= 372 && p.y <= 458) {
        game.state.spot = SPOTS[i].id;
        audio.play('click');
        return;
      }
    }
    // Start button.
    if (p.x >= 480 && p.x <= 800 && p.y >= 510 && p.y <= 580) {
      audio.play('click');
      startDay();
    }
    return;
  }
  if (game.screen === 'dayend') {
    // Shop rows: click to buy / equip.
    const items = [...RODS.map((r) => ({ kind: 'rod', id: r.id })), ...BAITS.map((b) => ({ kind: 'bait', id: b.id }))];
    const rows = [284, 314, 344, 414, 444, 474];
    for (let i = 0; i < items.length; i++) {
      if (p.y >= rows[i] - 14 && p.y <= rows[i] + 14 && p.x >= 620 && p.x <= 1220) {
        const before = game.state.coins;
        if (buy(game.state, items[i].kind, items[i].id)) {
          audio.play(game.state.coins < before ? 'buy' : 'click');
        }
        return;
      }
    }
    // Next day button.
    if (p.x >= 480 && p.x <= 800 && p.y >= 610 && p.y <= 680) {
      audio.play('click');
      nextDay(game.state);
      startDay();
    }
    return;
  }
  // Play screen.
  if (game.paused) return;
  const c = game.cast;
  if (c.phase === 'bite') {
    if (tryHook(c, game, (n) => audio.play(n))) showToast('Hooked!', true, 1.2);
    return;
  }
  if (c.phase === 'idle') { startCharge(c); return; }
  if (c.phase === 'caught' || c.phase === 'lost') {
    if (c.phase === 'caught' && c.lastResult) recordCatch(game.state, c.lastResult);
    resetLine(c);
    if (dayOver(game.state)) { game.screen = 'dayend'; audio.play('catch'); }
    return;
  }
  if (c.phase === 'fight') { game.reeling = true; }
};

game.onRelease = (p) => {
  game.mouse = p;
  const c = game.cast;
  if (game.screen !== 'play' || game.paused) { game.reeling = false; return; }
  if (c.phase === 'charging') {
    releaseCast(c, game, (n) => audio.play(n));
    return;
  }
  game.reeling = false;
};

game.onMove = (p) => { game.mouse = p; };

game.onActionKey = () => {
  if (game.screen === 'title') { startDay(); return; }
  if (game.screen === 'dayend') { nextDay(game.state); startDay(); return; }
  if (game.cast.phase === 'bite') {
    if (tryHook(game.cast, game, (n) => audio.play(n))) showToast('Hooked!', true, 1.2);
  }
};

game.togglePause = () => { if (game.screen === 'play') game.paused = !game.paused; };
game.toggleMute = () => { const m = audio.toggleMute(); showToast(m ? 'Muted' : 'Sound on', true, 1); };
game.cycleRod = () => {
  const owned = RODS.filter((r) => game.state.ownedRods.includes(r.id));
  const i = owned.findIndex((r) => r.id === game.state.rod);
  game.state.rod = owned[(i + 1) % owned.length].id;
  showToast(`Rod: ${RODS.find((r) => r.id === game.state.rod).name}`, true, 1);
};
game.cycleBait = () => {
  const owned = BAITS.filter((b) => game.state.ownedBaits.includes(b.id));
  const i = owned.findIndex((b) => b.id === game.state.bait);
  game.state.bait = owned[(i + 1) % owned.length].id;
  showToast(`Bait: ${BAITS.find((b) => b.id === game.state.bait).name}`, true, 1);
};
game.selectSpot = (i) => {
  if (i >= 0 && i < SPOTS.length) { game.state.spot = SPOTS[i].id; audio.play('click'); }
};
game.onNextDayKey = () => {
  if (game.screen === 'dayend') { nextDay(game.state); startDay(); }
};

bindInput(canvas, game);

// --- main loop ---
let last = performance.now();
let shadowTimer = 0;
function update(dt) {
  if (!game.paused) {
    game.time += dt;
    const c = game.cast;
    if (game.screen === 'play') {
      // In a staged screenshot scene the cast/fight state is frozen
      // so the frame is deterministic; only the water keeps moving.
      if (!scene) {
        if (c.phase === 'charging') stepCharge(c, dt);
        stepCast(c, game, dt, game.time, (n) => audio.play(n));
      }
      // A shadow fish drifts near the bobber while waiting.
      if (c.phase === 'waiting' && c.bobber) {
        shadowTimer -= dt;
        if (!game.shadowFish || shadowTimer <= 0) {
          const sp = speciesById(game.rng.pick(['mackerel', 'snapper', 'grouper', 'tuna', 'catfish']));
          game.shadowFish = { sp, x: c.bobber.x + 40, y: c.bobber.y + 46, len: 90 + game.rng.range(0, 70) };
          shadowTimer = game.rng.range(3, 6);
        }
        game.shadowFish.x += Math.sin(game.time * 0.5) * 0.4;
      } else if (c.phase !== 'waiting') {
        game.shadowFish = null;
      }
      // Toast from a finished cast.
      if ((c.phase === 'caught' || c.phase === 'lost') && c.lastResult && !game.toast) {
        const r = c.lastResult;
        if (r.kind === 'caught') showToast(`${r.species.name} ${r.weight} kg — +${r.coins} coins`, true, 2.4);
        else showToast(r.text, false, 2.4);
      }
      if (c.phase === 'idle' || c.phase === 'charging' || c.phase === 'waiting' || c.phase === 'bite' || c.phase === 'fight') {
        if (game.toast && game.toast.life < 1.6) game.toast = null;
      }
    }
    if (game.toast) {
      game.toast.life -= dt;
      if (game.toast.life <= 0) game.toast = null;
    }
    if (selftest) selftestStep(dt);
  }
}
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  // Self-test runs the simulation 3x per frame so a full day fits
  // the driver's wait window; the shipped game runs 1x.
  const steps = selftest ? 3 : 1;
  for (let i = 0; i < steps; i++) update(dt);
  drawGame(ctx, game);
  requestAnimationFrame(frame);
}

// --- self-test autopilot: plays a full day with the real verbs ---
const st = { started: 0, log: [], chargeT: 0, done: false };
function selftestStep(dt) {
  if (st.done) return;
  st.started += dt;
  const c = game.cast;
  if (game.screen === 'title') { startDay(); st.log.push('title->play'); return; }
  if (game.screen === 'dayend') {
    document.title = `SELFTEST PASS: title->play->cast->bite->hook->fight->catch x${game.state.catches}->dayend, coins ${game.state.coins}, ${st.started.toFixed(1)}s`;
    st.done = true;
    return;
  }
  if (st.started > 200) {
    document.title = `SELFTEST FAIL: timeout at ${game.screen}/${c.phase} catches=${game.state.catches}`;
    st.done = true;
    return;
  }
  if (c.phase === 'idle') { startCharge(c); st.chargeT = 0; return; }
  if (c.phase === 'charging') {
    st.chargeT += dt;
    c.power = 0.72;
    if (st.chargeT > 0.4) releaseCast(c, game, () => {});
    return;
  }
  if (c.phase === 'waiting') { c.waitTimer = Math.min(c.waitTimer, 0.15); return; }
  if (c.phase === 'bite') { tryHook(c, game, () => {}); return; }
  if (c.phase === 'fight' && c.fight) {
    // Reel when the fish rests or tension is low; slack when it runs hot.
    game.reeling = !c.fight.running || c.fight.tension < 45;
    return;
  }
  if (c.phase === 'caught' || c.phase === 'lost') {
    if (c.phase === 'caught' && c.lastResult) {
      recordCatch(game.state, c.lastResult);
      st.log.push(`caught ${c.lastResult.species.name}`);
    }
    game.reeling = false;
    resetLine(c);
    if (dayOver(game.state)) { game.screen = 'dayend'; }
  }
}

if (scene) setupScene(game, scene);
window.__game = game;
requestAnimationFrame(frame);

// render.js — everything on screen. Canvas 1280x800.
// The brief's five elements must all read at a glance: water, line,
// fish on the line, a counted catch, and a log/shop showing the day's worth.
import { CFG, SPOTS, rodById, baitById } from './config.js';
import { drawSky, drawWater, drawPier, dayT01 } from './water.js';
import { drawFish, drawShadow } from './fish.js';
import { bobberPos } from './cast.js';
import { fmtClock, dayWorth, shopItems } from './shop.js';

const W = CFG.width, H = CFG.height;

function panel(ctx, x, y, w, h, alpha) {
  ctx.fillStyle = `rgba(8,16,30,${alpha == null ? 0.72 : alpha})`;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(255,210,130,0.35)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

function text(ctx, s, x, y, size, color, align, bold) {
  ctx.font = `${bold ? '700' : '400'} ${size}px system-ui, sans-serif`;
  ctx.fillStyle = color || '#f5ead0';
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

export function drawGame(ctx, g) {
  const t01 = dayT01(g.state.clock);
  drawSky(ctx, W, t01, g.time);
  drawWater(ctx, W, H, t01, g.time, g.cast.splashes);
  drawPier(ctx, t01, g.time);

  if (g.screen === 'title') { drawTitle(ctx, g, t01); return; }
  if (g.screen === 'dayend') { drawDayEnd(ctx, g, t01); return; }

  drawAnglerAndLine(ctx, g, t01);
  drawHud(ctx, g);
  drawLogPanel(ctx, g);
  if (g.cast.phase === 'charging') drawPowerMeter(ctx, g);
  if (g.cast.phase === 'fight' && g.cast.fight) drawTension(ctx, g);
  if (g.toast) drawToast(ctx, g);
  if (g.paused) {
    panel(ctx, 440, 340, 400, 110, 0.8);
    text(ctx, 'PAUSED', 640, 390, 34, '#ffd890', 'center', true);
    text(ctx, 'P — resume', 640, 424, 18, '#e8dcc0', 'center');
  }
}

// --- the angler, the rod, the line, the bobber, the fish ---
function rodTip(g) {
  const bend = g.cast.phase === 'fight' && g.cast.fight
    ? 14 + g.cast.fight.tension * 0.45 : 0;
  return { x: CFG.pierEndX + 52, y: CFG.pierY - 96 - bend * 0.4, bend };
}

function drawAnglerAndLine(ctx, g, t01) {
  const ax = CFG.pierEndX - 6, ay = CFG.pierY;
  const tip = rodTip(g);
  // Angler: simple figure in a raincoat, facing the water.
  ctx.fillStyle = '#3a4a6a';
  ctx.fillRect(ax - 12, ay - 62, 26, 44);           // coat
  ctx.fillStyle = '#d8a878';
  ctx.beginPath(); ctx.arc(ax + 1, ay - 72, 11, 0, Math.PI * 2); ctx.fill(); // head
  ctx.fillStyle = '#e8c84a';
  ctx.fillRect(ax - 10, ay - 84, 22, 6);            // hat brim
  ctx.fillRect(ax - 6, ay - 94, 14, 11);            // hat top
  ctx.fillStyle = '#2a3550';
  ctx.fillRect(ax - 12, ay - 18, 10, 18);           // legs
  ctx.fillRect(ax + 4, ay - 18, 10, 18);
  // Rod: a tapered line from the hands to the tip, bending in a fight.
  ctx.strokeStyle = '#5a3a1e';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(ax + 10, ay - 48);
  ctx.quadraticCurveTo(ax + 34, ay - 78, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = '#8a5f36';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(ax + 10, ay - 48);
  ctx.quadraticCurveTo(ax + 34, ay - 78, tip.x, tip.y);
  ctx.stroke();

  // The line: from the rod tip down to the bobber / fish.
  const bp = bobberPos(g.cast);
  if (bp) {
    const sag = g.cast.phase === 'fight' ? 4 : 26;
    ctx.strokeStyle = 'rgba(240,240,220,0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    const mx = (tip.x + bp.x) / 2;
    const my = Math.min(tip.y, bp.y) + Math.abs(bp.x - tip.x) * 0.06 + sag;
    ctx.quadraticCurveTo(mx, my, bp.x, bp.y);
    ctx.stroke();
  }

  // Bobber.
  if (bp && (g.cast.phase === 'waiting' || g.cast.phase === 'bite' || g.cast.phase === 'flying')) {
    const sunk = g.cast.phase === 'bite' ? 8 : 0;
    ctx.fillStyle = '#e84030';
    ctx.beginPath(); ctx.arc(bp.x, bp.y + sunk, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillRect(bp.x - 1.5, bp.y - 12 + sunk, 3, 6);
    if (g.cast.phase === 'bite') {
      // "HOOK!" cue while the bite window is open.
      const pulse = 0.7 + 0.3 * Math.sin(g.time * 12);
      ctx.globalAlpha = pulse;
      text(ctx, 'HOOK!  (click / Space)', bp.x, bp.y - 30, 22, '#ffd840', 'center', true);
      ctx.globalAlpha = 1;
    }
  }

  // Fish shadow under the water while waiting / fighting.
  if (g.cast.phase === 'waiting' && g.cast.bobber) {
    const sh = g.shadowFish;
    if (sh) drawShadow(ctx, sh.sp, sh.x, sh.y, sh.len, g.time, 0.5);
  }
  if (g.cast.phase === 'fight' && g.cast.fight) {
    const f = g.cast.fight;
    const fx = bp ? bp.x : 700;
    const fy = bp ? bp.y + 26 : 480;
    // Underwater shadow tracking the fish.
    drawShadow(ctx, f.species, fx, fy + 30, 90, g.time, 0.55);
    // The fish itself: leaping out when it jumps, otherwise just under.
    if (f.leaping > 0) {
      const h = Math.sin((0.9 - f.leaping) / 0.9 * Math.PI) * 90;
      drawFish(ctx, f.species, fx, fy - h, 110, g.time, false);
      // Splash particles at the leap point.
      ctx.fillStyle = 'rgba(220,240,250,0.8)';
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + g.time;
        ctx.beginPath();
        ctx.arc(fx + Math.cos(a) * 26, fy + Math.sin(a) * 10, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      drawFish(ctx, f.species, fx, fy, 100, g.time, false);
    }
    // Species + estimated weight tag.
    text(ctx, `${f.species.name}  —  ~${g.cast.biteWeight} kg`, fx, fy - 96, 24, '#ffe9a8', 'center', true);
  }

  // Caught fish shown large for a beat after landing.
  if (g.cast.phase === 'caught' && g.cast.lastResult) {
    const r = g.cast.lastResult;
    drawFish(ctx, r.species, 760, 560, 190, g.time, false);
    text(ctx, `${r.species.name}  ${r.weight} kg`, 760, 470, 30, '#ffe9a8', 'center', true);
    text(ctx, `+${r.coins} coins`, 760, 510, 26, '#ffd840', 'center', true);
  }
}

// --- HUD: day, clock, coins, catch count, spot, gear ---
function drawHud(ctx, g) {
  panel(ctx, 12, 12, 600, 56, 0.66);
  text(ctx, `DAY ${g.state.day}`, 28, 48, 26, '#ffd890', 'left', true);
  text(ctx, fmtClock(g.state.clock), 150, 48, 26, '#f5ead0', 'left', true);
  text(ctx, `COINS ${g.state.coins}`, 268, 48, 26, '#ffd840', 'left', true);
  text(ctx, `CATCH ${g.state.catches}/12`, 430, 48, 26, '#9fe0a8', 'left', true);
  // Spot + gear line under the HUD.
  const spot = SPOTS.find((s) => s.id === g.state.spot);
  const rod = rodById(g.state.rod);
  const bait = baitById(g.state.bait);
  text(ctx, `${spot.name}  ·  ${rod.name}  ·  ${bait.name}`, 16, 92, 17, '#d8e8f0');
  // Hint line, changes with the phase.
  const hints = {
    idle: 'Hold mouse to charge a cast, release to throw',
    charging: 'Release to cast — more power, further out',
    flying: '',
    waiting: 'Wait for the bobber to sink…',
    bite: 'NOW! Click or press Space to hook!',
    fight: 'Hold mouse to reel — release to slacken the line',
    caught: 'Click anywhere to keep fishing',
    lost: 'Click anywhere to cast again',
  };
  const h = hints[g.cast.phase] || '';
  if (h) text(ctx, h, 640, 790, 17, '#c8d8e0', 'center');
  // Spot picker (keys 1-5) bottom-left.
  SPOTS.forEach((s, i) => {
    const x = 16 + i * 118;
    const sel = s.id === g.state.spot;
    ctx.fillStyle = sel ? 'rgba(255,200,110,0.85)' : 'rgba(8,16,30,0.6)';
    ctx.fillRect(x, 742, 110, 30);
    ctx.strokeStyle = sel ? '#ffd890' : 'rgba(255,255,255,0.25)';
    ctx.strokeRect(x + 0.5, 742.5, 109, 29);
    text(ctx, `${i + 1} ${s.name}`, x + 55, 763, 14, sel ? '#201808' : '#e8e0c8', 'center', sel);
  });
}

function drawLogPanel(ctx, g) {
  const x = 996, y = 84, w = 268, h = 330;
  panel(ctx, x, y, w, h, 0.66);
  text(ctx, 'CATCH LOG', x + 14, y + 28, 19, '#ffd890', 'left', true);
  text(ctx, `Day's worth: ${dayWorth(g.state)} coins`, x + 14, y + 52, 15, '#c8d8e0');
  if (g.state.log.length === 0) {
    text(ctx, 'No catch yet today.', x + 14, y + 84, 15, '#9aa8b8');
    text(ctx, 'The log fills as you', x + 14, y + 106, 15, '#9aa8b8');
    text(ctx, 'land fish.', x + 14, y + 126, 15, '#9aa8b8');
  } else {
    g.state.log.slice(0, 8).forEach((e, i) => {
      const yy = y + 82 + i * 28;
      const star = e.legendary ? ' ★' : (e.rare ? ' ◆' : '');
      let left = `${e.time}  ${e.species}${star}`;
      // Keep the species text clear of the right-aligned weight column.
      ctx.font = '400 15px system-ui, sans-serif';
      const maxW = w - 122;
      while (left.length > 4 && ctx.measureText(left).width > maxW) {
        left = left.slice(0, -2) + '…';
      }
      text(ctx, left, x + 14, yy, 15, '#f5ead0');
      text(ctx, `${e.weight} kg  +${e.coins}`, x + w - 12, yy, 15, '#ffd840', 'right');
    });
  }
  // Best catch of the day.
  if (g.state.bestCatch) {
    const b = g.state.bestCatch;
    text(ctx, `Best: ${b.species} ${b.weight} kg`, x + 14, y + h - 14, 15, '#9fe0a8');
  }
}

function drawPowerMeter(ctx, g) {
  const x = 440, y = 660, w = 400, h = 26;
  panel(ctx, x - 8, y - 34, w + 16, h + 48, 0.66);
  text(ctx, 'CAST POWER', x + w / 2, y - 12, 16, '#ffd890', 'center', true);
  ctx.fillStyle = '#1a2a3a';
  ctx.fillRect(x, y, w, h);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7fd07f');
  grad.addColorStop(0.6, '#ffd840');
  grad.addColorStop(1, '#e84030');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w * g.cast.power, h);
  ctx.strokeStyle = '#fff';
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

function drawTension(ctx, g) {
  const f = g.cast.fight;
  const x = 440, y = 660, w = 400, h = 26;
  panel(ctx, x - 8, y - 34, w + 16, h + 48, 0.66);
  const label = f.running ? 'IT IS RUNNING — let go!' : 'Reel now!';
  text(ctx, `LINE TENSION  ·  ${label}`, x + w / 2, y - 12, 16, f.tension > 75 ? '#ff9a80' : '#ffd890', 'center', true);
  ctx.fillStyle = '#1a2a3a';
  ctx.fillRect(x, y, w, h);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7fd07f');
  grad.addColorStop(0.6, '#ffd840');
  grad.addColorStop(0.85, '#e84030');
  grad.addColorStop(1, '#ff2010');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w * (f.tension / 100), h);
  ctx.strokeStyle = '#fff';
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  // Fish distance + stamina.
  text(ctx, `Distance ${Math.round(f.distance)} m   ·   Stamina ${Math.round(f.stamina)}%`, x + w / 2, y + 48, 15, '#d8e8f0', 'center');
}

function drawToast(ctx, g) {
  const t = g.toast;
  const a = Math.min(1, t.life * 2);
  ctx.globalAlpha = a;
  panel(ctx, 390, 180, 500, 64, 0.8);
  text(ctx, t.text, 640, 220, 22, t.good ? '#9fe0a8' : '#ff9a80', 'center', true);
  ctx.globalAlpha = 1;
}

// --- title screen ---
function drawTitle(ctx, g, t01) {
  // The title screen keeps the water visible behind a dim veil.
  ctx.fillStyle = 'rgba(6,12,24,0.45)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'LANTERN TIDE', 640, 190, 84, '#ffd890', 'center', true);
  text(ctx, 'One day of fishing on the old pier — dusk to lantern-light', 640, 236, 22, '#f5ead0', 'center');
  text(ctx, 'Hold mouse to cast  ·  Click when the bobber sinks  ·  Hold to reel, release to slacken', 640, 288, 18, '#d8e8f0', 'center');
  // Spot select.
  text(ctx, 'CHOOSE YOUR SPOT  (keys 1–5)', 640, 350, 18, '#ffd890', 'center', true);
  SPOTS.forEach((s, i) => {
    const x = 190 + i * 182;
    const sel = s.id === g.state.spot;
    ctx.fillStyle = sel ? 'rgba(255,200,110,0.9)' : 'rgba(8,16,30,0.72)';
    ctx.fillRect(x, 372, 168, 86);
    ctx.strokeStyle = sel ? '#ffd890' : 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, 373, 166, 84);
    text(ctx, `${i + 1}  ${s.name}`, x + 84, 404, 18, sel ? '#201808' : '#f5ead0', 'center', true);
    text(ctx, s.desc, x + 84, 430, 13, sel ? '#40301a' : '#b8c8d8', 'center');
  });
  // Big start button.
  const hov = g.mouse.x > 480 && g.mouse.x < 800 && g.mouse.y > 510 && g.mouse.y < 580;
  ctx.fillStyle = hov ? '#ffd890' : '#e8b84a';
  ctx.fillRect(480, 510, 320, 70);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.strokeRect(481, 511, 318, 68);
  text(ctx, 'START FISHING', 640, 556, 30, '#201808', 'center', true);
  text(ctx, '5 spots  ·  8 species  ·  3 rods  ·  3 baits  ·  day ends 21:00 or 12 catches', 640, 640, 16, '#c8d8e0', 'center');
}

// --- day-end screen: log + shop + DAY'S WORTH ---
function drawDayEnd(ctx, g) {
  ctx.fillStyle = 'rgba(6,12,24,0.55)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, `DAY ${g.state.day} — OVER`, 640, 84, 44, '#ffd890', 'center', true);
  text(ctx, `DAY'S WORTH:  ${dayWorth(g.state)} coins  ·  ${g.state.catches} catches`, 640, 128, 26, '#f5ead0', 'center', true);
  if (g.state.bestCatch) {
    text(ctx, `Best catch: ${g.state.bestCatch.species} — ${g.state.bestCatch.weight} kg (+${g.state.bestCatch.coins})`, 640, 160, 18, '#9fe0a8', 'center');
  }
  // Catch log (left).
  panel(ctx, 60, 190, 520, 380, 0.75);
  text(ctx, 'CATCH LOG', 80, 224, 20, '#ffd890', 'left', true);
  if (g.state.log.length === 0) {
    text(ctx, 'Nothing caught today.', 80, 262, 17, '#9aa8b8');
  } else {
    g.state.log.slice(0, 10).forEach((e, i) => {
      const yy = 262 + i * 30;
      const star = e.legendary ? ' ★' : (e.rare ? ' ◆' : '');
      text(ctx, `${e.time}  ${e.species}${star}`, 80, yy, 17, '#f5ead0');
      text(ctx, `${e.weight} kg  +${e.coins} coins`, 560, yy, 17, '#ffd840', 'right');
    });
  }
  // Shop (right).
  const items = shopItems(g.state);
  panel(ctx, 620, 190, 600, 380, 0.75);
  text(ctx, `SHOP  —  you have ${g.state.coins} coins`, 640, 224, 20, '#ffd890', 'left', true);
  text(ctx, 'RODS', 640, 258, 16, '#c8d8e0', 'left', true);
  items.rods.forEach((r, i) => {
    const yy = 284 + i * 30;
    const tag = r.equipped ? '[IN USE]' : (r.owned ? '[OWNED — click to use]' : `[${r.cost} coins]`);
    text(ctx, `${r.name} — ${r.desc}`, 640, yy, 16, r.equipped ? '#9fe0a8' : '#f5ead0');
    text(ctx, tag, 1200, yy, 16, r.equipped ? '#9fe0a8' : '#ffd840', 'right');
  });
  text(ctx, 'BAITS', 640, 388, 16, '#c8d8e0', 'left', true);
  items.baits.forEach((b, i) => {
    const yy = 414 + i * 30;
    const tag = b.equipped ? '[IN USE]' : (b.owned ? '[OWNED — click to use]' : `[${b.cost} coins]`);
    text(ctx, `${b.name} — ${b.desc}`, 640, yy, 16, b.equipped ? '#9fe0a8' : '#f5ead0');
    text(ctx, tag, 1200, yy, 16, b.equipped ? '#9fe0a8' : '#ffd840', 'right');
  });
  text(ctx, 'Click an item to buy / equip it', 640, 540, 15, '#9aa8b8', 'left');
  // Next day button.
  const hov = g.mouse.x > 480 && g.mouse.x < 800 && g.mouse.y > 610 && g.mouse.y < 680;
  ctx.fillStyle = hov ? '#ffd890' : '#e8b84a';
  ctx.fillRect(480, 610, 320, 70);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.strokeRect(481, 611, 318, 68);
  text(ctx, `NEXT DAY  →`, 640, 656, 30, '#201808', 'center', true);
}

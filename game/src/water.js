// water.js — the sunset sky, the water surface, ripples and the
// lantern light that takes over as the day turns to night.
// Pure drawing: given the clock and a time value it paints sky + water.
import { CFG } from './config.js';

// t01: 0 at day start (17:40, golden hour), 1 at day end (21:00, night).
export function dayT01(clockMin) {
  return Math.max(0, Math.min(1, (clockMin - CFG.dayStartMin) / (CFG.dayEndMin - CFG.dayStartMin)));
}

export function drawSky(ctx, w, t01, time) {
  const g = ctx.createLinearGradient(0, 0, 0, CFG.waterY);
  if (t01 < 0.45) {
    // Golden hour: orange band low, violet high.
    g.addColorStop(0, '#5a3a8a');
    g.addColorStop(0.55, '#c65a3a');
    g.addColorStop(1, '#f0a04a');
  } else if (t01 < 0.8) {
    // Dusk: the orange sinks, indigo spreads.
    g.addColorStop(0, '#2a2358');
    g.addColorStop(0.6, '#8a3a5a');
    g.addColorStop(1, '#e07840');
  } else {
    // Night: deep indigo, stars out.
    g.addColorStop(0, '#0e1030');
    g.addColorStop(0.7, '#2a2358');
    g.addColorStop(1, '#5a2a48');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, CFG.waterY);

  // Sun: a low disc that slides down and reddens as t01 grows.
  const sunY = 96 + t01 * 150;
  const sunR = 46 - t01 * 10;
  const sunCol = t01 < 0.5 ? '#ffd890' : (t01 < 0.8 ? '#ff9a50' : '#ff7a40');
  const sg = ctx.createRadialGradient(w * 0.68, sunY, 4, w * 0.68, sunY, sunR * 2.4);
  sg.addColorStop(0, sunCol);
  sg.addColorStop(0.35, sunCol + 'aa');
  sg.addColorStop(1, sunCol + '00');
  ctx.fillStyle = sg;
  ctx.fillRect(w * 0.68 - sunR * 2.4, sunY - sunR * 2.4, sunR * 4.8, sunR * 4.8);
  ctx.fillStyle = sunCol;
  ctx.beginPath();
  ctx.arc(w * 0.68, sunY, sunR, 0, Math.PI * 2);
  ctx.fill();

  // Stars fade in late.
  if (t01 > 0.62) {
    const a = Math.min(1, (t01 - 0.62) * 4);
    ctx.fillStyle = `rgba(255,255,240,${0.85 * a})`;
    for (let i = 0; i < 46; i++) {
      const sx = ((i * 173) % 1240) + 20;
      const sy = ((i * 97) % 150) + 12;
      const tw = 0.5 + 0.5 * Math.sin(time * 1.7 + i * 2.3);
      ctx.globalAlpha = a * tw;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
}

export function drawWater(ctx, w, h, t01, time, ripples) {
  // Deep water body.
  const g = ctx.createLinearGradient(0, CFG.waterY, 0, h);
  if (t01 < 0.45) {
    g.addColorStop(0, '#2a5a6a');
    g.addColorStop(0.4, '#1a3a52');
    g.addColorStop(1, '#0a2038');
  } else if (t01 < 0.8) {
    g.addColorStop(0, '#243a5e');
    g.addColorStop(0.4, '#16283f');
    g.addColorStop(1, '#081528');
  } else {
    g.addColorStop(0, '#14203e');
    g.addColorStop(0.4, '#0c162e');
    g.addColorStop(1, '#050a1c');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, CFG.waterY, w, h - CFG.waterY);

  // Sun reflection: a shimmering vertical streak under the sun.
  const rx = w * 0.68;
  const reflCol = t01 < 0.5 ? '255,190,110' : (t01 < 0.8 ? '255,140,80' : '255,120,70');
  for (let i = 0; i < 26; i++) {
    const y = CFG.waterY + 8 + i * 19;
    const spread = 14 + i * 4.2;
    const wob = Math.sin(time * 1.3 + i * 1.1) * (6 + i * 0.7);
    const alpha = Math.max(0, 0.5 - i * 0.016) * (t01 < 0.8 ? 1 : 0.55);
    ctx.fillStyle = `rgba(${reflCol},${alpha.toFixed(3)})`;
    ctx.fillRect(rx - spread / 2 + wob, y, spread, 3);
  }

  // Moving ripple bands across the whole surface.
  ctx.strokeStyle = 'rgba(200,230,240,0.10)';
  ctx.lineWidth = 1.5;
  for (let row = 0; row < 9; row++) {
    const y = CFG.waterY + 26 + row * 52;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 16) {
      const yy = y + Math.sin(x * 0.011 + time * (0.9 + row * 0.07) + row * 1.7) * 4;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }

  // Ripple rings (cast splashes, bites, leaps) — caller feeds them.
  for (const r of ripples) {
    const age = (time - r.born) / r.life;
    if (age < 0 || age > 1) continue;
    const rr = 6 + age * r.maxR;
    ctx.strokeStyle = `rgba(220,240,250,${(0.55 * (1 - age)).toFixed(3)})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, rr, rr * 0.32, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// The wooden pier the angler stands on, with lantern posts.
export function drawPier(ctx, t01, time) {
  const lit = t01 > 0.55; // lanterns come on as dusk falls
  // Deck planks.
  ctx.fillStyle = '#6f4a28';
  ctx.fillRect(0, CFG.pierY, CFG.pierEndX + 40, 26);
  ctx.fillStyle = '#8a5f36';
  for (let x = 0; x < CFG.pierEndX + 40; x += 34) {
    ctx.fillRect(x, CFG.pierY, 30, 26);
    ctx.fillStyle = '#5a3a1e';
    ctx.fillRect(x + 30, CFG.pierY, 2, 26);
    ctx.fillStyle = '#8a5f36';
  }
  ctx.fillStyle = '#4a2f18';
  ctx.fillRect(0, CFG.pierY + 26, CFG.pierEndX + 40, 5);
  // Support posts into the water.
  ctx.fillStyle = '#54371c';
  for (const px of [60, 170, 280, 360]) {
    ctx.fillRect(px, CFG.pierY + 26, 14, 90);
  }
  // Lantern posts at the pier end and mid-pier.
  for (const lx of [120, 330]) {
    ctx.fillStyle = '#3a2a18';
    ctx.fillRect(lx - 3, CFG.pierY - 64, 6, 64);
    if (lit) {
      const glow = ctx.createRadialGradient(lx, CFG.pierY - 74, 2, lx, CFG.pierY - 74, 60);
      const flick = 0.75 + 0.12 * Math.sin(time * 7 + lx);
      glow.addColorStop(0, `rgba(255,200,110,${(0.55 * flick).toFixed(3)})`);
      glow.addColorStop(1, 'rgba(255,200,110,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(lx - 60, CFG.pierY - 134, 120, 120);
    }
    ctx.fillStyle = lit ? '#ffcf7a' : '#c8b898';
    ctx.beginPath();
    ctx.arc(lx, CFG.pierY - 74, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2a1e10';
    ctx.fillRect(lx - 11, CFG.pierY - 86, 22, 4);
    ctx.fillRect(lx - 11, CFG.pierY - 66, 22, 3);
  }
}

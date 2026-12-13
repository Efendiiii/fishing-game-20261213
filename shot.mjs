// Screenshot + self-test driver for LANTERN TIDE.
// Serves game/ on localhost, runs ?selftest=1 with the real autopilot,
// then takes the 4 screenshots the entry hands in.
// Run: node shot.mjs
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { mkdirSync, statSync } from 'node:fs';

const ROOT = '/home/hatch/workspace/makefun/fishing-game-20261213';
const GAME = `${ROOT}/game`;
const SHOTS = `${ROOT}/screenshots`;
const EXE = '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';

mkdirSync(SHOTS, { recursive: true });

const server = spawn('python3', ['-m', 'http.server', '8143', '--bind', '127.0.0.1'], {
  cwd: GAME, stdio: 'ignore',
});
await new Promise((r) => setTimeout(r, 1200));

const browser = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('request', (req) => {
  if (!req.url().startsWith('http://127.0.0.1:8143/')) {
    errors.push(`network: ${req.url()}`);
  }
});

// Self-test: play a full day with the autopilot.
await page.goto('http://127.0.0.1:8143/index.html?selftest=1&seed=7', { waitUntil: 'load' });
for (let i = 0; i < 120; i++) {
  await page.waitForTimeout(1000);
  const t = await page.title();
  if (t.startsWith('SELFTEST PASS') || t.startsWith('SELFTEST FAIL')) break;
}
const selftest = await page.title();
console.log('SELFTEST:', selftest);

// Screenshots: cover first (first by name is the cover), then the rest.
const scenes = [
  ['01-cover.jpg', 'cover', 1500],
  ['02-start.jpg', 'start', 1200],
  ['03-fight.jpg', 'fight', 1200],
  ['04-shop.jpg', 'shop', 1200],
];
for (const [name, scene, wait] of scenes) {
  const url = `http://127.0.0.1:8143/index.html?scene=${scene}&seed=7`;
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForTimeout(wait);
  await page.screenshot({ path: `${SHOTS}/${name}`, type: 'jpeg', quality: 88 });
  const bytes = statSync(`${SHOTS}/${name}`).size;
  console.log(name, bytes, 'bytes');
}
console.log('ERRORS:', errors.length === 0 ? 'none' : errors.join(' | '));
await browser.close();
server.kill();
process.exit(errors.length === 0 && selftest.startsWith('SELFTEST PASS') ? 0 : 1);

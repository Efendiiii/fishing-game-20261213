# LANTERN TIDE

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/Efendiiii/fishing-game-20261213/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/Efendiiii/fishing-game-20261213/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

One day of fishing on the old pier — dusk to lantern-light. Cast a line
into sunset water, watch the bobber, hook the bite, and fight the fish
on a live tension line. The catch log and the shop show what the day
was worth.

**Play it:** open `game/index.html` in a browser (or serve `game/` on
localhost). No network, no install.

## How it plays

- **Hold mouse** to charge a cast, **release** to throw — more power,
  further out. Rods and spots change the range.
- **Wait** for the bobber to sink, then **click / Space** to hook.
  Too slow and the fish takes the bait.
- **Hold mouse to reel, release to slacken.** Reeling while the fish
  runs spikes the tension — push past the red and the line snaps.
  Reel while it rests to tire it out.
- **5 spots** (Old Pier, Rock Point, Lagoon, Deep Channel, Mangrove),
  **8 original species** (Kerapu Batu, Kakap Senja, Tuna Kilat, Belut
  Listrik, Koi Emas and more) — spots and the time of day decide what
  bites. Night favours the rare ones, especially on Glow Worm bait.
- **3 rods, 3 baits** in the shop, bought with the day's coins.
- A day ends at **21:00 or 12 catches**; the day-end screen shows
  the full catch log, the shop and the **DAY'S WORTH** total.

## Controls

Mouse + keyboard. `1–5` spots · `R` rod · `B` bait · `P` pause ·
`M` mute · `N` next day on the day-end screen. Sounds are
synthesised WebAudio — no audio files.

## Structure

- `game/src/config.js` — spots, species, gear, all tunable numbers
- `game/src/water.js` — sunset sky, water, ripples, pier + lanterns
- `game/src/fish.js` — species shapes, shadows, fight behaviour
- `game/src/cast.js` — cast / wait / bite / hook / fight machine
- `game/src/shop.js` — catch log, shop, end-of-day accounting
- `game/src/render.js` — canvas, HUD, title + day-end screens
- `game/src/input.js` — mouse + keyboard
- `game/src/audio.js` — synthesised sounds
- `game/src/shots.js` — deterministic screenshot scenes
- `game/src/main.js` — boot, loop, self-test autopilot
- `game/src/random.js` — seeded RNG

Entry for [make.fun — Best Fishing Game ($100)](https://make.fun/bounty/best-fishing-game-20261213-1200).

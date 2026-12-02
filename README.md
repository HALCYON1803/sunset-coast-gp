[![make.fun](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/HALCYON1803/sunset-coast-gp/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/HALCYON1803/sunset-coast-gp/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)

# SUNSET COAST GP

**SUNSET COAST GP — 3 laps · 6 drivers · 12 corners · 4 sectors · 9 dusk shifts · 5 rivals · 3 cars · 20 feats — race the sun down the coast before LAST LIGHT.**

A top-down 2D canvas racing game for the make.fun "Make the best racing game" bounty. Six cars, three laps of the Sunset Coast Circuit at Marina del Sol Coast — and the sun sets as you race. Lap 1 is golden hour, lap 2 is dusk, lap 3 is headlights and night: grip falls and visibility shrinks as the light goes, so the race is a race against the dark.

## How to play

- **W / S** — throttle and brake · **A / D** — steer · **SPACE** — handbrake drift · **R** — reset to track (race) / watch the decisive-overtake replay (results)
- **1 / 2 / 3** — pick your car on the title screen, **ENTER** to start
- Serve with `node serve.ts` and open http://localhost:8080 — no build step, no network, no external assets. Engine sound is synthesised WebAudio.

## The game

- **DUSK clock (the twist):** 9 dusk shifts over 3 laps. Each shift changes grip (×1.00 → ×0.93), visibility (100% → 52%), the sky, and the sun's position. Lap 3 runs on headlights.
- **5 readable rivals:** VEX hunts the inside line, MARA brakes late, JUNO never rattles, KAI waits then pounces, ORIN defends the line. Each shows a mood on the position tower — CALM → PRESSING → HUNTING → DESPERATE — plus a live intent line and gap times.
- **3 cars:** COASTAL GRIP (top 178 km/h, grip ×1.16), SUNSET BALANCED (192 km/h), DUSK SPEED (208 km/h, loose in the dark).
- **12 named corners** (Cliff Hairpin, Snake Left/Right, Lighthouse Bend…) with par speeds and braking zones, **4 timed sectors**, **2 boost pads** on the straight, off-track slowdown, drift with skid marks and smoke, slipstreaming, and rubber-banding that keeps the field close all race.
- **Receipts, not claims:** a live race ledger (overtakes, drifts, laps, feats), a results receipt with per-lap and per-sector times, tyre/fuel, and a ×0.25 replay of the decisive overtake. `?selftest=1` runs a scripted race and asserts laps, timing, positions and the ledger.
- **Screenshots** are deterministic stagings: `?shot=title|start|race|drift|finish&seed=7`.

## Structure

One job per file under `game/src/`: `config.js` (the one registry — cars, rivals, corners, sectors, dusk stages, feats), `track.js` (circuit spline), `physics.js` (car movement, drift, off-track, credited-distance progress), `ai.js` (rival drivers), `render.js` (canvas world), `hud.js` (bars, tower, minimap, title, countdown, results), `audio.js` (synth engine), `input.js`, `race.js` (laps, timing, ledger, feats, replay reel), `main.js`, `shots.js` (deterministic staging).

Original game — no commercial names, art, music or levels.

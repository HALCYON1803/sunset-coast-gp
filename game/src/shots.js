// shots.js — deterministic staging for screenshots: ?shot=title|start|race|
// drift|finish&seed=N. Each scene is the real game state, positioned by the
// same tables the game uses, rendered by the real renderer — the same seed
// always gives the same frame.
import { LAPS, DUSK_STAGES, PX_PER_KMH } from './config.js';
import { trackLength, sampleAt } from './track.js';
import { createRace, startRace, PHASE_TITLE, PHASE_COUNTDOWN, PHASE_RACE, PHASE_FINISH } from './race.js';
import { addSkid, addPuff, clearFx } from './render.js';
import { fmtTime } from './race.js';

function placeCarAt(car, frac, lateral, lap, speedKmh) {
  const s = sampleAt(frac * trackLength);
  const nx = -Math.sin(s.heading);
  const ny = Math.cos(s.heading);
  car.x = s.x + nx * lateral;
  car.y = s.y + ny * lateral;
  car.heading = s.heading;
  car.s = frac * trackLength;
  car.raceDist = lap * trackLength + frac * trackLength;
  car.prevIndex = Math.floor((frac * trackLength) / (trackLength / 720)) % 720;
  car.lap = lap;
  car.lapDist = frac * trackLength;
  car.speed = speedKmh * PX_PER_KMH;
  car._prevS = car.s;
}

function seedLedger(race, lines) {
  race.ledger.length = 0;
  for (const l of lines) race.ledger.push(l);
}

/** Stage `race` (fresh, from createRace) into the named scene. Returns the phase to draw. */
export function stageShot(name, race) {
  clearFx();
  const p = race.player;
  if (name === 'start' || name === 'countdown') {
    race.phase = PHASE_COUNTDOWN;
    race.countdown = 2.6; // two lights lit, "3" about to fall — reads as a start
    race.phaseTime = 1.4;
    seedLedger(race, [
      { t: 0, type: 'GRID', text: 'GRID SET — 6 cars, SOL on the back row' },
      { t: 0, type: 'DUSK', text: 'GOLDEN HOUR — grip ×1.00, sun 92%' },
    ]);
    return PHASE_COUNTDOWN;
  }
  if (name === 'drift') {
    race.phase = PHASE_RACE;
    race.raceTime = 40.2;
    race.startTime = 0;
    p.lap = 1;
    p.lapStart = 17.9;
    p.lapTimes = [22.3];
    p.bestLap = 22.3;
    race.bestLapOverall = { time: 22.0, driver: 'VEX', lap: 1 };
    const pack = [0.64, 0.615, 0.59, 0.565, 0.54, 0.515];
    const byName = (n) => race.cars.find((c) => c.name === n);
    const order = [byName('VEX'), byName('MARA'), race.player, byName('JUNO'), byName('KAI'), byName('ORIN')];
    order.forEach((car, i) => {
      placeCarAt(car, pack[i], i % 2 === 0 ? -12 : 12, 1, 148 - i * 4);
      car.lapTimes = car.isPlayer ? [22.3] : [];
      car._sector = 3;
    });
    // Player mid-drift through SNAKE RIGHT: skid trail + smoke behind.
    p.drift = true;
    p.steer = 0.9;
    p.braking = false;
    for (let k = 0; k < 40; k += 1) {
      const s = sampleAt((0.59 - k * 0.0011) * trackLength);
      addSkid(s.x - 6, s.y + 8, s.heading, '#22242a');
      addSkid(s.x + 6, s.y - 8, s.heading, '#22242a');
      if (k % 3 === 0) addPuff(s.x + 10, s.y + 12, '#dfe6ee', 6 + k * 0.4);
    }
    seedLedger(race, [
      { t: 22.3, type: 'LAP', text: 'SOL LAP 1 — 00:22.30 (YOU)' },
      { t: 35.6, type: 'DRIFT', text: 'YOU drifted 84 m (2.1 s)' },
      { t: 38.4, type: 'OVERTAKE', text: 'P4 → P3 — passed KAI' },
      { t: 40.2, type: 'DUSK', text: 'ORANGE BAND — grip ×0.97, vis 90%' },
    ]);
    race.driftTotal = 212;
    race.featsEarned = ['first-overtake', 'drift-100'];
    return PHASE_RACE;
  }
  if (name === 'finish') {
    race.phase = PHASE_FINISH;
    race.raceTime = 65.2;
    p.lap = 3;
    p.finishTime = 65.2;
    p.lapTimes = [22.3, 20.1, 22.8];
    p.bestLap = 20.1;
    p.overtakes = 5;
    p.tyre = 41;
    p.fuel = 22;
    p.sectorTimes = [
      { sector: 1, time: 6.0 }, { sector: 2, time: 5.4 },
      { sector: 3, time: 5.8 }, { sector: 4, time: 5.6 },
    ];
    race.bestLapOverall = { time: 19.8, driver: 'VEX', lap: 2 };
    // Final order: SOL P1, VEX P2, MARA P3, JUNO P4, KAI P5, ORIN P6.
    // Lap times are assigned by final position, not by grid index.
    const byName = (n) => race.cars.find((c) => c.name === n);
    const finalOrder = [p, byName('VEX'), byName('MARA'), byName('JUNO'), byName('KAI'), byName('ORIN')];
    const finalLaps = [
      [22.3, 20.1, 22.8], [22.0, 19.8, 21.5], [22.5, 20.5, 22.0],
      [23.0, 21.0, 22.4], [23.4, 21.4, 22.9], [23.8, 21.8, 23.3],
    ];
    finalOrder.forEach((car, i) => {
      car.lapTimes = finalLaps[i];
      car.bestLap = Math.min(...finalLaps[i]);
      car.lap = 3;
      car.tyre = 38 + i * 7;
      car.fuel = 18 + i * 5;
      car.overtakes = i === 0 ? 5 : Math.max(0, 3 - i);
      car.mistakes = i;
    });
    race.positions = finalOrder;
    race.positions.forEach((car, i) => {
      car.position = i + 1;
      car.gapAhead = i === 0 ? 0 : 0.42 + i * 0.9;
      car.mood = i === 0 ? 'DONE' : 'CALM';
    });
    // The world behind the receipt: the field streaming over the line at night.
    finalOrder.forEach((car, i) => {
      placeCarAt(car, 0.995 - i * 0.005, i % 2 === 0 ? -12 : 12, 2, 132 - i * 4);
    });
    race.driftTotal = 318;
    race.offTrackCount = 1;
    race.featsEarned = ['first-overtake', 'drift-100', 'drift-300', 'slipstream', 'boost-pad', 'overtake-5', 'win', 'pole', 'full-house'];
    race.decisiveOvertake = { t: 58.9, from: 2, to: 1, lap: 3 };
    seedLedger(race, [
      { t: 22.3, type: 'LAP', text: 'SOL LAP 1 — 00:22.30 (YOU)' },
      { t: 42.4, type: 'LAP', text: 'SOL LAP 2 — 00:20.10 (YOU)' },
      { t: 58.9, type: 'OVERTAKE', text: 'P2 → P1 — passed VEX' },
      { t: 62.0, type: 'FEAT', text: 'FEAT — SUNSET WINNER: Win before last light' },
      { t: 65.2, type: 'FINISH', text: 'CHEQUERED FLAG — SOL P1 in 01:05.20' },
    ]);
    return PHASE_FINISH;
  }
  // Default 'race': the cover — mid-pack through CLIFF HAIRPIN, lap 2, dusk falling.
  race.phase = PHASE_RACE;
  race.raceTime = 30.4;
  race.startTime = 0;
  p.lap = 1;
  p.lapStart = 8.1;
  p.lapTimes = [22.3];
  p.bestLap = 22.3;
  race.bestLapOverall = { time: 22.0, driver: 'VEX', lap: 1 };
  const pack = [0.46, 0.435, 0.41, 0.385, 0.36, 0.335];
  // Front to back: VEX, MARA, YOU (P3, mid-pack), JUNO, KAI, ORIN.
  const byName = (n) => race.cars.find((c) => c.name === n);
  const order = [byName('VEX'), byName('MARA'), race.player, byName('JUNO'), byName('KAI'), byName('ORIN')];
  order.forEach((car, i) => {
    placeCarAt(car, pack[i], i % 2 === 0 ? -14 : 14, 1, 88 - i * 4);
    car.lapTimes = car.isPlayer ? [22.3] : [];
    car._sector = 2;
    car.tyre = 88 - i * 3;
  });
  // Skids + smoke through the hairpin: the corner rewards early braking.
  for (let k = 0; k < 30; k += 1) {
    const s = sampleAt((0.40 - k * 0.0011) * trackLength);
    addSkid(s.x - 5, s.y + 7, s.heading, '#22242a');
    addSkid(s.x + 5, s.y - 7, s.heading, '#22242a');
    if (k % 4 === 0) addPuff(s.x, s.y + 10, '#dfe6ee', 5 + k * 0.3);
  }
  race.cars[2].drift = true;
  race.cars[2].braking = true;
  race.cars[0].braking = true;
  seedLedger(race, [
    { t: 22.3, type: 'LAP', text: 'SOL LAP 1 — 00:22.30 (YOU)' },
    { t: 26.1, type: 'OVERTAKE', text: 'P4 → P3 — passed KAI' },
    { t: 28.3, type: 'DRIFT', text: 'JUNO drifted 41 m (1.2 s)' },
    { t: 30.4, type: 'DUSK', text: 'ORANGE BAND — grip ×0.97, vis 90%' },
  ]);
  race.driftTotal = 126;
  race.featsEarned = ['first-overtake', 'drift-100'];
  return PHASE_RACE;
}

export { fmtTime };

// hud.js — every number on screen: top bar (lap/pos/speed/clock), bottom bar
// (position tower, next corner, sectors, ledger, minimap), title screen,
// countdown lights, finish receipt, replay and self-test overlays. The HUD
// never covers the road: bars top and bottom only.
import {
  CANVAS_W, CANVAS_H, GAME_TITLE, TRACK_NAME, TRACK_PLACE, DEADLINE_NAME,
  LAPS, CARS, RIVALS, CORNERS, SECTORS, DUSK_STAGES, FEATS, MOOD_COLORS, specLine,
} from './config.js';
import { trackSamples, trackLength } from './track.js';
import { kmhOf } from './physics.js';
import { fmtTime, fmtGap, duskStageOf, raceProgress, nextCorner, resultsReceipt } from './race.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
}

function text(ctx, s, x, y, font, color, align = 'left') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(s, x, y);
}

export function drawTopBar(ctx, race, dusk) {
  ctx.fillStyle = '#101826';
  ctx.fillRect(0, 0, CANVAS_W, 66);
  ctx.fillStyle = '#ffd23e';
  ctx.fillRect(0, 66, CANVAS_W, 3);
  // Left: title + track.
  text(ctx, GAME_TITLE, 16, 26, 'bold 24px system-ui, sans-serif', '#ffd23e');
  text(ctx, `${TRACK_NAME} · ${TRACK_PLACE}`, 16, 48, '12px system-ui, sans-serif', '#9fb2c8');
  text(ctx, `3 LAPS · 6 DRIVERS · 12 CORNERS`, 16, 62, '10px system-ui, sans-serif', '#6b7d94');
  // Dusk clock: the ticking clock with a consequence.
  const stage = dusk;
  const prog = raceProgress(race);
  const cx = 430;
  text(ctx, `DUSK ${stage.n}/9`, cx, 24, 'bold 15px system-ui, sans-serif', '#ff9a3c');
  text(ctx, stage.name, cx + 92, 24, 'bold 15px system-ui, sans-serif', '#ffffff');
  text(ctx, `RACE TO ${DEADLINE_NAME} — GRIP ×${stage.grip.toFixed(2)} · VIS ${Math.round(stage.vis * 100)}%`, cx, 46, '11px system-ui, sans-serif', '#ffb27a');
  // Sun bar: 9 segments, filled as the sun sets.
  for (let i = 0; i < 9; i += 1) {
    ctx.fillStyle = i < stage.n ? (i < 5 ? '#ff9a3c' : i < 7 ? '#b8447c' : '#5a3a7a') : '#2a3648';
    ctx.fillRect(cx + i * 24, 54, 20, 8);
  }
  // Centre-right: LAP / POS / SPEED.
  text(ctx, `LAP ${Math.min(LAPS, Math.max(1, race.player.lap + (race.phase === 'race' || race.phase === 'finish' ? 1 : 0)))}/${LAPS}`, 760, 30, 'bold 22px system-ui, sans-serif', '#ffffff');
  const pos = race.player.position || 6;
  text(ctx, `POS ${pos}/6`, 880, 30, 'bold 22px system-ui, sans-serif', pos === 1 ? '#ffd23e' : '#ffffff');
  const kmh = kmhOf(race.player);
  text(ctx, `${Math.round(kmh)}`, 1000, 34, 'bold 34px system-ui, sans-serif', kmh > 180 ? '#ff5a7a' : '#ffffff');
  text(ctx, 'km/h', 1080, 30, '12px system-ui, sans-serif', '#9fb2c8');
  // Speed bar under the number.
  ctx.fillStyle = '#2a3648';
  ctx.fillRect(1000, 44, 120, 7);
  ctx.fillStyle = kmh > 180 ? '#ff5a7a' : '#2ec4ff';
  ctx.fillRect(1000, 44, 120 * Math.min(1, kmh / 208), 7);
  // Right: race time + best lap.
  text(ctx, `TIME ${fmtTime(race.raceTime)}`, 1150, 24, 'bold 14px system-ui, sans-serif', '#ffffff', 'left');
  const best = race.bestLapOverall;
  text(ctx, `BEST ${best ? `${best.driver} ${fmtTime(best.time)}` : '--:--.--'}`, 1150, 46, '12px system-ui, sans-serif', '#9fb2c8');
  text(ctx, `YOUR BEST ${race.player.bestLap ? fmtTime(race.player.bestLap) : '--:--.--'}`, 1150, 62, '11px system-ui, sans-serif', '#6b7d94');
}

export function drawBottomBar(ctx, race, dusk) {
  ctx.fillStyle = '#101826';
  ctx.fillRect(0, 700, CANVAS_W, 100);
  ctx.fillStyle = '#ffd23e';
  ctx.fillRect(0, 700, CANVAS_W, 3);
  // Position tower: P, colour chip, name, mood, gap, tyre.
  text(ctx, 'POSITION TOWER — LIVE', 16, 718, 'bold 11px system-ui, sans-serif', '#ffd23e');
  race.positions.forEach((car, i) => {
    const y = 734 + i * 11;
    if (y > 796) return;
    ctx.fillStyle = car.color;
    ctx.fillRect(16, y - 8, 10, 8);
    text(ctx, `P${i + 1}`, 30, y, 'bold 10px system-ui, sans-serif', car.isPlayer ? '#ffd23e' : '#fff');
    text(ctx, car.name, 56, y, 'bold 10px system-ui, sans-serif', car.isPlayer ? '#ffd23e' : '#dbe4ef');
    const mood = car.mood || 'CALM';
    const mi = ['CALM', 'PRESSING', 'HUNTING', 'DESPERATE'].indexOf(mood);
    text(ctx, mood, 110, y, '10px system-ui, sans-serif', MOOD_COLORS[Math.max(0, mi)]);
    text(ctx, i === 0 ? 'LEADER' : fmtGap(car.gapAhead), 190, y, '10px system-ui, sans-serif', '#9fb2c8');
    // Tyre bar.
    ctx.fillStyle = '#2a3648';
    ctx.fillRect(250, y - 8, 40, 6);
    ctx.fillStyle = car.tyre > 50 ? '#7ddc3f' : car.tyre > 25 ? '#ffd23e' : '#ff3b30';
    ctx.fillRect(250, y - 8, 40 * (car.tyre / 100), 6);
    text(ctx, `${Math.round(car.tyre)}%`, 294, y, '9px system-ui, sans-serif', '#9fb2c8');
    text(ctx, car.isPlayer ? 'YOU' : (car.intent || ''), 330, y, '9px system-ui, sans-serif', '#6b7d94');
  });
  // Next corner + sector.
  const nc = nextCorner(race);
  const cx = 470;
  text(ctx, 'NEXT CORNER', cx, 718, 'bold 11px system-ui, sans-serif', '#ffd23e');
  text(ctx, `${nc.next.n} · ${nc.next.name}`, cx, 738, 'bold 16px system-ui, sans-serif', '#ffffff');
  text(ctx, `PAR ${nc.next.par} km/h — ${nc.next.note}`, cx, 756, '11px system-ui, sans-serif', '#9fb2c8');
  const sec = race.player._sector || 1;
  text(ctx, `SECTOR S${sec} · ${SECTORS[sec - 1].name}`, cx, 776, '11px system-ui, sans-serif', '#9fb2c8');
  const lastSec = race.player.sectorTimes[race.player.sectorTimes.length - 1];
  text(ctx, lastSec ? `LAST SECTOR ${fmtTime(lastSec.time)}` : 'SECTOR —', cx, 792, '11px system-ui, sans-serif', '#6b7d94');
  // Race ledger ticker (receipts, not claims).
  const lx = 760;
  text(ctx, 'RACE LEDGER — LIVE', lx, 718, 'bold 11px system-ui, sans-serif', '#ffd23e');
  const lines = race.ledger.slice(-4);
  lines.forEach((ev, i) => {
    text(ctx, `${fmtTime(ev.t)}  ${ev.text}`, lx, 736 + i * 15, '10px system-ui, sans-serif', '#dbe4ef');
  });
  if (lines.length === 0) text(ctx, 'Green light starts the ledger.', lx, 736, '10px system-ui, sans-serif', '#6b7d94');
  // Minimap: the whole circuit, all six cars as dots.
  const mx = 1050;
  const my = 706;
  const mw = 214;
  const mh = 88;
  text(ctx, 'COURSE MAP', mx, 718, 'bold 11px system-ui, sans-serif', '#ffd23e');
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let i = 0; i < trackSamples.length; i += 1) {
    const s = trackSamples[i];
    const x = mx + 8 + ((s.x - 140) / 1020) * (mw - 16);
    const y = my + 14 + ((s.y - 260) / 400) * (mh - 22);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.stroke();
  for (const car of race.cars) {
    const x = mx + 8 + ((car.x - 140) / 1020) * (mw - 16);
    const y = my + 14 + ((car.y - 260) / 400) * (mh - 22);
    ctx.fillStyle = car.color;
    ctx.beginPath();
    ctx.arc(x, y, car.isPlayer ? 5 : 3.5, 0, Math.PI * 2);
    ctx.fill();
    if (car.isPlayer) {
      ctx.strokeStyle = '#ffd23e';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y, 8, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawCountdown(ctx, race) {
  const n = Math.ceil(race.countdown);
  ctx.fillStyle = 'rgba(8,12,22,0.45)';
  ctx.fillRect(0, 66, CANVAS_W, 634);
  // Five start lights.
  const cx = CANVAS_W / 2;
  const cy = 300;
  ctx.fillStyle = '#101826';
  rr(ctx, cx - 190, cy - 60, 380, 120, 14);
  ctx.fill();
  for (let i = 0; i < 5; i += 1) {
    // Lights come on one by one as the count falls 5 → 1, then all go green.
    const lit = n <= 0 ? 5 : 6 - n;
    const on = i < lit;
    const go = n <= 0;
    const gx = cx - 150 + i * 75;
    const grad = ctx.createRadialGradient(gx, cy, 2, gx, cy, 30);
    if (on) {
      grad.addColorStop(0, go ? '#7ddc3f' : '#ff6b5e');
      grad.addColorStop(1, go ? '#2f6b12' : '#a11208');
    } else {
      grad.addColorStop(0, '#3a4454');
      grad.addColorStop(1, '#1c2432');
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(gx, cy, 26, 0, Math.PI * 2);
    ctx.fill();
  }
  text(ctx, n > 0 ? String(n) : 'GO!', cx, cy + 130, 'bold 64px system-ui, sans-serif', n > 0 ? '#ffffff' : '#7ddc3f', 'center');
  text(ctx, 'HOLD THE LINE — GREEN MEANS GO', cx, cy + 168, '14px system-ui, sans-serif', '#9fb2c8', 'center');
  text(ctx, 'W / S throttle and brake · A / D steer · SPACE handbrake drift · R replay the decisive overtake', cx, cy + 192, '12px system-ui, sans-serif', '#6b7d94', 'center');
}

export function drawTitle(ctx, race, selectedCar) {
  ctx.fillStyle = 'rgba(8,12,22,0.95)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const cx = CANVAS_W / 2;
  text(ctx, GAME_TITLE, cx, 120, 'bold 64px system-ui, sans-serif', '#ffd23e', 'center');
  text(ctx, specLine(), cx, 152, 'bold 17px system-ui, sans-serif', '#ffffff', 'center');
  text(ctx, `Race the sun down the coast of ${TRACK_PLACE} before ${DEADLINE_NAME}.`, cx, 180, '15px system-ui, sans-serif', '#ffb27a', 'center');
  text(ctx, 'The sun sets over 3 laps — grip falls and headlights come on as the light goes.', cx, 204, '13px system-ui, sans-serif', '#9fb2c8', 'center');
  // Car select: 3 cards, counted from the registry.
  text(ctx, 'CHOOSE YOUR CAR  —  press 1 / 2 / 3, then ENTER', cx, 248, 'bold 14px system-ui, sans-serif', '#ffd23e', 'center');
  CARS.forEach((car, i) => {
    const x = cx - 420 + i * 290;
    const y = 268;
    const sel = i === selectedCar;
    ctx.fillStyle = sel ? '#1d2f45' : '#141d2b';
    rr(ctx, x, y, 270, 118, 12);
    ctx.fill();
    ctx.strokeStyle = sel ? car.color : '#2a3648';
    ctx.lineWidth = sel ? 3 : 1;
    rr(ctx, x, y, 270, 118, 12);
    ctx.stroke();
    ctx.fillStyle = car.color;
    ctx.fillRect(x + 16, y + 16, 26, 12);
    text(ctx, `${i + 1} · ${car.name}`, x + 52, y + 28, 'bold 15px system-ui, sans-serif', '#ffffff');
    text(ctx, car.tag, x + 16, y + 52, 'bold 12px system-ui, sans-serif', car.color);
    text(ctx, `TOP ${car.topKmh} km/h · GRIP ×${car.grip.toFixed(2)}`, x + 16, y + 72, '12px system-ui, sans-serif', '#dbe4ef');
    text(ctx, car.blurb, x + 16, y + 94, '11px system-ui, sans-serif', '#9fb2c8');
  });
  // Rivals: readable, named, with styles.
  text(ctx, 'YOUR 5 RIVALS — READ THEM ON THE TOWER', cx, 430, 'bold 14px system-ui, sans-serif', '#ffd23e', 'center');
  RIVALS.forEach((r, i) => {
    const x = cx - 420 + i * 176;
    ctx.fillStyle = r.color;
    ctx.fillRect(x, 448, 14, 14);
    text(ctx, r.name, x + 20, 460, 'bold 13px system-ui, sans-serif', '#ffffff');
    text(ctx, r.style, x, 480, '10px system-ui, sans-serif', '#9fb2c8');
  });
  text(ctx, 'W / S throttle and brake · A / D steer · SPACE handbrake drift · R reset to track · R replay the decisive overtake', cx, 530, '12px system-ui, sans-serif', '#9fb2c8', 'center');
  text(ctx, 'ENTER — START THE RACE', cx, 580, 'bold 22px system-ui, sans-serif', '#7ddc3f', 'center');
  text(ctx, `${CORNERS.length} corners · ${SECTORS.length} sectors · ${DUSK_STAGES.length} dusk shifts · ${FEATS.length} feats · boost pads on the straight · off-track slows you down`, cx, 620, '12px system-ui, sans-serif', '#6b7d94', 'center');
  text(ctx, 'Original game — no commercial names, art or music. Engine sound is synthesised WebAudio.', cx, 760, '11px system-ui, sans-serif', '#6b7d94', 'center');
}

export function drawFinish(ctx, race) {
  const r = resultsReceipt(race);
  ctx.fillStyle = 'rgba(8,12,22,0.88)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // Solid bottom bar so the replay prompt never collides with the live HUD;
  // the top bar stays live (LAP / POS / TIME / BEST LAP are the receipt too).
  ctx.fillStyle = '#101826';
  ctx.fillRect(0, 700, CANVAS_W, 100);
  const cx = CANVAS_W / 2;
  text(ctx, r.position === 1 ? 'YOU WIN — SUNSET COAST GP' : `P${r.position} — SUNSET COAST GP`, cx, 110, 'bold 44px system-ui, sans-serif', r.position === 1 ? '#ffd23e' : '#ffffff', 'center');
  text(ctx, `CHEQUERED FLAG · RACE TIME ${r.finishTime} · BEST LAP ${r.bestLap}`, cx, 140, 'bold 15px system-ui, sans-serif', '#9fb2c8', 'center');
  // Results table, one column per text call so the columns stay aligned.
  const x0 = 190;
  let y = 178;
  const cols = [x0, x0 + 52, x0 + 180, x0 + 300, x0 + 386, x0 + 452, x0 + 522, x0 + 622, x0 + 742];
  const head = ['POS', 'DRIVER', 'BEST LAP', 'GAP', 'TYRE', 'FUEL', 'OVERTAKES', 'MISTAKES'];
  head.forEach((h, i) => text(ctx, h, cols[i], y, 'bold 12px monospace, monospace', '#ffd23e'));
  y += 8;
  ctx.fillStyle = '#2a3648';
  ctx.fillRect(x0, y, 900, 2);
  y += 26;
  for (const row of r.rows) {
    const vals = [`P${row.pos}`, row.name, row.bestLap, row.gap, `${row.tyre}%`, `${row.fuel}%`, String(row.overtakes), String(row.mistakes)];
    vals.forEach((v, i) => text(ctx, v, cols[i], y, '13px monospace, monospace', row.isPlayer ? '#ffd23e' : '#ffffff'));
    y += 24;
  }
  y += 10;
  text(ctx, `YOUR LAPS: ${r.laps.map((l) => `L${l.lap} ${l.time}`).join('  ·  ')}`, x0, y, '13px system-ui, sans-serif', '#ffffff');
  y += 26;
  text(ctx, `SECTORS: ${r.sectors.map((s) => `S${s.sector} ${s.time}`).join('  ·  ')}`, x0, y, '13px system-ui, sans-serif', '#dbe4ef');
  y += 26;
  text(ctx, `OVERTAKES ${r.overtakes} · DRIFT ${r.driftMetres} m · OFF-TRACK ${r.offTrack} · FEATS ${r.featsCount}/${FEATS.length}`, x0, y, '13px system-ui, sans-serif', '#9fb2c8');
  y += 22;
  // Feats wrap to a second line instead of running off the page.
  const featLine = r.feats.join(', ') || 'none yet';
  const featWords = featLine.split(', ');
  let line1 = '';
  let line2 = '';
  for (const w of featWords) {
    if ((line1 + w).length < 78) line1 += (line1 ? ', ' : '') + w;
    else line2 += (line2 ? ', ' : '') + w;
  }
  text(ctx, line1, x0, y, '13px system-ui, sans-serif', '#9fb2c8');
  if (line2) { y += 20; text(ctx, line2, x0, y, '13px system-ui, sans-serif', '#9fb2c8'); }
  y += 34;
  text(ctx, 'RACE LEDGER (LAST 14 LINES)', x0, y, 'bold 12px system-ui, sans-serif', '#ffd23e');
  y += 20;
  for (const ev of r.ledger) {
    text(ctx, `${fmtTime(ev.t)}  ${ev.text}`, x0, y, '11px monospace, monospace', '#9fb2c8');
    y += 15;
    if (y > 690) break;
  }
  text(ctx, 'R — WATCH THE DECISIVE OVERTAKE REPLAY (x0.25)   ·   ENTER — RACE AGAIN', cx, 772, 'bold 14px system-ui, sans-serif', '#7ddc3f', 'center');
}

export function drawReplayBanner(ctx, race, replayT) {
  text(ctx, `REPLAY ×0.25 — DECISIVE OVERTAKE · ${fmtTime(race.decisiveOvertake ? race.decisiveOvertake.t : 0)} · ${replayT.toFixed(1)}s`, CANVAS_W / 2, 100, 'bold 16px system-ui, sans-serif', '#ffd23e', 'center');
  text(ctx, 'ESC — BACK TO RESULTS', CANVAS_W / 2, 124, '12px system-ui, sans-serif', '#9fb2c8', 'center');
}

export function drawSelftest(ctx, result) {
  ctx.fillStyle = 'rgba(8,12,22,0.9)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const cx = CANVAS_W / 2;
  text(ctx, result.pass ? 'SELFTEST PASS' : 'SELFTEST FAIL', cx, 200, 'bold 48px system-ui, sans-serif', result.pass ? '#7ddc3f' : '#ff3b30', 'center');
  let y = 260;
  for (const line of result.lines) {
    text(ctx, line, cx, y, '15px monospace, monospace', '#dbe4ef', 'center');
    y += 28;
  }
  text(ctx, result.summary, cx, y + 20, 'bold 17px system-ui, sans-serif', '#ffd23e', 'center');
}

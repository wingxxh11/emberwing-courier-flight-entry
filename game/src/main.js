// Winchline Rescue: a helicopter hoist sortie in four legs.
// 1. Hover over the cliff ledge and winch the first survivor up.
// 2. Carry the stretcher east on the cable and lower it to the ship's deck.
// 3. Drop into the river gorge and hoist the second survivor off the rock.
// 4. Deliver again, then put the helicopter itself down on the deck.
// Hover physics, pendulum load, gusting wind, fuel and hull: the verb is
// holding still in moving air while the cable does the travelling.

import { WORLD, PALETTES, groundY, windAt } from './world.js';
import { newHeli, stepHeli, hookPos, surfaceY, clamp } from './heli.js';
import { drawSky, drawCoast, drawShip, drawHeli, drawCable, drawStretcher, drawFigure } from './art.js';
import { drawBoard, drawTargetTag } from './hud.js';
import { RescueAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const audio = new RescueAudio();

const BOARD_W = 400;
const LEG_DEFS = [
  { label: 'Hoist — cliff ledge', palette: 'dawn' },
  { label: 'Carry east to the deck', palette: 'noon' },
  { label: 'Hoist — gorge rock', palette: 'gold' },
  { label: 'Deliver, land on deck', palette: 'dusk' },
];

const game = {
  t: 0,
  leg: 0,
  score: 0,
  message: 'Lift off the pad — cliff ledge is east',
  paused: false,
  finished: false,
  cameraZoom: 1,
  heli: newHeli(WORLD.pad.x, WORLD.pad.y + 3.2),
  survivors: [
    { x: WORLD.cliffLedge.x, y: WORLD.cliffLedge.y, state: 'waiting' },
    { x: WORLD.gorgeRock.x, y: WORLD.gorgeRock.y, state: 'waiting' },
  ],
  deliveredAt: [],
  events: [],
};

function legDetail(i) {
  if (i < game.leg) return 'DONE';
  if (i > game.leg) return '';
  return ['HOISTING', 'ON CABLE', 'HOISTING', 'DECK'][i] || '';
}

function snapshot() {
  const h = game.heli;
  const hook = hookPos(h);
  return {
    leg: game.leg,
    score: game.score,
    finished: game.finished,
    message: game.message,
    heli: {
      x: Math.round(h.x), y: Math.round(h.y),
      vx: +h.vx.toFixed(2), vy: +h.vy.toFixed(2),
      cable: +h.cable.toFixed(1), hooked: h.hooked,
      fuel: Math.round(h.fuel), hull: Math.round(h.hull),
      landed: h.landed,
    },
    hook: { x: Math.round(hook.x), y: Math.round(hook.y), swayDeg: +hook.swayDeg.toFixed(1) },
    survivors: game.survivors.map((s) => s.state),
    events: [...game.events],
  };
}

function say(text) {
  game.message = text;
  statusEl.textContent = text;
}

// Hook or release, the Space verb. Hooking needs the hook near a waiting
// survivor with the swing damped; releasing pays out by sway and accuracy.
function hookOrRelease() {
  const h = game.heli;
  const hook = hookPos(h);
  if (!h.hooked) {
    const target = game.survivors.find((s) => s.state === 'waiting');
    if (!target) { say('No survivor waiting — head for the deck'); return false; }
    const dist = Math.hypot(hook.x - target.x, hook.y - target.y);
    if (dist > 18) { say(`Hook ${Math.round(dist)} m from survivor — lower and centre`); return false; }
    if (hook.swayDeg > 26) { say('Too much swing — damp it before hooking'); return false; }
    target.state = 'hooked';
    h.hooked = true;
    game.score += 400;
    game.events.push('hooked');
    audio.hook();
    say('Hooked! Reel in smooth, mind the swing');
    if (game.leg === 0) game.leg = 1;
    else if (game.leg === 2) game.leg = 3;
    return true;
  }
  const overDeck = Math.abs(hook.x - (WORLD.ship.x + 26 / 2.35)) < WORLD.ship.deckHalf
    && hook.y < WORLD.ship.deckY + 26;
  if (!overDeck) { say('Not over the deck — carry east to the ship'); return false; }
  const target = game.survivors.find((s) => s.state === 'hooked');
  target.state = 'delivered';
  game.deliveredAt.push({ x: hook.x, y: WORLD.ship.deckY });
  h.hooked = false;
  const precision = Math.max(0, 240 - Math.abs(hook.x - WORLD.ship.x) * 2);
  const calm = Math.max(0, 160 - hook.swayDeg * 7);
  game.score += 600 + Math.round(precision + calm);
  game.events.push('delivered');
  audio.release();
  audio.bell();
  if (game.leg === 1) {
    game.leg = 2;
    say('Delivered. Second survivor is in the gorge, west');
  } else {
    say('Both aboard. Now land on the deck, slow and level');
  }
  return true;
}

function applyEvents(events) {
  for (const e of events) {
    game.events.push(e);
    if (e === 'deck-landing' && game.leg === 3
        && game.survivors.every((s) => s.state === 'delivered') && !game.finished) {
      game.finished = true;
      game.leg = 4;
      game.score += 500 + Math.round(game.heli.fuel * 4) + Math.round(game.heli.hull * 3);
      say('Sortie complete — both survivors home');
      audio.bell();
    } else if (e === 'hard-contact') {
      say('Hard contact! Hull is complaining');
      audio.alarm();
    } else if (e === 'ditching') {
      say('That is the sea — climb, climb');
      audio.alarm();
    } else if (e === 'fuel-out') {
      say('Fuel gone — autorotate to a surface');
    }
  }
}

// Fixed-step simulation shared by the render loop, the playtest harness
// and the shot presets, so all three see identical physics.
function simulate(input, seconds) {
  const dt = 1 / 60;
  const steps = Math.round(seconds / dt);
  for (let i = 0; i < steps; i++) {
    game.t += dt;
    applyEvents(stepHeli(game.heli, input, dt, game.t));
  }
  audio.update(game.heli.collective, input.reel);
  return snapshot();
}

// Shot presets: the four stills the dossier carries. Each parks the
// helicopter dead-centre with a different leg, light and cable state.
function loadShot(n) {
  const h = game.heli;
  game.finished = false;
  game.events = [];
  game.deliveredAt = [];
  game.survivors = [
    { x: WORLD.cliffLedge.x, y: WORLD.cliffLedge.y, state: 'waiting' },
    { x: WORLD.gorgeRock.x, y: WORLD.gorgeRock.y, state: 'waiting' },
  ];
  Object.assign(h, newHeli(0, 0));
  h.landed = false;
  if (n === 1) {
    game.leg = 0; game.t = 42; game.score = 0;
    h.x = WORLD.cliffLedge.x + 6; h.y = WORLD.cliffLedge.y + 86;
    h.cable = 54; h.collective = 0.66; h.fuel = 91;
    h.load = { angle: 0.07, omega: 0 };
    h.hooked = true;
    game.survivors[0].state = 'hooked';
    say('Steady… survivor coming up the cliff');
  } else if (n === 2) {
    game.leg = 1; game.t = 96; game.score = 1450;
    h.x = 1185; h.y = 196; h.vx = 14; h.tilt = 0.17;
    h.cable = 40; h.collective = 0.64; h.fuel = 78;
    h.load = { angle: 0.31, omega: 0.02 };
    h.hooked = true;
    game.survivors[0].state = 'hooked';
    say('Gorge crossing — swing is building');
  } else if (n === 3) {
    game.leg = 3; game.t = 171; game.score = 3980;
    h.x = WORLD.ship.x - 34; h.y = WORLD.ship.deckY + 118;
    h.cable = 84; h.collective = 0.63; h.fuel = 57;
    h.load = { angle: -0.10, omega: 0 };
    h.hooked = true;
    game.survivors[0].state = 'delivered';
    game.survivors[1].state = 'hooked';
    game.deliveredAt = [{ x: WORLD.ship.x - 38, y: WORLD.ship.deckY }];
    say('Deck crew ready — lower away');
  } else {
    game.leg = 3; game.t = 228; game.score = 5120;
    h.x = WORLD.ship.x + 10; h.y = WORLD.ship.deckY + 82;
    h.vy = -1.6; h.cable = 4; h.collective = 0.58; h.fuel = 44;
    h.load = { angle: 0.03, omega: 0 };
    game.survivors[0].state = 'delivered';
    game.survivors[1].state = 'delivered';
    game.deliveredAt = [
      { x: WORLD.ship.x - 44, y: WORLD.ship.deckY },
      { x: WORLD.ship.x + 52, y: WORLD.ship.deckY },
    ];
    say('Deck clear — come down slow and level');
  }
  h.wind = windAt(h.x, game.t);
  h.ias = Math.hypot(h.vx, h.vy) * 1.944;
  h.vsi = h.vy;
  return snapshot();
}

function palette() {
  return PALETTES[LEG_DEFS[Math.min(game.leg, 3)].palette];
}

function render() {
  const W = canvas.width;
  const H = canvas.height;
  const sceneW = W - BOARD_W;
  const h = game.heli;
  const scale = 2.35 * game.cameraZoom;
  const view = {
    w: sceneW, h: H, cx: sceneW / 2, cy: H * 0.44,
    camX: h.x, camY: h.y, scale,
    sx(x) { return this.cx + (x - this.camX) * this.scale; },
    sy(y) { return this.cy - (y - this.camY) * this.scale; },
  };
  const pal = palette();
  const storm = game.leg >= 3;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, sceneW, H);
  ctx.clip();
  drawSky(ctx, sceneW, H, pal, h.x, game.t, storm);
  drawCoast(ctx, view, pal, game.t);
  drawShip(ctx, view, pal, game.t);

  // Waiting survivors wave from their perch; delivered ones rest on deck.
  for (const s of game.survivors) {
    if (s.state !== 'waiting') continue;
    const sx = view.sx(s.x);
    const sy = view.sy(s.y);
    drawStretcher(ctx, sx - 26, sy - 4, 0, 0.8);
    drawFigure(ctx, sx + 22, sy + 2, 1.15, '#f2f5f8', '#ff7a1a');
  }
  for (const d of game.deliveredAt) {
    drawStretcher(ctx, view.sx(d.x), view.sy(d.y) - 6, 0, 0.85);
  }

  // Cable and load first, helicopter over the top of its own winch arm.
  const hook = hookPos(h);
  const hookSx = view.sx(hook.x);
  const hookSy = view.sy(hook.y);
  const armX = view.cx + h.heading * -26;
  const armY = view.cy - 2;
  if (h.cable > 5 || h.hooked) {
    drawCable(ctx, armX, armY, hookSx, hookSy, h.hooked);
    if (h.hooked) drawStretcher(ctx, hookSx, hookSy + 26, hook.angle, 1.05);
  }
  drawHeli(ctx, view.cx, view.cy, h, game.t, storm);

  // Target tag over the active objective.
  const target = h.hooked || game.leg >= 3
    ? { x: WORLD.ship.x + 12, y: WORLD.ship.deckY + 8, label: 'RESCUE SHIP DECK' }
    : game.survivors.find((s) => s.state === 'waiting');
  if (target && !game.finished) {
    const label = target.label
      || (game.leg === 0 ? 'SURVIVOR — CLIFF LEDGE' : 'SURVIVOR — GORGE ROCK');
    const rawX = view.sx(target.x);
    const dist = Math.round(Math.abs(target.x - h.x));
    if (rawX > 40 && rawX < sceneW - 40) {
      // Objective in frame: tag it directly, unless it sits under the
      // helicopter itself (deck landing), where the tag would hide it.
      if (dist > 70) {
        drawTargetTag(ctx, rawX, clamp(view.sy(target.y) - 26, 64, H - 60), label);
      }
    } else {
      // Objective off frame: edge tag with range, pointing the way east
      // or west so the still shows the sortie has somewhere to go.
      const east = target.x > h.x;
      drawTargetTag(ctx, east ? sceneW - 118 : 118, 86,
        `${east ? '' : '◀ '}${label} ${dist} m${east ? ' ▶' : ''}`);
    }
  }
  ctx.restore();

  const legs = LEG_DEFS.map((d, i) => ({
    label: d.label,
    state: i < game.leg ? 'done' : i === game.leg ? 'active' : 'todo',
    detail: legDetail(i),
  }));
  drawBoard(ctx, sceneW, BOARD_W, H, pal, {
    legs,
    message: game.message,
    alt: Math.max(0, h.y - surfaceY(h.x)),
    ias: h.ias,
    cable: h.cable,
    sway: hook.swayDeg,
    windKt: h.wind * 1.944,
    vsi: h.vsi,
    fuel: h.fuel,
    hull: h.hull,
    score: game.score,
    clock: `T+${Math.floor(game.t / 60)}:${String(Math.floor(game.t % 60)).padStart(2, '0')}`,
  });
}

// Input: arrows fly, W/S winch, Space hooks, drag steers for touch.
const keys = new Set();
let drag = null;
addEventListener('keydown', (e) => {
  audio.ensure();
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  if (e.code === 'Space' && !e.repeat) hookOrRelease();
  if (e.code === 'KeyP' && !e.repeat) game.paused = !game.paused;
  if (e.code === 'KeyM' && !e.repeat) audio.toggleMute();
  if (e.code === 'KeyC' && !e.repeat) game.cameraZoom = game.cameraZoom === 1 ? 1.45 : 1;
  if (e.code === 'KeyR' && !e.repeat) restart();
  keys.add(e.code);
});
addEventListener('keyup', (e) => keys.delete(e.code));
canvas.addEventListener('pointerdown', (e) => { audio.ensure(); drag = { x: e.clientX, y: e.clientY }; });
addEventListener('pointermove', (e) => { if (drag) { drag.dx = e.clientX - drag.x; drag.dy = e.clientY - drag.y; } });
addEventListener('pointerup', () => { drag = null; });

function readInput() {
  const input = { cyclic: 0, collective: 0, reel: 0, pedal: 0 };
  if (keys.has('ArrowRight')) input.cyclic += 1;
  if (keys.has('ArrowLeft')) input.cyclic -= 1;
  if (keys.has('ArrowUp')) input.collective += 1;
  if (keys.has('ArrowDown')) input.collective -= 1;
  if (keys.has('KeyS')) input.reel += 1;
  if (keys.has('KeyW')) input.reel -= 1;
  if (keys.has('KeyD')) input.pedal += 1;
  if (keys.has('KeyA')) input.pedal -= 1;
  if (drag && drag.dx) {
    input.cyclic = clamp(drag.dx / 90, -1, 1);
    input.collective = clamp(-drag.dy / 90, -1, 1);
  }
  return input;
}

function restart() {
  game.leg = 0;
  game.score = 0;
  game.t = 0;
  game.finished = false;
  game.events = [];
  game.deliveredAt = [];
  game.heli = newHeli(WORLD.pad.x, WORLD.pad.y + 3.2);
  game.survivors = [
    { x: WORLD.cliffLedge.x, y: WORLD.cliffLedge.y, state: 'waiting' },
    { x: WORLD.gorgeRock.x, y: WORLD.gorgeRock.y, state: 'waiting' },
  ];
  say('Lift off the pad — cliff ledge is east');
}

function resize() {
  canvas.width = innerWidth;
  canvas.height = innerHeight;
  render();
}
addEventListener('resize', resize);

// Boot: a ?shot=N preset for the dossier stills, else the pad at dawn.
const shotParam = new URLSearchParams(location.search).get('shot');
if (shotParam) loadShot(Number(shotParam));
canvas.width = innerWidth;
canvas.height = innerHeight;
render();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!game.paused && !shotParam) simulate(readInput(), dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Playtest and screenshot harness surface.
window.__winch = {
  snapshot,
  loadShot,
  hook: hookOrRelease,
  step(input = {}, seconds = 1) {
    return simulate({ cyclic: 0, collective: 0, reel: 0, pedal: 0, ...input }, seconds);
  },
  groundY,
};

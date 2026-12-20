// Helicopter flight model: hover physics, not fixed-wing flight.
// Collective sets rotor lift against gravity; cyclic tilts the disc and the
// tilt vector accelerates the airframe; ground effect cushions the last
// metres; translational lift rewards forward speed. The winch load is a
// true pendulum on a cable of variable length, driven by the pivot's
// acceleration, wind drag on the stretcher, and reel rate (Coriolis term).

import { groundY, isSea, windAt, WORLD } from './world.js';

export const HELI = {
  mass: 5200,          // kg, airframe plus crew
  loadMass: 140,       // kg, survivor plus stretcher
  maxLift: 1.55,       // collective authority, in g
  maxTilt: 0.42,       // rad of disc tilt at full cyclic
  cableMax: 92,        // m of winch cable
  cableMin: 4,
  reelRate: 7.5,       // m/s
};

export function newHeli(x, y) {
  return {
    x, y, vx: 0, vy: 0,
    tilt: 0,             // disc tilt, rad, + nose-down toward +x
    collective: 0.62,     // 0..1 lever position
    heading: 1,          // +1 nose east, -1 nose west (pedal turn)
    rotor: 0,            // rotor phase for the blur disc
    fuel: 100, hull: 100,
    cable: HELI.cableMin,
    load: null,          // { angle, omega } pendulum state when hooked
    hooked: false,
    landed: true,
    vsi: 0, ias: 0, wind: 0,
  };
}

// One physics step. input: { cyclic -1..1, collective -1..1 (rate),
// reel -1..1 (+ pays cable out), pedal -1..1 }. Returns event strings.
export function stepHeli(h, input, dt, t) {
  const events = [];
  const g = 9.81;
  h.wind = windAt(h.x, t);

  // Collective lever moves at a human rate; lift follows with rotor lag.
  h.collective = clamp(h.collective + input.collective * 0.55 * dt, 0, 1);
  const targetTilt = input.cyclic * HELI.maxTilt * h.heading;
  h.tilt += (targetTilt - h.tilt) * Math.min(1, dt * 3.2);
  if (input.pedal !== 0 && Math.abs(h.vx) < 6) h.heading = input.pedal > 0 ? 1 : -1;

  // Ground effect: inside one rotor diameter of the surface the same
  // collective lifts about 12% more, fading out by 18 m.
  const surface = surfaceY(h.x);
  const agl = h.y - surface;
  const groundEffect = 1 + 0.12 * clamp(1 - agl / 18, 0, 1);
  // Translational lift: clean air over the disc past 12 m/s.
  const etl = 1 + 0.07 * clamp((Math.abs(h.vx) - 12) / 18, 0, 1);
  const lift = h.collective * HELI.maxLift * g * groundEffect * etl;
  const loadDrag = h.hooked ? (HELI.loadMass / HELI.mass) * g : 0;

  const ax = Math.sin(h.tilt) * lift
    - 0.012 * h.vx * Math.abs(h.vx)          // fuselage drag
    + (h.wind - h.vx) * 0.045;               // wind pushes the airframe
  const ay = Math.cos(h.tilt) * lift - g - loadDrag
    - 0.05 * h.vy * Math.abs(h.vy) * 0.12;   // vertical damping

  const prevVx = h.vx;
  h.vx += ax * dt;
  h.vy += ay * dt;
  h.x = clamp(h.x + h.vx * dt, WORLD.minX, WORLD.maxX);
  h.y += h.vy * dt;
  h.rotor += dt * (9 + h.collective * 14);
  const hadFuel = h.fuel > 0;
  h.fuel = Math.max(0, h.fuel - dt * (0.045 + h.collective * 0.105));
  if (h.fuel <= 0) {
    h.collective = Math.max(0, h.collective - dt * 0.2);
    if (hadFuel) events.push('fuel-out');
  }

  // Winch: reel in or out; the hook rides the pendulum when loaded,
  // otherwise it hangs near-vertical with a light swing of its own.
  h.cable = clamp(h.cable + input.reel * HELI.reelRate * dt, HELI.cableMin, HELI.cableMax);
  const pivotAx = (h.vx - prevVx) / Math.max(dt, 1e-4);
  if (!h.load) h.load = { angle: 0, omega: 0 };
  const L = Math.max(h.cable, 2);
  const reelVel = input.reel * HELI.reelRate;
  const windForce = (h.wind - h.vx) * (h.hooked ? 0.011 : 0.004);
  const alpha = -(g / L) * Math.sin(h.load.angle)
    - (pivotAx / L) * Math.cos(h.load.angle)
    - 2 * (reelVel / L) * h.load.omega          // Coriolis: reeling in spins swing up
    - 0.055 * h.load.omega                       // cable and stretcher damping
    + windForce / L;
  h.load.omega += alpha * dt;
  h.load.angle += h.load.omega * dt;

  // Surface contact: deck, pad, terrain or sea. Gentle and level is a
  // landing; fast, tilted or into water costs hull.
  const floor = surfaceY(h.x) + 3.2;             // skid height
  if (h.y <= floor) {
    const sink = -h.vy;
    const wasAirborne = !h.onGround;
    const onDeck = Math.abs(h.x - WORLD.ship.x) < WORLD.ship.deckHalf;
    const onPad = Math.abs(h.x - WORLD.pad.x) < 55;
    if (isSea(h.x) && !onDeck) {
      h.hull = clamp(h.hull - 34 * dt * 8, 0, 100);
      if (wasAirborne) events.push('ditching');
    } else if (wasAirborne && (sink > 4.6 || Math.abs(h.vx) > 9 || Math.abs(h.tilt) > 0.3)) {
      const damage = Math.max(0, sink - 3) * 7 + Math.max(0, Math.abs(h.vx) - 9) * 2;
      h.hull = clamp(h.hull - damage, 0, 100);
      events.push('hard-contact');
    } else if (wasAirborne) {
      events.push(onDeck ? 'deck-landing' : onPad ? 'pad-landing' : 'field-landing');
    }
    h.y = floor;
    h.vy = Math.max(0, h.vy);
    h.vx *= Math.max(0, 1 - dt * 2.4);
    h.onGround = true;
    h.landed = h.collective < 0.34;
  } else {
    h.onGround = false;
    h.landed = false;
  }

  h.vsi = h.vy;
  h.ias = Math.hypot(h.vx, h.vy) * 1.944;        // knots, for the gauge
  return events;
}

// The surface a skid or a stretcher meets: ship deck wins over sea.
export function surfaceY(x) {
  if (Math.abs(x - WORLD.ship.x) < WORLD.ship.deckHalf) return WORLD.ship.deckY;
  if (isSea(x)) return 0;
  return groundY(x);
}

// Where the hook (and a hooked stretcher) hangs right now.
export function hookPos(h) {
  const a = h.load ? h.load.angle : 0;
  return {
    x: h.x + Math.sin(a) * h.cable,
    y: h.y - 3 - Math.cos(a) * h.cable,
    angle: a,
    swayDeg: Math.abs(a) * 180 / Math.PI,
  };
}

export function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}

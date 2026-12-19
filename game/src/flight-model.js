// The flight model: throttle, pitch and bank trade speed for height the way
// a small courier plane does. Climbing bleeds speed, diving buys it back,
// banking turns and sinks, flaps trade speed for lift, and below stall speed
// the nose drops until the wing flies again. Thermals give free height to a
// pilot who circles in them, which is how a careful courier saves fuel.
import { WORLD, terrainHeightAt } from "./world.js";

export function newPlane() {
  return {
    x: 0, y: 430, z: -500,
    headingDeg: 0, pitchDeg: 2, rollDeg: 0,
    speed: 62, throttle: 0.62, flaps: false,
    fuel: 100, damage: 0, stalled: false, onGround: false,
    verticalSpeed: 0, turnRate: 0,
  };
}

export const STALL_SPEED = 34;
export const MAX_SPEED = 118;

export function thermalLiftAt(plane) {
  let lift = 0;
  for (const thermal of WORLD.thermals) {
    const d = Math.hypot(plane.x - thermal.x, plane.z - thermal.z);
    if (d < thermal.radius) lift += thermal.strength * (1 - d / thermal.radius);
  }
  return lift;
}

export function windVector() {
  const rad = (WORLD.wind.fromDeg + 180) * Math.PI / 180;
  const ms = WORLD.wind.knots * 0.514;
  return { x: Math.sin(rad) * ms, z: Math.cos(rad) * ms };
}

// One physics step. `controls` carries pitch/bank/throttle intent from the
// keyboard or mouse; the model answers at every speed, but a slow wing
// answers mushily and a stalled wing stops answering until speed returns.
export function stepFlight(plane, controls, dt) {
  const authority = plane.stalled ? 0.25 : Math.min(1, plane.speed / 55);
  plane.rollDeg += (controls.bank * 52 - plane.rollDeg) * Math.min(1, dt * 3.2) * authority;
  plane.pitchDeg += controls.pitch * 26 * dt * authority;
  plane.pitchDeg += (2 - plane.pitchDeg) * dt * 0.22;
  if (plane.stalled) plane.pitchDeg -= 16 * dt;
  plane.pitchDeg = Math.max(-38, Math.min(34, plane.pitchDeg));
  plane.throttle = Math.max(0, Math.min(1, plane.throttle + controls.throttle * dt * 0.55));

  const drag = 0.00042 * plane.speed * plane.speed + (plane.flaps ? 3.4 : 0)
    + Math.abs(plane.rollDeg) * 0.028;
  const thrust = plane.fuel > 0 ? plane.throttle * 21 : 0;
  const gravityTrade = -Math.sin(plane.pitchDeg * Math.PI / 180) * 19;
  plane.speed += (thrust - drag + gravityTrade) * dt;
  plane.speed = Math.max(12, Math.min(MAX_SPEED, plane.speed));
  plane.stalled = plane.speed < (plane.flaps ? STALL_SPEED - 7 : STALL_SPEED);

  plane.turnRate = Math.tan(plane.rollDeg * Math.PI / 180) * 9.81
    / Math.max(24, plane.speed) * 180 / Math.PI;
  plane.headingDeg = (plane.headingDeg + plane.turnRate * dt + 360) % 360;

  const lift = thermalLiftAt(plane);
  const sink = plane.stalled ? 13 : 2.1 + Math.abs(plane.rollDeg) * 0.045;
  plane.verticalSpeed = Math.sin(plane.pitchDeg * Math.PI / 180) * plane.speed
    + lift - sink + (plane.flaps ? 1.6 : 0);
  plane.y += plane.verticalSpeed * dt;

  const headingRad = plane.headingDeg * Math.PI / 180;
  const wind = windVector();
  plane.x += (Math.sin(headingRad) * plane.speed + wind.x * 0.35) * dt;
  plane.z += (Math.cos(headingRad) * plane.speed + wind.z * 0.35) * dt;

  if (plane.fuel > 0) plane.fuel = Math.max(0, plane.fuel - dt * (0.16 + plane.throttle * 0.85));
  const ground = terrainHeightAt(plane.x, plane.z);
  plane.onGround = plane.y <= ground + 2;
  if (plane.onGround) plane.y = ground + 2;
  return { lift, ground };
}

// A landing is judged the way a strip pilot judges it: on the runway, lined
// up with it, slow, and sinking gently. Anything else is a crash or a bounce.
export function judgeLanding(plane) {
  const runway = WORLD.runway;
  const onStrip = Math.abs(plane.x - runway.x) < runway.width / 2
    && plane.z > runway.z && plane.z < runway.z + runway.length;
  const aligned = Math.min(plane.headingDeg, 360 - plane.headingDeg) < 14;
  const gentle = plane.verticalSpeed > -6.5;
  const slow = plane.speed < 58;
  if (onStrip && aligned && gentle && slow) {
    const quality = Math.max(0, 100 - Math.abs(plane.verticalSpeed) * 9
      - Math.abs(plane.x - runway.x) * 0.7 - Math.max(0, plane.speed - 40));
    return { landed: true, quality: Math.round(quality) };
  }
  return { landed: false, onStrip, aligned, gentle, slow };
}

// Cargo leaves with the plane's velocity and drifts with the wind while it
// falls, so a good drop is aimed upwind of the pad, not at it.
export function stepCargo(crate, dt) {
  crate.vy -= 9.81 * dt;
  const wind = windVector();
  crate.vx += (wind.x - crate.vx) * dt * 0.55;
  crate.vz += (wind.z - crate.vz) * dt * 0.55;
  crate.x += crate.vx * dt;
  crate.y += crate.vy * dt;
  crate.z += crate.vz * dt;
  crate.spin += dt * 2.4;
  return crate.y <= terrainHeightAt(crate.x, crate.z) + 2;
}

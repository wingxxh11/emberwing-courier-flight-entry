// Screenshot scenes: four honest moments of the same fire sortie, set up
// through the game's own state so the cover and its companions are real
// renders — the first scoop gate over the river with smoke ahead, a water
// drop on the village fire line, banking in the smoke column, and the
// landing on runway 36 with both fires out.

export function applyShot(shot, plane, sortie, crates) {
  crates.length = 0;
  if (shot === "1") {
    Object.assign(plane, { x: -30, y: 175, z: 170, headingDeg: 2, pitchDeg: 3, rollDeg: -9, speed: 68, throttle: 0.72, fuel: 96, damage: 0, flaps: false });
    Object.assign(sortie, { phase: "rings", ringsThreaded: 0, cratesAboard: 2, cratesDelivered: 0, score: 0, elapsed: 18, message: "Skim the gold scoop gate — fill the 6,000 L tank", messageUntil: 999 });
  } else if (shot === "2") {
    Object.assign(plane, { x: -940, y: 520, z: 2820, headingDeg: 24, pitchDeg: -2, rollDeg: 16, speed: 57, throttle: 0.48, fuel: 71, damage: 0, flaps: false });
    Object.assign(sortie, { phase: "cargo", ringsThreaded: 3, thermalPeak: 918, cratesAboard: 1, cratesDelivered: 0, score: 2140, elapsed: 214, message: "Water away — the west wind carries it onto the flames", messageUntil: 999 });
    crates.push({ x: -720, y: 455, z: 3100, vx: 4, vy: -18, vz: 42, spin: 1.2 });
  } else if (shot === "3") {
    Object.assign(plane, { x: -130, y: 768, z: 2060, headingDeg: 11, pitchDeg: 5, rollDeg: 24, speed: 49, throttle: 0.18, fuel: 83, damage: 0, flaps: false, verticalSpeed: 6.4 });
    Object.assign(sortie, { phase: "thermal", ringsThreaded: 3, thermalPeak: 768, cratesAboard: 2, cratesDelivered: 0, score: 1640, elapsed: 146, message: "Riding the smoke column — height for free, fuel saved", messageUntil: 999 });
  } else if (shot === "4") {
    Object.assign(plane, { x: -430, y: 98, z: 4680, headingDeg: 23, pitchDeg: -3, rollDeg: -7, speed: 43, throttle: 0.3, fuel: 58, damage: 6, flaps: true, verticalSpeed: -3.1 });
    Object.assign(sortie, { phase: "landing", ringsThreaded: 3, thermalPeak: 918, cratesAboard: 0, cratesDelivered: 2, score: 3385, elapsed: 402, message: "Runway 36 ahead — flaps down, sink gentle, land her soft", messageUntil: 999 });
  }
  return shot;
}

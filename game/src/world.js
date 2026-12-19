// The Burning Pine Ridge: one recognisable valley the whole fire sortie
// flies over. A river bends through wheat fields and a pine forest, two
// fire lines burn toward the village and the windmill farm, smoke columns
// mark rising air, and one lit runway ends the day.
// Everything is placed by formula from a seed, so every pilot flies the same
// valley and the screenshots are honest renders of the same place.

export const WORLD = {
  name: "Burning Pine Ridge",
  runway: { x: 0, z: 5200, headingDeg: 0, length: 900, width: 62 },
  village: { x: -620, z: 3400 },
  cargoPads: [
    { x: -620, z: 3400, label: "Village fire line" },
    { x: 540, z: 4300, label: "Windmill fire line" },
  ],
  rings: [
    { x: 0, y: 165, z: 900, radius: 85, label: "First scoop gate" },
    { x: -380, y: 195, z: 1900, radius: 80, label: "River bend scoop" },
    { x: 360, y: 230, z: 2900, radius: 75, label: "Ridge scoop gate" },
  ],
  thermals: [
    { x: 240, z: 2400, radius: 260, strength: 11 },
    { x: -300, z: 3800, radius: 240, strength: 8 },
  ],
  wind: { fromDeg: 250, knots: 14 },
};

export function riverCentreX(z) {
  const bend = Math.sin(z * 0.00055) * 520 + Math.sin(z * 0.0017 + 1.3) * 130;
  // Past the village the river swings east, clear of the runway strip.
  const swing = Math.max(0, Math.min(1, (z - 4400) / 700));
  return bend * (1 - swing) + 720 * swing;
}

export function terrainHeightAt(x, z) {
  const canyon = Math.max(0, Math.abs(x) - 1050) * 0.42;
  const hills = Math.max(0, Math.sin(x * 0.0011 + 2.0) * Math.cos(z * 0.0007)) * 90;
  const far = z > 6400 ? (z - 6400) * 0.18 : 0;
  const runwayFlat = Math.abs(x - WORLD.runway.x) < 260 && z > 4600 && z < 6100;
  return runwayFlat ? 0 : Math.min(620, canyon + hills + far);
}

export function seededRandom(seed) {
  let state = seed >>> 0 || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

// Scenery is generated once from the seed: pines on the slopes, houses and a
// windmill in the village, balloons drifting over the fields, birds that mark
// the thermals so a pilot can read rising air from the cockpit.
export function buildScenery(seed = 7) {
  const rand = seededRandom(seed);
  const trees = [];
  for (let i = 0; i < 420; i++) {
    const z = rand() * 6800 - 300;
    const side = rand() < 0.5 ? -1 : 1;
    const x = side * (330 + rand() * 1250) + (rand() - 0.5) * 160;
    if (Math.abs(x - riverCentreX(z)) < 90) continue;
    trees.push({ x, z, scale: 0.7 + rand() * 0.9, hue: rand() });
  }
  const houses = [];
  for (let i = 0; i < 26; i++) {
    houses.push({
      x: WORLD.village.x + (rand() - 0.5) * 460,
      z: WORLD.village.z + (rand() - 0.5) * 420,
      w: 26 + rand() * 22,
      roof: ["#b3543f", "#8c4a56", "#c97b4a", "#7a5c8f"][i % 4],
      lit: rand() < 0.7,
    });
  }
  const balloons = [
    { x: -900, y: 780, z: 2600, colour: "#e4572e" },
    { x: 980, y: 860, z: 4200, colour: "#2e86ab" },
    { x: 700, y: 720, z: 1300, colour: "#f2b134" },
  ];
  const clouds = [];
  for (let i = 0; i < 46; i++) {
    clouds.push({
      x: (rand() - 0.5) * 5200,
      y: 1180 + rand() * 620,
      z: rand() * 7200 - 400,
      scale: 0.55 + rand() * 1.05,
    });
  }
  return { trees, houses, balloons, clouds };
}

export function distanceToRunway(plane) {
  const dx = plane.x - WORLD.runway.x;
  const dz = plane.z - (WORLD.runway.z + WORLD.runway.length / 2);
  return Math.hypot(dx, dz);
}

export function compassName(headingDeg) {
  const names = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  return names[Math.round(((headingDeg % 360) + 360) % 360 / 45) % 8];
}

// Winchline Rescue world: a seeded coastal strip the helicopter works over.
// West to east: a pine headland with a cliff ledge, a river gorge, open
// downs, then the sea where the rescue ship rides at anchor with a lit deck.
// Everything is a pure function of x (plus the mission clock), so a shot
// preset renders byte-identical frames on every run.

export const WORLD = {
  minX: -260,
  maxX: 2620,
  seaX: 1760,          // shoreline: terrain falls to sea level here
  cliffLedge: { x: 470, y: 196 },
  gorgeRock: { x: 1080, y: 64 },
  ship: { x: 2160, deckY: 34, deckHalf: 95 },
  pad: { x: 150, y: 238 }, // shore helipad the sortie starts from
};

// Deterministic hash noise: same ridge, pines and whitecaps every load.
export function hash(n) {
  let h = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return h - Math.floor(h);
}

function smooth(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

// Ground height in metres. Hand-shaped: pad plateau, cliff face dropping to
// the ledge, gorge cut, rolling downs, beach, sea floor.
export function groundY(x) {
  let y = 238;                                            // pad plateau
  y -= 42 * smooth(300, 440, x);                          // shoulder to cliff top
  y -= 128 * smooth(520, 640, x);                         // cliff face to shore scrub
  y += 26 * Math.sin(x * 0.004 + 1.2) * smooth(640, 900, x);
  y -= 74 * Math.exp(-((x - 1080) ** 2) / (2 * 95 ** 2)); // river gorge
  y += 54 * smooth(1260, 1500, x);                        // downs rising east
  y -= 96 * smooth(1560, WORLD.seaX, x);                  // fall to the beach
  y -= 30 * smooth(WORLD.seaX, WORLD.seaX + 160, x);      // under the sea
  return y;
}

export function isSea(x) {
  return x > WORLD.seaX + 30;
}

// Four light states, one per mission leg. One accent colour throughout:
// rescue orange. Everything else stays in the blue-grey family so the
// helicopter and the stretcher read first at thumbnail size.
export const PALETTES = {
  dawn:  { skyTop: '#2c4a73', skyMid: '#7fa3c4', skyLow: '#f2c48d', sun: '#ffd9a0',
           far: '#4a6484', mid: '#33506e', near: '#1d3448', sea: '#2e5f7a',
           foam: '#cfe6ef', cloud: 'rgba(240,246,252,0.85)', board: '#101d2c' },
  noon:  { skyTop: '#3a7bd5', skyMid: '#8fc3ec', skyLow: '#e8f4fb', sun: '#fff3c4',
           far: '#6d93b4', mid: '#44698a', near: '#27455e', sea: '#2f7ea6',
           foam: '#eaf7fc', cloud: 'rgba(255,255,255,0.92)', board: '#0e1c2c' },
  gold:  { skyTop: '#3d4a7a', skyMid: '#c97e5a', skyLow: '#ffc98a', sun: '#ffdf9e',
           far: '#5d5a7d', mid: '#3f4468', near: '#232c48', sea: '#3a5f7d',
           foam: '#f6ddba', cloud: 'rgba(252,226,196,0.85)', board: '#141c30' },
  dusk:  { skyTop: '#141f38', skyMid: '#33456b', skyLow: '#7d6a8a', sun: '#e8b4a0',
           far: '#2c3c5c', mid: '#1e2c46', near: '#121e30', sea: '#1d3d57',
           foam: '#9fc2d4', cloud: 'rgba(150,168,198,0.55)', board: '#0b1524' },
};

export const ACCENT = '#ff7a1a';
export const ACCENT_DARK = '#c65300';

// Pine silhouettes anchored to the terrain: [x, height, lean] triplets.
export function pines(x0, x1) {
  const out = [];
  for (let x = Math.floor(x0 / 17) * 17; x < x1; x += 17) {
    const r = hash(x * 0.37);
    if (r < 0.16 || isSea(x)) continue;
    const y = groundY(x);
    if (y < 26) continue;                       // no pines on the beach
    if (Math.abs(x - WORLD.pad.x) < 90) continue;
    out.push([x + r * 14, 15 + hash(x * 1.7) * 17, (hash(x * 2.9) - 0.5) * 0.16]);
  }
  return out;
}

// Whitecap sparkle positions on the sea surface for a given clock tick.
export function whitecaps(x0, x1, t) {
  const out = [];
  for (let x = Math.floor(x0 / 34) * 34; x < x1; x += 34) {
    if (!isSea(x)) continue;
    const r = hash(x * 0.91 + Math.floor(t * 1.6));
    if (r < 0.45) continue;
    out.push([x + r * 22, 3 + hash(x * 3.1) * 7, 8 + r * 16]);
  }
  return out;
}

// Cloud banks: slow parallax ellipses, seeded by index.
export function clouds(camX, t) {
  const out = [];
  for (let i = 0; i < 14; i++) {
    const base = i * 340 + hash(i * 7.3) * 180;
    const x = ((base - camX * 0.32 + t * 2.2) % 2100 + 2100) % 2100 - 160;
    out.push([x, 30 + hash(i * 3.7) * 110, 56 + hash(i * 5.1) * 78]);
  }
  return out;
}

// Wind over the strip: a steady west flow plus gust cells that travel east.
// The gorge funnels it; the ship's deck feels the full sea breeze.
export function windAt(x, t) {
  const gust = 3.4 * Math.sin(t * 0.55 + x * 0.004) + 2.1 * Math.sin(t * 1.31 - x * 0.009);
  const funnel = 1 + 0.9 * Math.exp(-((x - 1080) ** 2) / (2 * 130 ** 2));
  return (4.5 + gust) * funnel;
}

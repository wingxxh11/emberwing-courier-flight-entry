// Painting the ridge: a smoke-hazed sky over layered ridges, then the
// ground in perspective strips — wheat fields, the bending river, pine
// slopes, canyon walls, the village, fire lines, scoop gates, smoke
// columns and the lit runway.
// One warm palette holds sky and terrain in a single style.
import { WORLD, riverCentreX, terrainHeightAt } from "./world.js";
import { project, horizonY } from "./camera.js";

export const PALETTE = {
  skyTop: "#2b5ea7", skyMid: "#7fb2dd", skyLow: "#f6a45c",
  sun: "#fff3c4", ridgeFar: "#6d7fa8", ridgeNear: "#4a5d7e",
  fieldA: "#cfa14e", fieldB: "#9db356", meadow: "#74a557",
  forest: "#2f6b3c", rock: "#9a6a4f", rockDark: "#7c5138",
  river: "#3d9db8", riverLight: "#8fd8e8",
};

export function paintSky(ctx, camera, plane, time) {
  const horizon = horizonY(camera, plane);
  const sky = ctx.createLinearGradient(0, 0, 0, Math.max(80, horizon + 160));
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(0.55, PALETTE.skyMid);
  sky.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, camera.width, camera.height);
  // Sun low over the canyon mouth, ahead-left at dawn.
  const sun = project(camera, plane, plane.x - 2600, 1150, plane.z + 9000);
  if (sun) {
    const glow = ctx.createRadialGradient(sun.x, sun.y, 4, sun.x, sun.y, 240);
    glow.addColorStop(0, "rgba(255,243,196,0.95)");
    glow.addColorStop(0.25, "rgba(255,214,140,0.55)");
    glow.addColorStop(1, "rgba(255,214,140,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(sun.x - 240, sun.y - 240, 480, 480);
    ctx.fillStyle = PALETTE.sun;
    ctx.beginPath(); ctx.arc(sun.x, sun.y, 34, 0, Math.PI * 2); ctx.fill();
  }
  paintRidge(ctx, camera, plane, horizon, 0.16, PALETTE.ridgeFar, 3.1);
  paintRidge(ctx, camera, plane, horizon, 0.21, PALETTE.ridgeNear, 7.7);
}

function paintRidge(ctx, camera, plane, horizon, lift, colour, seed) {
  const shift = (plane.headingDeg * 6 + plane.x * 0.02) % 400;
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(-40, horizon + 30);
  for (let x = -40; x <= camera.width + 40; x += 46) {
    const n = Math.sin((x + shift) * 0.011 + seed) * 0.5
      + Math.sin((x + shift) * 0.004 + seed * 2) * 0.8;
    const y = horizon - 26 - lift * 260 * (0.65 + n * 0.35);
    ctx.lineTo(x, y);
    // Snow catches the highest teeth of the far ridge.
    if (lift < 0.2 && n > 0.72) {
      ctx.save();
      ctx.fillStyle = "rgba(245,249,255,0.9)";
      ctx.beginPath();
      ctx.moveTo(x - 18, y + 22); ctx.lineTo(x, y); ctx.lineTo(x + 18, y + 22);
      ctx.lineTo(x + 6, y + 15); ctx.lineTo(x, y + 21); ctx.lineTo(x - 7, y + 14);
      ctx.closePath(); ctx.fill();
      ctx.restore();
      ctx.fillStyle = colour;
    }
  }
  ctx.lineTo(camera.width + 40, horizon + 30);
  ctx.closePath();
  ctx.fill();
}

function quad(ctx, points, colour) {
  if (points.some((p) => !p)) return;
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
  ctx.closePath();
  ctx.fill();
}

// Ground in depth strips from far to near. Each strip is split across the
// valley so fields, river and canyon walls keep their places as the plane
// banks and turns over them.
export function paintGround(ctx, camera, plane) {
  const heading = plane.headingDeg * Math.PI / 180;
  const fwd = { x: Math.sin(heading), z: Math.cos(heading) };
  const right = { x: Math.cos(heading), z: -Math.sin(heading) };
  const depths = [];
  for (let d = 5200; d > 60; d *= 0.86) depths.push(d);
  depths.push(40);
  for (let i = 0; i < depths.length - 1; i++) {
    const dFar = depths[i];
    const dNear = depths[i + 1];
    const span = Math.max(900, dFar * 1.15);
    const steps = 26;
    for (let s = 0; s < steps; s++) {
      const r0 = -span + (2 * span * s) / steps;
      const r1 = -span + (2 * span * (s + 1)) / steps;
      const corners = [[r0, dFar], [r1, dFar], [r1, dNear], [r0, dNear]].map(([r, d]) => {
        const wx = plane.x + fwd.x * d + right.x * r;
        const wz = plane.z + fwd.z * d + right.z * r;
        return { wx, wz, p: project(camera, plane, wx, terrainHeightAt(wx, wz), wz) };
      });
      const mid = corners[0];
      ctx.fillStyle = groundColour(mid.wx, mid.wz);
      if (corners.every((c) => c.p)) {
        ctx.beginPath();
        ctx.moveTo(corners[0].p.x, corners[0].p.y);
        for (let k = 1; k < 4; k++) ctx.lineTo(corners[k].p.x, corners[k].p.y);
        ctx.closePath();
        ctx.fill();
      }
    }
  }
  paintRiver(ctx, camera, plane);
  paintRunway(ctx, camera, plane);
  for (const pad of WORLD.cargoPads) paintCargoPad(ctx, camera, plane, pad);
}

function groundColour(x, z) {
  const ax = Math.abs(x);
  if (ax > 1500) return PALETTE.rockDark;
  if (ax > 1080) return (Math.floor(z / 240) % 2 === 0) ? PALETTE.rock : PALETTE.rockDark;
  if (ax > 760) return PALETTE.forest;
  const patch = Math.floor((x + 2000) / 640) + Math.floor(z / 780) * 3;
  if (patch % 5 === 0) return PALETTE.fieldA;
  if (patch % 5 === 1) return PALETTE.fieldB;
  if (patch % 5 === 2) return PALETTE.meadow;
  return patch % 2 ? "#7fae56" : "#679a49";
}

function paintRiver(ctx, camera, plane) {
  for (let z = Math.floor((plane.z - 400) / 160) * 160; z < plane.z + 5600; z += 160) {
    const c0 = riverCentreX(z);
    const c1 = riverCentreX(z + 160);
    quad(ctx, [
      project(camera, plane, c0 - 55, 2, z),
      project(camera, plane, c0 + 55, 2, z),
      project(camera, plane, c1 + 55, 2, z + 160),
      project(camera, plane, c1 - 55, 2, z + 160),
    ], PALETTE.river);
    quad(ctx, [
      project(camera, plane, c0 - 18, 3, z),
      project(camera, plane, c0 + 6, 3, z),
      project(camera, plane, c1 + 6, 3, z + 160),
      project(camera, plane, c1 - 18, 3, z + 160),
    ], PALETTE.riverLight);
  }
}

export function paintRunway(ctx, camera, plane) {
  const r = WORLD.runway;
  const near = project(camera, plane, r.x - r.width / 2, 2, r.z);
  const nearR = project(camera, plane, r.x + r.width / 2, 2, r.z);
  const farR = project(camera, plane, r.x + r.width / 2, 2, r.z + r.length);
  const far = project(camera, plane, r.x - r.width / 2, 2, r.z + r.length);
  // Concrete apron under the strip so the airfield reads from altitude.
  quad(ctx, [
    project(camera, plane, r.x - r.width * 1.15, 1, r.z - 60),
    project(camera, plane, r.x + r.width * 1.15, 1, r.z - 60),
    project(camera, plane, r.x + r.width * 1.15, 1, r.z + r.length + 60),
    project(camera, plane, r.x - r.width * 1.15, 1, r.z + r.length + 60),
  ], "#9aa0a3");
  quad(ctx, [near, nearR, farR, far], "#2f343b");
  // Threshold stripes, centreline dashes and edge lights: a runway that
  // reads as a runway from a mile out, lit for the dawn landing.
  for (let i = 0; i < 6; i++) {
    const x = r.x - r.width / 2 + 5 + i * 7.4;
    quad(ctx, [
      project(camera, plane, x, 3, r.z + 14),
      project(camera, plane, x + 3.6, 3, r.z + 14),
      project(camera, plane, x + 3.6, 3, r.z + 66),
      project(camera, plane, x, 3, r.z + 66),
    ], "#f4f6f8");
  }
  for (let z = r.z + 110; z < r.z + r.length - 60; z += 95) {
    quad(ctx, [
      project(camera, plane, r.x - 1.4, 3, z),
      project(camera, plane, r.x + 1.4, 3, z),
      project(camera, plane, r.x + 1.4, 3, z + 44),
      project(camera, plane, r.x - 1.4, 3, z + 44),
    ], "#f4f6f8");
  }
  for (let z = r.z; z <= r.z + r.length; z += 90) {
    for (const side of [-1, 1]) {
      const p = project(camera, plane, r.x + side * (r.width / 2 + 4), 4, z);
      if (p) {
        ctx.fillStyle = "#ffd166";
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(1.4, p.scale * 2.2), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  // Approach strobes lead the eye down the centreline to the threshold,
  // and white edge lines keep the strip readable against the fields.
  for (const side of [-1, 1]) {
    const edgeNear = project(camera, plane, r.x + side * r.width / 2, 3, r.z);
    const edgeFar = project(camera, plane, r.x + side * r.width / 2, 3, r.z + r.length);
    if (edgeNear && edgeFar) {
      ctx.strokeStyle = "rgba(244,246,248,0.9)";
      ctx.lineWidth = Math.max(1.4, edgeNear.scale * 1.6);
      ctx.beginPath(); ctx.moveTo(edgeNear.x, edgeNear.y); ctx.lineTo(edgeFar.x, edgeFar.y); ctx.stroke();
    }
  }
  for (let i = 1; i <= 5; i++) {
    const p = project(camera, plane, r.x, 5, r.z - i * 85);
    if (p) {
      ctx.fillStyle = i % 2 ? "#ffffff" : "#ffd166";
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(1.6, p.scale * 3), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const numbers = project(camera, plane, r.x, 3, r.z + 150);
  if (numbers && numbers.scale > 0.25) {
    ctx.fillStyle = "#f4f6f8";
    ctx.font = `700 ${Math.round(26 * numbers.scale)}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText("36", numbers.x, numbers.y);
  }
}

// A fire line: a charred scar with a row of flame tongues and ember glow
// where the water must land. Flames lean with the west wind so the drift
// of a drop is readable before the pilot commits.
function paintCargoPad(ctx, camera, plane, pad) {
  for (const [radius, colour] of [[170, "rgba(74,52,38,0.75)"], [128, "rgba(112,62,34,0.75)"]]) {
    const points = [];
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 14) {
      points.push(project(camera, plane, pad.x + Math.cos(a) * radius, 3, pad.z + Math.sin(a) * radius));
    }
    if (points.every(Boolean)) {
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (const q of points) ctx.lineTo(q.x, q.y);
      ctx.closePath();
      ctx.fill();
    }
  }
  for (let i = -6; i <= 6; i++) {
    const fx = pad.x + i * 24, fz = pad.z + Math.sin(i * 1.7) * 34;
    const base = project(camera, plane, fx, 4, fz);
    if (!base || base.scale < 0.05) continue;
    const h = (140 + ((i * 37) % 60)) * base.scale;
    const w = Math.max(2.5, 19 * base.scale);
    for (const [scale, colour] of [[1, "#e4572e"], [0.66, "#f2a03d"], [0.38, "#ffd166"]]) {
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.moveTo(base.x - w * scale, base.y);
      ctx.quadraticCurveTo(base.x - w * 0.4 * scale, base.y - h * 0.62 * scale,
        base.x + w * 0.55 * scale, base.y - h * scale);
      ctx.quadraticCurveTo(base.x + w * 0.75 * scale, base.y - h * 0.45 * scale,
        base.x + w * scale, base.y);
      ctx.closePath();
      ctx.fill();
    }
    // Smoke puff above each flame tongue, drifting east on the west wind.
    ctx.fillStyle = "rgba(70,66,72,0.5)";
    ctx.beginPath();
    ctx.ellipse(base.x + w * 1.6, base.y - h - 12 * base.scale,
      w * 1.5, w * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

// A sky-ring is a glowing hoop on two striped pylons. The next ring pulses
// gold; rings already threaded go quiet green so progress reads at a glance.
export function paintRing(ctx, camera, plane, ring, state, time) {
  const centre = project(camera, plane, ring.x, ring.y, ring.z);
  if (!centre) return;
  const radius = ring.radius * centre.scale;
  if (radius < 3) return;
  for (const side of [-1, 1]) {
    const foot = project(camera, plane, ring.x + side * ring.radius, terrainHeightAt(ring.x, ring.z), ring.z);
    const top = project(camera, plane, ring.x + side * ring.radius, ring.y, ring.z);
    if (foot && top) {
      ctx.strokeStyle = side < 0 ? "#e4572e" : "#f6f1e7";
      ctx.globalAlpha = state === "next" ? 0.75 : 0.35;
      ctx.lineWidth = Math.max(1.2, centre.scale * 3.2);
      ctx.beginPath(); ctx.moveTo(foot.x, foot.y); ctx.lineTo(top.x, top.y); ctx.stroke();
    }
  }
  const pulse = state === "next" ? 0.75 + Math.sin(time * 4) * 0.25 : 1;
  ctx.save();
  ctx.globalAlpha = state === "done" ? 0.4 : state === "waiting" ? 0.32 : 0.95;
  ctx.strokeStyle = state === "done" ? "#7bc47f" : "#ffb703";
  ctx.lineWidth = Math.max(2.5, centre.scale * 9 * pulse);
  ctx.shadowColor = state === "done" ? "#7bc47f" : "#ffb703";
  ctx.shadowBlur = state === "next" ? 26 : 8;
  ctx.beginPath();
  ctx.arc(centre.x, centre.y, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,246,220,0.9)";
  ctx.lineWidth = Math.max(1.2, centre.scale * 3);
  ctx.beginPath();
  ctx.arc(centre.x, centre.y, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  ctx.globalAlpha = 1;
}

// The smoke column made visible: grey spiral rings climb the updraft
// over the fire and swallows circle in it, the way a scooper pilot reads
// rising air and fire behaviour from afar.
export function paintThermal(ctx, camera, plane, thermal, time) {
  // A rising smoke plume: stacked grey puffs leaning east on the wind,
  // with an ember glow at its base, so the column reads from any still.
  for (let i = 0; i < 9; i++) {
    const rise = i * 105 + ((time * 26) % 105);
    const centre = project(camera, plane, thermal.x + rise * 0.16, 90 + rise, thermal.z);
    if (!centre) continue;
    const r = (46 + rise * 0.16) * centre.scale;
    if (r < 3) continue;
    ctx.save();
    ctx.globalAlpha = 0.42 * (1 - rise / 1150);
    ctx.fillStyle = i < 2 ? "#6b5a52" : "#57525c";
    ctx.beginPath();
    ctx.ellipse(centre.x, centre.y, r, r * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (let i = 0; i < 5; i++) {
    const rise = ((time * 42 + i * 150) % 750);
    const centre = project(camera, plane, thermal.x, 120 + rise, thermal.z);
    if (!centre) continue;
    const radius = thermal.radius * (0.45 + rise / 1400) * centre.scale;
    if (radius < 4) continue;
    ctx.save();
    ctx.globalAlpha = 0.34 * (1 - rise / 820);
    ctx.strokeStyle = "rgba(96,90,96,0.55)";
    ctx.lineWidth = Math.max(2, centre.scale * 11);
    ctx.beginPath();
    ctx.ellipse(centre.x, centre.y, radius, radius * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  for (let b = 0; b < 6; b++) {
    const angle = time * 0.55 + b * 1.05;
    const bx = thermal.x + Math.cos(angle) * thermal.radius * 0.55;
    const bz = thermal.z + Math.sin(angle) * thermal.radius * 0.55;
    const by = 520 + Math.sin(time * 0.8 + b) * 60 + b * 22;
    const p = project(camera, plane, bx, by, bz);
    if (!p || p.scale < 0.06) continue;
    const wing = Math.max(3, p.scale * 26);
    const flap = Math.sin(time * 9 + b * 2) * wing * 0.45;
    ctx.strokeStyle = "#26323f";
    ctx.lineWidth = Math.max(1.2, p.scale * 4);
    ctx.beginPath();
    ctx.moveTo(p.x - wing, p.y - flap);
    ctx.quadraticCurveTo(p.x, p.y + wing * 0.25, p.x + wing, p.y - flap);
    ctx.stroke();
  }
}

export function paintScenery(ctx, camera, plane, scenery, time) {
  const items = [];
  for (const tree of scenery.trees) items.push({ kind: "tree", ...tree });
  for (const house of scenery.houses) items.push({ kind: "house", ...house });
  for (const balloon of scenery.balloons) items.push({ kind: "balloon", ...balloon });
  for (const cloud of scenery.clouds) items.push({ kind: "cloud", ...cloud });
  const drawn = items
    .map((item) => ({ item, p: project(camera, plane, item.x, item.y ?? terrainHeightAt(item.x, item.z), item.z) }))
    .filter((entry) => entry.p && entry.p.depth < 6200)
    .sort((a, b) => b.p.depth - a.p.depth);
  for (const { item, p } of drawn) {
    if (item.kind === "tree") paintPine(ctx, p, item);
    else if (item.kind === "house") paintHouse(ctx, p, item);
    else if (item.kind === "balloon") paintBalloon(ctx, p, item, time);
    else paintCloud(ctx, p, item);
  }
}

function paintPine(ctx, p, tree) {
  const h = 34 * tree.scale * p.scale;
  if (h < 2.5) return;
  ctx.fillStyle = "#5d4030";
  ctx.fillRect(p.x - h * 0.04, p.y - h * 0.22, h * 0.08, h * 0.22);
  ctx.fillStyle = tree.hue < 0.5 ? "#245c33" : "#2f7040";
  for (let tier = 0; tier < 3; tier++) {
    const w = h * (0.46 - tier * 0.11);
    const base = p.y - h * (0.18 + tier * 0.26);
    ctx.beginPath();
    ctx.moveTo(p.x - w / 2, base);
    ctx.lineTo(p.x, base - h * 0.42);
    ctx.lineTo(p.x + w / 2, base);
    ctx.closePath();
    ctx.fill();
  }
}

function paintHouse(ctx, p, house) {
  const w = house.w * p.scale;
  if (w < 3) return;
  const h = w * 0.62;
  ctx.fillStyle = "#f1e4cf";
  ctx.fillRect(p.x - w / 2, p.y - h, w, h);
  ctx.fillStyle = house.roof;
  ctx.beginPath();
  ctx.moveTo(p.x - w * 0.62, p.y - h);
  ctx.lineTo(p.x, p.y - h - w * 0.42);
  ctx.lineTo(p.x + w * 0.62, p.y - h);
  ctx.closePath();
  ctx.fill();
  if (house.lit && w > 9) {
    ctx.fillStyle = "#ffd166";
    ctx.fillRect(p.x - w * 0.28, p.y - h * 0.66, w * 0.18, h * 0.3);
    ctx.fillRect(p.x + w * 0.12, p.y - h * 0.66, w * 0.18, h * 0.3);
  }
}

function paintBalloon(ctx, p, balloon, time) {
  const r = 42 * p.scale;
  if (r < 4) return;
  const bob = Math.sin(time * 0.5 + balloon.x) * r * 0.08;
  ctx.fillStyle = balloon.colour;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + bob, r * 0.82, r, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(246,241,231,0.85)";
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + bob, r * 0.3, r, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#4a3826";
  ctx.lineWidth = Math.max(1, r * 0.05);
  ctx.beginPath();
  ctx.moveTo(p.x - r * 0.4, p.y + bob + r * 0.8);
  ctx.lineTo(p.x - r * 0.22, p.y + bob + r * 1.5);
  ctx.moveTo(p.x + r * 0.4, p.y + bob + r * 0.8);
  ctx.lineTo(p.x + r * 0.22, p.y + bob + r * 1.5);
  ctx.stroke();
  ctx.fillStyle = "#7c5138";
  ctx.fillRect(p.x - r * 0.26, p.y + bob + r * 1.5, r * 0.52, r * 0.4);
}

function paintCloud(ctx, p, cloud) {
  const w = 150 * cloud.scale * p.scale;
  if (w < 14) return;
  ctx.save();
  ctx.globalAlpha = 0.66;
  ctx.fillStyle = "#ffffff";
  for (const [ox, oy, r] of [[-0.34, 0.06, 0.3], [0, -0.1, 0.42], [0.36, 0.05, 0.32], [0.1, 0.12, 0.36]]) {
    ctx.beginPath();
    ctx.ellipse(p.x + ox * w, p.y + oy * w, r * w, r * w * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "rgba(246,193,119,0.5)";
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + w * 0.16, w * 0.5, w * 0.13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

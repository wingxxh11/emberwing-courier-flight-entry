// Emberwing Courier: one dawn sortie over the Lumen Canyon. Thread three
// sky-rings, climb in a thermal to save fuel, drop cargo on two village
// pads against the west wind, and land on runway 36 before the tank or
// the airframe gives out. Keyboard and mouse, chase or cockpit camera.
import { WORLD, buildScenery, terrainHeightAt } from "./world.js";
import { newPlane, stepFlight, stepCargo, judgeLanding } from "./flight-model.js";
import {
  newSortie, currentObjective, checkRingCrossing, checkThermalClimb,
  scoreCargoDrop, finishSortie,
} from "./missions.js";
import { makeCamera, project } from "./camera.js";
import { paintSky, paintGround, paintRing, paintThermal, paintScenery } from "./terrain.js";
import { paintAircraft, paintCockpitFrame } from "./aircraft-art.js";
import { paintHud, roundRect } from "./hud-instruments.js";
import { makeInput } from "./input.js";
import { makeAudio } from "./audio.js";
import { applyShot } from "./shots.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const status = document.getElementById("status");
const scenery = buildScenery(7);
const audio = makeAudio();

let plane = newPlane();
let sortie = newSortie();
let crates = [];
let mode = "menu"; // menu | flying | paused | ended
let cameraView = "chase";
let time = 0;
let lastStamp = performance.now();
let stallHornAt = 0;

const params = new URLSearchParams(location.search);
const shot = params.get("shot");
if (shot) {
  applyShot(shot, plane, sortie, crates);
  mode = "flying";
  time = 2.35;
}

function resize() {
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(window.innerWidth * ratio);
  canvas.height = Math.round(window.innerHeight * ratio);
}
window.addEventListener("resize", resize);
resize();

function restartSortie() {
  plane = newPlane();
  sortie = newSortie();
  crates = [];
  mode = "flying";
  audio.start();
  status.textContent = "Sortie restarted. Thread the three sky-rings.";
}

const readControls = makeInput(canvas, {
  dropCargo() {
    if (mode !== "flying" || sortie.cratesAboard <= 0) return;
    if (sortie.phase !== "cargo") {
      sortie.message = "Hold the crates until the cargo pads";
      sortie.messageUntil = sortie.elapsed + 4;
      return;
    }
    sortie.cratesAboard--;
    const heading = plane.headingDeg * Math.PI / 180;
    crates.push({
      x: plane.x, y: plane.y - 6, z: plane.z,
      vx: Math.sin(heading) * plane.speed * 0.92,
      vy: plane.verticalSpeed - 2,
      vz: Math.cos(heading) * plane.speed * 0.92,
      spin: 0,
    });
    sortie.message = "Crate away — watch the wind drift";
    sortie.messageUntil = sortie.elapsed + 4;
  },
  toggleFlaps() {
    plane.flaps = !plane.flaps;
    sortie.message = plane.flaps ? "Flaps down — slower, more lift" : "Flaps up — clean wing";
    sortie.messageUntil = sortie.elapsed + 3;
  },
  toggleCamera() { cameraView = cameraView === "chase" ? "cockpit" : "chase"; },
  togglePause() {
    if (mode === "flying") mode = "paused";
    else if (mode === "paused") mode = "flying";
  },
  toggleMute() { audio.toggleMute(); },
  restart() { if (mode !== "menu") restartSortie(); },
  confirm() {
    audio.start();
    if (mode === "menu" || mode === "ended") restartSortie();
  },
});

function update(dt) {
  if (mode !== "flying" || shot) return;
  time += dt;
  sortie.elapsed += dt;
  const before = { x: plane.x, y: plane.y, z: plane.z };
  const ringScoreBefore = sortie.score;
  const { lift } = stepFlight(plane, readControls(), dt);
  checkRingCrossing(sortie, before, plane);
  if (sortie.score > ringScoreBefore) audio.ringChime();
  checkThermalClimb(sortie, plane, lift);
  if (plane.stalled && time - stallHornAt > 1.1) {
    stallHornAt = time;
    audio.stallHorn();
  }
  for (let i = crates.length - 1; i >= 0; i--) {
    if (stepCargo(crates[i], dt)) {
      audio.cargoThud();
      scoreCargoDrop(sortie, crates[i]);
      crates.splice(i, 1);
    }
  }
  audio.update(plane);
  if (plane.onGround) settleGroundContact();
  if (plane.damage >= 100) endSortie(true);
}

function settleGroundContact() {
  const landing = judgeLanding(plane);
  if (sortie.phase === "landing" && landing.landed) {
    finishSortie(sortie, plane, false);
    mode = "ended";
    audio.fanfare();
    status.textContent = `Landed. ${sortie.grade}, score ${sortie.score}.`;
    return;
  }
  if (plane.verticalSpeed < -9 || plane.speed > 78) {
    endSortie(true);
    return;
  }
  // A rough touch elsewhere: bounce, bend something, and fly on if she can.
  plane.damage = Math.min(100, plane.damage + 26);
  plane.y = terrainHeightAt(plane.x, plane.z) + 26;
  plane.pitchDeg = 9;
  plane.speed = Math.max(42, plane.speed * 0.82);
  sortie.message = "Rough touch! Airframe bent — climb away gently";
  sortie.messageUntil = sortie.elapsed + 5;
}

function endSortie(crashed) {
  finishSortie(sortie, plane, crashed);
  mode = "ended";
  if (crashed) audio.crash();
  status.textContent = `Sortie over. Score ${sortie.score}. Press Enter to fly again.`;
}

// A windsock by the strip and flags on the village green show the west
// wind the cargo drift obeys, so the drift is readable before a drop.
function paintWindSock(camera) {
  const spots = [
    { x: 90, z: 5150 },
    { x: WORLD.village.x + 150, z: WORLD.village.z - 120 },
  ];
  for (const spot of spots) {
    const base = project(camera, plane, spot.x, terrainHeightAt(spot.x, spot.z), spot.z);
    const top = project(camera, plane, spot.x, terrainHeightAt(spot.x, spot.z) + 34, spot.z);
    if (!base || !top || top.scale < 0.08) continue;
    ctx.strokeStyle = "#f6f1e7";
    ctx.lineWidth = Math.max(1.4, top.scale * 2.4);
    ctx.beginPath(); ctx.moveTo(base.x, base.y); ctx.lineTo(top.x, top.y); ctx.stroke();
    const flutter = Math.sin(time * 6 + spot.z) * top.scale * 4;
    ctx.fillStyle = "#e4572e";
    ctx.beginPath();
    ctx.moveTo(top.x, top.y);
    ctx.lineTo(top.x + top.scale * 34, top.y + top.scale * 5 + flutter);
    ctx.lineTo(top.x, top.y + top.scale * 11);
    ctx.closePath();
    ctx.fill();
  }
}

function paintFallingCrates(camera) {
  for (const crate of crates) {
    const p = project(camera, plane, crate.x, crate.y, crate.z);
    if (!p) continue;
    const s = Math.max(5, 15 * p.scale);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(crate.spin);
    ctx.fillStyle = "#a9743f";
    ctx.fillRect(-s / 2, -s / 2, s, s);
    ctx.strokeStyle = "#6e4a26";
    ctx.lineWidth = Math.max(1, s * 0.09);
    ctx.strokeRect(-s / 2, -s / 2, s, s);
    ctx.beginPath();
    ctx.moveTo(-s / 2, -s / 2); ctx.lineTo(s / 2, s / 2);
    ctx.moveTo(s / 2, -s / 2); ctx.lineTo(-s / 2, s / 2);
    ctx.stroke();
    ctx.restore();
    // Parachute canopy so the drop reads from the cockpit.
    ctx.fillStyle = "#e4572e";
    ctx.beginPath();
    ctx.ellipse(p.x, p.y - s * 1.15, s * 0.95, s * 0.42, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(74,56,38,0.8)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(p.x - s * 0.9, p.y - s * 1.1); ctx.lineTo(p.x - s * 0.4, p.y - s * 0.4);
    ctx.moveTo(p.x + s * 0.9, p.y - s * 1.1); ctx.lineTo(p.x + s * 0.4, p.y - s * 0.4);
    ctx.stroke();
  }
}

function paintMenu(camera) {
  ctx.save();
  ctx.fillStyle = "rgba(11,22,38,0.45)";
  ctx.fillRect(0, 0, camera.width, camera.height);
  const panelW = Math.min(760, camera.width - 60);
  const x = camera.width / 2 - panelW / 2;
  const y = camera.height * 0.16;
  ctx.fillStyle = "rgba(246,241,231,0.96)";
  roundRect(ctx, x, y, panelW, 430, 22);
  ctx.fill();
  ctx.fillStyle = "#b3401f";
  ctx.textAlign = "center";
  ctx.font = "900 58px Georgia, serif";
  ctx.fillText("EMBERWING COURIER", camera.width / 2, y + 82);
  ctx.fillStyle = "#3c3226";
  ctx.font = "600 21px system-ui, sans-serif";
  ctx.fillText("One dawn sortie over the Lumen Canyon", camera.width / 2, y + 120);
  ctx.font = "500 19.5px system-ui, sans-serif";
  const lines = [
    "Thread three sky-rings over the river, then circle in a thermal",
    "to 900 m and save your fuel. Drop two cargo crates on the village",
    "pads — the west wind will carry them — and land on runway 36,",
    "slow and gentle, before the tank or the airframe gives out.",
    "",
    "↑↓ pitch · ←→ bank · Shift/Ctrl throttle · drag mouse to steer",
    "Space drop crate · F flaps · C cockpit · P pause · M mute",
  ];
  lines.forEach((line, i) => ctx.fillText(line, camera.width / 2, y + 172 + i * 30));
  ctx.fillStyle = "#e4572e";
  roundRect(ctx, camera.width / 2 - 150, y + 356, 300, 52, 26);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 22px system-ui, sans-serif";
  ctx.fillText("▶  TAKE OFF", camera.width / 2, y + 390);
  ctx.restore();
}

function paintEnded(camera) {
  ctx.save();
  ctx.fillStyle = "rgba(11,22,38,0.5)";
  ctx.fillRect(0, 0, camera.width, camera.height);
  const panelW = Math.min(640, camera.width - 60);
  const x = camera.width / 2 - panelW / 2;
  const y = camera.height * 0.24;
  ctx.fillStyle = "rgba(246,241,231,0.97)";
  roundRect(ctx, x, y, panelW, 330, 22);
  ctx.fill();
  ctx.textAlign = "center";
  ctx.fillStyle = sortie.grade === "Sortie lost" ? "#b3241f" : "#b3401f";
  ctx.font = "900 46px Georgia, serif";
  ctx.fillText(sortie.grade.toUpperCase(), camera.width / 2, y + 76);
  ctx.fillStyle = "#3c3226";
  ctx.font = "600 21px system-ui, sans-serif";
  const mins = Math.floor(sortie.elapsed / 60);
  const secs = String(Math.floor(sortie.elapsed % 60)).padStart(2, "0");
  const lines = [
    `Score ${sortie.score} · rings ${sortie.ringsThreaded}/3 · cargo ${sortie.cratesDelivered}/2`,
    `Fuel left ${Math.round(plane.fuel)}% · airframe ${100 - Math.round(plane.damage)}% · ${mins}:${secs}`,
    sortie.grade === "Sortie lost"
      ? "The canyon keeps the mail this time. Fly her gentler."
      : "The village has its mail. The valley is yours, courier.",
  ];
  lines.forEach((line, i) => ctx.fillText(line, camera.width / 2, y + 132 + i * 36));
  ctx.fillStyle = "#e4572e";
  roundRect(ctx, camera.width / 2 - 170, y + 248, 340, 52, 26);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 21px system-ui, sans-serif";
  ctx.fillText("↻  FLY THE SORTIE AGAIN", camera.width / 2, y + 282);
  ctx.restore();
}

function render() {
  const camera = makeCamera(canvas.width, canvas.height);
  ctx.globalAlpha = 1;
  paintSky(ctx, camera, plane, time);
  paintGround(ctx, camera, plane);
  for (const thermal of WORLD.thermals) paintThermal(ctx, camera, plane, thermal, time);
  paintScenery(ctx, camera, plane, scenery, time);
  WORLD.rings.forEach((ring, i) => {
    const state = i < sortie.ringsThreaded ? "done" : i === sortie.ringsThreaded && sortie.phase === "rings" ? "next" : "waiting";
    paintRing(ctx, camera, plane, ring, state, time);
  });
  paintWindSock(camera);
  paintFallingCrates(camera);
  if (cameraView === "cockpit" && !shot) paintCockpitFrame(ctx, camera, plane, time);
  else paintAircraft(ctx, camera, plane, time, sortie.cratesAboard);
  paintHud(ctx, camera, plane, sortie, currentObjective(sortie), time);
  if (mode === "menu") paintMenu(camera);
  if (mode === "ended") paintEnded(camera);
  if (mode === "paused") {
    ctx.fillStyle = "rgba(11,22,38,0.55)";
    ctx.fillRect(0, 0, camera.width, camera.height);
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 44px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("PAUSED — P to fly on", camera.width / 2, camera.height / 2);
  }
}

function frame(stamp) {
  const dt = Math.min(0.05, (stamp - lastStamp) / 1000);
  lastStamp = stamp;
  update(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A small handle for automated playtests: read state, step the model with
// scripted controls, and jump between the screenshot scenes.
window.__emberwing = {
  snapshot() {
    return {
      mode,
      plane: { ...plane },
      sortie: { ...sortie },
      crates: crates.length,
      objective: currentObjective(sortie),
    };
  },
  step(controls, seconds) {
    const wasShot = shot;
    void wasShot;
    const steps = Math.round(seconds * 60);
    for (let i = 0; i < steps; i++) {
      const before = { x: plane.x, y: plane.y, z: plane.z };
      sortie.elapsed += 1 / 60;
      const { lift } = stepFlight(plane, controls, 1 / 60);
      checkRingCrossing(sortie, before, plane);
      checkThermalClimb(sortie, plane, lift);
    }
    return this.snapshot();
  },
  loadShot(name) {
    applyShot(name, plane, sortie, crates);
    mode = "flying";
    render();
    return this.snapshot();
  },
  drop() {
    const heading = plane.headingDeg * Math.PI / 180;
    if (sortie.cratesAboard > 0) {
      sortie.cratesAboard--;
      crates.push({
        x: plane.x, y: plane.y - 6, z: plane.z,
        vx: Math.sin(heading) * plane.speed * 0.92,
        vy: plane.verticalSpeed - 2,
        vz: Math.cos(heading) * plane.speed * 0.92,
        spin: 0,
      });
    }
    for (let i = 0; i < 60 * 30 && crates.length; i++) {
      if (stepCargo(crates[0], 1 / 60)) {
        scoreCargoDrop(sortie, crates[0]);
        crates.shift();
      }
    }
    return this.snapshot();
  },
  land() {
    settleGroundContact();
    return this.snapshot();
  },
};

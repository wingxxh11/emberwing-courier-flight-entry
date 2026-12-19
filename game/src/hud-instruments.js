// Instruments and HUD: altitude, speed and heading big enough to read at a
// glance, a lit panel of gauges along the bottom (horizon, altimeter,
// compass, fuel, throttle), the mission board at the side, and warnings
// that shout before the wing stalls or the tank runs dry.
import { WORLD, compassName } from "./world.js";
import { missionChecklist } from "./missions.js";

export function knots(plane) { return Math.round(plane.speed * 1.944); }
export function feet(plane) { return Math.round(plane.y * 3.281); }

function chip(ctx, x, y, label, value, accent = "#ffd166") {
  ctx.save();
  ctx.fillStyle = "rgba(11,22,38,0.72)";
  ctx.strokeStyle = "rgba(255,209,102,0.55)";
  ctx.lineWidth = 1.4;
  roundRect(ctx, x, y, 158, 62, 12);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = accent;
  ctx.font = "700 15px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(label, x + 14, y + 22);
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 27px system-ui, sans-serif";
  ctx.fillText(value, x + 14, y + 52);
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function paintHud(ctx, camera, plane, sortie, objective, time) {
  const w = camera.width;
  chip(ctx, 22, 20, "ALTITUDE", `${feet(plane).toLocaleString("en-US")} ft`);
  chip(ctx, 192, 20, "AIRSPEED", `${knots(plane)} kt`);
  chip(ctx, 362, 20, "HEADING", `${String(Math.round(plane.headingDeg)).padStart(3, "0")}° ${compassName(plane.headingDeg)}`);
  chip(ctx, w - 180, 20, "SCORE", String(sortie.score), "#7bc47f");
  paintObjectiveBanner(ctx, camera, sortie, objective, plane);
  paintMissionBoard(ctx, camera, sortie, plane);
  paintTargetArrow(ctx, camera, plane, objective);
  paintWarnings(ctx, camera, plane, time);
  paintInstrumentPanel(ctx, camera, plane);
  if (sortie.elapsed < sortie.messageUntil) paintMessage(ctx, camera, sortie.message);
}

function paintObjectiveBanner(ctx, camera, sortie, objective, plane) {
  const dist = Math.round(Math.hypot(objective.x - plane.x, objective.z - plane.z));
  ctx.save();
  ctx.fillStyle = "rgba(11,22,38,0.72)";
  roundRect(ctx, camera.width / 2 - 252, 94, 504, 58, 12);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,183,3,0.7)";
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = "#ffb703";
  ctx.font = "700 14px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("EMBERWING COURIER — DAWN SORTIE", camera.width / 2, 115);
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 20px system-ui, sans-serif";
  ctx.fillText(`${objective.label} · ${dist} m`, camera.width / 2, 140);
  ctx.restore();
}

function paintMissionBoard(ctx, camera, sortie, plane) {
  const x = camera.width - 292;
  const y = 100;
  ctx.save();
  ctx.fillStyle = "rgba(246,241,231,0.92)";
  roundRect(ctx, x, y, 270, 196, 14);
  ctx.fill();
  ctx.fillStyle = "#b3401f";
  roundRect(ctx, x, y, 270, 38, 14);
  ctx.fill();
  ctx.fillRect(x, y + 24, 270, 14);
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 17px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("✉  SORTIE BOARD", x + 16, y + 25);
  ctx.font = "600 16.5px system-ui, sans-serif";
  missionChecklist(sortie).forEach((item, i) => {
    const rowY = y + 66 + i * 30;
    ctx.fillStyle = item.done ? "#2f7040" : "#8a7a5c";
    ctx.beginPath();
    ctx.arc(x + 24, rowY - 5, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 12px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(item.done ? "✓" : String(i + 1), x + 24, rowY - 1);
    ctx.fillStyle = item.done ? "#2f7040" : "#3c3226";
    ctx.font = `${item.done ? "700" : "600"} 16.5px system-ui, sans-serif`;
    ctx.textAlign = "left";
    ctx.fillText(item.label, x + 42, rowY);
  });
  ctx.fillStyle = "#6e5a3e";
  ctx.font = "600 14.5px system-ui, sans-serif";
  const mins = Math.floor(sortie.elapsed / 60);
  const secs = String(Math.floor(sortie.elapsed % 60)).padStart(2, "0");
  ctx.fillText(`Wind ${WORLD.wind.fromDeg}° at ${WORLD.wind.knots} kt · ${mins}:${secs} · crates ${sortie.cratesAboard}`, x + 16, y + 186);
  ctx.restore();
}

function paintTargetArrow(ctx, camera, plane, objective) {
  const bearing = Math.atan2(objective.x - plane.x, objective.z - plane.z) * 180 / Math.PI;
  let relative = ((bearing - plane.headingDeg + 540) % 360) - 180;
  const cx = camera.width / 2;
  const cy = camera.height * 0.4;
  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,0.75)";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, 30, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 46, cy); ctx.lineTo(cx - 18, cy);
  ctx.moveTo(cx + 18, cy); ctx.lineTo(cx + 46, cy);
  ctx.moveTo(cx, cy - 8); ctx.lineTo(cx, cy + 8);
  ctx.stroke();
  ctx.translate(cx, cy - 58);
  ctx.rotate(relative * Math.PI / 180);
  ctx.fillStyle = "#ffb703";
  ctx.beginPath();
  ctx.moveTo(0, -16); ctx.lineTo(10, 10); ctx.lineTo(0, 4); ctx.lineTo(-10, 10);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function paintWarnings(ctx, camera, plane, time) {
  const warnings = [];
  if (plane.stalled) warnings.push("STALL — nose down, build speed");
  if (plane.fuel <= 0) warnings.push("TANK DRY — glide her home");
  else if (plane.fuel < 22) warnings.push("LOW FUEL");
  if (plane.damage > 55) warnings.push("AIRFRAME HURT — land soon");
  warnings.forEach((text, i) => {
    if (Math.sin(time * 6) < -0.55 && i === 0) return;
    ctx.save();
    ctx.fillStyle = "rgba(179,36,31,0.88)";
    roundRect(ctx, camera.width / 2 - 190, 164 + i * 42, 380, 36, 10);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 18px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(text, camera.width / 2, 188 + i * 42);
    ctx.restore();
  });
}

function paintMessage(ctx, camera, message) {
  ctx.save();
  ctx.font = "700 21px system-ui, sans-serif";
  const width = Math.min(camera.width - 80, ctx.measureText(message).width + 48);
  ctx.fillStyle = "rgba(11,22,38,0.78)";
  roundRect(ctx, camera.width / 2 - width / 2, camera.height - 196, width, 44, 12);
  ctx.fill();
  ctx.fillStyle = "#ffe9b8";
  ctx.textAlign = "center";
  ctx.fillText(message, camera.width / 2, camera.height - 167);
  ctx.restore();
}

// The lit panel: artificial horizon, altimeter, compass card, fuel and
// throttle bars, vertical speed. Gauges that look flown, with needles,
// tick marks and glass glints, not flat numbers.
export function paintInstrumentPanel(ctx, camera, plane) {
  const w = camera.width;
  const panelH = 118;
  const y = camera.height - panelH;
  ctx.save();
  const panel = ctx.createLinearGradient(0, y, 0, camera.height);
  panel.addColorStop(0, "rgba(38,32,26,0.94)");
  panel.addColorStop(1, "rgba(20,16,12,0.97)");
  ctx.fillStyle = panel;
  ctx.fillRect(0, y, w, panelH);
  ctx.fillStyle = "#b3401f";
  ctx.fillRect(0, y, w, 4);
  const cy = y + panelH / 2 - 6;
  const gaugeR = 38;
  paintHorizonGauge(ctx, w / 2 - 300, cy, gaugeR, plane);
  paintDialGauge(ctx, w / 2 - 150, cy, gaugeR, "ALT", (feet(plane) % 1000) / 1000, `${feet(plane)}`);
  paintCompassGauge(ctx, w / 2, cy, gaugeR, plane);
  paintDialGauge(ctx, w / 2 + 150, cy, gaugeR, "KT", knots(plane) / 230, `${knots(plane)}`);
  paintBarGauge(ctx, w / 2 + 252, cy, "FUEL", plane.fuel / 100, plane.fuel < 22 ? "#e63946" : "#7bc47f");
  paintBarGauge(ctx, w / 2 + 352, cy, "THR", plane.throttle, "#ffb703");
  paintBarGauge(ctx, w / 2 - 402, cy, "HULL", 1 - plane.damage / 100, plane.damage > 55 ? "#e63946" : "#8fd8e8");
  ctx.fillStyle = "rgba(246,241,231,0.85)";
  ctx.font = "600 14px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("↑↓ pitch · ←→ bank · Shift/Ctrl throttle", 22, cy - 8);
  ctx.fillText("Space drop crate · F flaps · C camera · P pause", 22, cy + 18);
  ctx.textAlign = "right";
  ctx.fillText(`V/S ${plane.verticalSpeed >= 0 ? "+" : ""}${plane.verticalSpeed.toFixed(1)} m/s`, w - 22, cy - 8);
  ctx.fillText(plane.flaps ? "FLAPS DOWN" : "flaps up", w - 22, cy + 18);
  ctx.restore();
}

function gaugeBezel(ctx, cx, cy, r) {
  ctx.fillStyle = "#14100c";
  ctx.beginPath(); ctx.arc(cx, cy, r + 5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#c9a86a";
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(cx, cy, r + 4, 0, Math.PI * 2); ctx.stroke();
}

function paintHorizonGauge(ctx, cx, cy, r, plane) {
  gaugeBezel(ctx, cx, cy, r);
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
  ctx.translate(cx, cy);
  ctx.rotate(-plane.rollDeg * Math.PI / 180);
  const pitchShift = plane.pitchDeg * 1.15;
  ctx.fillStyle = "#4a90b8";
  ctx.fillRect(-r, -r + pitchShift, r * 2, r - pitchShift + r * 0.0 + pitchShift * 0);
  ctx.fillRect(-r, -r * 1.6 + pitchShift, r * 2, r * 1.6);
  ctx.fillStyle = "#8a5a36";
  ctx.fillRect(-r, pitchShift, r * 2, r * 1.6);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-r, pitchShift); ctx.lineTo(r, pitchShift); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = "#ffd166";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.55, cy); ctx.lineTo(cx - r * 0.18, cy); ctx.lineTo(cx, cy + 6);
  ctx.lineTo(cx + r * 0.18, cy); ctx.lineTo(cx + r * 0.55, cy);
  ctx.stroke();
  gaugeLabel(ctx, cx, cy + r + 16, "HORIZON");
}

function paintDialGauge(ctx, cx, cy, r, label, fraction, value) {
  gaugeBezel(ctx, cx, cy, r);
  ctx.fillStyle = "#1d2733";
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(246,241,231,0.8)";
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI * 0.75 + i * Math.PI * 1.5 / 9;
    ctx.lineWidth = i % 3 === 0 ? 2.6 : 1.3;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r * 0.78, cy + Math.sin(a) * r * 0.78);
    ctx.lineTo(cx + Math.cos(a) * r * 0.92, cy + Math.sin(a) * r * 0.92);
    ctx.stroke();
  }
  const needle = -Math.PI * 0.75 + Math.max(0, Math.min(1, fraction)) * Math.PI * 1.5;
  ctx.strokeStyle = "#ffb703";
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(needle) * r * 0.82, cy + Math.sin(needle) * r * 0.82);
  ctx.stroke();
  ctx.fillStyle = "#f6f1e7";
  ctx.beginPath(); ctx.arc(cx, cy, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.font = "800 15px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(value, cx, cy + r * 0.58);
  gaugeLabel(ctx, cx, cy + r + 16, label);
}

function paintCompassGauge(ctx, cx, cy, r, plane) {
  gaugeBezel(ctx, cx, cy, r);
  ctx.fillStyle = "#1d2733";
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-plane.headingDeg * Math.PI / 180);
  ctx.fillStyle = "#f6f1e7";
  ctx.font = "800 15px system-ui, sans-serif";
  ctx.textAlign = "center";
  for (const [label, deg] of [["N", 0], ["E", 90], ["S", 180], ["W", 270]]) {
    const a = deg * Math.PI / 180;
    ctx.fillStyle = label === "N" ? "#e63946" : "#f6f1e7";
    ctx.fillText(label, Math.sin(a) * r * 0.68, -Math.cos(a) * r * 0.68 + 5);
  }
  ctx.restore();
  ctx.fillStyle = "#ffb703";
  ctx.beginPath();
  ctx.moveTo(cx, cy - r * 0.94); ctx.lineTo(cx - 6, cy - r * 0.74); ctx.lineTo(cx + 6, cy - r * 0.74);
  ctx.closePath(); ctx.fill();
  gaugeLabel(ctx, cx, cy + r + 16, "COMPASS");
}

function paintBarGauge(ctx, cx, cy, label, fraction, colour) {
  const h = 66;
  ctx.fillStyle = "#14100c";
  roundRect(ctx, cx - 17, cy - h / 2 - 5, 34, h + 10, 8);
  ctx.fill();
  ctx.strokeStyle = "#c9a86a";
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.fillStyle = "rgba(246,241,231,0.16)";
  ctx.fillRect(cx - 10, cy - h / 2, 20, h);
  ctx.fillStyle = colour;
  const filled = Math.max(0, Math.min(1, fraction)) * h;
  ctx.fillRect(cx - 10, cy + h / 2 - filled, 20, filled);
  gaugeLabel(ctx, cx, cy + h / 2 + 20, label);
}

function gaugeLabel(ctx, cx, y, label) {
  ctx.fillStyle = "rgba(246,241,231,0.8)";
  ctx.font = "700 11.5px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(label, cx, y);
}

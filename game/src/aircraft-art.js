// The Scooper herself: a cream-and-red water bomber drawn from the
// chase camera, dead centre and facing into the valley in every frame.
// Banking rolls her, the propeller blurs with throttle, nav lights blink,
// flaps droop, the belly tank hangs full until the water is dropped,
// and damage shows as smoke so a rough sortie reads on the aircraft.

export function paintAircraft(ctx, camera, plane, time, cratesAboard) {
  const cx = camera.cx;
  const cy = camera.height * 0.57;
  const size = Math.min(camera.width, camera.height * 1.6) * 0.235;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(plane.rollDeg * Math.PI / 180);
  ctx.scale(1, 0.8);
  const bob = Math.sin(time * 2.1) * size * 0.008;
  ctx.translate(0, bob);
  paintShadowUnderWing(ctx, size);
  paintWing(ctx, size, plane);
  paintTail(ctx, size);
  paintFuselage(ctx, size, plane);
  paintCanopy(ctx, size);
  paintPropeller(ctx, size, plane, time);
  paintNavLights(ctx, size, time);
  if (cratesAboard > 0) paintBellyCrates(ctx, size, cratesAboard);
  if (plane.damage > 35) paintDamageSmoke(ctx, size, plane, time);
  ctx.restore();
}

function paintShadowUnderWing(ctx, size) {
  ctx.fillStyle = "rgba(20,32,48,0.18)";
  ctx.beginPath();
  ctx.ellipse(0, size * 0.34, size * 0.62, size * 0.09, 0, 0, Math.PI * 2);
  ctx.fill();
}

function paintWing(ctx, size, plane) {
  // Main wing: cream top, ember tips, ailerons that bite when banking.
  for (const side of [-1, 1]) {
    const tipLift = side * plane.rollDeg * size * 0.0016;
    const gradient = ctx.createLinearGradient(0, -size * 0.1, 0, size * 0.16);
    gradient.addColorStop(0, "#fdf6e3");
    gradient.addColorStop(1, "#e8d5ae");
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(side * size * 0.07, -size * 0.05);
    ctx.lineTo(side * size * 0.98, size * 0.1 + tipLift);
    ctx.lineTo(side * size * 1.0, size * 0.19 + tipLift);
    ctx.lineTo(side * size * 0.09, size * 0.14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#e4572e";
    ctx.beginPath();
    ctx.moveTo(side * size * 0.8, size * 0.078 + tipLift * 0.85);
    ctx.lineTo(side * size * 0.98, size * 0.1 + tipLift);
    ctx.lineTo(side * size * 1.0, size * 0.19 + tipLift);
    ctx.lineTo(side * size * 0.82, size * 0.168 + tipLift * 0.85);
    ctx.closePath();
    ctx.fill();
    // Roundel and rib lines so the wing looks built, not drawn.
    ctx.fillStyle = "#2e86ab";
    ctx.beginPath();
    ctx.ellipse(side * size * 0.58, size * 0.1 + tipLift * 0.6, size * 0.085, size * 0.045, side * 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f6f1e7";
    ctx.beginPath();
    ctx.ellipse(side * size * 0.58, size * 0.1 + tipLift * 0.6, size * 0.045, size * 0.024, side * 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(122,92,58,0.35)";
    ctx.lineWidth = Math.max(1, size * 0.006);
    for (let rib = 0; rib < 5; rib++) {
      const rx = side * size * (0.2 + rib * 0.14);
      ctx.beginPath();
      ctx.moveTo(rx, size * (-0.02 + rib * 0.022));
      ctx.lineTo(rx, size * (0.13 + rib * 0.01));
      ctx.stroke();
    }
    if (plane.flaps) {
      ctx.fillStyle = "#d9c08f";
      ctx.beginPath();
      ctx.moveTo(side * size * 0.12, size * 0.14);
      ctx.lineTo(side * size * 0.52, size * 0.16);
      ctx.lineTo(side * size * 0.52, size * 0.24);
      ctx.lineTo(side * size * 0.12, size * 0.22);
      ctx.closePath();
      ctx.fill();
    }
  }
  // Struts from fuselage to wing.
  ctx.strokeStyle = "#7c5138";
  ctx.lineWidth = Math.max(1.6, size * 0.014);
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * size * 0.06, size * 0.2);
    ctx.lineTo(side * size * 0.44, size * 0.1);
    ctx.stroke();
  }
}

function paintTail(ctx, size) {
  // Tailplane and fin behind the wing, ember-striped.
  for (const side of [-1, 1]) {
    ctx.fillStyle = "#f3e5c3";
    ctx.beginPath();
    ctx.moveTo(side * size * 0.03, size * 0.3);
    ctx.lineTo(side * size * 0.34, size * 0.38);
    ctx.lineTo(side * size * 0.35, size * 0.44);
    ctx.lineTo(side * size * 0.03, size * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#e4572e";
    ctx.fillRect(side > 0 ? size * 0.27 : -size * 0.35, size * 0.372, size * 0.08, size * 0.062);
  }
  ctx.fillStyle = "#e4572e";
  ctx.beginPath();
  ctx.moveTo(-size * 0.035, size * 0.42);
  ctx.quadraticCurveTo(0, size * 0.1, size * 0.035, size * 0.42);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#fdf6e3";
  ctx.font = `700 ${Math.round(size * 0.09)}px system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.fillText("E", 0, size * 0.36);
}

function paintFuselage(ctx, size, plane) {
  const body = ctx.createLinearGradient(-size * 0.14, 0, size * 0.14, 0);
  body.addColorStop(0, "#e8d5ae");
  body.addColorStop(0.5, "#fdf6e3");
  body.addColorStop(1, "#dfc491");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-size * 0.075, -size * 0.34);
  ctx.quadraticCurveTo(-size * 0.15, -size * 0.05, -size * 0.11, size * 0.3);
  ctx.quadraticCurveTo(-size * 0.05, size * 0.46, 0, size * 0.46);
  ctx.quadraticCurveTo(size * 0.05, size * 0.46, size * 0.11, size * 0.3);
  ctx.quadraticCurveTo(size * 0.15, -size * 0.05, size * 0.075, -size * 0.34);
  ctx.quadraticCurveTo(0, -size * 0.42, -size * 0.075, -size * 0.34);
  ctx.closePath();
  ctx.fill();
  // Ember cheatline and engine cowling ahead of the wing.
  ctx.fillStyle = "#e4572e";
  ctx.beginPath();
  ctx.moveTo(-size * 0.128, size * 0.05);
  ctx.quadraticCurveTo(0, size * 0.12, size * 0.128, size * 0.05);
  ctx.lineTo(size * 0.118, size * 0.17);
  ctx.quadraticCurveTo(0, size * 0.24, -size * 0.118, size * 0.17);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#b3401f";
  ctx.beginPath();
  ctx.ellipse(0, -size * 0.36, size * 0.085, size * 0.07, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#26323f";
  ctx.beginPath();
  ctx.ellipse(0, -size * 0.37, size * 0.038, size * 0.03, 0, 0, Math.PI * 2);
  ctx.fill();
  // Fixed gear with spatted wheels, ready for the grass strip.
  ctx.strokeStyle = "#4a3826";
  ctx.lineWidth = Math.max(2, size * 0.018);
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * size * 0.07, size * 0.22);
    ctx.lineTo(side * size * 0.2, size * 0.42);
    ctx.stroke();
    ctx.fillStyle = "#26323f";
    ctx.beginPath();
    ctx.ellipse(side * size * 0.21, size * 0.46, size * 0.045, size * 0.07, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f6f1e7";
    ctx.beginPath();
    ctx.ellipse(side * size * 0.21, size * 0.46, size * 0.02, size * 0.032, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (plane.throttle > 0.85) {
    ctx.fillStyle = "rgba(255,183,3,0.75)";
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(side * size * 0.1, size * 0.3, size * 0.02, size * 0.09, side * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function paintCanopy(ctx, size) {
  const glass = ctx.createLinearGradient(0, -size * 0.3, 0, size * 0.02);
  glass.addColorStop(0, "#bfe6f2");
  glass.addColorStop(0.6, "#4a90b8");
  glass.addColorStop(1, "#2b5ea7");
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(-size * 0.085, size * 0.02);
  ctx.quadraticCurveTo(-size * 0.09, -size * 0.26, 0, -size * 0.3);
  ctx.quadraticCurveTo(size * 0.09, -size * 0.26, size * 0.085, size * 0.02);
  ctx.quadraticCurveTo(0, size * 0.07, -size * 0.085, size * 0.02);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(38,50,63,0.65)";
  ctx.lineWidth = Math.max(1.4, size * 0.01);
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.3); ctx.lineTo(0, size * 0.05);
  ctx.moveTo(-size * 0.088, -size * 0.12); ctx.lineTo(size * 0.088, -size * 0.12);
  ctx.stroke();
  // Pilot silhouette and a scarf streaming in the slipstream.
  ctx.fillStyle = "#26323f";
  ctx.beginPath();
  ctx.arc(0, -size * 0.13, size * 0.042, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f2b134";
  ctx.beginPath();
  ctx.moveTo(size * 0.03, -size * 0.1);
  ctx.quadraticCurveTo(size * 0.16, -size * 0.04, size * 0.2, size * 0.05);
  ctx.quadraticCurveTo(size * 0.1, size * 0.02, size * 0.03, -size * 0.02);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  ctx.beginPath();
  ctx.ellipse(-size * 0.035, -size * 0.2, size * 0.022, size * 0.07, 0.25, 0, Math.PI * 2);
  ctx.fill();
}

function paintPropeller(ctx, size, plane, time) {
  const blur = 0.1 + plane.throttle * 0.22;
  ctx.save();
  ctx.globalAlpha = blur;
  ctx.fillStyle = "#dfe9f2";
  ctx.beginPath();
  ctx.ellipse(0, -size * 0.38, size * 0.34, size * 0.075, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  const angle = time * (6 + plane.throttle * 46);
  ctx.strokeStyle = "rgba(74,56,38,0.85)";
  ctx.lineWidth = Math.max(2, size * 0.02);
  ctx.lineCap = "round";
  for (const flip of [0, Math.PI]) {
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.38);
    ctx.lineTo(Math.cos(angle + flip) * size * 0.27,
      -size * 0.38 + Math.sin(angle + flip) * size * 0.07);
    ctx.stroke();
  }
}

function paintNavLights(ctx, size, time) {
  const blink = Math.sin(time * 5.2) > 0.25;
  ctx.fillStyle = "#e63946";
  ctx.beginPath(); ctx.arc(-size * 0.99, size * 0.15, size * 0.022, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#2ec46b";
  ctx.beginPath(); ctx.arc(size * 0.99, size * 0.15, size * 0.022, 0, Math.PI * 2); ctx.fill();
  if (blink) {
    ctx.fillStyle = "rgba(255,255,255,0.95)";
    ctx.beginPath(); ctx.arc(0, size * 0.45, size * 0.02, 0, Math.PI * 2); ctx.fill();
  }
}

function paintBellyCrates(ctx, size, tanksAboard) {
  // The belly water tank: one wide blue capsule slung under the fuselage
  // with a pale level stripe and scoop probes, full until the drop.
  if (tanksAboard <= 0) return;
  const w = size * (0.1 + tanksAboard * 0.035);
  ctx.fillStyle = "#2e86ab";
  ctx.beginPath();
  ctx.ellipse(0, size * 0.38, w, size * 0.062, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#8fd8e8";
  ctx.beginPath();
  ctx.ellipse(0, size * 0.355, w * 0.82, size * 0.028, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#1d5a75";
  ctx.lineWidth = Math.max(1.2, size * 0.009);
  ctx.beginPath();
  ctx.ellipse(0, size * 0.38, w, size * 0.062, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#f6f1e7";
  ctx.font = `800 ${Math.round(size * 0.045)}px system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.fillText("6000 L", 0, size * 0.405);
}

function paintDamageSmoke(ctx, size, plane, time) {
  for (let i = 0; i < 7; i++) {
    const drift = ((time * 1.4 + i * 0.37) % 1);
    ctx.save();
    ctx.globalAlpha = 0.4 * (1 - drift);
    ctx.fillStyle = "#3c4148";
    ctx.beginPath();
    ctx.arc(size * 0.05 + drift * size * 0.16, -size * 0.3 + drift * size * 0.55,
      size * (0.035 + drift * 0.075), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// Cockpit view: the nose and glareshield frame the valley, instruments lit
// along the bottom, for pilots who land by the panel.
export function paintCockpitFrame(ctx, camera, plane, time) {
  const w = camera.width;
  const h = camera.height;
  ctx.fillStyle = "#2b2118";
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h * 0.78);
  ctx.quadraticCurveTo(w * 0.5, h * 0.66, w, h * 0.78);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#b3401f";
  ctx.beginPath();
  ctx.moveTo(w * 0.42, h * 0.8);
  ctx.quadraticCurveTo(w * 0.5, h * 0.68, w * 0.58, h * 0.8);
  ctx.lineTo(w * 0.56, h * 0.86);
  ctx.lineTo(w * 0.44, h * 0.86);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(38,50,63,0.8)";
  ctx.lineWidth = Math.max(3, h * 0.008);
  for (const side of [0.06, 0.94]) {
    ctx.beginPath();
    ctx.moveTo(w * side, h * 0.8);
    ctx.lineTo(w * (side < 0.5 ? 0.2 : 0.8), 0);
    ctx.stroke();
  }
  const blur = 0.08 + plane.throttle * 0.16;
  ctx.save();
  ctx.globalAlpha = blur;
  ctx.fillStyle = "#dfe9f2";
  ctx.beginPath();
  ctx.ellipse(w / 2, h * 0.72, w * 0.17, h * 0.035, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

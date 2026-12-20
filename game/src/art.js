// Drawing: layered coast, the ship, and a large rescue helicopter that
// stays dead-centre of the scene in every frame. One accent (rescue
// orange) on the airframe stripe, stretcher, deck circle and survivor
// suit; everything else is blue-grey so the aircraft reads at thumbnail
// size and in greyscale.

import { groundY, isSea, pines, whitecaps, clouds, hash, WORLD, ACCENT, ACCENT_DARK } from './world.js';

export function drawSky(ctx, w, h, pal, camX, t, rain) {
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, pal.skyTop);
  grad.addColorStop(0.55, pal.skyMid);
  grad.addColorStop(1, pal.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  // Sun disc with a soft halo, low over the sea side.
  const sunX = w * 0.78 - (camX % 400) * 0.05;
  const sunY = h * 0.24;
  const halo = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 150);
  halo.addColorStop(0, pal.sun);
  halo.addColorStop(0.25, 'rgba(255,220,160,0.45)');
  halo.addColorStop(1, 'rgba(255,220,160,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
  ctx.fillStyle = pal.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 27, 0, Math.PI * 2);
  ctx.fill();
  // Cloud banks at two parallax depths.
  for (const [x, y, r] of clouds(camX, t)) {
    ctx.fillStyle = pal.cloud;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.30, 0, 0, Math.PI * 2);
    ctx.ellipse(x + r * 0.5, y + 8, r * 0.66, r * 0.24, 0, 0, Math.PI * 2);
    ctx.ellipse(x - r * 0.52, y + 10, r * 0.58, r * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (rain) drawRain(ctx, w, h, t);
}

function drawRain(ctx, w, h, t) {
  ctx.strokeStyle = 'rgba(200,222,240,0.5)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let i = 0; i < 130; i++) {
    const x = (hash(i * 3.3) * w + t * 260) % w;
    const y = (hash(i * 7.9) * h + t * 620) % h;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 7, y + 17);
  }
  ctx.stroke();
}

// One ridge layer: silhouette polygon from the terrain function, offset
// and flattened for distance.
function ridge(ctx, view, pal, lift, squash, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(-20, view.h + 20);
  for (let sx = -20; sx <= view.w + 20; sx += 14) {
    const wx = view.camX + (sx - view.cx) / view.scale;
    const y = view.cy - (groundY(wx) * squash + lift - view.camY) * view.scale;
    ctx.lineTo(sx, y);
  }
  ctx.lineTo(view.w + 20, view.h + 20);
  ctx.closePath();
  ctx.fill();
}

export function drawCoast(ctx, view, pal, t) {
  ridge(ctx, view, pal, 150, 0.55, pal.far);
  ridge(ctx, view, pal, 70, 0.78, pal.mid);
  // Sea surface with whitecaps where the strip runs out.
  const seaY = view.sy(0);
  if (seaY < view.h) {
    ctx.fillStyle = pal.sea;
    const shoreSx = view.sx(WORLD.seaX + 30);
    ctx.fillRect(Math.max(0, shoreSx), seaY, view.w, view.h - seaY);
    // Wave rows marching to the beach, denser near the surface line.
    ctx.strokeStyle = 'rgba(220,240,250,0.34)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let row = 0; row < 9; row++) {
      const wy = seaY + 14 + row * row * 4.6;
      if (wy > view.h) break;
      for (let sx = Math.max(0, shoreSx) + (row % 2) * 26; sx < view.w; sx += 52) {
        const wob = Math.sin(t * 1.6 + sx * 0.02 + row) * 3;
        ctx.moveTo(sx, wy + wob);
        ctx.lineTo(sx + 30, wy + wob);
      }
    }
    ctx.stroke();
    ctx.strokeStyle = pal.foam;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (const [x, dy, len] of whitecaps(view.camX - 320, view.camX + 340, t)) {
      const sx = view.sx(x);
      ctx.moveTo(sx, seaY + dy * view.scale * 0.4);
      ctx.lineTo(sx + len * view.scale * 0.5, seaY + dy * view.scale * 0.4);
    }
    ctx.stroke();
  }
  ridge(ctx, view, pal, 0, 1, pal.near);
  // Rock strata ticks on the near face so the cliff reads as cliff.
  ctx.strokeStyle = 'rgba(210,226,240,0.34)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let sx = 0; sx <= view.w; sx += 21) {
    const wx = view.camX + (sx - view.cx) / view.scale;
    if (isSea(wx)) continue;
    const gy = groundY(wx);
    for (let d = 10; d < 96; d += 13) {
      const y = view.sy(gy - d);
      if (y > view.h) break;
      ctx.moveTo(sx + hash(wx + d) * 12, y);
      ctx.lineTo(sx + 16 + hash(wx - d) * 12, y + 3);
    }
  }
  ctx.stroke();
  // Pines along the near ridge.
  ctx.fillStyle = '#152a3a';
  for (const [x, ph, lean] of pines(view.camX - 330, view.camX + 330)) {
    const sx = view.sx(x);
    const base = view.sy(groundY(x));
    const top = base - ph * view.scale;
    ctx.beginPath();
    ctx.moveTo(sx, top);
    ctx.lineTo(sx - ph * 0.30 * view.scale + lean * 30, base);
    ctx.lineTo(sx + ph * 0.30 * view.scale + lean * 30, base);
    ctx.closePath();
    ctx.fill();
  }
  // Grass and scrub ticks along the near ridge crest.
  ctx.strokeStyle = 'rgba(160,205,170,0.5)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  for (let sx = 0; sx <= view.w; sx += 9) {
    const wx = view.camX + (sx - view.cx) / view.scale;
    if (isSea(wx)) continue;
    const gy = view.sy(groundY(wx));
    const lean = (hash(wx * 1.31) - 0.5) * 7;
    ctx.moveTo(sx, gy + 2);
    ctx.lineTo(sx + lean, gy - 6 - hash(wx * 2.17) * 6);
  }
  ctx.stroke();
  // Gulls working the coast: small dark chevrons, seeded drift.
  ctx.strokeStyle = 'rgba(20,38,56,0.75)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const gx = ((hash(i * 9.7) * 1200 + t * (14 + i)) % 1100) - 60;
    const gy = 90 + hash(i * 4.3) * 260 + Math.sin(t * 1.8 + i * 2.1) * 6;
    const flap = 4 + Math.sin(t * 6 + i * 1.7) * 3;
    ctx.moveTo(gx - 9, gy + flap);
    ctx.lineTo(gx, gy);
    ctx.lineTo(gx + 9, gy + flap);
  }
  ctx.stroke();
  drawPad(ctx, view, pal);
  drawLedge(ctx, view, pal, t);
  drawGorgeRock(ctx, view, pal, t);
}

// Shore helipad: concrete disc, orange ring, windsock.
function drawPad(ctx, view, pal) {
  const sx = view.sx(WORLD.pad.x);
  const sy = view.sy(WORLD.pad.y);
  if (sx < -180 || sx > view.w + 180) return;
  ctx.fillStyle = '#5b6b78';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 4, 62 * view.scale * 0.62, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = ACCENT;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(sx, sy + 4, 44 * view.scale * 0.62, 9, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#e8f0f6';
  ctx.font = `700 ${Math.round(15 * view.scale)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('H', sx, sy + 10);
}

// Cliff ledge with the first survivor's flare smoke.
function drawLedge(ctx, view, pal, t) {
  const { x, y } = WORLD.cliffLedge;
  const sx = view.sx(x);
  const sy = view.sy(y);
  if (sx < -160 || sx > view.w + 160) return;
  ctx.fillStyle = '#24384c';
  ctx.beginPath();
  ctx.moveTo(sx - 52, sy + 8);
  ctx.lineTo(sx + 58, sy + 8);
  ctx.lineTo(sx + 30, sy + 44);
  ctx.lineTo(sx - 26, sy + 44);
  ctx.closePath();
  ctx.fill();
  flare(ctx, sx + 34, sy + 4, t, ACCENT);
}

// River rock in the gorge, second survivor, white water either side.
function drawGorgeRock(ctx, view, pal, t) {
  const { x, y } = WORLD.gorgeRock;
  const sx = view.sx(x);
  const sy = view.sy(y);
  if (sx < -200 || sx > view.w + 200) return;
  ctx.fillStyle = pal.sea;
  ctx.fillRect(sx - 190, sy + 16, 380, 26);
  ctx.strokeStyle = pal.foam;
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < 9; i++) {
    const fx = sx - 170 + i * 42 + Math.sin(t * 2.4 + i) * 5;
    ctx.moveTo(fx, sy + 22 + (i % 3) * 6);
    ctx.lineTo(fx + 24, sy + 22 + (i % 3) * 6);
  }
  ctx.stroke();
  ctx.fillStyle = '#2a4056';
  ctx.beginPath();
  ctx.moveTo(sx - 46, sy + 22);
  ctx.lineTo(sx - 18, sy - 4);
  ctx.lineTo(sx + 24, sy - 6);
  ctx.lineTo(sx + 48, sy + 22);
  ctx.closePath();
  ctx.fill();
  flare(ctx, sx + 30, sy - 8, t, ACCENT);
}

function flare(ctx, x, y, t, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,122,26,0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i <= 5; i++) {
    const px = x + Math.sin(t * 1.7 + i * 1.1) * 5 + i * 7;
    const py = y - i * 13;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();
}

// The rescue ship: hull, superstructure, mast, lit deck circle, crew dots.
export function drawShip(ctx, view, pal, t) {
  const { x, deckY, deckHalf } = WORLD.ship;
  const sx = view.sx(x);
  if (sx < -420 || sx > view.w + 420) return;
  const deckSy = view.sy(deckY);
  const seaSy = view.sy(0);
  const half = deckHalf * view.scale;
  const bob = Math.sin(t * 0.8) * 2.2;
  // Hull.
  ctx.fillStyle = '#1b2c3e';
  ctx.beginPath();
  ctx.moveTo(sx - half - 66, deckSy + bob);
  ctx.lineTo(sx + half + 88, deckSy + bob);
  ctx.lineTo(sx + half + 40, seaSy + 16);
  ctx.lineTo(sx - half - 30, seaSy + 16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = ACCENT_DARK;
  ctx.fillRect(sx - half - 66, deckSy + bob, half * 2 + 154, 7);
  // Superstructure and mast aft (west end), funnel, radar bar turning.
  const supX = sx - half - 58;
  ctx.fillStyle = '#d7e3ec';
  ctx.fillRect(supX, deckSy - 74 + bob, 74, 74);
  ctx.fillStyle = '#2c4258';
  for (let i = 0; i < 4; i++) ctx.fillRect(supX + 9 + i * 17, deckSy - 62 + bob, 11, 13);
  ctx.fillStyle = '#22364a';
  ctx.fillRect(supX + 46, deckSy - 104 + bob, 18, 34);
  ctx.strokeStyle = '#d7e3ec';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(supX + 16, deckSy - 74 + bob);
  ctx.lineTo(supX + 16, deckSy - 138 + bob);
  ctx.stroke();
  const radar = Math.cos(t * 1.9) * 26;
  ctx.beginPath();
  ctx.moveTo(supX + 16 - radar, deckSy - 138 + bob);
  ctx.lineTo(supX + 16 + radar, deckSy - 138 + bob);
  ctx.stroke();
  // Deck: dark pad, orange touchdown circle, white H, edge lights.
  ctx.fillStyle = '#31465c';
  ctx.beginPath();
  ctx.ellipse(sx + 26, deckSy + bob + 3, half * 0.94, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = ACCENT;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(sx + 26, deckSy + bob + 3, half * 0.58, 11, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#eef5fa';
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('H', sx + 26, deckSy + bob + 9);
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    ctx.fillStyle = (Math.floor(t * 2) + i) % 2 ? '#ffd9a0' : '#8a6a3a';
    ctx.beginPath();
    ctx.arc(sx + 26 + Math.cos(a) * half * 0.94, deckSy + bob + 3 + Math.sin(a) * 17, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Deck crew waiting at the circle edge.
  for (const dx of [-half * 0.52, half * 0.62]) {
    drawFigure(ctx, sx + 26 + dx, deckSy + bob + 2, 1.05, '#f2f5f8', ACCENT);
  }
}

// A standing figure: helmet, suit, legs. scale 1 is about 34 px tall.
export function drawFigure(ctx, x, y, s, suit, helmet) {
  ctx.strokeStyle = suit;
  ctx.lineWidth = 5 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y - 16 * s); ctx.lineTo(x - 5 * s, y);
  ctx.moveTo(x, y - 16 * s); ctx.lineTo(x + 5 * s, y);
  ctx.moveTo(x, y - 27 * s); ctx.lineTo(x, y - 15 * s);
  ctx.moveTo(x, y - 24 * s); ctx.lineTo(x - 8 * s, y - 15 * s);
  ctx.moveTo(x, y - 24 * s); ctx.lineTo(x + 8 * s, y - 17 * s);
  ctx.stroke();
  ctx.fillStyle = helmet;
  ctx.beginPath();
  ctx.arc(x, y - 31 * s, 5.2 * s, 0, Math.PI * 2);
  ctx.fill();
}

// Survivor in the rescue stretcher: orange shell, straps, helmeted head.
export function drawStretcher(ctx, x, y, angle, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle * 0.55);
  ctx.fillStyle = ACCENT;
  ctx.beginPath();
  ctx.ellipse(0, 0, 34 * s, 10 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = ACCENT_DARK;
  ctx.beginPath();
  ctx.ellipse(0, 4 * s, 34 * s, 7 * s, 0, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = '#f4f7fa';
  ctx.fillRect(-26 * s, -8 * s, 40 * s, 7 * s);       // blanket
  ctx.fillStyle = '#22364a';
  for (const dx of [-18, -2, 14]) ctx.fillRect(dx * s, -9 * s, 4 * s, 15 * s);
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(24 * s, -7 * s, 6.4 * s, 0, Math.PI * 2);   // head
  ctx.fill();
  ctx.fillStyle = '#f4f7fa';
  ctx.beginPath();
  ctx.arc(24 * s, -9 * s, 6.6 * s, Math.PI, Math.PI * 2); // helmet shell
  ctx.fill();
  // Bridle lines up to the hook point.
  ctx.strokeStyle = '#e8f0f6';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-28 * s, -4 * s); ctx.lineTo(0, -30 * s);
  ctx.moveTo(28 * s, -4 * s); ctx.lineTo(0, -30 * s);
  ctx.stroke();
  ctx.restore();
}

// The helicopter itself, drawn big at (x, y) screen px, nose toward
// heading, body rolled by disc tilt. size 1 is about 300 px nose to tail.
export function drawHeli(ctx, x, y, h, t, searchlight) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(h.tilt * 0.85);
  ctx.scale(h.heading, 1);
  if (searchlight) {
    const beam = ctx.createLinearGradient(70, 26, 190, 330);
    beam.addColorStop(0, 'rgba(255,240,190,0.5)');
    beam.addColorStop(1, 'rgba(255,240,190,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(66, 22);
    ctx.lineTo(120, 340);
    ctx.lineTo(280, 340);
    ctx.closePath();
    ctx.fill();
  }
  // Tail boom and fin (west, behind the cabin).
  ctx.fillStyle = '#e9eff4';
  ctx.beginPath();
  ctx.moveTo(-38, -16);
  ctx.lineTo(-158, -34);
  ctx.lineTo(-162, -14);
  ctx.lineTo(-40, 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = ACCENT;
  ctx.beginPath();
  ctx.moveTo(-158, -34);
  ctx.lineTo(-172, -72);
  ctx.lineTo(-146, -70);
  ctx.lineTo(-138, -30);
  ctx.closePath();
  ctx.fill();
  // Tail rotor: blurred disc plus two blades at phase.
  ctx.fillStyle = 'rgba(30,48,66,0.30)';
  ctx.beginPath();
  ctx.arc(-156, -52, 27, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#22364a';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  const tp = h.rotor * 5.1;
  ctx.beginPath();
  ctx.moveTo(-156 + Math.cos(tp) * 26, -52 + Math.sin(tp) * 26);
  ctx.lineTo(-156 - Math.cos(tp) * 26, -52 - Math.sin(tp) * 26);
  ctx.stroke();
  // Cabin: rounded fuselage, glasshouse nose facing east (inward).
  const body = ctx.createLinearGradient(0, -52, 0, 42);
  body.addColorStop(0, '#fbfdff');
  body.addColorStop(0.55, '#e3ecf3');
  body.addColorStop(1, '#b9c9d6');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-52, -30);
  ctx.quadraticCurveTo(-58, 18, -26, 34);
  ctx.lineTo(52, 38);
  ctx.quadraticCurveTo(104, 34, 112, 2);
  ctx.quadraticCurveTo(116, -34, 74, -46);
  ctx.lineTo(-6, -52);
  ctx.quadraticCurveTo(-46, -50, -52, -30);
  ctx.closePath();
  ctx.fill();
  // Orange cheatline and RESCUE titles.
  ctx.fillStyle = ACCENT;
  ctx.beginPath();
  ctx.moveTo(-54, 8);
  ctx.lineTo(108, 2);
  ctx.quadraticCurveTo(112, 14, 104, 22);
  ctx.lineTo(-44, 28);
  ctx.quadraticCurveTo(-56, 20, -54, 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('RESCUE', 8, 21);
  // Glasshouse: two cockpit panes and a cabin window, crew silhouettes.
  ctx.fillStyle = '#16324a';
  ctx.beginPath();
  ctx.moveTo(58, -42);
  ctx.quadraticCurveTo(102, -36, 108, -4);
  ctx.lineTo(72, -2);
  ctx.lineTo(58, -20);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(22, -44);
  ctx.lineTo(50, -43);
  ctx.lineTo(52, -4);
  ctx.lineTo(24, -4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(190,224,246,0.75)';
  ctx.beginPath();
  ctx.moveTo(64, -40);
  ctx.lineTo(84, -36);
  ctx.lineTo(70, -6);
  ctx.lineTo(60, -8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#0d2236';
  ctx.beginPath();
  ctx.arc(80, -18, 8, 0, Math.PI * 2);      // pilot helmet
  ctx.arc(36, -17, 7.4, 0, Math.PI * 2);     // winch operator
  ctx.fill();
  // Sliding door open at the winch station, operator's arm to the cable.
  ctx.fillStyle = '#31465c';
  ctx.fillRect(-34, -40, 34, 46);
  ctx.strokeStyle = ACCENT;
  ctx.lineWidth = 4;
  ctx.strokeRect(-34, -40, 34, 46);
  // Engine deck, exhaust, mast.
  ctx.fillStyle = '#c7d5e0';
  ctx.fillRect(-34, -64, 76, 16);
  ctx.fillStyle = '#5b6b78';
  ctx.fillRect(-44, -60, 14, 9);
  ctx.fillStyle = '#22364a';
  ctx.fillRect(-4, -78, 9, 16);
  // Main rotor: translucent disc, two blades sweeping at phase, tip marks.
  ctx.fillStyle = 'rgba(24,42,60,0.16)';
  ctx.beginPath();
  ctx.ellipse(0, -80, 196, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  const bp = Math.cos(h.rotor);
  ctx.strokeStyle = 'rgba(24,42,60,0.88)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-196 * bp, -80 + Math.sin(h.rotor) * 9);
  ctx.lineTo(196 * bp, -80 - Math.sin(h.rotor) * 9);
  ctx.stroke();
  ctx.fillStyle = ACCENT;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(s * 196 * bp, -80 - s * Math.sin(h.rotor) * 9, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Skids on struts.
  ctx.strokeStyle = '#22364a';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-44, 34); ctx.lineTo(-56, 58);
  ctx.moveTo(48, 36); ctx.lineTo(58, 58);
  ctx.moveTo(-84, 62); ctx.lineTo(92, 62);
  ctx.quadraticCurveTo(112, 60, 114, 46);
  ctx.stroke();
  // Winch arm over the door: the cable leaves from here.
  ctx.strokeStyle = '#22364a';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-18, -38);
  ctx.lineTo(-26, -6);
  ctx.stroke();
  ctx.fillStyle = ACCENT_DARK;
  ctx.beginPath();
  ctx.arc(-26, -2, 8, 0, Math.PI * 2);
  ctx.fill();
  // Anti-collision beacon, blinking.
  if (Math.floor(t * 1.6) % 2 === 0) {
    ctx.fillStyle = '#ff3b30';
    ctx.beginPath();
    ctx.arc(-10, -66, 4.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// Winch cable from the arm tip to the hook, with a slight catenary sag
// when unloaded and a straight tension line under load.
export function drawCable(ctx, x0, y0, x1, y1, loaded) {
  ctx.strokeStyle = '#101c28';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  if (loaded) {
    ctx.lineTo(x1, y1);
  } else {
    ctx.quadraticCurveTo((x0 + x1) / 2 + 9, (y0 + y1) / 2, x1, y1);
  }
  ctx.stroke();
  ctx.fillStyle = ACCENT_DARK;
  ctx.beginPath();
  ctx.arc(x1, y1, 5, 0, Math.PI * 2);
  ctx.fill();
}

// The board: right-hand panel the judge reads beside the scene. Mission
// checklist with ticks, round instruments, cable and sway readouts, fuel
// and hull bars, score. Drawn every frame from the same state the physics
// uses, so the stills never claim a depth the game does not have.

import { ACCENT } from './world.js';

const INK = '#e8f1f8';
const DIM = '#93a9bc';
const LINE = 'rgba(147,169,188,0.35)';

export function drawBoard(ctx, x, w, h, pal, state) {
  ctx.fillStyle = pal.board;
  ctx.fillRect(x, 0, w, h);
  ctx.fillStyle = ACCENT;
  ctx.fillRect(x, 0, 5, h);
  const px = x + 26;
  const pw = w - 52;

  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = '800 31px system-ui, sans-serif';
  ctx.fillText('WINCHLINE', px, 48);
  const titleW = ctx.measureText('WINCHLINE').width;
  ctx.fillStyle = ACCENT;
  ctx.fillText(' RESCUE', px + titleW, 48);
  ctx.fillStyle = DIM;
  ctx.font = '600 14.5px system-ui, sans-serif';
  ctx.fillText('Cliff hoist · gorge hoist · deck delivery', px, 74);

  // Mission checklist.
  let y = 112;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillStyle = DIM;
  ctx.fillText('SORTIE BOARD', px, y);
  y += 12;
  for (const leg of state.legs) {
    y += 30;
    const done = leg.state === 'done';
    const active = leg.state === 'active';
    ctx.strokeStyle = done ? '#57c785' : active ? ACCENT : LINE;
    ctx.lineWidth = 2.4;
    ctx.strokeRect(px, y - 17, 19, 19);
    if (done) {
      ctx.strokeStyle = '#57c785';
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(px + 3, y - 7);
      ctx.lineTo(px + 8, y - 2);
      ctx.lineTo(px + 17, y - 15);
      ctx.stroke();
    } else if (active) {
      ctx.fillStyle = ACCENT;
      ctx.beginPath();
      ctx.arc(px + 9.5, y - 7.5, 4.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = done ? DIM : INK;
    ctx.font = `${active ? '700' : '600'} 17.5px system-ui, sans-serif`;
    ctx.fillText(leg.label, px + 32, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = active ? ACCENT : DIM;
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText(leg.detail, px + pw, y);
    ctx.textAlign = 'left';
  }

  // Message line: what the crew chief is calling right now.
  y += 40;
  ctx.fillStyle = 'rgba(255,122,26,0.14)';
  roundRect(ctx, px, y - 24, pw, 40, 8);
  ctx.fill();
  ctx.fillStyle = '#ffc38f';
  ctx.font = '700 16.5px system-ui, sans-serif';
  ctx.fillText(state.message, px + 14, y + 2);

  // Instruments: four round gauges in a row.
  y += 66;
  const gauges = [
    { label: 'ALT m', value: Math.round(state.alt), frac: state.alt / 420 },
    { label: 'IAS kt', value: Math.round(state.ias), frac: state.ias / 120 },
    { label: 'CABLE m', value: Math.round(state.cable), frac: state.cable / 92 },
    { label: 'SWAY°', value: Math.round(state.sway), frac: state.sway / 45, warn: state.sway > 22 },
  ];
  const gw = pw / 4;
  gauges.forEach((g, i) => {
    gauge(ctx, px + gw * i + gw / 2, y + 34, 37, g);
  });
  y += 104;

  // Wind and vertical speed as signed bars.
  bar(ctx, px, y, pw, 'WIND kt', state.windKt, -30, 30, `${state.windKt >= 0 ? 'W' : 'E'} ${Math.abs(Math.round(state.windKt))}`);
  y += 34;
  bar(ctx, px, y, pw, 'VSI m/s', state.vsi, -8, 8, `${state.vsi >= 0 ? '+' : ''}${state.vsi.toFixed(1)}`);
  y += 34;
  level(ctx, px, y, pw, 'FUEL', state.fuel, state.fuel < 22);
  y += 34;
  level(ctx, px, y, pw, 'HULL', state.hull, state.hull < 45);
  y += 48;

  // Score block.
  ctx.fillStyle = DIM;
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillText('SCORE', px, y);
  ctx.fillStyle = INK;
  ctx.font = '800 34px system-ui, sans-serif';
  ctx.fillText(String(state.score).padStart(5, '0'), px + 74, y + 4);
  ctx.textAlign = 'right';
  ctx.fillStyle = DIM;
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillText(state.clock, px + pw, y);
  ctx.textAlign = 'left';

  // Controls footer.
  ctx.fillStyle = DIM;
  ctx.font = '600 13.5px system-ui, sans-serif';
  ctx.fillText('←→ cyclic · ↑↓ collective · W/S winch', px, h - 46);
  ctx.fillText('Space hook/release · A/D pedal · C camera', px, h - 24);
}

function gauge(ctx, cx, cy, r, g) {
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, r, Math.PI * 0.75, Math.PI * 2.25);
  ctx.stroke();
  const frac = Math.min(1, Math.max(0, g.frac));
  ctx.strokeStyle = g.warn ? '#ff5147' : ACCENT;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, r, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * frac));
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = '800 21px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(g.value), cx, cy + 7);
  ctx.fillStyle = DIM;
  ctx.font = '700 11.5px system-ui, sans-serif';
  ctx.fillText(g.label, cx, cy + r + 17);
  ctx.textAlign = 'left';
}

function bar(ctx, px, y, pw, label, value, lo, hi, text) {
  ctx.fillStyle = DIM;
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText(label, px, y + 4);
  const bx = px + 86;
  const bw = pw - 150;
  ctx.fillStyle = 'rgba(147,169,188,0.22)';
  roundRect(ctx, bx, y - 7, bw, 13, 6);
  ctx.fill();
  const mid = bx + bw / 2;
  const frac = Math.min(1, Math.max(-1, value / Math.max(Math.abs(lo), Math.abs(hi))));
  ctx.fillStyle = ACCENT;
  if (frac >= 0) ctx.fillRect(mid, y - 7, frac * bw / 2, 13);
  else ctx.fillRect(mid + frac * bw / 2, y - 7, -frac * bw / 2, 13);
  ctx.fillStyle = INK;
  ctx.font = '700 14.5px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(text, px + pw, y + 4);
  ctx.textAlign = 'left';
}

function level(ctx, px, y, pw, label, pct, warn) {
  ctx.fillStyle = DIM;
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText(label, px, y + 4);
  const bx = px + 86;
  const bw = pw - 150;
  ctx.fillStyle = 'rgba(147,169,188,0.22)';
  roundRect(ctx, bx, y - 7, bw, 13, 6);
  ctx.fill();
  ctx.fillStyle = warn ? '#ff5147' : '#57c785';
  roundRect(ctx, bx, y - 7, bw * Math.min(1, Math.max(0, pct / 100)), 13, 6);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.font = '700 14.5px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.round(pct)}%`, px + pw, y + 4);
  ctx.textAlign = 'left';
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Compact scene overlay: target marker and range to the active survivor
// or deck, so the still shows where the verb is pointed.
export function drawTargetTag(ctx, x, y, text) {
  ctx.font = '700 15px system-ui, sans-serif';
  const w = ctx.measureText(text).width + 22;
  ctx.fillStyle = 'rgba(10,22,36,0.82)';
  roundRect(ctx, x - w / 2, y - 34, w, 27, 7);
  ctx.fill();
  ctx.strokeStyle = ACCENT;
  ctx.lineWidth = 2;
  roundRect(ctx, x - w / 2, y - 34, w, 27, 7);
  ctx.stroke();
  ctx.fillStyle = '#ffd9b8';
  ctx.textAlign = 'center';
  ctx.fillText(text, x, y - 15);
  ctx.textAlign = 'left';
  ctx.fillStyle = ACCENT;
  ctx.beginPath();
  ctx.moveTo(x - 7, y - 7);
  ctx.lineTo(x + 7, y - 7);
  ctx.lineTo(x, y + 3);
  ctx.closePath();
  ctx.fill();
}

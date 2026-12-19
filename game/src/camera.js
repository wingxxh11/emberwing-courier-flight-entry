// Chase camera: the aircraft sits dead centre, facing into the valley, and
// the world is projected around it. Banking rolls the horizon the opposite
// way, pitching slides it up and down, so the pilot reads attitude from the
// terrain itself before ever glancing at the instruments.

export function makeCamera(width, height) {
  return { width, height, focal: height * 1.18, cx: width / 2, cy: height * 0.46 };
}

// Project a world point into screen space. Returns null behind the camera.
// `plane` gives position and heading; pitch and roll tilt the whole frame.
export function project(camera, plane, x, y, z) {
  const dx = x - plane.x;
  const dy = y - plane.y;
  const dz = z - plane.z;
  const heading = plane.headingDeg * Math.PI / 180;
  const forward = dx * Math.sin(heading) + dz * Math.cos(heading);
  const right = dx * Math.cos(heading) - dz * Math.sin(heading);
  if (forward < 8) return null;
  let sx = camera.cx + (right / forward) * camera.focal;
  let sy = camera.cy - ((dy + forward * Math.tan(plane.pitchDeg * Math.PI / 180 * 0.55)) / forward) * camera.focal;
  const roll = -plane.rollDeg * Math.PI / 180 * 0.55;
  const rx = sx - camera.cx;
  const ry = sy - camera.cy;
  sx = camera.cx + rx * Math.cos(roll) - ry * Math.sin(roll);
  sy = camera.cy + rx * Math.sin(roll) + ry * Math.cos(roll);
  return { x: sx, y: sy, depth: forward, scale: camera.focal / forward };
}

export function horizonY(camera, plane) {
  return camera.cy + Math.tan(plane.pitchDeg * Math.PI / 180 * 0.55) * camera.focal;
}

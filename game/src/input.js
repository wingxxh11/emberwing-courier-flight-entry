// Keyboard and mouse controls. Arrows pitch and bank, Shift and Control
// work the throttle, Space drops cargo, F toggles flaps, C swaps chase and
// cockpit cameras, and dragging the mouse steers for pilots who fly by hand.

export function makeInput(canvas, handlers) {
  const keys = new Set();
  const mouse = { down: false, dx: 0, dy: 0 };
  window.addEventListener("keydown", (event) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(event.code)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === "Space") handlers.dropCargo();
    if (event.code === "KeyF") handlers.toggleFlaps();
    if (event.code === "KeyC") handlers.toggleCamera();
    if (event.code === "KeyP") handlers.togglePause();
    if (event.code === "KeyM") handlers.toggleMute();
    if (event.code === "KeyR") handlers.restart();
    if (event.code === "Enter") handlers.confirm();
  });
  window.addEventListener("keyup", (event) => keys.delete(event.code));
  canvas.addEventListener("pointerdown", (event) => {
    mouse.down = true;
    mouse.dx = 0; mouse.dy = 0;
    mouse.x = event.clientX; mouse.y = event.clientY;
    handlers.confirm();
  });
  window.addEventListener("pointermove", (event) => {
    if (!mouse.down) return;
    mouse.dx = (event.clientX - mouse.x) / 160;
    mouse.dy = (event.clientY - mouse.y) / 160;
  });
  window.addEventListener("pointerup", () => {
    mouse.down = false;
    mouse.dx = 0; mouse.dy = 0;
  });

  return function readControls() {
    const bank = (keys.has("ArrowRight") || keys.has("KeyD") ? 1 : 0)
      - (keys.has("ArrowLeft") || keys.has("KeyA") ? 1 : 0)
      + Math.max(-1, Math.min(1, mouse.dx));
    const pitch = (keys.has("ArrowUp") || keys.has("KeyW") ? 1 : 0)
      - (keys.has("ArrowDown") || keys.has("KeyS") ? 1 : 0)
      - Math.max(-1, Math.min(1, mouse.dy));
    const throttle = (keys.has("ShiftLeft") || keys.has("ShiftRight") ? 1 : 0)
      - (keys.has("ControlLeft") || keys.has("ControlRight") ? 1 : 0);
    return {
      bank: Math.max(-1, Math.min(1, bank)),
      pitch: Math.max(-1, Math.min(1, pitch)),
      throttle,
    };
  };
}

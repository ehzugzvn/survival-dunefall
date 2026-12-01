// input.js — keyboard and mouse state, shared by the loop and the HUD.
// The game reads keys by name (WASD and arrows move, E gathers, C crafts,
// 1-5 use the hotbar, R restarts after game over) and mouse clicks for
// gathering and attacking the nearest thing in range.
export function createInput(canvas) {
  const input = {
    keys: new Set(),
    pressed: new Set(), // keys pressed since the last frame was consumed
    mouseX: 0,
    mouseY: 0,
    mouseDown: false,
    clicked: false, // a fresh click waiting to be consumed
    clickX: 0,
    clickY: 0,

    isDown(name) { return input.keys.has(name); },
    wasPressed(name) { return input.pressed.has(name); },
    // Take the click (if any) so the same click is never used twice.
    takeClick() {
      if (!input.clicked) return null;
      input.clicked = false;
      return { x: input.clickX, y: input.clickY };
    },
    endFrame() { input.pressed.clear(); },
  };

  window.addEventListener('keydown', (event) => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
      event.preventDefault();
    }
    if (!event.repeat) input.pressed.add(key);
    input.keys.add(key);
  });
  window.addEventListener('keyup', (event) => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    input.keys.delete(key);
  });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = (event.clientX - rect.left) * (canvas.width / rect.width);
    input.mouseY = (event.clientY - rect.top) * (canvas.height / rect.height);
  });
  canvas.addEventListener('mousedown', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = (event.clientX - rect.left) * (canvas.width / rect.width);
    input.mouseY = (event.clientY - rect.top) * (canvas.height / rect.height);
    input.mouseDown = true;
    input.clicked = true;
    input.clickX = input.mouseX;
    input.clickY = input.mouseY;
  });
  window.addEventListener('mouseup', () => { input.mouseDown = false; });
  return input;
}

// Amberline GP — input: keyboard state and mouse clicks, kept in one place
// so the game logic never touches a DOM event directly. One job: what the
// player is pressing right now.

export function makeInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  let mouse = { x: 0, y: 0, clicked: false };

  function code(e) {
    return e.code;
  }

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!keys.has(e.code)) pressed.add(e.code);
    keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());
  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouse = { x: (e.clientX - rect.left) * (canvas.width / rect.width), y: (e.clientY - rect.top) * (canvas.height / rect.height), clicked: true };
  });

  function down(...codes) {
    return codes.some((c) => keys.has(c));
  }

  /** True only on the frame the key went down; cleared each frame by main. */
  function wasPressed(...codes) {
    return codes.some((c) => pressed.has(c));
  }

  function clearPressed() {
    pressed.clear();
    mouse.clicked = false;
  }

  /** Driving: steer -1..1, throttle 0..1, brake bool, from arrows or WASD. */
  function drive() {
    const left = down('ArrowLeft', 'KeyA');
    const right = down('ArrowRight', 'KeyD');
    const up = down('ArrowUp', 'KeyW');
    const dn = down('ArrowDown', 'KeyS');
    return {
      steer: (right ? 1 : 0) - (left ? 1 : 0),
      throttle: up ? 1 : 0,
      brake: dn,
    };
  }

  return { down, wasPressed, clearPressed, drive, get mouse() { return mouse; } };
}

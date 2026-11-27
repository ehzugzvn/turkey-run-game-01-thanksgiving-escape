// input.js — keyboard + mouse input with frame-aware "just pressed" edges.
// The game polls isDown() every fixed step and isJustPressed() for one-shot
// actions (start, dash, restart); clearJustPressed() runs once per frame so
// a single key press can never fire twice.
export function createInput(canvas) {
  const down = new Set();
  const justPressed = new Set();
  const mouse = { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 };

  function codeOf(event) {
    return event.code;
  }

  function onKeyDown(event) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) justPressed.add(event.code);
    down.add(event.code);
  }

  function onKeyUp(event) {
    down.delete(event.code);
  }

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function onMouseMove(event) {
    const p = canvasPoint(event);
    mouse.x = p.x;
    mouse.y = p.y;
  }

  function onMouseDown(event) {
    const p = canvasPoint(event);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.clicked = true;
    mouse.clickX = p.x;
    mouse.clickY = p.y;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);

  // Movement keys held right now, as a normalized {x, y} direction.
  function moveDirection() {
    let x = 0;
    let y = 0;
    if (down.has('ArrowLeft') || down.has('KeyA')) x -= 1;
    if (down.has('ArrowRight') || down.has('KeyD')) x += 1;
    if (down.has('ArrowUp') || down.has('KeyW')) y -= 1;
    if (down.has('ArrowDown') || down.has('KeyS')) y += 1;
    if (x !== 0 && y !== 0) {
      const len = Math.hypot(x, y);
      x /= len;
      y /= len;
    }
    return { x, y };
  }

  return {
    mouse,
    isDown(code) {
      return down.has(code);
    },
    isJustPressed(code) {
      return justPressed.has(code);
    },
    // True when any of these codes was pressed since the last clear.
    anyJustPressed(codes) {
      return codes.some((code) => justPressed.has(code));
    },
    // A dash is Shift (either side) or a mouse click.
    dashPressed() {
      return justPressed.has('ShiftLeft') || justPressed.has('ShiftRight') || mouse.clicked;
    },
    // The turkey dashes toward the mouse when clicked, else in its move dir.
    dashTarget() {
      if (mouse.clicked) return { x: mouse.clickX, y: mouse.clickY };
      return null;
    },
    moveDirection,
    clearJustPressed() {
      justPressed.clear();
      mouse.clicked = false;
    },
  };
}

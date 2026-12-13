// Keyboard, mouse and touch, folded into one input snapshot per frame: held directions, the
// big hold button (Space / mouse / touch — charge, strike, reel), edge presses for jigging and
// menus, and the pointer position for aiming. P pauses, M mutes; main.js reads those edges.

export function createInput(canvas, view) {
  const keys = new Set();
  const pointer = { x: 0, y: 0, down: false, seen: false };
  let pressedEdge = false;
  let confirmEdge = false;
  let pauseEdge = false;
  let muteEdge = false;
  let upEdge = false;
  let downEdge = false;
  let holdStart = 0;

  function toView(event) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / view.width, rect.height / view.height);
    const ox = (rect.width - view.width * scale) / 2;
    const oy = (rect.height - view.height * scale) / 2;
    return {
      x: (event.clientX - rect.left - ox) / scale,
      y: (event.clientY - rect.top - oy) / scale,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'Space') pressedEdge = true;
    if (event.code === 'Enter') confirmEdge = true;
    if (event.code === 'KeyP' || event.code === 'Escape') pauseEdge = true;
    if (event.code === 'KeyM') muteEdge = true;
    if (event.code === 'ArrowUp' || event.code === 'KeyW') upEdge = true;
    if (event.code === 'ArrowDown' || event.code === 'KeyS') downEdge = true;
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => { keys.clear(); pointer.down = false; });

  canvas.addEventListener('pointermove', (event) => {
    const p = toView(event);
    pointer.x = p.x; pointer.y = p.y; pointer.seen = true;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = toView(event);
    pointer.x = p.x; pointer.y = p.y; pointer.seen = true;
    pointer.down = true;
    pressedEdge = true;
    confirmEdge = true;
    canvas.setPointerCapture?.(event.pointerId);
  });
  const release = () => { pointer.down = false; };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  return {
    // Snapshot for one fixed step; edges are consumed by reading.
    read(now) {
      const hold = keys.has('Space') || pointer.down;
      if (hold && holdStart === 0) holdStart = now;
      if (!hold) holdStart = 0;
      const snapshot = {
        left: keys.has('ArrowLeft') || keys.has('KeyA'),
        right: keys.has('ArrowRight') || keys.has('KeyD'),
        up: keys.has('ArrowUp') || keys.has('KeyW'),
        down: keys.has('ArrowDown') || keys.has('KeyS'),
        upPressed: upEdge,
        downPressed: downEdge,
        hold,
        heldFor: hold ? now - holdStart : 0,
        pressed: pressedEdge,
        confirm: confirmEdge,
        aimAt: pointer.seen && !pointer.down ? { x: pointer.x, y: pointer.y } : null,
      };
      pressedEdge = false;
      confirmEdge = false;
      upEdge = false;
      downEdge = false;
      return snapshot;
    },
    readPause() { const v = pauseEdge; pauseEdge = false; return v; },
    readMute() { const v = muteEdge; muteEdge = false; return v; },
  };
}

// Pointer and keyboard input for an arcade soccer game. Movement keys are held down
// and read every frame; clicks are queued as logical points and taken once by the
// loop, so a click between two frames is never lost and never counted twice. Space
// shoots, R restarts, Enter starts.

export const ACTION_START = 1;
export const ACTION_SHOOT = 2;

export function createInput(canvas, toLogical) {
  const clicks = [];
  const keys = { left: false, right: false, up: false, down: false };
  let hover = null;
  let actions = 0;

  function updateHover(clientX, clientY) {
    const p = toLogical(clientX, clientY);
    hover = { x: p.x, y: p.y };
  }

  canvas.addEventListener('pointermove', (event) => updateHover(event.clientX, event.clientY));
  canvas.addEventListener('pointerdown', (event) => {
    updateHover(event.clientX, event.clientY);
    const p = toLogical(event.clientX, event.clientY);
    clicks.push(p);
  });
  window.addEventListener('keydown', (event) => {
    switch (event.code) {
      case 'ArrowLeft':
      case 'KeyA':
        keys.left = true;
        event.preventDefault();
        break;
      case 'ArrowRight':
      case 'KeyD':
        keys.right = true;
        event.preventDefault();
        break;
      case 'ArrowUp':
      case 'KeyW':
        keys.up = true;
        event.preventDefault();
        break;
      case 'ArrowDown':
      case 'KeyS':
        keys.down = true;
        event.preventDefault();
        break;
      case 'Space':
        if (!event.repeat) actions |= ACTION_SHOOT;
        event.preventDefault();
        break;
      case 'Enter':
        if (!event.repeat) actions |= ACTION_START;
        break;
      case 'KeyR':
        if (!event.repeat) actions |= ACTION_START;
        break;
      default:
        break;
    }
  });
  window.addEventListener('keyup', (event) => {
    switch (event.code) {
      case 'ArrowLeft':
      case 'KeyA':
        keys.left = false;
        break;
      case 'ArrowRight':
      case 'KeyD':
        keys.right = false;
        break;
      case 'ArrowUp':
      case 'KeyW':
        keys.up = false;
        break;
      case 'ArrowDown':
      case 'KeyS':
        keys.down = false;
        break;
      default:
        break;
    }
  });

  return {
    /** The latest hovered point in logical coordinates, or null before any pointer move. */
    hover() {
      return hover;
    },
    /** The held movement keys, as {left, right, up, down}. */
    keys() {
      return keys;
    },
    /** The clicked points since the last call, in logical coordinates. */
    takeClicks() {
      return clicks.splice(0, clicks.length);
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}

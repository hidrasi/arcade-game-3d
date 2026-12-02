// Input keyboard + mouse. Satu sumber kebenaran untuk tombol yang ditekan.
export function createInput(canvas) {
  const keys = new Set();
  const state = {
    keys,
    mouseX: 0,
    mouseY: 0,
    mouseActive: false,
    mouseDown: false,
    // Callback sekali tekan — diisi game.js (enter mulai, R restart, P jeda, M bisu).
    onPress: null,
  };

  const down = (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!keys.has(e.code)) state.onPress?.(e.code);
    keys.add(e.code);
  };
  const up = (e) => keys.delete(e.code);
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    state.mouseX = (e.clientX - rect.left) / rect.width;
    state.mouseY = (e.clientY - rect.top) / rect.height;
    state.mouseActive = true;
  });
  canvas.addEventListener('mousedown', () => { state.mouseDown = true; });
  window.addEventListener('mouseup', () => { state.mouseDown = false; });

  state.axisX = () => (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0);
  state.axisZ = () => (keys.has('ArrowUp') || keys.has('KeyW') ? 1 : 0) - (keys.has('ArrowDown') || keys.has('KeyS') ? 1 : 0);
  state.firing = () => keys.has('Space') || state.mouseDown;
  return state;
}

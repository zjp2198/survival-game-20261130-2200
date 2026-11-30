// Emberfall Hollow — keyboard and mouse input.
// One clear job: turn raw browser events into one tidy input state the world reads.
export function createInput(canvas) {
  const input = {
    up: false,
    down: false,
    left: false,
    right: false,
    sprint: false,
    swingQueued: false,
    interactQueued: false,
    eatQueued: false,
    cookQueued: false,
    craftFireQueued: false,
    craftTorchQueued: false,
    craftSpearQueued: false,
    craftBandageQueued: false,
    feedFireQueued: false,
    restartQueued: false,
    startQueued: false,
    mouseX: 0,
    mouseY: 0,
    mouseDown: false,
    clickedHudButton: null,
    anyKey: false,
  };

  const keyMap = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
    ShiftLeft: 'sprint', ShiftRight: 'sprint',
  };

  function onKeyDown(event) {
    input.anyKey = true;
    const field = keyMap[event.code];
    if (field) input[field] = true;
    if (event.code === 'Space') { input.swingQueued = true; event.preventDefault(); }
    if (event.code === 'KeyE') input.interactQueued = true;
    if (event.code === 'Digit1') input.eatQueued = true;
    if (event.code === 'KeyC') input.cookQueued = true;
    if (event.code === 'Digit3') input.craftFireQueued = true;
    if (event.code === 'Digit4') input.craftTorchQueued = true;
    if (event.code === 'Digit5') input.craftSpearQueued = true;
    if (event.code === 'Digit2') input.craftBandageQueued = true;
    if (event.code === 'KeyQ') input.feedFireQueued = true;
    if (event.code === 'KeyR') input.restartQueued = true;
    if (event.code === 'Enter') input.startQueued = true;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
  }

  function onKeyUp(event) {
    const field = keyMap[event.code];
    if (field) input[field] = false;
  }

  function onMouseMove(event) {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = (event.clientX - rect.left) * (canvas.width / rect.width);
    input.mouseY = (event.clientY - rect.top) * (canvas.height / rect.height);
  }

  function onMouseDown(event) {
    onMouseMove(event);
    input.mouseDown = true;
    input.swingQueued = true;
  }

  function onMouseUp() {
    input.mouseDown = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);

  input.consumeQueues = function consumeQueues() {
    const queued = {
      swing: input.swingQueued,
      interact: input.interactQueued,
      eat: input.eatQueued,
      cook: input.cookQueued,
      craftFire: input.craftFireQueued,
      craftTorch: input.craftTorchQueued,
      craftSpear: input.craftSpearQueued,
      craftBandage: input.craftBandageQueued,
      feedFire: input.feedFireQueued,
      restart: input.restartQueued,
      start: input.startQueued,
    };
    input.swingQueued = false;
    input.interactQueued = false;
    input.eatQueued = false;
    input.cookQueued = false;
    input.craftFireQueued = false;
    input.craftTorchQueued = false;
    input.craftSpearQueued = false;
    input.craftBandageQueued = false;
    input.feedFireQueued = false;
    input.restartQueued = false;
    input.startQueued = false;
    return queued;
  };

  return input;
}

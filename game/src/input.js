// input.js — mouse + keyboard. The game is played with one button:
// press and hold to charge a cast, release to throw; click to hook;
// hold to reel, release to slacken. Keys: 1-5 spots, B bait, R rod,
// P pause, M mute, N next day on the day-end screen.
export function bindInput(canvas, game) {
  let mouseDown = false;

  function pos(e) {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (canvas.width / r.width), y: (e.clientY - r.top) * (canvas.height / r.height) };
  }

  canvas.addEventListener('mousedown', (e) => {
    e.preventDefault();
    mouseDown = true;
    game.onPress(pos(e));
  });
  window.addEventListener('mouseup', (e) => {
    if (!mouseDown) return;
    mouseDown = false;
    game.onRelease(pos(e));
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('mousemove', (e) => game.onMove(pos(e)));

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    if (k === ' ') { e.preventDefault(); game.onActionKey(); }
    else if (k === 'p') game.togglePause();
    else if (k === 'm') game.toggleMute();
    else if (k === 'r') game.cycleRod();
    else if (k === 'b') game.cycleBait();
    else if (k === 'n') game.onNextDayKey();
    else if (['1', '2', '3', '4', '5'].includes(k)) game.selectSpot(+k - 1);
  });
  return { isMouseDown: () => mouseDown };
}

// SPDX-License-Identifier: MIT

export const stepMs = 1000 / 60;
export const maxStepsPerFrame = 5;

// The simulation advances at 60 Hz, while drawing follows the display refresh rate.
export function createFixedStepper(update, draw, maxSteps = maxStepsPerFrame) {
  if (typeof update !== "function" || typeof draw !== "function") {
    throw new TypeError("The simulation needs update and draw functions");
  }
  if (!Number.isInteger(maxSteps) || maxSteps < 1) {
    throw new RangeError("maxSteps must be a positive integer");
  }

  let previous = null;
  let accumulated = 0;
  return function frame(now) {
    if (!Number.isFinite(now)) throw new TypeError("Frame timestamp must be finite");
    if (previous !== null) {
      const elapsed = Math.max(0, now - previous);
      // Discard excess elapsed time after a pause instead of running indefinitely.
      accumulated = Math.min(accumulated + elapsed, maxSteps * stepMs);
      let steps = 0;
      while (accumulated + 1e-9 >= stepMs && steps < maxSteps) {
        update();
        accumulated = Math.max(0, accumulated - stepMs);
        steps++;
      }
    }
    previous = previous === null ? now : Math.max(previous, now);
    draw();
  };
}

export function startFixedLoop(update, draw) {
  const frame = createFixedStepper(update, draw);
  function loop(timestamp) {
    frame(timestamp);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}

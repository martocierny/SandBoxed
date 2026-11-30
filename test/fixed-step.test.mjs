// SPDX-License-Identifier: MIT
import test from "node:test";
import assert from "node:assert/strict";
import { createFixedStepper, stepMs } from "../public/js/fixed-step.js";
import { pose } from "../public/js/behavior.js";

function simulatedFrames(rate, seconds = 1) {
  const timestamps = [];
  for (let frame = 0; frame <= rate * seconds; frame++) {
    timestamps.push(frame * 1000 / rate);
  }
  return timestamps;
}

for (const rate of [30, 60, 120, 144]) {
  test("simulation advances 60 steps per second at " + rate + " Hz", () => {
    let steps = 0;
    let drawings = 0;
    const frame = createFixedStepper(() => { steps++; }, () => { drawings++; });
    for (const timestamp of simulatedFrames(rate)) frame(timestamp);
    assert.equal(steps, 60);
    assert.equal(drawings, rate + 1);
  });
}

test("the first frame draws without advancing simulation time", () => {
  let steps = 0;
  let drawings = 0;
  const frame = createFixedStepper(() => { steps++; }, () => { drawings++; });
  frame(100);
  assert.equal(steps, 0);
  assert.equal(drawings, 1);
});

test("long pauses advance no more than five steps in one frame", () => {
  let steps = 0;
  const frame = createFixedStepper(() => { steps++; }, () => {});
  frame(0);
  frame(10000);
  assert.equal(steps, 5);
  frame(10000 + stepMs);
  assert.equal(steps, 6);
});

test("out-of-order timestamps do not count time twice", () => {
  let steps = 0;
  const frame = createFixedStepper(() => { steps++; }, () => {});
  frame(0);
  frame(stepMs);
  frame(stepMs / 2);
  frame(stepMs * 2);
  assert.equal(steps, 2);
});

test("a sub-step interval redraws without updating", () => {
  let steps = 0;
  let drawings = 0;
  const frame = createFixedStepper(() => { steps++; }, () => { drawings++; });
  frame(0);
  frame(stepMs / 2);
  assert.equal(steps, 0);
  assert.equal(drawings, 2);
});

test("invalid catch-up limits are rejected", () => {
  assert.throws(() => createFixedStepper(() => {}, () => {}, 0), RangeError);
  assert.throws(() => createFixedStepper(() => {}, () => {}, 1.5), RangeError);
});

test("simulation update and draw callbacks are required", () => {
  assert.throws(() => createFixedStepper(null, () => {}), TypeError);
  assert.throws(() => createFixedStepper(() => {}, null), TypeError);
});

for (const rate of [60, 144]) {
  test("fast blinking stays at three cycles per second at " + rate + " Hz", () => {
    const object = {
      time: 0,
      move: { type: "none" },
      effects: [{ type: "blink", speed: 10 }],
      actions: []
    };
    let hidden = false;
    let blinkStarts = 0;
    const frame = createFixedStepper(
      () => { object.time++; },
      () => {
        const nextHidden = pose(object).hidden;
        if (nextHidden && !hidden) blinkStarts++;
        hidden = nextHidden;
      }
    );
    for (const timestamp of simulatedFrames(rate)) frame(timestamp);
    assert.equal(object.time, 60);
    assert.equal(blinkStarts, 3);
  });
}

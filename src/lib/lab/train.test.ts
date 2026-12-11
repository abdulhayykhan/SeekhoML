import { describe, expect, it } from "vitest";

import {
  TRAIN_STEP_CAP,
  computeTrainMechanics,
  describeLossStatus,
  runGradientDescentToEnd,
} from "./train";
import {
  createLinearRegressionState,
  linearRegression,
} from "@/lib/models/linear";
import type { Dataset } from "@/lib/models/types";

const POINTS = [
  { x: 0, y: 1 },
  { x: 1, y: 2.8 },
  { x: 2, y: 5.2 },
  { x: 3, y: 6.9 },
  { x: 4, y: 9.1 },
  { x: 5, y: 10.8 },
];

function dataset(): Dataset {
  return POINTS.map((point) => ({ x: [point.x], y: point.y }));
}

describe("computeTrainMechanics", () => {
  it("shows the forward pass, loss, gradients, and update of the first step", () => {
    const before = createLinearRegressionState({ slope: 0, intercept: 0 });
    const result = linearRegression.trainStep(before, dataset(), {
      learningRate: 0.01,
    });

    const mechanics = computeTrainMechanics(before, result, POINTS, 0.01);

    expect(mechanics.step).toBe(1);
    expect(mechanics.beforeSlope).toBe(0);
    expect(mechanics.beforeIntercept).toBe(0);
    // At m = 0, c = 0 every prediction is 0, so each error is y and the
    // squared errors are 1, 7.84, 27.04, 47.61, 82.81, 116.64.
    expect(mechanics.rows).toHaveLength(6);
    expect(mechanics.rows[0].prediction).toBe(0);
    expect(mechanics.rows[0].error).toBe(1);
    expect(mechanics.rows[0].squaredError).toBe(1);
    expect(mechanics.rows[5].x).toBe(5);
    expect(mechanics.rows[5].y).toBe(10.8);
    expect(mechanics.rows[5].prediction).toBe(0);
    expect(mechanics.rows[5].error).toBe(10.8);
    // 10.8 squared is 116.64, up to floating point error.
    expect(mechanics.rows[5].squaredError).toBeCloseTo(116.64, 10);
    expect(mechanics.squaredErrorTotal).toBeCloseTo(282.94, 2);
    expect(mechanics.lossBefore).toBeCloseTo(47.16, 2);
    expect(mechanics.gradientSlope).toBeCloseTo(-41.43, 2);
    expect(mechanics.gradientIntercept).toBeCloseTo(-11.93, 2);
    expect(mechanics.learningRate).toBe(0.01);
    expect(mechanics.nextSlope).toBeCloseTo(0.4143, 4);
    expect(mechanics.nextIntercept).toBeCloseTo(0.1193, 4);
    expect(mechanics.lossAfter).toBeCloseTo(30.4005, 4);
  });

  it("shows the diverged update for a too-high learning rate", () => {
    const before = createLinearRegressionState({ slope: 0, intercept: 0 });
    const result = linearRegression.trainStep(before, dataset(), {
      learningRate: 1,
    });

    const mechanics = computeTrainMechanics(before, result, POINTS, 1);

    expect(mechanics.step).toBe(1);
    expect(mechanics.nextSlope).toBeCloseTo(41.4333, 4);
    expect(mechanics.nextIntercept).toBeCloseTo(11.9333, 4);
    // The step overshoots the best line, so the loss jumps from 47.16
    // to 16539.23 instead of falling.
    expect(mechanics.lossAfter).toBeCloseTo(16539.23, 2);
    expect(mechanics.lossAfter).toBeGreaterThan(mechanics.lossBefore);
  });
});

describe("describeLossStatus", () => {
  it("says no training has happened yet with only the starting loss", () => {
    const status = describeLossStatus([47.16]);

    expect(status.kind).toBe("none");
    expect(status.text).toMatch(/No training yet/);
  });

  it("says the loss is falling well after a good step", () => {
    const status = describeLossStatus([47.16, 30.4005]);

    expect(status.kind).toBe("falling");
    expect(status.text).toMatch(/falling well/);
    expect(status.text).toMatch(/47.16/);
    expect(status.text).toMatch(/30.40/);
    expect(status.text).toMatch(/1 step/);
  });

  it("says the loss is falling well after several steps", () => {
    const status = describeLossStatus([47.16, 30.4005, 22.5, 17.1]);

    expect(status.kind).toBe("falling");
    expect(status.text).toMatch(/3 steps/);
  });

  it("says the loss has stopped improving when it barely moves", () => {
    const status = describeLossStatus([1.0, 0.9995]);

    expect(status.kind).toBe("stalled");
    expect(status.text).toMatch(/stopped improving/);
  });

  it("says the loss is growing when the last step made it worse", () => {
    const status = describeLossStatus([47.16, 16539.23]);

    expect(status.kind).toBe("diverging");
    expect(status.text).toMatch(/growing/);
    expect(status.text).toMatch(/overshot/);
  });
});

describe("TRAIN_STEP_CAP", () => {
  it("caps Play at 100 steps", () => {
    expect(TRAIN_STEP_CAP).toBe(100);
  });
});

describe("runGradientDescentToEnd, Phase 4 Step 4.1", () => {
  it("runs every step to the cap, with the independently worked out end", () => {
    const run = runGradientDescentToEnd(
      createLinearRegressionState({ slope: 0, intercept: 0 }),
      (state) =>
        linearRegression.trainStep(state, dataset(), { learningRate: 0.01 }),
    );

    expect(run.diverged).toBe(false);
    expect(run.state.step).toBe(TRAIN_STEP_CAP);
    expect(run.state.lossHistory).toHaveLength(TRAIN_STEP_CAP);
    // Worked out step by step outside the model module: 100 steps at
    // learning rate 0.01 from m = 0, c = 0 end near m = 2.0513,
    // c = 0.7725, MSE 0.0377, close to the least squares line.
    expect(run.state.parameters.slope).toBeCloseTo(2.0513, 4);
    expect(run.state.parameters.intercept).toBeCloseTo(0.7725, 4);
    expect(run.lastResult?.loss).toBeCloseTo(0.0377, 4);
    expect(run.lastBefore?.step).toBe(TRAIN_STEP_CAP - 1);
  });

  it("stops at the step that grows the loss instead of running away", () => {
    const run = runGradientDescentToEnd(
      createLinearRegressionState({ slope: 0, intercept: 0 }),
      (state) =>
        linearRegression.trainStep(state, dataset(), { learningRate: 1 }),
    );

    expect(run.diverged).toBe(true);
    expect(run.state.step).toBe(1);
    expect(run.lastResult?.loss).toBeCloseTo(16539.23, 2);
  });

  it("runs no step when already at the cap", () => {
    const atCap = {
      ...createLinearRegressionState({ slope: 2, intercept: 1 }),
      step: TRAIN_STEP_CAP,
    };
    const run = runGradientDescentToEnd(atCap, (state) =>
      linearRegression.trainStep(state, dataset(), { learningRate: 0.01 }),
    );

    expect(run.state).toBe(atCap);
    expect(run.lastResult).toBeNull();
    expect(run.diverged).toBe(false);
  });
});

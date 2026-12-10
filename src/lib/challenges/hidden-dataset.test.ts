import { describe, expect, it } from "vitest";

import {
  HIDDEN_DATASET,
  HIDDEN_DATASET_POINTS,
  computeHiddenLoss,
} from "./hidden-dataset";
import {
  createLinearRegressionState,
  linearRegression,
} from "@/lib/models/linear";

describe("hidden dataset", () => {
  it("is exactly the points from the spec, on y = x + 1", () => {
    expect(HIDDEN_DATASET_POINTS).toEqual([
      { x: 0, y: 1 },
      { x: 1, y: 2 },
      { x: 2, y: 3 },
      { x: 3, y: 4 },
    ]);
    expect(HIDDEN_DATASET).toEqual([
      { x: [0], y: 1 },
      { x: [1], y: 2 },
      { x: [2], y: 3 },
      { x: [3], y: 4 },
    ]);
    for (const point of HIDDEN_DATASET_POINTS) {
      expect(point.y).toBe(point.x + 1);
    }
  });

  it("has MSE 0 for the perfect fit m = 1, c = 1", () => {
    expect(computeHiddenLoss(1, 1)).toBe(0);
  });

  it("has MSE 7.5 for the starting line m = 0, c = 0", () => {
    expect(computeHiddenLoss(0, 0)).toBe(7.5);
  });

  it("has MSE 3.5 for the visible fit m = 2, c = 1", () => {
    // The visible points are fitted well by m = 2, c = 1 (MSE 0.02),
    // but that line misses the hidden points badly.
    expect(computeHiddenLoss(2, 1)).toBe(3.5);
  });

  it("passes the 0.05 target for a line close to m = 1, c = 1", () => {
    expect(computeHiddenLoss(1.1, 0.9)).toBeCloseTo(0.015, 10);
    expect(computeHiddenLoss(1.1, 0.9)).toBeLessThan(0.05);
  });

  it("fails the 0.05 target for the least squares fit of the visible points", () => {
    // Least squares fit of the six visible lab points.
    const slope = 1.9886;
    const intercept = 0.9952;
    expect(computeHiddenLoss(slope, intercept)).toBeGreaterThan(0.05);
  });

  it("is fittable by training on the hidden points alone in 40 steps", () => {
    // The spec bound: from m = 0, c = 0 at learning rate 0.01,
    // training on the hidden dataset reaches MSE below 0.05 in
    // 40 steps, inside the 50 step limit.
    let state = createLinearRegressionState({ slope: 0, intercept: 0 });
    let steps = 0;
    let loss = linearRegression.loss(state, HIDDEN_DATASET);
    while (loss >= 0.05 && steps < 50) {
      const result = linearRegression.trainStep(state, HIDDEN_DATASET, {
        learningRate: 0.01,
      });
      state = result.state;
      loss = result.loss;
      steps += 1;
    }
    expect(steps).toBe(40);
    expect(loss).toBeLessThan(0.05);
  });

  it("is still above 0.05 after 39 steps, so 40 is the first passing step", () => {
    let state = createLinearRegressionState({ slope: 0, intercept: 0 });
    let loss = linearRegression.loss(state, HIDDEN_DATASET);
    for (let index = 0; index < 39; index += 1) {
      const result = linearRegression.trainStep(state, HIDDEN_DATASET, {
        learningRate: 0.01,
      });
      state = result.state;
      loss = result.loss;
    }
    expect(loss).toBeGreaterThanOrEqual(0.05);
  });
});

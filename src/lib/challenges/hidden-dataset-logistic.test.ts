import { describe, expect, it } from "vitest";

import {
  HIDDEN_DATASET,
  HIDDEN_DATASET_POINTS,
  computeHiddenLogLoss,
} from "./hidden-dataset-logistic";
import {
  createLogisticRegressionState,
  logisticRegression,
} from "@/lib/models/logistic";

describe("hidden dataset for logistic regression", () => {
  it("is exactly the points from the spec, separated between 1 and 2", () => {
    expect(HIDDEN_DATASET_POINTS).toEqual([
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 2, y: 1 },
      { x: 3, y: 1 },
    ]);
    expect(HIDDEN_DATASET).toEqual([
      { x: [0], y: 0 },
      { x: [1], y: 0 },
      { x: [2], y: 1 },
      { x: [3], y: 1 },
    ]);
  });

  it("has log loss 0.69315 for the starting boundary w = 0, b = 0", () => {
    expect(computeHiddenLogLoss(0, 0)).toBeCloseTo(0.69315, 4);
  });

  it("has log loss 0.696 for the visible fit w = 1, b = -3.5", () => {
    // The visible points are fitted well by w = 1, b = -3.5
    // (log loss 0.196), but that boundary misses the hidden points.
    expect(computeHiddenLogLoss(1, -3.5)).toBeCloseTo(0.696, 3);
  });

  it("passes the 0.20 target for a slider fit w = 2, b = -3", () => {
    expect(computeHiddenLogLoss(2, -3)).toBeCloseTo(0.1809, 4);
    expect(computeHiddenLogLoss(2, -3)).toBeLessThan(0.2);
  });

  it("fails the 0.20 target for the visible line trained 100 steps", () => {
    // Training on the eight visible lab points at learning rate 0.5
    // for 100 steps gives w = 1.2152, b = -3.8797.
    expect(computeHiddenLogLoss(1.2152, -3.8797)).toBeGreaterThan(0.2);
  });

  it("is fittable by training on the hidden points alone in 27 steps at learning rate 1", () => {
    // The spec bound: from w = 0, b = 0 at learning rate 1,
    // training on the hidden dataset reaches log loss below 0.20 in
    // 27 steps, inside the 50 step limit.
    let state = createLogisticRegressionState({ weight: 0, bias: 0 });
    let steps = 0;
    let loss = logisticRegression.loss(state, HIDDEN_DATASET);
    while (loss >= 0.2 && steps < 50) {
      const result = logisticRegression.trainStep(state, HIDDEN_DATASET, {
        learningRate: 1,
      });
      state = result.state;
      loss = result.loss;
      steps += 1;
    }
    expect(steps).toBe(27);
    expect(loss).toBeLessThan(0.2);
  });

  it("is still above 0.20 after 26 steps, so 27 is the first passing step", () => {
    let state = createLogisticRegressionState({ weight: 0, bias: 0 });
    let loss = logisticRegression.loss(state, HIDDEN_DATASET);
    for (let index = 0; index < 26; index += 1) {
      const result = logisticRegression.trainStep(state, HIDDEN_DATASET, {
        learningRate: 1,
      });
      state = result.state;
      loss = result.loss;
    }
    expect(loss).toBeGreaterThanOrEqual(0.2);
  });
});

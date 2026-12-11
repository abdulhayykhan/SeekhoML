import { describe, expect, it } from "vitest";

import { computeLogisticTrainMechanics } from "./train-logistic";
import {
  createLogisticRegressionState,
  logisticRegression,
} from "@/lib/models/logistic";
import type { Dataset } from "@/lib/models/types";

const LAB_POINTS = [
  { x: 0, y: 0 },
  { x: 1, y: 0 },
  { x: 2, y: 0 },
  { x: 3, y: 0 },
  { x: 4, y: 1 },
  { x: 5, y: 1 },
  { x: 6, y: 1 },
  { x: 7, y: 1 },
];

function toDataset(points: { x: number; y: number }[]): Dataset {
  return points.map((point) => ({ x: [point.x], y: point.y }));
}

describe("computeLogisticTrainMechanics", () => {
  it("matches hand computed values for the first step at learning rate 0.5", () => {
    const before = createLogisticRegressionState({ weight: 0, bias: 0 });
    const result = logisticRegression.trainStep(
      before,
      toDataset(LAB_POINTS),
      { learningRate: 0.5 },
    );
    const mechanics = computeLogisticTrainMechanics(
      before,
      result,
      LAB_POINTS,
      0.5,
    );

    expect(mechanics.step).toBe(1);
    expect(mechanics.beforeSlope).toBe(0);
    expect(mechanics.beforeIntercept).toBe(0);
    // Forward pass from w = 0, b = 0: every probability is 0.5, every
    // error is 0.5 - y, and every log loss term is 0.6931.
    expect(mechanics.rows).toHaveLength(8);
    for (const row of mechanics.rows) {
      expect(row.prediction).toBe(0.5);
      expect(row.squaredError).toBeCloseTo(0.6931, 4);
    }
    expect(mechanics.rows[0]?.error).toBe(0.5);
    expect(mechanics.rows[7]?.error).toBe(-0.5);
    expect(mechanics.squaredErrorTotal).toBeCloseTo(5.5452, 4);
    expect(mechanics.lossBefore).toBeCloseTo(0.6931, 4);
    expect(mechanics.gradientSlope).toBeCloseTo(-1, 10);
    expect(mechanics.gradientIntercept).toBeCloseTo(0, 10);
    expect(mechanics.learningRate).toBe(0.5);
    expect(mechanics.nextSlope).toBeCloseTo(0.5, 10);
    expect(mechanics.nextIntercept).toBeCloseTo(0, 10);
    expect(mechanics.lossAfter).toBeCloseTo(0.62076, 4);
  });

  it("uses the probabilities from the boundary before the step", () => {
    const before = createLogisticRegressionState({ weight: 1, bias: -3.5 });
    const result = logisticRegression.trainStep(
      before,
      toDataset(LAB_POINTS),
      { learningRate: 0.5 },
    );
    const mechanics = computeLogisticTrainMechanics(
      before,
      result,
      LAB_POINTS,
      0.5,
    );

    expect(mechanics.rows[4]?.prediction).toBeCloseTo(0.6225, 4);
    expect(mechanics.rows[3]?.prediction).toBeCloseTo(0.3775, 4);
    expect(mechanics.lossBefore).toBeCloseTo(0.196, 3);
    expect(mechanics.squaredErrorTotal).toBeCloseTo(1.56826, 4);
    expect(mechanics.gradientSlope).toBeCloseTo(-0.1887, 4);
    expect(mechanics.nextSlope).toBeCloseTo(1.0943, 4);
  });
});

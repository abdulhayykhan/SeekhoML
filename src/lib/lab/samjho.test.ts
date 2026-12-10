import { describe, expect, it } from "vitest";

import { computeSamjhoNumbers } from "./samjho";
import {
  createLinearRegressionState,
  linearRegression,
} from "@/lib/models/linear";
import type { Dataset } from "@/lib/models/types";

const PERFECT_LINE_POINTS = [
  { x: 0, y: 1 },
  { x: 1, y: 3 },
  { x: 2, y: 5 },
];

const LAB_POINTS = [
  { x: 0, y: 1 },
  { x: 1, y: 2.8 },
  { x: 2, y: 5.2 },
  { x: 3, y: 6.9 },
  { x: 4, y: 9.1 },
  { x: 5, y: 10.8 },
];

function toDataset(
  points: { x: number; y: number }[],
): Dataset {
  return points.map((point) => ({ x: [point.x], y: point.y }));
}

describe("computeSamjhoNumbers", () => {
  it("matches hand computed values for a known line on a perfect fit", () => {
    const result = computeSamjhoNumbers(PERFECT_LINE_POINTS, 2, 1, 0.01);

    expect(result.rows).toEqual([
      { x: 0, y: 1, prediction: 1, error: 0, squaredError: 0 },
      { x: 1, y: 3, prediction: 3, error: 0, squaredError: 0 },
      { x: 2, y: 5, prediction: 5, error: 0, squaredError: 0 },
    ]);
    expect(result.squaredErrorTotal).toBe(0);
    expect(result.mse).toBe(0);
    expect(result.gradientSlope).toBeCloseTo(0, 10);
    expect(result.gradientIntercept).toBeCloseTo(0, 10);
    expect(result.nextSlope).toBe(2);
    expect(result.nextIntercept).toBe(1);
  });

  it("matches hand computed values for a known line that misses the points", () => {
    const result = computeSamjhoNumbers(PERFECT_LINE_POINTS, 1, 0, 0.01);

    // Predictions 0, 1, 2. Errors 1, 2, 3. Squared errors 1, 4, 9.
    expect(result.rows).toEqual([
      { x: 0, y: 1, prediction: 0, error: 1, squaredError: 1 },
      { x: 1, y: 3, prediction: 1, error: 2, squaredError: 4 },
      { x: 2, y: 5, prediction: 2, error: 3, squaredError: 9 },
    ]);
    expect(result.squaredErrorTotal).toBe(14);
    // MSE is the mean of the squared errors: 14 / 3.
    expect(result.mse).toBeCloseTo(14 / 3, 10);
    // gradientM = (-2 / 3) * (0 * 1 + 1 * 2 + 2 * 3) = -16 / 3.
    expect(result.gradientSlope).toBeCloseTo(-16 / 3, 10);
    // gradientC = (-2 / 3) * (1 + 2 + 3) = -4.
    expect(result.gradientIntercept).toBe(-4);
    // One step at learning rate 0.01: m = 1 + 0.01 * 16 / 3,
    // c = 0 + 0.01 * 4.
    expect(result.nextSlope).toBeCloseTo(1 + 0.01 * (16 / 3), 10);
    expect(result.nextIntercept).toBeCloseTo(0.04, 10);
  });

  it("matches hand computed values for the six lab points at m = 0, c = 0", () => {
    const result = computeSamjhoNumbers(LAB_POINTS, 0, 0, 0.01);

    // Predictions are all 0, so each squared error is y squared:
    // 1, 7.84, 27.04, 47.61, 82.81, 116.64. Total 282.94.
    const expectedSquaredErrors = [1, 7.84, 27.04, 47.61, 82.81, 116.64];
    expect(result.rows).toHaveLength(expectedSquaredErrors.length);
    result.rows.forEach((row, index) => {
      expect(row.squaredError).toBeCloseTo(
        expectedSquaredErrors[index] ?? 0,
        10,
      );
    });
    expect(result.squaredErrorTotal).toBeCloseTo(282.94, 10);
    expect(result.mse).toBeCloseTo(282.94 / 6, 10);
    // gradientM = (-2 / 6) * sum(x * y) = (-1 / 3) * 124.3.
    expect(result.gradientSlope).toBeCloseTo(-124.3 / 3, 10);
    // gradientC = (-2 / 6) * sum(y) = (-1 / 3) * 35.8.
    expect(result.gradientIntercept).toBeCloseTo(-35.8 / 3, 10);
    expect(result.nextSlope).toBeCloseTo(0.01 * (124.3 / 3), 10);
    expect(result.nextIntercept).toBeCloseTo(0.01 * (35.8 / 3), 10);
  });

  it("MSE equals the mean of the squared errors in the rows", () => {
    const result = computeSamjhoNumbers(LAB_POINTS, 2, 1, 0.01);

    const meanOfSquaredErrors =
      result.rows.reduce((sum, row) => sum + row.squaredError, 0) /
      result.rows.length;
    expect(result.mse).toBeCloseTo(meanOfSquaredErrors, 10);
    expect(result.squaredErrorTotal).toBeCloseTo(0.14, 10);
    expect(result.mse).toBeCloseTo(0.14 / 6, 10);
  });

  it("gradients and one-step preview match the model module trainStep", () => {
    const slope = 1.5;
    const intercept = -0.5;
    const learningRate = 0.05;
    const result = computeSamjhoNumbers(
      LAB_POINTS,
      slope,
      intercept,
      learningRate,
    );

    const expected = linearRegression.trainStep(
      createLinearRegressionState({ slope, intercept }),
      toDataset(LAB_POINTS),
      { learningRate },
    );
    expect(result.gradientSlope).toBe(expected.gradients?.slope);
    expect(result.gradientIntercept).toBe(expected.gradients?.intercept);
    expect(result.nextSlope).toBe(expected.state.parameters.slope);
    expect(result.nextIntercept).toBe(expected.state.parameters.intercept);
    expect(result.mse).toBe(
      linearRegression.loss(
        createLinearRegressionState({ slope, intercept }),
        toDataset(LAB_POINTS),
      ),
    );
  });

  it("returns zeros for no points instead of throwing", () => {
    const result = computeSamjhoNumbers([], 2, 1, 0.01);

    expect(result.rows).toEqual([]);
    expect(result.squaredErrorTotal).toBe(0);
    expect(result.mse).toBe(0);
    expect(result.gradientSlope).toBe(0);
    expect(result.gradientIntercept).toBe(0);
    expect(result.nextSlope).toBe(2);
    expect(result.nextIntercept).toBe(1);
  });
});

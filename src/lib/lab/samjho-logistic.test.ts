import { describe, expect, it } from "vitest";

import { computeLogisticSamjhoNumbers } from "./samjho-logistic";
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

describe("computeLogisticSamjhoNumbers", () => {
  it("matches hand computed values for the starting boundary w = 0, b = 0", () => {
    const result = computeLogisticSamjhoNumbers(LAB_POINTS, 0, 0, 0.5);

    // Every probability is 0.5, so every log loss term is 0.6931 and
    // the total is 8 times that, 5.5452. The threshold predicts class
    // 1 for every point, so 4 of 8 are right.
    expect(result.rows).toHaveLength(8);
    for (const row of result.rows) {
      expect(row.probability).toBe(0.5);
      expect(row.score).toBe(0);
      expect(row.predictedClass).toBe(1);
      expect(row.logLoss).toBeCloseTo(0.6931, 4);
    }
    expect(result.logLossTotal).toBeCloseTo(5.5452, 4);
    expect(result.logLoss).toBeCloseTo(0.6931, 4);
    expect(result.gradientWeight).toBeCloseTo(-1, 10);
    expect(result.gradientBias).toBeCloseTo(0, 10);
    expect(result.nextWeight).toBeCloseTo(0.5, 10);
    expect(result.nextBias).toBeCloseTo(0, 10);
    expect(result.accuracy).toBe(0.5);
  });

  it("matches hand computed values for the fitted boundary w = 1, b = -3.5", () => {
    const result = computeLogisticSamjhoNumbers(LAB_POINTS, 1, -3.5, 0.5);

    // Probabilities 0.0293, 0.0759, 0.1824, 0.3775, 0.6225, 0.8176,
    // 0.9241, 0.9707. Log loss terms 0.02975, 0.07889, 0.20141, 0.47408,
    // 0.47408, 0.20141, 0.07889, 0.02975. Total 1.56826.
    const expectedProbabilities = [
      0.0293, 0.0759, 0.1824, 0.3775, 0.6225, 0.8176, 0.9241, 0.9707,
    ];
    const expectedLogLoss = [
      0.02975, 0.07889, 0.20141, 0.47408, 0.47408, 0.20141, 0.07889, 0.02975,
    ];
    result.rows.forEach((row, index) => {
      expect(row.probability).toBeCloseTo(
        expectedProbabilities[index] ?? 0,
        4,
      );
      expect(row.logLoss).toBeCloseTo(expectedLogLoss[index] ?? 0, 4);
    });
    expect(result.logLossTotal).toBeCloseTo(1.56826, 4);
    expect(result.logLoss).toBeCloseTo(0.196, 3);
    expect(result.gradientWeight).toBeCloseTo(-0.1887, 4);
    expect(result.gradientBias).toBeCloseTo(0, 10);
    expect(result.nextWeight).toBeCloseTo(1.0943, 4);
    expect(result.nextBias).toBeCloseTo(-3.5, 10);
    expect(result.accuracy).toBe(1);
  });

  it("log loss equals the mean of the per-point log loss terms", () => {
    const result = computeLogisticSamjhoNumbers(LAB_POINTS, 1, -3.5, 0.5);

    const meanOfTerms =
      result.rows.reduce((sum, row) => sum + row.logLoss, 0) /
      result.rows.length;
    expect(result.logLoss).toBeCloseTo(meanOfTerms, 10);
    expect(result.logLossTotal).toBeCloseTo(1.56826, 4);
  });

  it("gradients and one-step preview match the model module trainStep", () => {
    const weight = 0.7;
    const bias = -1.2;
    const learningRate = 0.5;
    const result = computeLogisticSamjhoNumbers(
      LAB_POINTS,
      weight,
      bias,
      learningRate,
    );

    const expected = logisticRegression.trainStep(
      createLogisticRegressionState({ weight, bias }),
      toDataset(LAB_POINTS),
      { learningRate },
    );
    expect(result.gradientWeight).toBe(expected.gradients?.weight);
    expect(result.gradientBias).toBe(expected.gradients?.bias);
    expect(result.nextWeight).toBe(expected.state.parameters.weight);
    expect(result.nextBias).toBe(expected.state.parameters.bias);
    expect(result.logLoss).toBe(
      logisticRegression.loss(
        createLogisticRegressionState({ weight, bias }),
        toDataset(LAB_POINTS),
      ),
    );
  });

  it("returns zeros for no points instead of throwing", () => {
    const result = computeLogisticSamjhoNumbers([], 2, 1, 0.5);

    expect(result.rows).toEqual([]);
    expect(result.logLossTotal).toBe(0);
    expect(result.logLoss).toBe(0);
    expect(result.gradientWeight).toBe(0);
    expect(result.gradientBias).toBe(0);
    expect(result.nextWeight).toBe(2);
    expect(result.nextBias).toBe(1);
    expect(result.accuracy).toBe(0);
  });
});

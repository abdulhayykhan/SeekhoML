import { describe, expect, it } from "vitest";

import { runChallengeCheck } from "../challenges/challenge-checks";
import {
  BEST_FLEXIBILITY,
  BIAS_VARIANCE_CHALLENGE,
  BIAS_VARIANCE_QUIZ,
  FLEXIBILITY_STOPS,
  IRREDUCIBLE_NOISE,
  NOISE_VALUES,
  TEST_X,
  TRAINING_SETS,
  computeDecomposition,
  decompositionTable,
  neighboursForFlexibility,
  predictForSet,
  runningDecomposition,
  trueValue,
  zoneForFlexibility,
} from "./bias-variance";

/**
 * Expected values worked out independently with exact fractions.
 * True pattern f(x) = x / 2, test input x = 0, so f(0) = 0. Each of
 * the 8 training sets has points at x = 1, 2, 3, 4, 5 with noise
 * +2 or -2 added to f(x). Flexibility 1 averages all 5 points to
 * predict at x = 0, flexibility 5 uses only the nearest point.
 * Mean predictions by flexibility: 3/2, 5/4, 1, 3/4, 1/2, so bias
 * squared is 9/4, 25/16, 1, 9/16, 1/4. The balanced noise patterns
 * make the prediction variance 4/k for k averaged points: 4/5, 1,
 * 4/3, 2, 4. A new test observation is 0 plus noise +2 or -2, so
 * irreducible noise is 4. Totals: 141/20, 105/16, 19/3, 105/16,
 * 33/4.
 */
const EXPECTED: Record<
  number,
  { neighbours: number; mean: number; biasSquared: number; variance: number; total: number }
> = {
  1: { neighbours: 5, mean: 3 / 2, biasSquared: 9 / 4, variance: 4 / 5, total: 141 / 20 },
  2: { neighbours: 4, mean: 5 / 4, biasSquared: 25 / 16, variance: 1, total: 105 / 16 },
  3: { neighbours: 3, mean: 1, biasSquared: 1, variance: 4 / 3, total: 19 / 3 },
  4: { neighbours: 2, mean: 3 / 4, biasSquared: 9 / 16, variance: 2, total: 105 / 16 },
  5: { neighbours: 1, mean: 1 / 2, biasSquared: 1 / 4, variance: 4, total: 33 / 4 },
};

const EXPECTED_PREDICTIONS: Record<number, number[]> = {
  1: [7 / 2, 19 / 10, 19 / 10, 3 / 10, 11 / 10, 11 / 10, 11 / 10, 11 / 10],
  2: [13 / 4, 9 / 4, 5 / 4, 1 / 4, 5 / 4, 1 / 4, 5 / 4, 1 / 4],
  3: [3, 5 / 3, 5 / 3, 1 / 3, 5 / 3, 1 / 3, 1 / 3, -1],
  4: [11 / 4, 11 / 4, 3 / 4, 3 / 4, 3 / 4, 3 / 4, -5 / 4, -5 / 4],
  5: [5 / 2, 5 / 2, 5 / 2, 5 / 2, -3 / 2, -3 / 2, -3 / 2, -3 / 2],
};

describe("bias and variance maths", () => {
  it("uses 8 training sets from one true pattern at a fixed test input", () => {
    expect(TEST_X).toBe(0);
    expect(trueValue(0)).toBe(0);
    expect(trueValue(4)).toBe(2);
    expect(FLEXIBILITY_STOPS).toEqual([1, 2, 3, 4, 5]);
    expect(TRAINING_SETS).toHaveLength(8);
    for (const set of TRAINING_SETS) {
      expect(set.points.map((point) => point.x)).toEqual([1, 2, 3, 4, 5]);
      set.points.forEach((point, index) => {
        expect(Math.abs(set.noise[index])).toBe(2);
        expect(point.y).toBeCloseTo(trueValue(point.x) + set.noise[index], 12);
      });
    }
    // Noise is balanced at every x and orthogonal between positions,
    // which is why the variance below is exactly 4/k.
    for (let column = 0; column < 5; column += 1) {
      const columnNoise = TRAINING_SETS.map((set) => set.noise[column]);
      expect(columnNoise.reduce((sum, value) => sum + value, 0)).toBe(0);
      for (let other = column + 1; other < 5; other += 1) {
        const dot = TRAINING_SETS.reduce(
          (sum, set) => sum + set.noise[column] * set.noise[other],
          0,
        );
        expect(dot).toBe(0);
      }
    }
    expect(NOISE_VALUES).toEqual([-2, 2]);
    expect(IRREDUCIBLE_NOISE).toBe(4);
  });

  it("matches the exact decomposition at every flexibility", () => {
    for (const flexibility of FLEXIBILITY_STOPS) {
      const result = computeDecomposition(flexibility);
      const expected = EXPECTED[flexibility];
      expect(result.flexibility).toBe(flexibility);
      expect(result.neighbours).toBe(expected.neighbours);
      expect(neighboursForFlexibility(flexibility)).toBe(expected.neighbours);
      expect(result.predictions).toHaveLength(8);
      result.predictions.forEach((prediction, index) => {
        expect(prediction).toBeCloseTo(EXPECTED_PREDICTIONS[flexibility][index], 12);
        expect(predictForSet(index, flexibility)).toBeCloseTo(prediction, 12);
      });
      expect(result.meanPrediction).toBeCloseTo(expected.mean, 12);
      expect(result.bias).toBeCloseTo(expected.mean - trueValue(TEST_X), 12);
      expect(result.biasSquared).toBeCloseTo(expected.biasSquared, 12);
      expect(result.variance).toBeCloseTo(expected.variance, 12);
      expect(result.noise).toBe(4);
      expect(result.total).toBeCloseTo(expected.total, 12);
      expect(result.expectedSquaredError).toBeCloseTo(expected.total, 12);
    }
  });

  it("proves total equals bias squared plus variance plus noise by brute force", () => {
    for (const flexibility of FLEXIBILITY_STOPS) {
      const result = computeDecomposition(flexibility);
      // Independent enumeration: every one of the 8 training sets
      // against both possible new test observations, +2 and -2.
      let squaredErrorSum = 0;
      for (const prediction of EXPECTED_PREDICTIONS[flexibility]) {
        for (const testNoise of [-2, 2]) {
          const observed = trueValue(TEST_X) + testNoise;
          squaredErrorSum += (prediction - observed) ** 2;
        }
      }
      const bruteForce = squaredErrorSum / 16;
      expect(bruteForce).toBeCloseTo(EXPECTED[flexibility].total, 12);
      expect(result.expectedSquaredError).toBeCloseTo(bruteForce, 12);
      expect(result.biasSquared + result.variance + result.noise).toBeCloseTo(
        bruteForce,
        12,
      );
      // Bias and variance recomputed directly from the predictions.
      const mean =
        EXPECTED_PREDICTIONS[flexibility].reduce((sum, value) => sum + value, 0) / 8;
      const variance =
        EXPECTED_PREDICTIONS[flexibility].reduce(
          (sum, value) => sum + (value - mean) ** 2,
          0,
        ) / 8;
      expect(result.biasSquared).toBeCloseTo((mean - 0) ** 2, 12);
      expect(result.variance).toBeCloseTo(variance, 12);
    }
  });

  it("simple is high bias low variance, flexible is the reverse, middle wins", () => {
    const table = decompositionTable();
    expect(table.map((entry) => entry.flexibility)).toEqual([1, 2, 3, 4, 5]);
    for (let index = 1; index < table.length; index += 1) {
      expect(table[index].biasSquared).toBeLessThan(table[index - 1].biasSquared);
      expect(table[index].variance).toBeGreaterThan(table[index - 1].variance);
      expect(table[index].noise).toBe(table[index - 1].noise);
    }
    expect(BEST_FLEXIBILITY).toBe(3);
    const best = computeDecomposition(BEST_FLEXIBILITY);
    for (const entry of table) {
      if (entry.flexibility !== BEST_FLEXIBILITY) {
        expect(entry.total).toBeGreaterThan(best.total);
      }
    }
    expect(computeDecomposition(1).total).toBeCloseTo(7.05, 12);
    expect(best.total).toBeCloseTo(19 / 3, 12);
    expect(computeDecomposition(5).total).toBeCloseTo(8.25, 12);
    expect(zoneForFlexibility(1)).toBe("high bias");
    expect(zoneForFlexibility(3)).toBe("balanced");
    expect(zoneForFlexibility(5)).toBe("high variance");
  });

  it("running decomposition over the first sets settles on the exact total", () => {
    // Flexibility 3, first set only: prediction 3, running mean 3,
    // running variance 0, total 9 + 0 + 4 = 13.
    const first = runningDecomposition(3, 1);
    expect(first.setCount).toBe(1);
    expect(first.predictions).toEqual([3]);
    expect(first.meanPrediction).toBeCloseTo(3, 12);
    expect(first.biasSquared).toBeCloseTo(9, 12);
    expect(first.variance).toBeCloseTo(0, 12);
    expect(first.total).toBeCloseTo(13, 12);
    for (const flexibility of FLEXIBILITY_STOPS) {
      const full = runningDecomposition(flexibility, 8);
      const exact = computeDecomposition(flexibility);
      expect(full.total).toBeCloseTo(exact.total, 12);
      expect(full.biasSquared).toBeCloseTo(exact.biasSquared, 12);
      expect(full.variance).toBeCloseTo(exact.variance, 12);
      // The identity also holds for every running subset.
      for (let count = 1; count <= 8; count += 1) {
        const running = runningDecomposition(flexibility, count);
        expect(
          running.biasSquared + running.variance + running.noise,
        ).toBeCloseTo(running.total, 12);
      }
    }
    expect(runningDecomposition(3, 99).setCount).toBe(8);
    expect(runningDecomposition(3, 0).setCount).toBe(1);
  });

  it("snaps out of range flexibility to the nearest stop", () => {
    expect(computeDecomposition(0).flexibility).toBe(1);
    expect(computeDecomposition(99).flexibility).toBe(5);
    expect(computeDecomposition(2.6).flexibility).toBe(3);
  });
});

describe("bias and variance content", () => {
  it("has a 4 question quiz with valid answers", () => {
    expect(BIAS_VARIANCE_QUIZ).toHaveLength(4);
    for (const question of BIAS_VARIANCE_QUIZ) {
      expect(question.options.length).toBeGreaterThanOrEqual(3);
      expect(question.correctOptionIndex).toBeGreaterThanOrEqual(0);
      expect(question.correctOptionIndex).toBeLessThan(question.options.length);
      expect(question.explanation.trim().length).toBeGreaterThan(0);
    }
  });

  it("challenge passes only at flexibility 3, not high bias or high variance", () => {
    expect(BIAS_VARIANCE_CHALLENGE.id).toBe(
      "choose-flexibility-with-lowest-total-error",
    );
    expect(BIAS_VARIANCE_CHALLENGE.target).toBe(3);
    const checkAt = (flexibility: number) =>
      runChallengeCheck(BIAS_VARIANCE_CHALLENGE, {
        loss: computeDecomposition(flexibility).total,
        value: flexibility,
        stepCount: 0,
      });
    expect(checkAt(3).passed).toBe(true);
    expect(checkAt(1).passed).toBe(false);
    expect(checkAt(2).passed).toBe(false);
    expect(checkAt(4).passed).toBe(false);
    expect(checkAt(5).passed).toBe(false);
  });
});

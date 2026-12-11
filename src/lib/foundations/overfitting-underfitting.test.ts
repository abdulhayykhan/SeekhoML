import { describe, expect, it } from "vitest";

import { runChallengeCheck } from "../challenges/challenge-checks";
import {
  BEST_DEGREE,
  DEGREE_STOPS,
  OVERFITTING_CHALLENGE,
  OVERFITTING_QUIZ,
  TEST_POINTS,
  TRAIN_POINTS,
  computeFit,
  fitTable,
  predictWith,
  zoneForDegree,
} from "./overfitting-underfitting";

/**
 * Expected values worked out independently with exact rational
 * arithmetic (normal equations solved over fractions), not copied
 * from the module under test. Train points are
 * (0,8) (1,3) (2,3) (3,1) (4,1) (5,3) (6,4) (7,7) and test points
 * are (0.5,5.5) (1.5,3) (2.5,1.5) (3.5,1) (4.5,1.5) (5.5,3)
 * (6.5,5.5).
 */
const EXPECTED: Record<number, { trainMse: number; testMse: number }> = {
  0: { trainMse: 91 / 16, testMse: 57 / 16 },
  1: { trainMse: 955 / 168, testMse: 25153 / 7056 },
  2: { trainMse: 73 / 168, testMse: 505 / 28224 },
  3: { trainMse: 677 / 1848, testMse: 177025 / 3415104 },
  4: { trainMse: 1207 / 3696, testMse: 257023729 / 3497066496 },
  5: { trainMse: 118 / 429, testMse: 8642763343 / 84429176832 },
  6: { trainMse: 1 / 429, testMse: 2688195017 / 2638411776 },
  7: { trainMse: 0, testMse: 31599 / 28672 },
};

describe("overfitting vs underfitting maths", () => {
  it("uses 8 train points and 7 held out test points between them", () => {
    expect(TRAIN_POINTS).toEqual([
      { x: 0, y: 8 },
      { x: 1, y: 3 },
      { x: 2, y: 3 },
      { x: 3, y: 1 },
      { x: 4, y: 1 },
      { x: 5, y: 3 },
      { x: 6, y: 4 },
      { x: 7, y: 7 },
    ]);
    expect(TEST_POINTS).toEqual([
      { x: 0.5, y: 5.5 },
      { x: 1.5, y: 3 },
      { x: 2.5, y: 1.5 },
      { x: 3.5, y: 1 },
      { x: 4.5, y: 1.5 },
      { x: 5.5, y: 3 },
      { x: 6.5, y: 5.5 },
    ]);
    expect(DEGREE_STOPS).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
  });

  it("matches the exact train and test MSE at every degree", () => {
    for (const degree of DEGREE_STOPS) {
      const fit = computeFit(degree);
      expect(fit.degree).toBe(degree);
      expect(fit.trainMse).toBeCloseTo(EXPECTED[degree].trainMse, 6);
      expect(fit.testMse).toBeCloseTo(EXPECTED[degree].testMse, 6);
      expect(fit.trainSse).toBeCloseTo(EXPECTED[degree].trainMse * 8, 6);
      expect(fit.testSse).toBeCloseTo(EXPECTED[degree].testMse * 7, 6);
    }
  });

  it("recomputes both MSE values by direct summation from predictions", () => {
    for (const degree of DEGREE_STOPS) {
      const fit = computeFit(degree);
      const trainMse =
        TRAIN_POINTS.reduce(
          (sum, point) => sum + (predictWith(fit.coefficients, point.x) - point.y) ** 2,
          0,
        ) / TRAIN_POINTS.length;
      const testMse =
        TEST_POINTS.reduce(
          (sum, point) => sum + (predictWith(fit.coefficients, point.x) - point.y) ** 2,
          0,
        ) / TEST_POINTS.length;
      expect(fit.trainMse).toBeCloseTo(trainMse, 10);
      expect(fit.testMse).toBeCloseTo(testMse, 10);
    }
  });

  it("degree 0 is the train mean and degree 2 has the exact coefficients", () => {
    // Train mean: (8 + 3 + 3 + 1 + 1 + 3 + 4 + 7) / 8 = 30 / 8 = 3.75.
    expect(computeFit(0).coefficients).toHaveLength(1);
    expect(computeFit(0).coefficients[0]).toBeCloseTo(30 / 8, 10);
    // Exact least squares quadratic: 22/3 - (74/21) x + (1/2) x^2.
    const quadratic = computeFit(2).coefficients;
    expect(quadratic).toHaveLength(3);
    expect(quadratic[0]).toBeCloseTo(22 / 3, 8);
    expect(quadratic[1]).toBeCloseTo(-74 / 21, 8);
    expect(quadratic[2]).toBeCloseTo(1 / 2, 8);
  });

  it("train MSE falls at every degree while test MSE makes a U", () => {
    const table = fitTable();
    expect(table.map((fit) => fit.degree)).toEqual([...DEGREE_STOPS]);
    for (let index = 1; index < table.length; index += 1) {
      expect(table[index].trainMse).toBeLessThan(table[index - 1].trainMse);
    }
    // Test MSE falls to degree 2, then rises at every higher degree.
    expect(table[2].testMse).toBeLessThan(table[1].testMse);
    expect(table[2].testMse).toBeLessThan(table[0].testMse);
    for (let index = 3; index < table.length; index += 1) {
      expect(table[index].testMse).toBeGreaterThan(table[index - 1].testMse);
    }
  });

  it("degree 2 is genuinely best on test and degree 7 memorises train", () => {
    expect(BEST_DEGREE).toBe(2);
    const best = computeFit(BEST_DEGREE);
    for (const degree of DEGREE_STOPS) {
      if (degree !== BEST_DEGREE) {
        expect(computeFit(degree).testMse).toBeGreaterThan(best.testMse);
      }
    }
    const memorised = computeFit(7);
    // Eight coefficients for eight train points: the curve passes
    // through every train point, so train MSE is zero.
    for (const point of TRAIN_POINTS) {
      expect(predictWith(memorised.coefficients, point.x)).toBeCloseTo(point.y, 6);
    }
    expect(memorised.trainMse).toBeCloseTo(0, 10);
    // Yet it is far worse than degree 2 on the held out points.
    expect(memorised.testMse).toBeGreaterThan(best.testMse * 50);
    expect(computeFit(1).testMse).toBeGreaterThan(best.testMse * 100);
  });

  it("labels underfitting, good fit, and overfitting zones", () => {
    expect(zoneForDegree(0)).toBe("underfitting");
    expect(zoneForDegree(1)).toBe("underfitting");
    expect(zoneForDegree(2)).toBe("good fit");
    expect(zoneForDegree(3)).toBe("overfitting");
    expect(zoneForDegree(7)).toBe("overfitting");
    expect(computeFit(1).zone).toBe("underfitting");
    expect(computeFit(2).zone).toBe("good fit");
    expect(computeFit(7).zone).toBe("overfitting");
  });

  it("snaps out of range degrees to the nearest stop", () => {
    expect(computeFit(-3).degree).toBe(0);
    expect(computeFit(99).degree).toBe(7);
    expect(computeFit(2.4).degree).toBe(2);
  });
});

describe("overfitting vs underfitting content", () => {
  it("has a 4 question quiz with valid answers", () => {
    expect(OVERFITTING_QUIZ).toHaveLength(4);
    for (const question of OVERFITTING_QUIZ) {
      expect(question.options.length).toBeGreaterThanOrEqual(3);
      expect(question.correctOptionIndex).toBeGreaterThanOrEqual(0);
      expect(question.correctOptionIndex).toBeLessThan(question.options.length);
      expect(question.explanation.trim().length).toBeGreaterThan(0);
    }
  });

  it("challenge passes only at degree 2, not underfit or overfit", () => {
    expect(OVERFITTING_CHALLENGE.id).toBe("choose-degree-with-lowest-test-error");
    expect(OVERFITTING_CHALLENGE.target).toBe(2);
    const checkAt = (degree: number) =>
      runChallengeCheck(OVERFITTING_CHALLENGE, {
        loss: computeFit(degree).testMse,
        value: degree,
        stepCount: 0,
      });
    expect(checkAt(2).passed).toBe(true);
    expect(checkAt(1).passed).toBe(false);
    expect(checkAt(0).passed).toBe(false);
    expect(checkAt(7).passed).toBe(false);
    expect(checkAt(3).passed).toBe(false);
  });
});

import { describe, expect, it } from "vitest";

import { runChallengeCheck } from "@/lib/challenges/challenge-checks";

import {
  SPLIT_DATASET,
  TRAIN_TEST_CHALLENGE,
  TRAIN_TEST_QUIZ,
  computeSplit,
} from "./train-test-split";

describe("train / test split maths", () => {
  it("uses 20 points, 11 of class 1 and 9 of class 0, all distinct", () => {
    expect(SPLIT_DATASET).toHaveLength(20);
    expect(SPLIT_DATASET.filter((point) => point.label === 1)).toHaveLength(11);
    expect(SPLIT_DATASET.filter((point) => point.label === 0)).toHaveLength(9);
    const coords = SPLIT_DATASET.map((point) => `${point.x},${point.y}`);
    expect(new Set(coords).size).toBe(20);
  });

  it("splits 80/20 into 16 train and 4 test with exact indices", () => {
    const split = computeSplit(20);
    expect(split.total).toBe(20);
    expect(split.testPercent).toBe(20);
    expect(split.trainPercent).toBe(80);
    expect(split.testCount).toBe(4);
    expect(split.trainCount).toBe(16);
    expect(split.testIndices).toEqual([2, 7, 12, 17]);
    expect(split.trainIndices).toHaveLength(16);
    expect(
      [...split.trainIndices, ...split.testIndices].sort((a, b) => a - b),
    ).toEqual(Array.from({ length: 20 }, (_, index) => index));
  });

  it("gives exact counts for every slider stop", () => {
    const expected: Array<[number, number, number]> = [
      [10, 18, 2],
      [20, 16, 4],
      [30, 14, 6],
      [40, 12, 8],
      [50, 10, 10],
    ];
    for (const [testPercent, trainCount, testCount] of expected) {
      const split = computeSplit(testPercent);
      expect(split.trainCount).toBe(trainCount);
      expect(split.testCount).toBe(testCount);
      expect(split.trainPercent).toBe(100 - testPercent);
      // Independent arithmetic: counts are the percent of 20.
      expect(testCount).toBe((20 * testPercent) / 100);
      expect(trainCount).toBe(20 - testCount);
    }
  });

  it("memorising lookup scores 100% on train and 50% on test at every stop", () => {
    for (const testPercent of [10, 20, 30, 40, 50]) {
      const split = computeSplit(testPercent);
      // The lookup returns the stored label for every train point.
      expect(split.trainCorrect).toBe(split.trainCount);
      expect(split.trainAccuracy).toBe(1);
      // On new points it can only guess the majority train label, class 1,
      // and exactly half of each test set is class 1 by construction.
      expect(split.majorityLabel).toBe(1);
      expect(split.testCorrect).toBe(split.testCount / 2);
      expect(split.testAccuracy).toBe(0.5);
      expect(split.gap).toBe(0.5);
    }
  });

  it("proves the 80/20 scores by hand from the labels", () => {
    const split = computeSplit(20);
    const testLabels = split.testIndices.map(
      (index) => SPLIT_DATASET[index].label,
    );
    expect(testLabels).toEqual([1, 0, 1, 0]);
    const trainLabels = split.trainIndices.map(
      (index) => SPLIT_DATASET[index].label,
    );
    // 11 class 1 in total minus 2 in test leaves 9 in train, 7 class 0.
    expect(trainLabels.filter((label) => label === 1)).toHaveLength(9);
    expect(trainLabels.filter((label) => label === 0)).toHaveLength(7);
    expect(split.trainCorrect).toBe(16);
    expect(split.testCorrect).toBe(2);
  });

  it("clamps an out of range test percent to the slider stops", () => {
    expect(computeSplit(0).testPercent).toBe(10);
    expect(computeSplit(90).testPercent).toBe(50);
    expect(computeSplit(23).testPercent).toBe(20);
  });

  it("has a 4 question quiz with valid answers", () => {
    expect(TRAIN_TEST_QUIZ).toHaveLength(4);
    for (const question of TRAIN_TEST_QUIZ) {
      expect(question.options).toHaveLength(4);
      expect(question.correctOptionIndex).toBeGreaterThanOrEqual(0);
      expect(question.correctOptionIndex).toBeLessThanOrEqual(3);
      expect(question.explanation.trim().length).toBeGreaterThan(0);
    }
  });

  it("challenge passes only at exactly 20% test share", () => {
    expect(TRAIN_TEST_CHALLENGE.id).toBe("set-test-share-to-20-percent");
    for (const testPercent of [10, 30, 40, 50]) {
      const result = runChallengeCheck(TRAIN_TEST_CHALLENGE, {
        loss: 0.5,
        value: computeSplit(testPercent).testPercent / 100,
        stepCount: 0,
      });
      expect(result.passed).toBe(false);
    }
    const passing = runChallengeCheck(TRAIN_TEST_CHALLENGE, {
      loss: 0.5,
      value: computeSplit(20).testPercent / 100,
      stepCount: 0,
    });
    expect(passing.passed).toBe(true);
  });
});

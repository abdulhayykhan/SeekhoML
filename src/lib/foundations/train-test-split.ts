/**
 * Train / Test Split mini-lab maths and content, Phase 3 Foundations.
 *
 * The dataset is 20 labelled points, 11 of class 1 and 9 of class 0.
 * A split holds out a chosen test share (10, 20, 30, 40, or 50
 * percent) as evenly spaced indices, so the same share always picks
 * the same points and every number can be checked by hand.
 *
 * The example model is a memorising lookup: it stores every train
 * label, so it scores 100% on the train points it has seen. On a new
 * test point it has no stored answer, so it can only guess the most
 * common train label. That guess is class 1 at every slider stop, and
 * exactly half of each test set is class 1, so the test score is 50%
 * at every stop. The 50 point gap is the lesson: a train score can
 * look perfect while saying nothing about new data.
 */

import type { Challenge, QuizQuestion } from "../content/model-content";

export interface SplitPoint {
  x: number;
  y: number;
  label: 0 | 1;
}

export const SPLIT_DATASET: readonly SplitPoint[] = [
  { x: 4.5, y: 4.5, label: 1 },
  { x: 5, y: 3.5, label: 1 },
  { x: 3.5, y: 5, label: 1 },
  { x: 4, y: 3, label: 1 },
  { x: 1, y: 1, label: 0 },
  { x: 2, y: 1.5, label: 0 },
  { x: 5.5, y: 5, label: 1 },
  { x: 1.5, y: 2.5, label: 0 },
  { x: 3, y: 4, label: 1 },
  { x: 5, y: 5.5, label: 1 },
  { x: 0.5, y: 2, label: 0 },
  { x: 2.5, y: 1, label: 0 },
  { x: 4.5, y: 2.5, label: 1 },
  { x: 1, y: 3.5, label: 0 },
  { x: 3.5, y: 3.5, label: 1 },
  { x: 5.5, y: 2, label: 1 },
  { x: 2, y: 3, label: 0 },
  { x: 0.5, y: 0.5, label: 0 },
  { x: 2.5, y: 2, label: 0 },
  { x: 4, y: 5.5, label: 1 },
];

export const TEST_PERCENT_STOPS: readonly number[] = [10, 20, 30, 40, 50];

export interface SplitResult {
  total: number;
  testPercent: number;
  trainPercent: number;
  testCount: number;
  trainCount: number;
  testIndices: number[];
  trainIndices: number[];
  majorityLabel: 0 | 1;
  trainCorrect: number;
  trainAccuracy: number;
  testCorrect: number;
  testAccuracy: number;
  gap: number;
}

/** Nearest slider stop, so any input lands on a checked split. */
export function snapTestPercent(testPercent: number): number {
  let best = TEST_PERCENT_STOPS[0];
  for (const stop of TEST_PERCENT_STOPS) {
    if (Math.abs(stop - testPercent) < Math.abs(best - testPercent)) {
      best = stop;
    }
  }
  return best;
}

export function computeSplit(testPercentInput: number): SplitResult {
  const testPercent = snapTestPercent(testPercentInput);
  const total = SPLIT_DATASET.length;
  const testCount = (total * testPercent) / 100;
  const trainCount = total - testCount;

  // Evenly spaced test indices: the middle of each equal slice.
  const testIndices: number[] = [];
  for (let slice = 0; slice < testCount; slice += 1) {
    testIndices.push(Math.floor(((slice + 0.5) * total) / testCount));
  }
  const testSet = new Set(testIndices);
  const trainIndices = SPLIT_DATASET.map((_, index) => index).filter(
    (index) => !testSet.has(index),
  );

  const trainOnes = trainIndices.filter(
    (index) => SPLIT_DATASET[index].label === 1,
  ).length;
  const majorityLabel: 0 | 1 = trainOnes * 2 >= trainCount ? 1 : 0;

  // The lookup returns the stored label for every train point.
  const trainCorrect = trainCount;
  // On new points it guesses the majority train label every time.
  const testCorrect = testIndices.filter(
    (index) => SPLIT_DATASET[index].label === majorityLabel,
  ).length;

  const trainAccuracy = trainCorrect / trainCount;
  const testAccuracy = testCorrect / testCount;
  return {
    total,
    testPercent,
    trainPercent: 100 - testPercent,
    testCount,
    trainCount,
    testIndices,
    trainIndices,
    majorityLabel,
    trainCorrect,
    trainAccuracy,
    testCorrect,
    testAccuracy,
    gap: trainAccuracy - testAccuracy,
  };
}

export const TRAIN_TEST_QUIZ: QuizQuestion[] = [
  {
    id: "why-split",
    topic: "Why split",
    question: "Why do we split data into train and test sets before training?",
    options: [
      "To make training faster",
      "So the score measures new data the model has not seen",
      "So the model can memorise every point",
      "To make the dataset smaller",
    ],
    correctOptionIndex: 1,
    explanation:
      "The test set is held back, so its score shows how the model does on new data, not on data it already saw.",
  },
  {
    id: "split-counts",
    topic: "Split counts",
    question:
      "A dataset has 20 points and the test share is 20%. How many test points are there?",
    options: ["2", "4", "5", "16"],
    correctOptionIndex: 1,
    explanation: "Test count = 20 x 20 / 100 = 4, so 16 points are left for training.",
  },
  {
    id: "train-score-lies",
    topic: "Memorisation",
    question:
      "A memorising lookup scores 100% on train data and 50% on test data. What does the train score tell you?",
    options: [
      "The model will do well on new data",
      "Only that it remembers the points it saw",
      "The test set is wrong",
      "The model has learned the pattern",
    ],
    correctOptionIndex: 1,
    explanation:
      "A lookup returns stored answers, so a perfect train score only proves memory. The test score measures new data.",
  },
  {
    id: "test-leakage",
    topic: "Honest testing",
    question: "Which choice makes a test score dishonest?",
    options: [
      "Splitting before training",
      "Keeping the test set aside until the end",
      "Training on the test points, then testing on them",
      "Using a 20% test share",
    ],
    correctOptionIndex: 2,
    explanation:
      "If the model trains on the test points, they are no longer new data, so the score no longer measures generalisation.",
  },
];

export const TRAIN_TEST_CHALLENGE: Challenge = {
  id: "set-test-share-to-20-percent",
  title: "Set the test share to 20 percent",
  description:
    "Use the Test share slider in the Khelo step to set an 80/20 split: 16 train points and 4 test points out of 20. Then check here.",
  target: 0.2,
  targetLabel: "test share exactly 0.20 (4 of 20 points)",
  maxSteps: 4,
  check: "checkValueEqualsTarget",
  hint: "Move the Test share percent slider in the Khelo step to 20, then come back and check.",
};

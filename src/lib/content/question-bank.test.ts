/**
 * Phase 5 Step 5.1 question bank proofs.
 *
 * Every model now has 8 quiz questions and 3 challenges. The two new
 * questions per model are one numerical question and one common
 * mistake question, named as such in their topics. Each correct
 * answer is proved here by independent arithmetic or by running the
 * shared model module, never by copying a number out of the content
 * file. Each new challenge is proved at its pass and fail boundary
 * the same way, through the model modules and the real checker.
 */

import { describe, expect, it } from "vitest";

import decisionTreeContent from "../../../content/models/decision-tree.json";
import kmeansContent from "../../../content/models/kmeans.json";
import knnContent from "../../../content/models/knn.json";
import linearContent from "../../../content/models/linear.json";
import logisticContent from "../../../content/models/logistic.json";
import { runChallengeCheck } from "../challenges/challenge-checks";
import {
  computeHeldOutAccuracy as treeAccuracy,
  trainTreeForDepth,
} from "../challenges/held-out-decision-tree";
import { computeHeldOutAccuracy as knnAccuracy } from "../challenges/held-out-knn";
import {
  LAB_DATASET as TREE_DATASET,
  decisionTree,
  entropy,
} from "../models/decision-tree";
import {
  LAB_DATASET as KMEANS_DATASET,
  assignPoints,
  createKmeansState,
  kmeans,
  squaredDistance,
} from "../models/kmeans";
import {
  LAB_DATASET as KNN_DATASET,
  createKnnState,
  euclideanDistance,
  knn,
} from "../models/knn";
import {
  createLinearRegressionState,
  linearRegression,
} from "../models/linear";
import {
  createLogisticRegressionState,
  decisionBoundary,
  logisticRegression,
} from "../models/logistic";
import type { Dataset } from "../models/types";
import {
  parseModelContent,
  type Challenge,
  type ModelContent,
  type QuizQuestion,
} from "./model-content";

const CONTENTS: ModelContent[] = [
  linearContent,
  logisticContent,
  knnContent,
  decisionTreeContent,
  kmeansContent,
].map((content) => parseModelContent(content));

function contentById(id: string): ModelContent {
  const content = CONTENTS.find((item) => item.id === id);
  expect(content, `content for ${id}`).toBeDefined();
  return content as ModelContent;
}

function questionById(content: ModelContent, id: string): QuizQuestion {
  const question = content.quiz.find((item) => item.id === id);
  expect(question, `${content.id} question ${id}`).toBeDefined();
  return question as QuizQuestion;
}

function challengeById(content: ModelContent, id: string): Challenge {
  const challenge = content.challenges.find((item) => item.id === id);
  expect(challenge, `${content.id} challenge ${id}`).toBeDefined();
  return challenge as Challenge;
}

/** Assert the marked correct option is exactly the proved answer. */
function expectCorrectAnswer(
  content: ModelContent,
  id: string,
  provedAnswer: string,
): void {
  const question = questionById(content, id);
  expect(question.options).toHaveLength(4);
  expect(new Set(question.options).size).toBe(4);
  expect(question.options[question.correctOptionIndex]).toBe(provedAnswer);
}

/** Losses after each of `steps` gradient steps, from a step callback. */
function gradientLosses(steps: number, step: () => number): number[] {
  return Array.from({ length: steps }, () => step());
}

/** First 1-based step whose loss is below the target, or -1. */
function firstStepBelow(losses: number[], target: number): number {
  return losses.findIndex((loss) => loss < target) + 1;
}

describe("question bank shape, Phase 5 Step 5.1", () => {
  it("gives every model 8 questions and 3 challenges", () => {
    for (const content of CONTENTS) {
      expect(content.quiz, content.id).toHaveLength(8);
      expect(content.challenges, content.id).toHaveLength(3);
      const topics = content.quiz.map((question) => question.topic);
      expect(
        topics.filter((topic) => topic.startsWith("Numerical:")),
        content.id,
      ).toHaveLength(1);
      expect(
        topics.filter((topic) => topic.startsWith("Common mistake:")),
        content.id,
      ).toHaveLength(1);
    }
  });
});

describe("linear regression new questions", () => {
  const content = contentById("linear");

  it("proves the numerical MSE answer by arithmetic and the model", () => {
    // Line m = 2, c = 0 on (1, 3), (2, 5), (3, 7): predictions are
    // 2, 4, 6, every error is 1, so MSE is (1 + 1 + 1) / 3 = 1.
    const points: Dataset = [
      { x: [1], y: 3 },
      { x: [2], y: 5 },
      { x: [3], y: 7 },
    ];
    const arithmetic =
      points.reduce((sum, point) => {
        const error = (point.y ?? 0) - 2 * point.x[0];
        return sum + error * error;
      }, 0) / points.length;
    expect(arithmetic).toBe(1);
    const state = createLinearRegressionState({ slope: 2, intercept: 0 });
    expect(linearRegression.loss(state, points)).toBe(1);
    expectCorrectAnswer(content, "numerical-mse", "1");
  });

  it("proves the common mistake answer: doubling the error quadruples its square", () => {
    // An error of 2 contributes 4 to the squared error sum. An error
    // of 4 contributes 16, which is 4 times as much, not 2 times.
    expect(2 * 2).toBe(4);
    expect(4 * 4).toBe(16);
    expect((4 * 4) / (2 * 2)).toBe(4);
    expectCorrectAnswer(
      content,
      "common-mistake-doubled-error",
      "It grows to 16, four times as large",
    );
  });
});

describe("logistic regression new questions", () => {
  const content = contentById("logistic");

  it("proves the numerical decision boundary answer", () => {
    // The boundary is where w * x + b = 0, so x = -b / w = 7 / 2.
    expect(7 / 2).toBe(3.5);
    expect(decisionBoundary({ weight: 2, bias: -7 })).toBe(3.5);
    expectCorrectAnswer(content, "numerical-decision-boundary", "3.5");
  });

  it("proves the common mistake answer: a confident wrong prediction costs 2.30", () => {
    // True class 1 with p = 0.1: log loss is -log(0.1) = 2.3026,
    // which rounds to 2.30. It is not capped at 1.
    expect(-Math.log(0.1)).toBeCloseTo(2.302585, 6);
    expect((-Math.log(0.1)).toFixed(2)).toBe("2.30");
    // The model module agrees: sigmoid(-log(9)) is exactly 0.1.
    const state = createLogisticRegressionState({
      weight: -Math.log(9),
      bias: 0,
    });
    expect(logisticRegression.predict(state, [1])).toBeCloseTo(0.1, 12);
    expect(
      logisticRegression.loss(state, [{ x: [1], y: 1 }]),
    ).toBeCloseTo(2.302585, 6);
    expectCorrectAnswer(
      content,
      "common-mistake-confident-wrong",
      "2.30, because log loss is not capped at 1",
    );
  });
});

describe("knn new questions", () => {
  const content = contentById("knn");

  it("proves the numerical distance answer with a 3-4-5 triangle", () => {
    // From (1, 1) to (4, 5) the gaps are 3 and 4, so the distance
    // is sqrt(9 + 16) = sqrt(25) = 5.
    expect(Math.sqrt(3 * 3 + 4 * 4)).toBe(5);
    expect(euclideanDistance([1, 1], [4, 5])).toBe(5);
    expectCorrectAnswer(content, "numerical-distance", "5");
  });

  it("proves the common mistake answer: an even K tie goes to the nearest neighbour", () => {
    // Query (0, 0), neighbours (1, 0) class 1 and (2, 0) class 0.
    // At K = 2 the vote is tied 1 to 1, and the nearer neighbour
    // breaks the tie, so the prediction is class 1.
    const state = createKnnState({
      k: 2,
      trainingData: [
        { x: [1, 0], y: 1 },
        { x: [2, 0], y: 0 },
      ],
    });
    expect(euclideanDistance([0, 0], [1, 0])).toBe(1);
    expect(euclideanDistance([0, 0], [2, 0])).toBe(2);
    expect(knn.predict(state, [0, 0])).toBe(1);
    expectCorrectAnswer(
      content,
      "common-mistake-even-k-tie",
      "Class 1, because the nearest neighbour breaks the tie",
    );
  });
});

describe("decision tree new questions", () => {
  const content = contentById("decision-tree");

  it("proves the numerical information gain answer", () => {
    // The left node holds 4 of class 0 and 2 of class 1, so its
    // entropy is -(2/3) log2(2/3) - (1/3) log2(1/3) = 0.9183. Both
    // children of the next split are pure, entropy 0 each, so the
    // information gain is 0.9183 - 0 = 0.9183, which rounds to 0.92.
    const parentEntropy =
      -(2 / 3) * Math.log2(2 / 3) - (1 / 3) * Math.log2(1 / 3);
    expect(parentEntropy).toBeCloseTo(0.918296, 6);
    expect(entropy([4, 2])).toBeCloseTo(parentEntropy, 12);
    expect(entropy([4, 0])).toBe(0);
    expect(entropy([0, 2])).toBe(0);
    expect((parentEntropy - 0).toFixed(2)).toBe("0.92");
    expectCorrectAnswer(content, "numerical-information-gain", "0.92");
  });

  it("proves the common mistake answer: the root tests x1, not x2", () => {
    // The point (4, 1) has x2 = 1, but the root split tests x1.
    // Since x1 = 4 is above 3, the point goes right to the class 1
    // leaf. Sending it left by testing x2 would be the mistake.
    const state = trainTreeForDepth(2, TREE_DATASET);
    expect(state.parameters.tree.feature).toBe(0);
    expect(state.parameters.tree.threshold).toBe(3);
    expect(4).toBeGreaterThan(3);
    expect(decisionTree.predict(state, [4, 1])).toBe(1);
    expectCorrectAnswer(
      content,
      "common-mistake-wrong-feature",
      "Right, because the root tests x1 and 4 is above 3",
    );
  });
});

describe("k-means new questions", () => {
  const content = contentById("kmeans");

  it("proves the numerical WCSS contribution answer", () => {
    // Point (2, 3) to centroid (1.5, 2): the squared distance is
    // (0.5) ^ 2 + (1) ^ 2 = 0.25 + 1 = 1.25. That squared value,
    // not the distance itself, is what WCSS adds up.
    expect(0.5 * 0.5 + 1 * 1).toBe(1.25);
    expect(squaredDistance([2, 3], [1.5, 2])).toBe(1.25);
    expectCorrectAnswer(content, "numerical-wcss-contribution", "1.25");
  });

  it("proves the common mistake answer: K is the number of clusters", () => {
    // At K = 2 the model holds exactly 2 centroids and assigns the
    // twelve lab points to 2 clusters, six points each. K counts
    // clusters here, not voting neighbours.
    const initial = createKmeansState({ k: 2 });
    expect(initial.parameters.centroids).toHaveLength(2);
    const result = kmeans.trainStep(initial, KMEANS_DATASET);
    expect(result.state.parameters.centroids).toHaveLength(2);
    const assignments = assignPoints(
      result.state.parameters.centroids,
      KMEANS_DATASET,
    );
    expect(new Set(assignments)).toEqual(new Set([0, 1]));
    expect(assignments.filter((cluster) => cluster === 0)).toHaveLength(6);
    expect(assignments.filter((cluster) => cluster === 1)).toHaveLength(6);
    expectCorrectAnswer(
      content,
      "common-mistake-k-meaning",
      "K is the number of clusters, so there are 2 centroids",
    );
  });
});

describe("new challenges, Phase 5 Step 5.1", () => {
  it("linear: MSE below 0.03 within 100 steps at learning rate 0.05", () => {
    const challenge = challengeById(
      contentById("linear"),
      "reach-mse-below-0-03",
    );
    expect(challenge.target).toBe(0.03);
    expect(challenge.maxSteps).toBe(100);
    expect(challenge.check).toBe("checkLossBelowTarget");
    expect(challenge.hint).toContain("0.05");

    // The six lab points, trained from m = 0, c = 0 through the
    // shared model module, exactly as the lab trains them.
    const points: Dataset = [
      [0, 1],
      [1, 2.8],
      [2, 5.2],
      [3, 6.9],
      [4, 9.1],
      [5, 10.8],
    ].map(([x, y]) => ({ x: [x], y }));
    const runAt = (learningRate: number) => {
      let state = createLinearRegressionState({ slope: 0, intercept: 0 });
      return gradientLosses(100, () => {
        const result = linearRegression.trainStep(state, points, {
          learningRate,
        });
        state = result.state;
        return result.loss;
      });
    };

    const losses = runAt(0.05);
    // First passing step is 31: step 30 is still at or above the
    // target and step 31 is below it.
    expect(firstStepBelow(losses, 0.03)).toBe(31);
    expect(losses[29]).toBeCloseTo(0.030401, 6);
    expect(losses[30]).toBeCloseTo(0.029902, 6);
    expect(
      runChallengeCheck(challenge, { loss: losses[29], stepCount: 30 })
        .passed,
    ).toBe(false);
    expect(
      runChallengeCheck(challenge, { loss: losses[30], stepCount: 31 })
        .passed,
    ).toBe(true);
    // The default learning rate 0.01 cannot reach the target inside
    // the step limit, which is why the hint names 0.05.
    const slowLosses = runAt(0.01);
    expect(firstStepBelow(slowLosses, 0.03)).toBe(0);
    expect(slowLosses[99]).toBeCloseTo(0.03766, 5);
    expect(
      runChallengeCheck(challenge, { loss: losses[30], stepCount: 101 })
        .passed,
    ).toBe(false);
  });

  it("logistic: log loss below 0.15 within 100 steps at learning rate 1", () => {
    const challenge = challengeById(
      contentById("logistic"),
      "reach-log-loss-below-0-15",
    );
    expect(challenge.target).toBe(0.15);
    expect(challenge.maxSteps).toBe(100);
    expect(challenge.check).toBe("checkLossBelowTarget");
    expect(challenge.hint).toContain("learning rate of 1");

    // The eight lab points, trained from w = 0, b = 0 through the
    // shared model module, exactly as the lab trains them.
    const points: Dataset = Array.from({ length: 8 }, (_, x) => ({
      x: [x],
      y: x < 4 ? 0 : 1,
    }));
    const runAt = (learningRate: number) => {
      let state = createLogisticRegressionState({ weight: 0, bias: 0 });
      return gradientLosses(100, () => {
        const result = logisticRegression.trainStep(state, points, {
          learningRate,
        });
        state = result.state;
        return result.loss;
      });
    };

    const losses = runAt(1);
    // First passing step is 64: step 63 is still at or above the
    // target and step 64 is below it.
    expect(firstStepBelow(losses, 0.15)).toBe(64);
    expect(losses[62]).toBeCloseTo(0.150555, 6);
    expect(losses[63]).toBeCloseTo(0.149493, 6);
    expect(
      runChallengeCheck(challenge, { loss: losses[62], stepCount: 63 })
        .passed,
    ).toBe(false);
    expect(
      runChallengeCheck(challenge, { loss: losses[63], stepCount: 64 })
        .passed,
    ).toBe(true);
    // The default learning rate 0.5 cannot reach the stricter
    // target inside the step limit, which is why the hint names 1.
    const slowLosses = runAt(0.5);
    expect(firstStepBelow(slowLosses, 0.15)).toBe(0);
    expect(slowLosses[99]).toBeCloseTo(0.168448, 6);
    expect(
      runChallengeCheck(challenge, { loss: losses[63], stepCount: 101 })
        .passed,
    ).toBe(false);
  });

  it("knn: held-out accuracy at least 1.0, failing at K = 1 and passing at K = 3", () => {
    const challenge = challengeById(
      contentById("knn"),
      "reach-held-out-accuracy-1-0",
    );
    expect(challenge.target).toBe(1);
    expect(challenge.check).toBe("checkAccuracyAboveTarget");

    // Through the held-out module on the lab points: K = 1 gets 7
    // of 8 right and K = 3 gets all 8 right.
    expect(knnAccuracy(1, KNN_DATASET)).toBeCloseTo(7 / 8, 12);
    expect(knnAccuracy(3, KNN_DATASET)).toBe(1);
    const checkAt = (k: number) =>
      runChallengeCheck(challenge, {
        loss: null,
        accuracy: knnAccuracy(k, KNN_DATASET),
        stepCount: 0,
      }).passed;
    expect(checkAt(1)).toBe(false);
    expect(checkAt(3)).toBe(true);
    // The boundary itself: just below 1 fails, exactly 1 passes.
    expect(
      runChallengeCheck(challenge, {
        loss: null,
        accuracy: 0.99,
        stepCount: 0,
      }).passed,
    ).toBe(false);
    expect(
      runChallengeCheck(challenge, { loss: null, accuracy: 1, stepCount: 0 })
        .passed,
    ).toBe(true);
  });

  it("decision tree: held-out accuracy at least 1.0, failing at depth 1 and passing at depth 2", () => {
    const challenge = challengeById(
      contentById("decision-tree"),
      "reach-tree-held-out-accuracy-1-0",
    );
    expect(challenge.target).toBe(1);
    expect(challenge.check).toBe("checkAccuracyAboveTarget");

    // Through the held-out module on the lab points: the stump
    // gets 6 of 8 right and the depth 2 tree gets all 8 right.
    const stumpAccuracy = treeAccuracy(trainTreeForDepth(1, TREE_DATASET));
    const fullAccuracy = treeAccuracy(trainTreeForDepth(2, TREE_DATASET));
    expect(stumpAccuracy).toBeCloseTo(6 / 8, 12);
    expect(fullAccuracy).toBe(1);
    expect(
      runChallengeCheck(challenge, {
        loss: null,
        accuracy: stumpAccuracy,
        stepCount: 1,
        setup: { maxDepth: 2 },
      }).passed,
    ).toBe(false);
    expect(
      runChallengeCheck(challenge, {
        loss: null,
        accuracy: fullAccuracy,
        stepCount: 2,
        setup: { maxDepth: 2 },
      }).passed,
    ).toBe(true);
    expect(
      runChallengeCheck(challenge, {
        loss: null,
        accuracy: 0.99,
        stepCount: 2,
        setup: { maxDepth: 2 },
      }).passed,
    ).toBe(false);
  });

  it("k-means: WCSS below 12 in at most 1 training step", () => {
    const challenge = challengeById(
      contentById("kmeans"),
      "reach-wcss-below-12-in-1-step",
    );
    expect(challenge.target).toBe(12);
    expect(challenge.maxSteps).toBe(1);
    expect(challenge.check).toBe("checkLossBelowTarget");

    // One Lloyd step at K = 2 through the shared model module: the
    // WCSS falls from 26 to 11, so the challenge passes at step 1.
    const initial = createKmeansState({ k: 2 });
    expect(kmeans.loss(initial, KMEANS_DATASET)).toBeCloseTo(26, 10);
    const first = kmeans.trainStep(initial, KMEANS_DATASET);
    expect(first.loss).toBeCloseTo(11, 10);
    expect(
      runChallengeCheck(challenge, { loss: first.loss, stepCount: 1, setup: { k: 2 } })
        .passed,
    ).toBe(true);
    // Before training the WCSS is 26, above the target, so it fails.
    expect(
      runChallengeCheck(challenge, {
        loss: kmeans.loss(initial, KMEANS_DATASET),
        stepCount: 0,
        setup: { k: 2 },
      }).passed,
    ).toBe(false);
    // A second step keeps the WCSS at 11 but breaks the 1 step
    // limit, so the same loss now fails.
    const second = kmeans.trainStep(first.state, KMEANS_DATASET);
    expect(second.loss).toBeCloseTo(11, 10);
    expect(
      runChallengeCheck(challenge, { loss: second.loss, stepCount: 2, setup: { k: 2 } })
        .passed,
    ).toBe(false);
    // At K = 1 one step lands on the overall mean with WCSS 107.
    const single = kmeans.trainStep(
      createKmeansState({ k: 1 }),
      KMEANS_DATASET,
    );
    expect(single.loss).toBeCloseTo(107, 10);
    expect(
      runChallengeCheck(challenge, { loss: single.loss, stepCount: 1, setup: { k: 1 } })
        .passed,
    ).toBe(false);
  });
});

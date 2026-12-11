import { describe, expect, it } from "vitest";

import {
  challengeSolution,
  runChallengeCheck,
} from "./challenge-checks";
import type { Challenge } from "@/lib/content/model-content";

const LOSS_CHALLENGE: Challenge = {
  id: "reach-mse-below-0-05",
  title: "Reach MSE below 0.05",
  description: "Train the line until its mean squared error falls below 0.05.",
  target: 0.05,
  targetLabel: "MSE below 0.05",
  maxSteps: 100,
  check: "checkLossBelowTarget",
  hint: "Start with a learning rate of 0.01.",
};

const HIDDEN_CHALLENGE: Challenge = {
  ...LOSS_CHALLENGE,
  id: "fit-hidden-dataset",
  target: 0.05,
  targetLabel: "MSE below 0.05 on the hidden dataset",
  maxSteps: 50,
  check: "checkFitHiddenDataset",
};

const ACCURACY_CHALLENGE: Challenge = {
  ...LOSS_CHALLENGE,
  id: "reach-accuracy",
  target: 0.9,
  check: "checkAccuracyAboveTarget",
};

const PREDICTION_CHALLENGE: Challenge = {
  ...LOSS_CHALLENGE,
  id: "predict-one",
  target: 1,
  check: "checkPredictionCorrect",
};

describe("runChallengeCheck", () => {
  it("passes checkLossBelowTarget when loss is below the target", () => {
    const result = runChallengeCheck(LOSS_CHALLENGE, {
      loss: 0.005,
      stepCount: 10,
    });
    expect(result.passed).toBe(true);
    expect(result.message).toMatch(/below the target/);
  });

  it("fails checkLossBelowTarget when loss is above the target", () => {
    const result = runChallengeCheck(LOSS_CHALLENGE, {
      loss: 2.5,
      stepCount: 10,
    });
    expect(result.passed).toBe(false);
    expect(result.message).toMatch(/Not yet/);
  });

  it("fails checkLossBelowTarget when there is no loss yet", () => {
    const result = runChallengeCheck(LOSS_CHALLENGE, {
      loss: null,
      stepCount: 0,
    });
    expect(result.passed).toBe(false);
    expect(result.message).toMatch(/No loss yet/);
  });

  it("fails checkLossBelowTarget when the step count is over the limit", () => {
    const result = runChallengeCheck(LOSS_CHALLENGE, {
      loss: 0.005,
      stepCount: 101,
    });
    expect(result.passed).toBe(false);
    expect(result.message).toMatch(/step limit/);
  });

  it("passes checkFitHiddenDataset on the hidden loss, not the visible loss", () => {
    // Visible loss is high, hidden loss is below target: the hidden
    // check must read the hidden loss only.
    const result = runChallengeCheck(HIDDEN_CHALLENGE, {
      loss: 2.5,
      hiddenLoss: 0.04,
      stepCount: 5,
    });
    expect(result.passed).toBe(true);
    expect(result.message).toMatch(/hidden dataset/);
  });

  it("fails checkFitHiddenDataset when the hidden loss is above its target, even if the visible loss passes", () => {
    // A line that fits the visible points (visible loss 0.005) can
    // still miss the hidden points (hidden loss 3.5).
    const result = runChallengeCheck(HIDDEN_CHALLENGE, {
      loss: 0.005,
      hiddenLoss: 3.5,
      stepCount: 5,
    });
    expect(result.passed).toBe(false);
    expect(result.message).toMatch(/Not yet/);
    expect(result.message).toMatch(/hidden dataset/);
  });

  it("fails checkFitHiddenDataset when there is no hidden loss yet", () => {
    const result = runChallengeCheck(HIDDEN_CHALLENGE, {
      loss: 0.005,
      hiddenLoss: null,
      stepCount: 5,
    });
    expect(result.passed).toBe(false);
    expect(result.message).toMatch(/No hidden loss yet/);
  });

  it("fails checkFitHiddenDataset when the hidden loss is missing", () => {
    const result = runChallengeCheck(HIDDEN_CHALLENGE, {
      loss: 0.005,
      stepCount: 5,
    });
    expect(result.passed).toBe(false);
    expect(result.message).toMatch(/No hidden loss yet/);
  });

  it("passes checkFitHiddenDataset after visible training steps, when the hidden loss is below target", () => {
    // The hidden fit is made with the slope and intercept sliders,
    // not by training on the visible points, so a visible step count
    // above the hidden 50 step limit does not block it.
    const result = runChallengeCheck(HIDDEN_CHALLENGE, {
      loss: 0.0498,
      hiddenLoss: 0.015,
      stepCount: 52,
    });
    expect(result.passed).toBe(true);
  });

  it("passes checkAccuracyAboveTarget when accuracy is at or above the target", () => {
    const result = runChallengeCheck(ACCURACY_CHALLENGE, {
      loss: 0.01,
      accuracy: 0.95,
      stepCount: 5,
    });
    expect(result.passed).toBe(true);
    expect(result.message).toMatch(/at or above the target/);
  });

  it("fails checkAccuracyAboveTarget when accuracy is below the target", () => {
    const result = runChallengeCheck(ACCURACY_CHALLENGE, {
      loss: 0.01,
      accuracy: 0.875,
      stepCount: 5,
    });
    expect(result.passed).toBe(false);
    expect(result.message).toMatch(/Not yet/);
  });

  it("fails checkAccuracyAboveTarget when there is no accuracy yet", () => {
    const result = runChallengeCheck(ACCURACY_CHALLENGE, {
      loss: 0.01,
      stepCount: 5,
    });
    expect(result.passed).toBe(false);
    expect(result.message).toMatch(/No accuracy yet/);
  });

  it("passes checkPredictionCorrect when the prediction is the expected class", () => {
    const result = runChallengeCheck(PREDICTION_CHALLENGE, {
      loss: 0.01,
      prediction: 1,
      stepCount: 5,
    });
    expect(result.passed).toBe(true);
    expect(result.message).toMatch(/true class/);
  });

  it("fails checkPredictionCorrect when the prediction is the other class", () => {
    const result = runChallengeCheck(PREDICTION_CHALLENGE, {
      loss: 0.01,
      prediction: 0,
      stepCount: 5,
    });
    expect(result.passed).toBe(false);
    expect(result.message).toMatch(/Not yet/);
  });

  it("fails checkPredictionCorrect when there is no prediction yet", () => {
    const result = runChallengeCheck(PREDICTION_CHALLENGE, {
      loss: 0.01,
      stepCount: 5,
    });
    expect(result.passed).toBe(false);
    expect(result.message).toMatch(/No prediction yet/);
  });
});

describe("decision tree challenges", () => {
  const treeAccuracy: Challenge = {
    ...ACCURACY_CHALLENGE,
    id: "reach-tree-accuracy-above-0-90",
    target: 0.9,
    targetLabel: "Held-out accuracy at least 0.90",
  };
  const treePrediction: Challenge = {
    ...PREDICTION_CHALLENGE,
    id: "classify-test-point-at-depth-2",
    target: 1,
    targetLabel: "Test point predicted class 1",
  };

  it("fails the tree accuracy challenge at depth 1 and passes at depth 2", () => {
    const failed = runChallengeCheck(treeAccuracy, {
      loss: 0.1667,
      accuracy: 0.75,
      stepCount: 1,
      setup: { maxDepth: 2 },
    });
    expect(failed.passed).toBe(false);
    expect(failed.message).toMatch(/Train another step/);
    const passed = runChallengeCheck(treeAccuracy, {
      loss: 0,
      accuracy: 1,
      stepCount: 2,
      setup: { maxDepth: 2 },
    });
    expect(passed.passed).toBe(true);
  });

  it("fails the tree prediction challenge at depth 1 and passes at depth 2", () => {
    const failed = runChallengeCheck(treePrediction, {
      loss: 0.1667,
      prediction: 0,
      stepCount: 1,
      setup: { maxDepth: 2, testPoint: { x: 1.5, y: 4.5 } },
    });
    expect(failed.passed).toBe(false);
    expect(failed.message).toMatch(/Train another step/);
    const passed = runChallengeCheck(treePrediction, {
      loss: 0,
      prediction: 1,
      stepCount: 2,
      setup: { maxDepth: 2, testPoint: { x: 1.5, y: 4.5 } },
    });
    expect(passed.passed).toBe(true);
  });

  it("says no accuracy or prediction yet for the tree challenges before training", () => {
    expect(
      runChallengeCheck(treeAccuracy, { loss: null, stepCount: 0, setup: { maxDepth: 2 } }).message,
    ).toMatch(/Train two steps/);
    expect(
      runChallengeCheck(treePrediction, { loss: null, stepCount: 0, setup: { maxDepth: 2, testPoint: { x: 1.5, y: 4.5 } } }).message,
    ).toMatch(/Train two steps/);
  });

  it("explains the tree challenges in their solutions", () => {
    expect(challengeSolution(treeAccuracy)).toMatch(/depth 2 tree gets 1.0/);
    expect(challengeSolution(treePrediction)).toMatch(/\(1.5, 4.5\)/);
  });
});

describe("k-means challenges", () => {
  const wcssChallenge: Challenge = {
    ...LOSS_CHALLENGE,
    id: "reach-wcss-below-12",
    target: 12,
    targetLabel: "WCSS below 12",
    maxSteps: 10,
  };
  const clusterChallenge: Challenge = {
    ...PREDICTION_CHALLENGE,
    id: "assign-test-point-to-cluster-1",
    target: 1,
    targetLabel: "Test point assigned to cluster 1",
    maxSteps: 5,
  };

  it("passes the WCSS challenge after one training step at K = 2", () => {
    const passed = runChallengeCheck(wcssChallenge, {
      loss: 11,
      stepCount: 1,
      setup: { k: 2 },
    });
    expect(passed.passed).toBe(true);
    expect(passed.message).toMatch(/11.0000 is below the target 12/);
    const failed = runChallengeCheck(wcssChallenge, {
      loss: 26,
      stepCount: 0,
      setup: { k: 2 },
    });
    expect(failed.passed).toBe(false);
  });

  it("fails the WCSS challenge over the step limit", () => {
    const failed = runChallengeCheck(wcssChallenge, {
      loss: 11,
      stepCount: 11,
      setup: { k: 2 },
    });
    expect(failed.passed).toBe(false);
    expect(failed.message).toMatch(/Over the step limit/);
  });

  it("fails the cluster challenge at K = 1 and passes at K = 2", () => {
    const failed = runChallengeCheck(clusterChallenge, {
      loss: 107,
      prediction: 0,
      stepCount: 1,
      setup: { k: 1, testPoint: { x: 5.5, y: 6.5 } },
    });
    expect(failed.passed).toBe(false);
    expect(failed.message).toMatch(/exact setup stated/);
    expect(failed.message).toMatch(/K = 2/);
    const passed = runChallengeCheck(clusterChallenge, {
      loss: 11,
      prediction: 1,
      stepCount: 1,
      setup: { k: 2, testPoint: { x: 5.5, y: 6.5 } },
    });
    expect(passed.passed).toBe(true);
    expect(passed.message).toMatch(/assigned to cluster 1/);
  });

  it("says no prediction yet for the cluster challenge before training", () => {
    expect(
      runChallengeCheck(clusterChallenge, { loss: null, stepCount: 0, setup: { k: 2, testPoint: { x: 5.5, y: 6.5 } } })
        .message,
    ).toMatch(/Train one step at K = 2/);
  });

  it("explains the k-means challenges in their solutions", () => {
    expect(challengeSolution(wcssChallenge)).toMatch(/\(1.5, 2\) and \(5.5, 6\)/);
    expect(challengeSolution(wcssChallenge)).toMatch(/26 to 11/);
    expect(challengeSolution(clusterChallenge)).toMatch(/\(5.5, 6.5\)/);
    expect(challengeSolution(clusterChallenge)).toMatch(/cluster 0/);
  });
});

describe("challengeSolution", () => {
  it("explains how to reach a loss target", () => {
    expect(challengeSolution(LOSS_CHALLENGE)).toMatch(
      /step 52/,
    );
    expect(challengeSolution(LOSS_CHALLENGE)).toMatch(/0.01/);
  });

  it("explains how to fit the hidden dataset", () => {
    expect(challengeSolution(HIDDEN_CHALLENGE)).toMatch(/hidden/);
  });

  it("explains how to reach an accuracy target and a prediction target", () => {
    expect(challengeSolution(ACCURACY_CHALLENGE)).toMatch(/another K/);
    expect(challengeSolution(PREDICTION_CHALLENGE)).toMatch(/K = 3/);
  });

  it("says later models open an unknown check", () => {
    const unknown = {
      ...LOSS_CHALLENGE,
      check: "checkUnknown",
    } as unknown as Parameters<typeof challengeSolution>[0];
    expect(challengeSolution(unknown)).toMatch(/later model/);
  });
});

describe("phase 5 third challenges", () => {
  // One row per new challenge: the solution must name the proved
  // route to the target, not a generic route for another model.
  const cases: { challenge: Challenge; solution: RegExp }[] = [
    {
      challenge: {
        ...LOSS_CHALLENGE,
        id: "reach-mse-below-0-03",
        target: 0.03,
        targetLabel: "MSE below 0.03",
      },
      solution: /learning rate of 0.05.*step 31/,
    },
    {
      challenge: {
        ...LOSS_CHALLENGE,
        id: "reach-log-loss-below-0-15",
        target: 0.15,
        targetLabel: "Log loss below 0.15",
      },
      solution: /learning rate of 1.*step 64/,
    },
    {
      challenge: {
        ...ACCURACY_CHALLENGE,
        id: "reach-held-out-accuracy-1-0",
        target: 1,
        targetLabel: "Held-out accuracy at least 1.0",
      },
      solution: /K = 3.*0.875/,
    },
    {
      challenge: {
        ...ACCURACY_CHALLENGE,
        id: "reach-tree-held-out-accuracy-1-0",
        target: 1,
        targetLabel: "Held-out accuracy at least 1.0",
      },
      solution: /depth 2.*0.75/,
    },
    {
      challenge: {
        ...LOSS_CHALLENGE,
        id: "reach-wcss-below-12-in-1-step",
        target: 12,
        targetLabel: "WCSS below 12 in at most 1 step",
        maxSteps: 1,
      },
      solution: /exactly one step.*26 to 11/,
    },
  ];

  it("explains each new challenge with its proved route", () => {
    for (const { challenge, solution } of cases) {
      expect(challengeSolution(challenge), challenge.id).toMatch(solution);
    }
  });

  it("talks about training, not choosing K, for the perfect tree accuracy challenge", () => {
    const treePerfect = cases[3].challenge;
    expect(
      runChallengeCheck(treePerfect, { loss: null, stepCount: 0, setup: { maxDepth: 2 } }).message,
    ).toMatch(/Train two steps/);
    expect(
      runChallengeCheck(treePerfect, {
        loss: null,
        accuracy: 0.75,
        stepCount: 1,
        setup: { maxDepth: 2 },
      }).message,
    ).toMatch(/Train another step/);
  });
});

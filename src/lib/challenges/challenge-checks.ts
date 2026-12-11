/**
 * Challenge checkers, Phase 1 Step 1.4.
 *
 * Pure functions that decide pass or fail for a challenge from live lab
 * state. The panel calls them, and Step 1.5 only needs the reported
 * result, so nothing here touches storage or any component.
 *
 * checkLossBelowTarget runs on the visible loss the lab already shows.
 * checkFitHiddenDataset runs on the hidden loss, Phase 2 Step 2.6:
 * the lab passes the hidden loss of the Khelo line or boundary in
 * `labState.hiddenLoss`, computed through the model module in
 * `hidden-dataset.ts` for Linear Regression (MSE) or in
 * `hidden-dataset-logistic.ts` for Logistic Regression (log loss),
 * and this checker never reads the visible loss.
 * The hidden fit is made with the slope and intercept sliders, not by
 * training on the visible points, so the visible training step count
 * does not gate it. The 50 step limit in the challenge rule is the
 * spec bound for training on the hidden points alone, which reaches
 * MSE below 0.05 in 40 steps at learning rate 0.01, verified in
 * `hidden-dataset.test.ts`. checkAccuracyAboveTarget and
 * checkPredictionCorrect arrive with KNN, Phase 3: the first runs on
 * the held-out accuracy in `labState.accuracy`, the second runs on
 * the prediction of one named test point in `labState.prediction`
 * against the expected class in the challenge target. Neither is
 * gated on the step count, because choosing K is not training.
 * Decision Tree, Phase 3, reuses both checks with its own challenge
 * ids, `classify-test-point-at-depth-2` and
 * `reach-tree-accuracy-above-0-90`: the messages for those ids talk
 * about training the tree to depth 2 instead of choosing K, because
 * the tree prediction and accuracy only exist after training.
 * K-Means, Phase 3, reuses checkLossBelowTarget with
 * `reach-wcss-below-12` and checkPredictionCorrect with
 * `assign-test-point-to-cluster-1`: the messages for those ids talk
 * about training one step at K = 2, because the WCSS and the test
 * point assignment only exist after training, and the assignment
 * is a cluster, not a class.
 * checkValueEqualsTarget arrives with the Foundations mini-labs: it
 * reads a plain live value in `labState.value`, such as the test
 * share of a split, and passes only when it equals the target.
 * Phase 5 Step 5.1 adds a third challenge per model, reusing the
 * same checkers and the same lab state: stricter loss targets for
 * Linear and Logistic Regression, perfect held-out accuracy for
 * KNN and Decision Tree, and WCSS below 12 in at most 1 step for
 * K-Means. Only the messages and solutions name the new ids, so
 * the proved route to each target is the one shown to the learner.
 * Phase 5 Step 5.3 makes every solution specific to its challenge:
 * each of the 15 model challenges and 4 foundations challenges names
 * its proved route with the values that pass and the nearby values
 * that fail, including the two hidden challenges, which share the
 * id `fit-hidden-dataset` and are told apart by their target label.
 * The generic fallbacks below remain only for unknown future ids.
 */

import type { Challenge } from "@/lib/content/model-content";

/**
 * Live lab state a checker reads. Loss is null before any loss exists.
 * hiddenLoss is the MSE of the Khelo line on the hidden dataset, or
 * null when it has not been computed; only checkFitHiddenDataset
 * reads it. accuracy is the held-out accuracy, or null when it has
 * not been computed; only checkAccuracyAboveTarget reads it.
 * prediction is the predicted class of the named test point, or null
 * when it has not been computed; only checkPredictionCorrect reads
 * it, against the expected class in the challenge target.
 */
export interface ChallengeLabState {
  loss: number | null;
  hiddenLoss?: number | null;
  accuracy?: number | null;
  prediction?: number | null;
  /** A plain live value, such as a test share. Only checkValueEqualsTarget reads it. */
  value?: number | null;
  stepCount: number;
  /** Current K, max depth, and test point, for setup enforcement. */
  setup?: {
    k?: number;
    maxDepth?: number;
    testPoint?: { x: number; y: number };
  };
}

interface RequiredSetup {
  k?: number;
  maxDepth?: number;
  testPoint?: { x: number; y: number };
  label: string;
}

/** Exact setups stated in challenge text, audit B6. */
const REQUIRED_SETUP: Record<string, RequiredSetup> = {
  "classify-test-point-at-k3": {
    k: 3,
    testPoint: { x: 3, y: 2.5 },
    label: "K = 3 with the test point at (3, 2.5)",
  },
  "classify-test-point-at-depth-2": {
    maxDepth: 2,
    testPoint: { x: 1.5, y: 4.5 },
    label: "max depth 2 with the test point at (1.5, 4.5)",
  },
  "reach-tree-accuracy-above-0-90": {
    maxDepth: 2,
    label: "max depth 2",
  },
  "reach-tree-held-out-accuracy-1-0": {
    maxDepth: 2,
    label: "max depth 2",
  },
  "reach-wcss-below-12": { k: 2, label: "K = 2" },
  "reach-wcss-below-12-in-1-step": { k: 2, label: "K = 2" },
  "assign-test-point-to-cluster-1": {
    k: 2,
    testPoint: { x: 5.5, y: 6.5 },
    label: "K = 2 with the test point at (5.5, 6.5)",
  },
};

function setupFailure(
  challenge: Challenge,
  labState: ChallengeLabState,
): ChallengeCheckResult | null {
  const required = REQUIRED_SETUP[challenge.id];
  if (!required) {
    return null;
  }
  const setup = labState.setup;
  const pointMatches =
    required.testPoint === undefined ||
    (setup?.testPoint !== undefined &&
      Math.abs(setup.testPoint.x - required.testPoint.x) < 1e-9 &&
      Math.abs(setup.testPoint.y - required.testPoint.y) < 1e-9);
  const matches =
    (required.k === undefined || setup?.k === required.k) &&
    (required.maxDepth === undefined ||
      setup?.maxDepth === required.maxDepth) &&
    pointMatches;
  if (matches) {
    return null;
  }
  return {
    passed: false,
    message: `Not yet. This challenge checks the exact setup stated in its text: ${required.label}. Your current setup is different, so set that up in Khelo, train again if needed, then check.`,
  };
}

export interface ChallengeCheckResult {
  passed: boolean;
  message: string;
}

const NOT_AVAILABLE_MESSAGE =
  "This check is not available yet. It arrives with a later model.";

function checkLoss(
  challenge: Challenge,
  labState: ChallengeLabState,
  datasetLabel: string,
): ChallengeCheckResult {
  if (labState.loss === null || Number.isNaN(labState.loss)) {
    return {
      passed: false,
      message:
        "No loss yet. Train at least one step in the Train step, then try again.",
    };
  }
  if (labState.stepCount > challenge.maxSteps) {
    return {
      passed: false,
      message: `Over the step limit: used ${labState.stepCount} steps, the limit is ${challenge.maxSteps}. Reset training and try again.`,
    };
  }
  if (labState.loss < challenge.target) {
    return {
      passed: true,
      message: `Passed. Current loss ${labState.loss.toFixed(4)} is below the target ${challenge.target} ${datasetLabel}.`,
    };
  }
  return {
    passed: false,
    message: `Not yet. Current loss ${labState.loss.toFixed(4)} is not below the target ${challenge.target} ${datasetLabel}. Keep training.`,
  };
}

/**
 * The hidden dataset check, Phase 2 Step 2.6. It reads only the hidden
 * loss, never the visible loss, and it does not gate on the visible
 * training step count, because the hidden fit is made with the slope
 * and intercept sliders on a different line from the trained line.
 */
function checkHiddenLoss(
  challenge: Challenge,
  labState: ChallengeLabState,
): ChallengeCheckResult {
  const hiddenLoss = labState.hiddenLoss;
  if (
    hiddenLoss === undefined ||
    hiddenLoss === null ||
    Number.isNaN(hiddenLoss)
  ) {
    return {
      passed: false,
      message:
        "No hidden loss yet. Move the slope and intercept sliders to fit the hidden dataset, then try again.",
    };
  }
  if (hiddenLoss < challenge.target) {
    return {
      passed: true,
      message: `Passed. Current loss ${hiddenLoss.toFixed(4)} is below the target ${challenge.target} on the hidden dataset.`,
    };
  }
  return {
    passed: false,
    message: `Not yet. Current loss ${hiddenLoss.toFixed(4)} is not below the target ${challenge.target} on the hidden dataset. Keep fitting the line.`,
  };
}

/** True for the Decision Tree accuracy challenges, old and new. */
function isTreeAccuracyChallenge(challenge: Challenge): boolean {
  return (
    challenge.id === "reach-tree-accuracy-above-0-90" ||
    challenge.id === "reach-tree-held-out-accuracy-1-0"
  );
}

/**
 * The held-out accuracy check, Phase 3 KNN. It reads only the
 * held-out accuracy, never the visible loss, and it does not gate on
 * the step count, because choosing K is not training.
 */
function checkAccuracy(
  challenge: Challenge,
  labState: ChallengeLabState,
): ChallengeCheckResult {
  const accuracy = labState.accuracy;
  if (accuracy === undefined || accuracy === null || Number.isNaN(accuracy)) {
    return {
      passed: false,
      message:
        isTreeAccuracyChallenge(challenge)
          ? "No accuracy yet. Train two steps at max depth 2 in the Train step, then try again."
          : "No accuracy yet. Choose K in the Khelo step, then try again.",
    };
  }
  if (accuracy >= challenge.target) {
    return {
      passed: true,
      message: `Passed. Current accuracy ${accuracy.toFixed(2)} is at or above the target ${challenge.target} on the held-out set.`,
    };
  }
  return {
    passed: false,
    message:
      isTreeAccuracyChallenge(challenge)
        ? `Not yet. Current accuracy ${accuracy.toFixed(2)} is below the target ${challenge.target} on the held-out set. Train another step at max depth 2.`
        : `Not yet. Current accuracy ${accuracy.toFixed(2)} is below the target ${challenge.target} on the held-out set. Try another K.`,
  };
}

/**
 * The single test point check, Phase 3 KNN. The challenge target is
 * the expected class of the named test point, and it passes when the
 * live prediction equals it. It does not gate on the step count,
 * because choosing K is not training.
 */
function checkPrediction(
  challenge: Challenge,
  labState: ChallengeLabState,
): ChallengeCheckResult {
  const prediction = labState.prediction;
  if (
    prediction === undefined ||
    prediction === null ||
    Number.isNaN(prediction)
  ) {
    return {
      passed: false,
      message:
        challenge.id === "classify-test-point-at-depth-2"
          ? "No prediction yet. Train two steps at max depth 2 in the Train step, then try again."
          : challenge.id === "assign-test-point-to-cluster-1"
            ? "No prediction yet. Train one step at K = 2 in the Train step, then try again."
            : "No prediction yet. Move the test point and choose K in the Khelo step, then try again.",
    };
  }
  if (prediction === challenge.target) {
    return {
      passed: true,
      message:
        challenge.id === "assign-test-point-to-cluster-1"
          ? `Passed. The test point is assigned to cluster ${prediction}, which is its true cluster.`
          : `Passed. The test point is predicted class ${prediction}, which is its true class.`,
    };
  }
  return {
    passed: false,
    message:
      challenge.id === "classify-test-point-at-depth-2"
        ? `Not yet. The test point is predicted class ${prediction}, which is not its true class. Train another step at max depth 2.`
        : challenge.id === "assign-test-point-to-cluster-1"
          ? `Not yet. The test point is assigned to cluster ${prediction}, which is not its true cluster. Train one step at K = 2.`
          : `Not yet. The test point is predicted class ${prediction}, which is not its true class. Try another K.`,
  };
}

/**
 * The exact value check, Phase 3 Foundations. It reads only
 * labState.value and passes when the value equals the target, so a
 * split share of 0.30 does not pass a target of 0.20.
 */
function checkValue(
  challenge: Challenge,
  labState: ChallengeLabState,
): ChallengeCheckResult {
  const value = labState.value;
  if (value === undefined || value === null || Number.isNaN(value)) {
    return {
      passed: false,
      message: "No value yet. Set it in the Khelo step, then try again.",
    };
  }
  if (Math.abs(value - challenge.target) < 1e-9) {
    return {
      passed: true,
      message: `Passed. Current value ${value.toFixed(2)} matches the target ${challenge.targetLabel}.`,
    };
  }
  return {
    passed: false,
    message: `Not yet. Current value ${value.toFixed(2)} does not match the target ${challenge.targetLabel}. Adjust it in the Khelo step.`,
  };
}

/**
 * Run the named checker for one challenge against live lab state.
 * Always returns a result, never throws for a known checker name.
 */
export function runChallengeCheck(
  challenge: Challenge,
  labState: ChallengeLabState,
): ChallengeCheckResult {
  const failure = setupFailure(challenge, labState);
  if (failure) {
    return failure;
  }
  switch (challenge.check) {
    case "checkLossBelowTarget":
      return checkLoss(challenge, labState, "");
    case "checkFitHiddenDataset":
      return checkHiddenLoss(challenge, labState);
    case "checkAccuracyAboveTarget":
      return checkAccuracy(challenge, labState);
    case "checkPredictionCorrect":
      return checkPrediction(challenge, labState);
    case "checkValueEqualsTarget":
      return checkValue(challenge, labState);
    default:
      return { passed: false, message: NOT_AVAILABLE_MESSAGE };
  }
}

/**
 * Short explanation of how to reach a challenge target, specific to
 * the challenge, shown in the solution view after the learner passes
 * or gives up.
 */
export function challengeSolution(challenge: Challenge): string {
  switch (challenge.check) {
    case "checkLossBelowTarget":
      if (challenge.id === "reach-wcss-below-12-in-1-step") {
        return `To reach ${challenge.solutionTargetLabel ?? challenge.targetLabel}, reset training, set K = 2, and train exactly one step in the Train step. The first step moves the centroids to (1.5, 2) and (5.5, 6) and the WCSS falls from 26 to 11, and a second step breaks the 1 step limit.`;
      }
      if (challenge.id === "reach-mse-below-0-03") {
        return `To reach ${challenge.solutionTargetLabel ?? challenge.targetLabel}, train with a learning rate of 0.05 in the Train step. The MSE first falls below ${challenge.target} at step 31, inside the 100 step limit, while the default rate of 0.01 only reaches about 0.0377 in 100 steps.`;
      }
      if (challenge.id === "reach-log-loss-below-0-15") {
        return `To reach ${challenge.solutionTargetLabel ?? challenge.targetLabel}, train with a learning rate of 1 in the Train step. The log loss first falls below ${challenge.target} at step 64, inside the 100 step limit, while the default rate of 0.5 only reaches about 0.1684 in 100 steps.`;
      }
      if (challenge.id === "reach-mse-below-0-05") {
        return `To reach ${challenge.solutionTargetLabel ?? challenge.targetLabel}, train with a learning rate of 0.01 in the Train step. The MSE first falls below ${challenge.target} at step 52, inside the 100 step limit, on the way to the least squares floor of 0.02184.`;
      }
      if (challenge.id === "reach-log-loss-below-0-20") {
        return `To reach ${challenge.solutionTargetLabel ?? challenge.targetLabel}, train with a learning rate of 0.5 in the Train step. The log loss first falls below ${challenge.target} at step 69, inside the 100 step limit, and keeps falling after that because the eight points are perfectly separable.`;
      }
      if (challenge.id === "reach-wcss-below-12") {
        return `To reach ${challenge.solutionTargetLabel ?? challenge.targetLabel}, train one step at K = 2 in the Train step until the WCSS in the Test step falls below ${challenge.target}. The first step moves the centroids to (1.5, 2) and (5.5, 6) and the WCSS falls from 26 to 11.`;
      }
      return `To reach ${challenge.solutionTargetLabel ?? challenge.targetLabel}, train in small steps with a learning rate near 0.01 and watch the loss fall below ${challenge.target}. A smaller learning rate falls more slowly but is less likely to overshoot.`;
    case "checkFitHiddenDataset":
      if (challenge.targetLabel.startsWith("Log loss")) {
        return `To reach ${challenge.solutionTargetLabel ?? challenge.targetLabel}, set the weight slider to 2 and the bias slider to -3 in the Khelo step. That boundary has hidden log loss 0.1809, below ${challenge.target}, while the visible fit w = 1, b = -3.5 has hidden log loss 0.696 and fails, because training does not change the hidden loss.`;
      }
      return `To reach ${challenge.solutionTargetLabel ?? challenge.targetLabel}, set the slope slider to 1 and the intercept slider to 1 in the Khelo step. That line has hidden MSE 0, below ${challenge.target}, while the visible fit m = 2, c = 1 has hidden MSE 3.5 and fails, because training does not change the hidden loss.`;
    case "checkAccuracyAboveTarget":
      if (challenge.id === "reach-tree-held-out-accuracy-1-0") {
        return `To reach ${challenge.solutionTargetLabel ?? challenge.targetLabel}, train two steps at max depth 2 in the Train step until the held-out accuracy in the Test step is at or above ${challenge.target}. A stump at depth 1 gets 0.75, and the depth 2 tree gets 1.0, so every held-out point is right.`;
      }
      if (challenge.id === "reach-held-out-accuracy-1-0") {
        return `To reach ${challenge.solutionTargetLabel ?? challenge.targetLabel}, set K = 3 in the Khelo step until the held-out accuracy in the Test step is at or above ${challenge.target}. At K = 1 the accuracy is 0.875, and at K = 3 every held-out point is right.`;
      }
      if (challenge.id === "reach-tree-accuracy-above-0-90") {
        return `To reach ${challenge.solutionTargetLabel ?? challenge.targetLabel}, train two steps at max depth 2 in the Train step until the held-out accuracy in the Test step is at or above ${challenge.target}. A stump at depth 1 gets 0.75, and the depth 2 tree gets 1.0.`;
      }
      if (challenge.id === "reach-accuracy-above-0-90") {
        return `To reach ${challenge.solutionTargetLabel ?? challenge.targetLabel}, set K = 3 in the Khelo step until the held-out accuracy in the Test step is at or above ${challenge.target}. At K = 3 the accuracy is 1.0, while at K = 1 one held-out point is wrong and the accuracy is only 0.875.`;
      }
      return `To reach ${challenge.solutionTargetLabel ?? challenge.targetLabel}, try another K in the Khelo step until the held-out accuracy in the Test step is at or above ${challenge.target}. K = 1 is noisy and K = 3 votes with more neighbours.`;
    case "checkPredictionCorrect":
      if (challenge.id === "classify-test-point-at-depth-2") {
        return `To reach ${challenge.solutionTargetLabel ?? challenge.targetLabel}, train two steps at max depth 2 in the Train step with the test point at (1.5, 4.5). At depth 1 the stump predicts class 0, and at depth 2 the tree predicts class 1.`;
      }
      if (challenge.id === "assign-test-point-to-cluster-1") {
        return `To reach ${challenge.solutionTargetLabel ?? challenge.targetLabel}, train one step at K = 2 in the Train step with the test point at (5.5, 6.5). At K = 1 the single centroid takes every point, so the test point is assigned to cluster 0.`;
      }
      if (challenge.id === "classify-test-point-at-k3") {
        return `To reach ${challenge.solutionTargetLabel ?? challenge.targetLabel}, set K = 3 in the Khelo step with the test point at (3, 2.5). The three nearest neighbours vote 2 to 1 for class 0, while at K = 1 the nearest neighbour (3, 3) alone decides and predicts class 1.`;
      }
      return `To reach ${challenge.solutionTargetLabel ?? challenge.targetLabel}, set K to 3 in the Khelo step with the test point at (3, 2.5). At K = 1 the nearest neighbour alone decides, and at K = 3 the vote of the three nearest neighbours decides.`;
    case "checkValueEqualsTarget":
      if (challenge.id === "choose-flexibility-with-lowest-total-error") {
        return `To reach ${challenge.solutionTargetLabel ?? challenge.targetLabel}, set the Flexibility slider in the Khelo step to 3. Flexibility 1 has high bias with total 7.05 and flexibility 5 has high variance with total 8.25, while flexibility 3 is balanced with the lowest total, 6.3333.`;
      }
      if (challenge.id === "choose-epoch-with-lowest-validation-loss") {
        return `To reach ${challenge.solutionTargetLabel ?? challenge.targetLabel}, choose the Train falling, validation rising curve in the Khelo step and set the Epoch slider to 5. Validation loss falls to 0.5000 at epoch 5, its lowest value, then rises back to 2.0000 at epoch 10 while train loss keeps falling.`;
      }
      if (challenge.id === "choose-degree-with-lowest-test-error") {
        return `To reach ${challenge.solutionTargetLabel ?? challenge.targetLabel}, set the Polynomial degree slider in the Khelo step to 2. Degree 1 underfits with test MSE 3.5648 and degree 7 memorises the train points with test MSE 1.1021, while degree 2 has the lowest test MSE, 0.0179.`;
      }
      if (challenge.id === "set-test-share-to-20-percent") {
        return `To reach ${challenge.solutionTargetLabel ?? challenge.targetLabel}, set the Test share slider in the Khelo step to 20. That gives 16 train points and 4 test points out of 20, an 80/20 split, while 30 percent gives 6 test points and does not pass the exact target.`;
      }
      return `To reach ${challenge.solutionTargetLabel ?? challenge.targetLabel}, set the control in the Khelo step to the exact target value, then check again. Near values do not pass.`;
    default:
      return "This challenge opens with a later model, so there is no solution to show yet.";
  }
}

/**
 * Challenge checkers, Phase 1 Step 1.4.
 *
 * Pure functions that decide pass or fail for a challenge from live lab
 * state. The panel calls them, and Step 1.5 only needs the reported
 * result, so nothing here touches storage or any component.
 *
 * checkLossBelowTarget and checkFitHiddenDataset both run on the loss
 * the lab already shows. The hidden dataset check uses the same loss
 * value in this step, since the hidden dataset arrives with the full
 * Linear Regression lab in Phase 2. checkAccuracyAboveTarget and
 * checkPredictionCorrect are recognised but not available yet: they need
 * classification and prediction models from later phases.
 */

import type { Challenge } from "@/lib/content/model-content";

/** Live lab state a checker reads. Loss is null before any loss exists. */
export interface ChallengeLabState {
  loss: number | null;
  accuracy?: number | null;
  stepCount: number;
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
    message: `Not yet. Current loss ${labState.loss.toFixed(4)} is above the target ${challenge.target} ${datasetLabel}. Keep training.`,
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
  switch (challenge.check) {
    case "checkLossBelowTarget":
      return checkLoss(challenge, labState, "");
    case "checkFitHiddenDataset":
      return checkLoss(challenge, labState, "on the hidden dataset");
    case "checkAccuracyAboveTarget":
    case "checkPredictionCorrect":
      return { passed: false, message: NOT_AVAILABLE_MESSAGE };
    default:
      return { passed: false, message: NOT_AVAILABLE_MESSAGE };
  }
}

/**
 * Short explanation of how to reach a challenge target, shown in the
 * solution view after the learner gives up.
 */
export function challengeSolution(challenge: Challenge): string {
  switch (challenge.check) {
    case "checkLossBelowTarget":
      return `To reach ${challenge.targetLabel}, train in small steps with a learning rate near 0.01 and watch the loss fall below ${challenge.target}. A smaller learning rate falls more slowly but is less likely to overshoot.`;
    case "checkFitHiddenDataset":
      return `To reach ${challenge.targetLabel}, fit the line to the hidden points first with the slope and intercept, then train in small steps until the loss on the hidden dataset falls below ${challenge.target}.`;
    case "checkAccuracyAboveTarget":
    case "checkPredictionCorrect":
      return "This challenge opens with a later model, so there is no solution to show yet.";
    default:
      return "This challenge opens with a later model, so there is no solution to show yet.";
  }
}

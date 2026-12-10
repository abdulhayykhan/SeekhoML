import { describe, expect, it } from "vitest";

import {
  challengeSolution,
  runChallengeCheck,
} from "./challenge-checks";
import type { Challenge } from "@/lib/content/model-content";

const LOSS_CHALLENGE: Challenge = {
  id: "reach-mse-below-0-01",
  title: "Reach MSE below 0.01",
  description: "Train the line until its mean squared error falls below 0.01.",
  target: 0.01,
  targetLabel: "MSE below 0.01",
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

  it("passes checkFitHiddenDataset on the same loss value", () => {
    const result = runChallengeCheck(HIDDEN_CHALLENGE, {
      loss: 0.04,
      stepCount: 5,
    });
    expect(result.passed).toBe(true);
    expect(result.message).toMatch(/hidden dataset/);
  });

  it("fails checkFitHiddenDataset when the loss is above its target", () => {
    const result = runChallengeCheck(HIDDEN_CHALLENGE, {
      loss: 0.2,
      stepCount: 5,
    });
    expect(result.passed).toBe(false);
  });

  it("returns not passed with a clear message for checkAccuracyAboveTarget", () => {
    const result = runChallengeCheck(ACCURACY_CHALLENGE, {
      loss: 0.01,
      accuracy: 0.95,
      stepCount: 5,
    });
    expect(result.passed).toBe(false);
    expect(result.message).toMatch(/not available yet/);
  });

  it("returns not passed with a clear message for checkPredictionCorrect", () => {
    const result = runChallengeCheck(PREDICTION_CHALLENGE, {
      loss: 0.01,
      stepCount: 5,
    });
    expect(result.passed).toBe(false);
    expect(result.message).toMatch(/not available yet/);
  });
});

describe("challengeSolution", () => {
  it("explains how to reach a loss target", () => {
    expect(challengeSolution(LOSS_CHALLENGE)).toMatch(
      /train in small steps/,
    );
    expect(challengeSolution(LOSS_CHALLENGE)).toMatch(/0.01/);
  });

  it("explains how to fit the hidden dataset", () => {
    expect(challengeSolution(HIDDEN_CHALLENGE)).toMatch(/hidden/);
  });

  it("says later models open the remaining checks", () => {
    expect(challengeSolution(ACCURACY_CHALLENGE)).toMatch(/later model/);
  });
});

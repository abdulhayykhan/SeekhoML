import { describe, expect, it } from "vitest";

import decisionTreeContent from "../../../content/models/decision-tree.json";
import kmeansContent from "../../../content/models/kmeans.json";
import knnContent from "../../../content/models/knn.json";
import linearContent from "../../../content/models/linear.json";
import logisticContent from "../../../content/models/logistic.json";
import { LAB_CHALLENGE_IDS } from "../challenges/challenge-ids";
import { parseModelContent } from "../content/model-content";
import { BIAS_VARIANCE_CHALLENGE } from "../foundations/bias-variance";
import { FOUNDATION_IDS } from "../foundations/foundations";
import { LOSS_CURVE_CHALLENGE } from "../foundations/loss-curve";
import { OVERFITTING_CHALLENGE } from "../foundations/overfitting-underfitting";
import { TRAIN_TEST_CHALLENGE } from "../foundations/train-test-split";
import { MODEL_IDS } from "../models/types";
import type { ProgressStore } from "../progress/progress";
import { overallProgress } from "./overall-progress";

const ALL_STEPS = ["dekho", "khelo", "samjho", "train", "test"] as const;
const TODAY = new Date(2026, 11, 11);

function fullStore(): ProgressStore {
  const store: ProgressStore = { activityDates: ["2026-12-11"] };
  for (const labId of [...MODEL_IDS, ...FOUNDATION_IDS]) {
    store[labId] = {
      completedSteps: [...ALL_STEPS],
      bestQuizScore: 100,
      challengesPassed: [...LAB_CHALLENGE_IDS[labId]],
    };
  }
  return store;
}

describe("overall progress, Phase 5 Step 5.5", () => {
  it("derives challenge ids from the shared constants matching real content", () => {
    const modelContent = {
      linear: linearContent,
      logistic: logisticContent,
      "decision-tree": decisionTreeContent,
      knn: knnContent,
      kmeans: kmeansContent,
    } as const;
    for (const modelId of MODEL_IDS) {
      expect(LAB_CHALLENGE_IDS[modelId], modelId).toEqual(
        parseModelContent(modelContent[modelId]).challenges.map((item) => item.id),
      );
    }
    expect(LAB_CHALLENGE_IDS["train-test-split"]).toEqual([TRAIN_TEST_CHALLENGE.id]);
    expect(LAB_CHALLENGE_IDS["overfitting-underfitting"]).toEqual([OVERFITTING_CHALLENGE.id]);
    expect(LAB_CHALLENGE_IDS["bias-variance"]).toEqual([BIAS_VARIANCE_CHALLENGE.id]);
    expect(LAB_CHALLENGE_IDS["loss-curve"]).toEqual([LOSS_CURVE_CHALLENGE.id]);
  });

  it("reports zero at no progress across all 9 labs", () => {
    expect(overallProgress({}, TODAY)).toEqual({
      completedSteps: 0,
      totalSteps: 45,
      percent: 0,
      challengesPassed: 0,
      totalChallenges: 19,
      streak: 0,
    });
  });

  it("reports partial completion across models and foundations", () => {
    const store: ProgressStore = {
      linear: {
        completedSteps: ["dekho", "khelo", "samjho", "train", "test"],
        bestQuizScore: 80,
        challengesPassed: ["reach-mse-below-0-05", "fit-hidden-dataset"],
      },
      "train-test-split": {
        completedSteps: ["dekho", "khelo", "samjho", "train"],
        bestQuizScore: null,
        challengesPassed: ["set-test-share-to-20-percent"],
      },
      activityDates: ["2026-12-10", "2026-12-11"],
    };
    const summary = overallProgress(store, TODAY);
    expect(summary.completedSteps).toBe(9);
    expect(summary.totalSteps).toBe(45);
    expect(summary.percent).toBe(20);
    expect(summary.challengesPassed).toBe(3);
    expect(summary.totalChallenges).toBe(19);
    expect(summary.streak).toBe(2);
  });

  it("rounds the ring percent and reaches exactly 100 when full", () => {
    const oneStep: ProgressStore = {
      linear: { completedSteps: ["dekho"], bestQuizScore: null, challengesPassed: [] },
    };
    expect(overallProgress(oneStep, TODAY).percent).toBe(2);
    const full = overallProgress(fullStore(), TODAY);
    expect(full.completedSteps).toBe(45);
    expect(full.percent).toBe(100);
    expect(full.challengesPassed).toBe(19);
    expect(full.totalChallenges).toBe(19);
  });

  it("counts only known challenge ids for that lab and caps at the total", () => {
    const store: ProgressStore = {
      linear: {
        completedSteps: [],
        bestQuizScore: null,
        challengesPassed: [
          "reach-mse-below-0-05",
          "reach-mse-below-0-05",
          "not-a-challenge",
          "reach-wcss-below-12",
        ],
      },
      logistic: {
        completedSteps: [],
        bestQuizScore: null,
        // The hidden dataset id exists in both labs, so it counts in each.
        challengesPassed: ["fit-hidden-dataset"],
      },
    };
    const summary = overallProgress(store, TODAY);
    expect(summary.challengesPassed).toBe(2);
    expect(summary.challengesPassed).toBeLessThanOrEqual(summary.totalChallenges);
  });

  it("counts only known unique steps per lab", () => {
    const store = {
      linear: {
        completedSteps: ["dekho", "dekho", "bogus"],
        bestQuizScore: null,
        challengesPassed: [],
      },
    } as unknown as ProgressStore;
    expect(overallProgress(store, TODAY).completedSteps).toBe(1);
  });
});

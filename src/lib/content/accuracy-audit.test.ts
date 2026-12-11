/**
 * Phase 6 Step 6.1 accuracy audit proofs.
 *
 * The audit recomputed every lab number from its dataset. These tests
 * pin the corrections it found, with independent arithmetic, so the
 * wrong wording cannot return: the K-Means overall mean is not the
 * right centroid, the converged WCSS falls by two equal steps after
 * the big fall, the KNN groups add up to ten points, log loss uses
 * the natural log, and a loss exactly at its target has not passed.
 */

import { describe, expect, it } from "vitest";

import kmeansContent from "../../../content/models/kmeans.json";
import knnContent from "../../../content/models/knn.json";
import logisticContent from "../../../content/models/logistic.json";
import { runChallengeCheck } from "../challenges/challenge-checks";
import type { Challenge } from "./model-content";
import {
  LAB_DATASET as KMEANS_POINTS,
  kmeans,
  trainToConvergence,
} from "../models/kmeans";
import { LAB_DATASET as KNN_POINTS } from "../models/knn";

function convergedWcss(k: number): number {
  return kmeans.loss(
    trainToConvergence(KMEANS_POINTS, k),
    KMEANS_POINTS,
  );
}

describe("Phase 6 accuracy audit", () => {
  it("names (3.5, 4) as the overall mean, not the right centroid", () => {
    const meanX =
      KMEANS_POINTS.reduce((sum, point) => sum + point.x[0], 0) /
      KMEANS_POINTS.length;
    const meanY =
      KMEANS_POINTS.reduce((sum, point) => sum + point.x[1], 0) /
      KMEANS_POINTS.length;
    expect(meanX).toBeCloseTo(3.5, 10);
    expect(meanY).toBeCloseTo(4, 10);
    const text = JSON.stringify(kmeansContent);
    expect(text).toContain("mean of all twelve points");
    expect(text).not.toContain("right cluster centroid");
  });

  it("proves the converged WCSS falls are 96, then two equal falls", () => {
    const values = [1, 2, 3, 4].map(convergedWcss);
    expect(values[0]).toBeCloseTo(107, 8);
    expect(values[1]).toBeCloseTo(11, 8);
    expect(values[2]).toBeCloseTo(49 / 6, 8);
    expect(values[3]).toBeCloseTo(16 / 3, 8);
    expect(values[0] - values[1]).toBeCloseTo(96, 8);
    expect(values[1] - values[2]).toBeCloseTo(17 / 6, 8);
    expect(values[2] - values[3]).toBeCloseTo(17 / 6, 8);
    expect(JSON.stringify(kmeansContent)).not.toContain(
      "smaller gains each time",
    );
  });

  it("counts the KNN groups as five, four, and one, ten in total", () => {
    expect(KNN_POINTS).toHaveLength(10);
    expect(KNN_POINTS.filter((point) => point.y === 0)).toHaveLength(5);
    expect(KNN_POINTS.filter((point) => point.y === 1)).toHaveLength(5);
    expect(JSON.stringify(knnContent)).toContain(
      "four of class 1 high on the right",
    );
  });

  it("writes log loss with the natural log, matching the values", () => {
    expect(-Math.log(0.5)).toBeCloseTo(0.6931, 4);
    expect(-Math.log(0.1)).toBeCloseTo(2.3026, 4);
    const text = JSON.stringify(logisticContent);
    expect(text).toContain("ln(p)");
    expect(logisticContent.samjho.lossFormula.latex).toContain("\\ln p");
    expect(logisticContent.samjho.lossFormula.latex).toContain("\\ln (1 - p)");
    expect(logisticContent.samjho.lossFormula.latex).not.toContain("\\log");
    expect(text).not.toContain("-log(0.5)");
    expect(text).toContain("At or above it, the model predicts class 1");
  });

  it("says a loss exactly at the target is not below it", () => {
    const challenge: Challenge = {
      id: "audit-loss",
      title: "Audit loss",
      description: "Audit.",
      target: 0.05,
      targetLabel: "loss below 0.05",
      maxSteps: 100,
      check: "checkLossBelowTarget",
      hint: "Train.",
    };
    const result = runChallengeCheck(challenge, {
      loss: 0.05,
      stepCount: 10,
    });
    expect(result.passed).toBe(false);
    expect(result.message).toContain("is not below the target");
  });
});

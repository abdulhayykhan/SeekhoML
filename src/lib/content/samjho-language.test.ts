/**
 * Phase 6 Step 6.2 language pass proofs.
 *
 * Samjho text is short, direct, easy English, one idea per
 * sentence. Every Samjho sentence in the five model content files
 * is at most 20 words, and the terms a beginner meets there are
 * defined where they first appear: threshold, feature, split,
 * leaf, pure, K, assignment, and WCSS.
 */

import { describe, expect, it } from "vitest";

import decisionTreeContent from "../../../content/models/decision-tree.json";
import kmeansContent from "../../../content/models/kmeans.json";
import knnContent from "../../../content/models/knn.json";
import linearContent from "../../../content/models/linear.json";
import logisticContent from "../../../content/models/logistic.json";
import { BIAS_VARIANCE_SAMJHO_SENTENCES } from "../foundations/bias-variance";
import { LOSS_CURVE_SAMJHO_SENTENCES } from "../foundations/loss-curve";
import { OVERFITTING_SAMJHO_SENTENCES } from "../foundations/overfitting-underfitting";
import { TRAIN_TEST_SAMJHO_SENTENCES } from "../foundations/train-test-split";

const CONTENTS = [
  linearContent,
  logisticContent,
  decisionTreeContent,
  knnContent,
  kmeansContent,
];

describe("Samjho language", () => {
  it("keeps every Samjho sentence at 20 words or fewer", () => {
    const foundations = [
      TRAIN_TEST_SAMJHO_SENTENCES,
      OVERFITTING_SAMJHO_SENTENCES,
      BIAS_VARIANCE_SAMJHO_SENTENCES,
      LOSS_CURVE_SAMJHO_SENTENCES,
    ];
    for (const sentences of foundations) {
      for (const entry of sentences) {
        for (const sentence of entry.split(/(?<=[.!?])\s+/)) {
          const words = sentence.trim().split(/\s+/).filter(Boolean);
          expect(words.length, sentence).toBeLessThanOrEqual(20);
        }
      }
    }
    for (const content of CONTENTS) {
      for (const entry of content.samjho.sentences) {
        for (const sentence of entry.split(/(?<=[.!?])\s+/)) {
          const words = sentence.trim().split(/\s+/).filter(Boolean);
          expect(words.length, sentence).toBeLessThanOrEqual(20);
        }
      }
    }
  });

  it("defines the new terms where a beginner first meets them", () => {
    expect(logisticContent.samjho.sentences.join(" ")).toContain(
      "threshold is the cut off probability",
    );
    expect(decisionTreeContent.samjho.sentences.join(" ")).toContain(
      "Features are the input values",
    );
    expect(decisionTreeContent.samjho.sentences.join(" ")).toContain(
      "pure node, with only one class, scores 0",
    );
    expect(knnContent.samjho.sentences.join(" ")).toContain(
      "K is how many nearest stored points get to vote",
    );
    expect(kmeansContent.samjho.sentences.join(" ")).toContain(
      "WCSS means within cluster sum of squares",
    );
    expect(kmeansContent.samjho.sentences.join(" ")).toContain(
      "Assignment means every point joins",
    );
  });

  it("defines formula notation where it first appears, group 5", () => {
    expect(decisionTreeContent.samjho.sentences.join(" ")).toContain(
      "p means the share of points in one class",
    );
    expect(decisionTreeContent.samjho.sentences.join(" ")).toContain(
      "Gini is one minus the sum of squared class shares",
    );
    expect(kmeansContent.samjho.sentences.join(" ")).toContain(
      "argmin means choose the centroid with smallest distance",
    );
    expect(kmeansContent.samjho.sentences.join(" ")).toContain(
      "mu k means the centre of cluster k",
    );
    expect(linearContent.samjho.sentences.join(" ")).toContain(
      "y-hat means the predicted y value",
    );
    expect(logisticContent.samjho.lossFormula.latex).toContain("\\ln p");
    expect(logisticContent.samjho.lossFormula.latex).not.toContain("\\log p");
    expect(BIAS_VARIANCE_SAMJHO_SENTENCES.join(" ")).toContain(
      "E means the average over many training sets",
    );
    expect(BIAS_VARIANCE_SAMJHO_SENTENCES.join(" ")).toContain(
      "Sigma squared means the variance",
    );
    for (const content of CONTENTS) {
      expect(content.samjho.title).toMatch(/ in one formula$/);
    }
  });
});

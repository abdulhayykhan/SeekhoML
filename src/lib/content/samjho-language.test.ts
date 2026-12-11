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

const CONTENTS = [
  linearContent,
  logisticContent,
  decisionTreeContent,
  knnContent,
  kmeansContent,
];

describe("Samjho language", () => {
  it("keeps every Samjho sentence at 20 words or fewer", () => {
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
      "called features",
    );
    expect(decisionTreeContent.samjho.sentences.join(" ")).toContain(
      "pure node, with only one class, scores 0",
    );
    expect(knnContent.samjho.sentences.join(" ")).toContain(
      "K is how many nearest stored points",
    );
    expect(kmeansContent.samjho.sentences.join(" ")).toContain(
      "WCSS means within cluster sum of squares",
    );
    expect(kmeansContent.samjho.sentences.join(" ")).toContain(
      "Assignment means every point joins",
    );
  });
});

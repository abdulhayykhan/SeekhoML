import { describe, expect, it } from "vitest";

import decisionTreeContent from "../../../content/models/decision-tree.json";
import kmeansContent from "../../../content/models/kmeans.json";
import knnContent from "../../../content/models/knn.json";
import { challengeSolution, runChallengeCheck } from "../challenges/challenge-checks";
import { BIAS_VARIANCE_CHALLENGE } from "../foundations/bias-variance";
import { LOSS_CURVE_CHALLENGE } from "../foundations/loss-curve";
import { OVERFITTING_CHALLENGE } from "../foundations/overfitting-underfitting";
import { TRAIN_TEST_CHALLENGE } from "../foundations/train-test-split";
import { HOW_IT_WORKS, FEATURES } from "../home/landing";
import { decisionBoundary } from "../models/logistic";

const FOUNDATIONS = [
  TRAIN_TEST_CHALLENGE,
  OVERFITTING_CHALLENGE,
  BIAS_VARIANCE_CHALLENGE,
  LOSS_CURVE_CHALLENGE,
];

describe("audit group 5 content", () => {
  it("foundations challenge text is neutral before the solution", () => {
    const exact = ["20 percent", "0.20", "degree exactly 2", "flexibility exactly 3", "epoch exactly 5", "0.0179", "6.3333", "0.5000"];
    for (const challenge of FOUNDATIONS) {
      const before = `${challenge.title} ${challenge.description} ${challenge.targetLabel} ${challenge.hint}`;
      for (const text of exact) {
        expect(before, challenge.id).not.toContain(text);
      }
      expect(challenge.solutionTargetLabel).toBeTruthy();
      expect(challengeSolution(challenge)).toContain(challenge.solutionTargetLabel as string);
    }
  });

  it("model prediction challenge text does not name the answer", () => {
    const challenges = [knnContent, decisionTreeContent, kmeansContent].flatMap(
      (content) => content.challenges.filter((c) => c.check === "checkPredictionCorrect"),
    );
    for (const challenge of challenges) {
      const before = `${challenge.title} ${challenge.description} ${challenge.targetLabel} ${challenge.hint}`;
      expect(before).not.toMatch(/predicted class [01]|assigned to cluster [01]|to cluster 1/);
      expect(challenge.solutionTargetLabel).toMatch(/class [01]|cluster 1/);
      const failed = runChallengeCheck(challenge as never, {
        loss: null,
        prediction: challenge.target === 0 ? 1 : 0,
        stepCount: 1,
        setup: {
          k: challenge.id.includes("depth") ? undefined : challenge.id.includes("k3") ? 3 : 2,
          maxDepth: challenge.id.includes("depth") ? 2 : undefined,
          testPoint: challenge.id.includes("depth")
            ? { x: 1.5, y: 4.5 }
            : challenge.id.includes("k3")
              ? { x: 3, y: 2.5 }
              : { x: 5.5, y: 6.5 },
        },
      });
      expect(failed.passed).toBe(false);
      expect(failed.message).not.toContain(`true class is ${challenge.target}`);
      expect(failed.message).not.toContain(`true cluster is ${challenge.target}`);
    }
  });

  it("logistic boundary follows the threshold, B8", () => {
    expect(decisionBoundary({ weight: 1, bias: -4.5 }, 0.5)).toBeCloseTo(4.5, 10);
    expect(decisionBoundary({ weight: 1, bias: -4.5 }, 0.6)).toBeCloseTo(4.9055, 3);
  });

  it("universal step claims are qualified, finding 24", () => {
    const text = JSON.stringify({ HOW_IT_WORKS, FEATURES });
    expect(text).toContain("drag points where the lab allows it");
    expect(text).toContain("no training loss");
    expect(text).not.toContain("exam style");
    expect(text).toContain("exam-style");
  });
});

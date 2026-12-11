/**
 * Phase 5 Step 5.4 quiz results proofs.
 *
 * The review step mapping is data driven and checked for completeness
 * against the real question bank: all 56 questions across the 5 model
 * labs and the 4 foundations mini-labs must map to exactly one lab
 * step, with no stale entries left behind. Representative questions
 * from every lab pin the exact step that teaches their topic, and the
 * topic breakdown grouping is proved on shared topics, missed topics,
 * and a perfect score.
 */

import { describe, expect, it } from "vitest";

import decisionTreeContent from "../../../content/models/decision-tree.json";
import kmeansContent from "../../../content/models/kmeans.json";
import knnContent from "../../../content/models/knn.json";
import linearContent from "../../../content/models/linear.json";
import logisticContent from "../../../content/models/logistic.json";
import { STEP_ORDER } from "../design-tokens";
import { BIAS_VARIANCE_QUIZ } from "../foundations/bias-variance";
import { LOSS_CURVE_QUIZ } from "../foundations/loss-curve";
import { OVERFITTING_QUIZ } from "../foundations/overfitting-underfitting";
import { TRAIN_TEST_QUIZ } from "../foundations/train-test-split";
import {
  parseModelContent,
  type QuizQuestion,
} from "./model-content";
import {
  REVIEW_STEPS,
  reviewHref,
  reviewStepFor,
  topicBreakdown,
  type QuizLabId,
} from "./quiz-review";

const LAB_QUESTIONS: Record<QuizLabId, QuizQuestion[]> = {
  linear: parseModelContent(linearContent).quiz,
  logistic: parseModelContent(logisticContent).quiz,
  knn: parseModelContent(knnContent).quiz,
  "decision-tree": parseModelContent(decisionTreeContent).quiz,
  kmeans: parseModelContent(kmeansContent).quiz,
  "train-test-split": TRAIN_TEST_QUIZ,
  "overfitting-underfitting": OVERFITTING_QUIZ,
  "bias-variance": BIAS_VARIANCE_QUIZ,
  "loss-curve": LOSS_CURVE_QUIZ,
};

const LAB_PATHS: Record<QuizLabId, string> = {
  linear: "/models/linear",
  logistic: "/models/logistic",
  knn: "/models/knn",
  "decision-tree": "/models/decision-tree",
  kmeans: "/models/kmeans",
  "train-test-split": "/foundations/train-test-split",
  "overfitting-underfitting": "/foundations/overfitting-underfitting",
  "bias-variance": "/foundations/bias-variance",
  "loss-curve": "/foundations/loss-curve",
};

describe("review step mapping completeness", () => {
  it("maps every one of the 56 questions to a valid lab step", () => {
    const labs = Object.entries(LAB_QUESTIONS) as [
      QuizLabId,
      QuizQuestion[],
    ][];
    const total = labs.reduce(
      (sum, [, questions]) => sum + questions.length,
      0,
    );
    expect(total).toBe(56);
    for (const [labId, questions] of labs) {
      for (const question of questions) {
        const step = reviewStepFor(LAB_PATHS[labId], question.id);
        expect(step, `${labId} ${question.id}`).not.toBeNull();
        expect(STEP_ORDER, `${labId} ${question.id}`).toContain(step);
      }
    }
  });

  it("has no stale or extra mapping entries", () => {
    for (const [labId, questions] of Object.entries(LAB_QUESTIONS) as [
      QuizLabId,
      QuizQuestion[],
    ][]) {
      expect(
        Object.keys(REVIEW_STEPS[labId]).sort(),
        labId,
      ).toEqual(questions.map((question) => question.id).sort());
    }
    expect(Object.keys(REVIEW_STEPS).sort()).toEqual(
      Object.keys(LAB_QUESTIONS).sort(),
    );
  });

  it("returns null outside a known lab or for an unknown question", () => {
    expect(reviewStepFor("/", "definition")).toBeNull();
    expect(reviewStepFor("/models/unknown", "definition")).toBeNull();
    expect(reviewStepFor("/models/linear", "no-such-question")).toBeNull();
    expect(reviewHref("/", "definition")).toBeNull();
  });
});

describe("review hrefs point at the step that teaches the topic", () => {
  it.each([
    ["/models/linear", "definition", "/models/linear?step=dekho"],
    ["/models/linear", "formula-use", "/models/linear?step=samjho"],
    ["/models/linear", "learning-rate", "/models/linear?step=train"],
    ["/models/logistic", "sigmoid-zero", "/models/logistic?step=samjho"],
    [
      "/models/logistic",
      "gradient-direction",
      "/models/logistic?step=train",
    ],
    ["/models/knn", "vote-flip", "/models/knn?step=khelo"],
    ["/models/knn", "no-training", "/models/knn?step=train"],
    ["/models/knn", "held-out-accuracy", "/models/knn?step=test"],
    ["/models/decision-tree", "entropy", "/models/decision-tree?step=samjho"],
    ["/models/decision-tree", "best-split", "/models/decision-tree?step=train"],
    ["/models/decision-tree", "depth", "/models/decision-tree?step=khelo"],
    ["/models/kmeans", "centroid-update", "/models/kmeans?step=train"],
    ["/models/kmeans", "elbow", "/models/kmeans?step=samjho"],
    [
      "/foundations/train-test-split",
      "why-split",
      "/foundations/train-test-split?step=dekho",
    ],
    [
      "/foundations/train-test-split",
      "test-leakage",
      "/foundations/train-test-split?step=samjho",
    ],
    [
      "/foundations/overfitting-underfitting",
      "best-degree",
      "/foundations/overfitting-underfitting?step=khelo",
    ],
    [
      "/foundations/overfitting-underfitting",
      "train-error-trap",
      "/foundations/overfitting-underfitting?step=train",
    ],
    [
      "/foundations/bias-variance",
      "flexible-high-variance",
      "/foundations/bias-variance?step=train",
    ],
    [
      "/foundations/bias-variance",
      "decomposition-noise",
      "/foundations/bias-variance?step=samjho",
    ],
    ["/foundations/loss-curve", "falling-well", "/foundations/loss-curve?step=dekho"],
    [
      "/foundations/loss-curve",
      "overfitting-signal",
      "/foundations/loss-curve?step=train",
    ],
  ])("%s question %s reviews at %s", (pathname, questionId, href) => {
    expect(reviewHref(pathname, questionId)).toBe(href);
  });

  it("preserves the current lab path, including a trailing slash", () => {
    expect(reviewHref("/models/linear/", "formula-use")).toBe(
      "/models/linear?step=samjho",
    );
  });
});

describe("topic breakdown", () => {
  const questions = [
    { id: "a", topic: "Distance" },
    { id: "b", topic: "Distance" },
    { id: "c", topic: "Voting" },
  ] as QuizQuestion[];

  it("groups answers by topic with correct counts and missed flags", () => {
    expect(
      topicBreakdown(questions, [
        { questionId: "a", correct: true },
        { questionId: "b", correct: false },
        { questionId: "c", correct: true },
      ]),
    ).toEqual([
      { topic: "Distance", correct: 1, total: 2, missed: true },
      { topic: "Voting", correct: 1, total: 1, missed: false },
    ]);
  });

  it("marks no topic missed on a perfect score", () => {
    const breakdown = topicBreakdown(
      questions,
      questions.map((question) => ({
        questionId: question.id,
        correct: true,
      })),
    );
    expect(breakdown.every((entry) => !entry.missed)).toBe(true);
    expect(breakdown.map((entry) => entry.correct)).toEqual([2, 1]);
  });
});

/**
 * Quiz results review mapping, Phase 5 Step 5.4.
 *
 * Every quiz question names the lab step that teaches its topic, so a
 * missed question on the results screen can link straight back to that
 * step. The mapping lives here, keyed by lab id and then question id,
 * instead of in the content files or in each lab component: content
 * stays unchanged, QuizEngine stays generic, and one data-driven test
 * proves all 56 questions (8 per model lab, 4 per foundations
 * mini-lab) map to exactly one step with no stale entries.
 *
 * The step choices follow what each step actually teaches. Dekho
 * introduces what the model or idea is, Khelo is where a slider shows
 * the effect, Samjho carries the formula and the definitions, Train
 * Karo runs the training or voting mechanics, and Test Karo is where
 * held-out accuracy is shown.
 */

import type { StepId } from "../design-tokens";
import type { FoundationId } from "../foundations/foundations";
import type { ModelId } from "../models/types";
import type { QuizQuestion } from "./model-content";

/** Every lab that runs a quiz: the 5 models and 4 foundations. */
export type QuizLabId = ModelId | FoundationId;

/**
 * The step that teaches each question topic, by lab and question id.
 * Completeness against the real question bank is proved in
 * quiz-review.test.ts, so adding a question without a review step
 * fails the test suite instead of shipping a dead review link.
 */
export const REVIEW_STEPS: Record<
  QuizLabId,
  Readonly<Record<string, StepId>>
> = {
  linear: {
    definition: "dekho",
    "formula-use": "samjho",
    "squared-error": "samjho",
    "perfect-fit-mse": "samjho",
    "gradient-direction": "train",
    "learning-rate": "train",
    "numerical-mse": "samjho",
    "common-mistake-doubled-error": "samjho",
  },
  logistic: {
    definition: "dekho",
    "sigmoid-zero": "samjho",
    "sigmoid-threshold": "samjho",
    "log-loss-one-point": "samjho",
    "gradient-direction": "train",
    "learning-rate": "train",
    "numerical-decision-boundary": "samjho",
    "common-mistake-confident-wrong": "samjho",
  },
  knn: {
    definition: "dekho",
    distance: "samjho",
    "vote-flip": "khelo",
    "no-training": "train",
    "larger-k": "khelo",
    "held-out-accuracy": "test",
    "numerical-distance": "samjho",
    "common-mistake-even-k-tie": "train",
  },
  "decision-tree": {
    definition: "dekho",
    entropy: "samjho",
    "best-split": "train",
    gini: "samjho",
    depth: "khelo",
    "held-out-accuracy": "test",
    "numerical-information-gain": "samjho",
    "common-mistake-wrong-feature": "train",
  },
  kmeans: {
    definition: "dekho",
    distance: "samjho",
    "centroid-update": "train",
    wcss: "train",
    "larger-k": "samjho",
    elbow: "samjho",
    "numerical-wcss-contribution": "samjho",
    "common-mistake-k-meaning": "dekho",
  },
  "train-test-split": {
    "why-split": "dekho",
    "split-counts": "samjho",
    "train-score-lies": "train",
    "test-leakage": "samjho",
  },
  "overfitting-underfitting": {
    "underfit-sign": "dekho",
    "overfit-sign": "dekho",
    "best-degree": "khelo",
    "train-error-trap": "train",
  },
  "bias-variance": {
    "simple-high-bias": "samjho",
    "flexible-high-variance": "train",
    "decomposition-noise": "samjho",
    "middle-wins": "khelo",
  },
  "loss-curve": {
    "falling-well": "dekho",
    plateau: "khelo",
    diverging: "khelo",
    "overfitting-signal": "train",
  },
};

/**
 * The lab a pathname belongs to, or null outside the lab routes.
 * Model labs live under /models/<id> and foundations mini-labs under
 * /foundations/<id>, so the pathname alone names the lab and no lab
 * component has to pass its id into QuizEngine.
 */
export function labIdFromPathname(pathname: string): QuizLabId | null {
  const segments = pathname.split("/").filter((segment) => segment !== "");
  if (segments.length !== 2) {
    return null;
  }
  const [section, labId] = segments;
  if (section !== "models" && section !== "foundations") {
    return null;
  }
  return labId in REVIEW_STEPS ? (labId as QuizLabId) : null;
}

/**
 * The step that teaches one question topic on the current lab page,
 * or null when the pathname is not a known lab or the question has
 * no mapping, so the results screen simply shows no review link.
 */
export function reviewStepFor(
  pathname: string,
  questionId: string,
): StepId | null {
  const labId = labIdFromPathname(pathname);
  if (labId === null) {
    return null;
  }
  return REVIEW_STEPS[labId][questionId] ?? null;
}

/**
 * Link back to the step that teaches one question topic, preserving
 * the current lab path and setting only the step search param, for
 * example /models/linear?step=samjho. Null when there is no mapping.
 */
export function reviewHref(
  pathname: string,
  questionId: string,
): string | null {
  const step = reviewStepFor(pathname, questionId);
  if (step === null) {
    return null;
  }
  const labPath = pathname.replace(/\/+$/, "");
  return `${labPath}?step=${step}`;
}

/** One row of the per-topic results breakdown. */
export interface TopicBreakdownEntry {
  topic: string;
  correct: number;
  total: number;
  missed: boolean;
}

/**
 * Group quiz answers by topic, in the order topics first appear.
 * A topic is missed when at least one of its questions was answered
 * wrong, so a perfect score marks no topic missed.
 */
export function topicBreakdown(
  questions: readonly Pick<QuizQuestion, "id" | "topic">[],
  answers: readonly { questionId: string; correct: boolean }[],
): TopicBreakdownEntry[] {
  const correctByQuestion = new Map(
    answers.map((answer) => [answer.questionId, answer.correct]),
  );
  const entries: TopicBreakdownEntry[] = [];
  const byTopic = new Map<string, TopicBreakdownEntry>();
  for (const question of questions) {
    let entry = byTopic.get(question.topic);
    if (entry === undefined) {
      entry = { topic: question.topic, correct: 0, total: 0, missed: false };
      byTopic.set(question.topic, entry);
      entries.push(entry);
    }
    entry.total += 1;
    if (correctByQuestion.get(question.id) === true) {
      entry.correct += 1;
    } else {
      entry.missed = true;
    }
  }
  return entries;
}

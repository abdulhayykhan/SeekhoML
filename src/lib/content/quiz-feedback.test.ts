/**
 * Phase 5 Step 5.2 per-option feedback proofs.
 *
 * Every quiz question in the five model content files and the four
 * Foundations mini-labs carries one feedback string per option. The
 * wrong option feedback names the mistake behind that option and the
 * correct option feedback confirms why it is right, so no learner is
 * left with a bare Correct or Incorrect. These tests loop over the
 * whole bank with shared helpers instead of repeating per question
 * assertions.
 */

import { describe, expect, it } from "vitest";

import decisionTreeContent from "../../../content/models/decision-tree.json";
import kmeansContent from "../../../content/models/kmeans.json";
import knnContent from "../../../content/models/knn.json";
import linearContent from "../../../content/models/linear.json";
import logisticContent from "../../../content/models/logistic.json";
import { BIAS_VARIANCE_QUIZ } from "../foundations/bias-variance";
import { LOSS_CURVE_QUIZ } from "../foundations/loss-curve";
import { OVERFITTING_QUIZ } from "../foundations/overfitting-underfitting";
import { TRAIN_TEST_QUIZ } from "../foundations/train-test-split";
import {
  parseModelContent,
  validateModelContent,
  type ModelContent,
  type QuizQuestion,
} from "./model-content";

const MODEL_CONTENTS: ModelContent[] = [
  linearContent,
  logisticContent,
  knnContent,
  decisionTreeContent,
  kmeansContent,
].map((content) => parseModelContent(content));

const QUESTION_GROUPS: { name: string; questions: QuizQuestion[] }[] = [
  ...MODEL_CONTENTS.map((content) => ({
    name: content.id,
    questions: content.quiz,
  })),
  { name: "train-test-split", questions: TRAIN_TEST_QUIZ },
  { name: "overfitting-underfitting", questions: OVERFITTING_QUIZ },
  { name: "bias-variance", questions: BIAS_VARIANCE_QUIZ },
  { name: "loss-curve", questions: LOSS_CURVE_QUIZ },
];

/** Phrases that teach nothing and must never stand in for feedback. */
const GENERIC_PHRASES = [
  "wrong answer",
  "incorrect answer",
  "not correct",
  "try again",
  "that is wrong",
  "this is wrong",
  "good job",
  "well done",
  "nice work",
];

function allQuestions(): { group: string; question: QuizQuestion }[] {
  return QUESTION_GROUPS.flatMap((group) =>
    group.questions.map((question) => ({ group: group.name, question })),
  );
}

describe("per-option quiz feedback, Phase 5 Step 5.2", () => {
  it("covers 56 questions: 8 per model and 4 per foundations mini-lab", () => {
    for (const group of QUESTION_GROUPS) {
      const expected = MODEL_CONTENTS.some(
        (content) => content.id === group.name,
      )
        ? 8
        : 4;
      expect(group.questions, group.name).toHaveLength(expected);
    }
    expect(allQuestions()).toHaveLength(56);
  });

  it("gives every question exactly 4 non-empty feedback strings", () => {
    for (const { group, question } of allQuestions()) {
      const label = `${group}/${question.id}`;
      expect(question.optionFeedback, label).toHaveLength(4);
      for (const feedback of question.optionFeedback) {
        expect(typeof feedback, label).toBe("string");
        expect(feedback.trim().length, label).toBeGreaterThanOrEqual(40);
      }
    }
  });

  it("keeps the 4 feedback strings distinct within every question", () => {
    for (const { group, question } of allQuestions()) {
      const normalised = question.optionFeedback.map((feedback) =>
        feedback.trim().toLowerCase(),
      );
      expect(new Set(normalised).size, `${group}/${question.id}`).toBe(4);
    }
  });

  it("never repeats a feedback string anywhere in the bank", () => {
    const every = allQuestions().flatMap(
      ({ question }) => question.optionFeedback,
    );
    expect(every).toHaveLength(224);
    expect(new Set(every).size).toBe(224);
  });

  it("uses no generic filler and never just restates the option", () => {
    for (const { group, question } of allQuestions()) {
      question.optionFeedback.forEach((feedback, index) => {
        const label = `${group}/${question.id} option ${index}`;
        const lower = feedback.toLowerCase();
        for (const phrase of GENERIC_PHRASES) {
          expect(lower.includes(phrase), `${label}: ${phrase}`).toBe(false);
        }
        expect(lower, label).not.toBe(
          question.options[index].trim().toLowerCase(),
        );
        expect(feedback.includes("\u2014"), label).toBe(false);
      });
    }
  });

  it("validator rejects missing, short, and empty option feedback", () => {
    const cases: ((content: ModelContent) => void)[] = [
      (content) => {
        delete (content.quiz[0] as Partial<QuizQuestion>).optionFeedback;
      },
      (content) => {
        content.quiz[0].optionFeedback = content.quiz[0].optionFeedback.slice(
          0,
          3,
        );
      },
      (content) => {
        content.quiz[0].optionFeedback[1] = "   ";
      },
    ];
    for (const mutate of cases) {
      const bad = structuredClone(linearContent) as unknown as ModelContent;
      // The clone starts valid only once feedback exists, so mutate a
      // parsed copy and check the validator names the field either way.
      mutate(bad);
      expect(validateModelContent(bad).join(" ")).toContain(
        "quiz[0].optionFeedback",
      );
      expect(() => parseModelContent(bad)).toThrow("quiz[0].optionFeedback");
    }
  });
});
